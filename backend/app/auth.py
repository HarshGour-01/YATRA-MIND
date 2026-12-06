from __future__ import annotations

import os
from dataclasses import dataclass

import httpx
import jwt
from fastapi import Cookie, HTTPException


@dataclass(frozen=True)
class AccountPrincipal:
    open_id: str
    name: str | None = None
    email: str | None = None
    provider: str = "manus"


def _identity_from_provider(access_token: str) -> AccountPrincipal:
    base = os.getenv("MANUS_OAUTH_API_URL", "").rstrip("/")
    if not base:
        raise HTTPException(status_code=503, detail="Manus sign-in is not configured.")
    try:
        response = httpx.post(
            f"{base}/webdev.v1.WebDevAuthPublicService/GetUserInfo",
            json={"accessToken": access_token},
            headers={"Cache-Control": "no-store"},
            timeout=httpx.Timeout(8.0),
        )
        response.raise_for_status()
        payload = response.json()
    except (httpx.HTTPError, ValueError) as exc:
        raise HTTPException(status_code=401, detail="Your sign-in could not be verified. Please sign in again.") from exc
    open_id = payload.get("openId") if isinstance(payload, dict) else None
    if not isinstance(open_id, str) or not open_id.strip():
        raise HTTPException(status_code=401, detail="Your sign-in could not be verified. Please sign in again.")
    name = payload.get("name")
    email = payload.get("email")
    return AccountPrincipal(
        open_id=open_id,
        name=name if isinstance(name, str) else None,
        email=email if isinstance(email, str) else None,
    )


def require_account(webdev_app_session: str | None = Cookie(default=None)) -> AccountPrincipal:
    if not webdev_app_session:
        raise HTTPException(status_code=401, detail="Sign in with your Manus account to access saved trips.")

    project_id = os.getenv("MANUS_PROJECT_ID", "")
    jwt_secret = os.getenv("MANUS_JWT_SECRET", "")
    if project_id and jwt_secret:
        try:
            claims = jwt.decode(
                webdev_app_session,
                jwt_secret,
                algorithms=["HS256"],
                options={"require": ["exp"], "verify_aud": False},
            )
            open_id = claims.get("openId")
            if claims.get("appId") == project_id and isinstance(open_id, str) and open_id.strip():
                name = claims.get("name")
                email = claims.get("email")
                return AccountPrincipal(
                    open_id=open_id,
                    name=name if isinstance(name, str) else None,
                    email=email if isinstance(email, str) else None,
                )
        except jwt.InvalidTokenError:
            # Manus OAuth access tokens are opaque and are verified with the identity endpoint below.
            pass
    return _identity_from_provider(webdev_app_session)
