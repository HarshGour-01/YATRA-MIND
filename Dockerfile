FROM node:22-bookworm-slim

ENV NEXT_TELEMETRY_DISABLED=1 \
    NODE_ENV=production \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    PYTHONPATH=/app/backend \
    PATH="/opt/venv/bin:${PATH}"

RUN apt-get update \
    && apt-get install -y --no-install-recommends python3 python3-venv ca-certificates \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
RUN corepack enable && corepack prepare pnpm@11.25.0 --activate
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile --prod=false

COPY backend/app ./backend/app
COPY backend/alembic ./backend/alembic
COPY backend/alembic.ini ./backend/alembic.ini
COPY backend/requirements.txt ./backend/requirements.txt
RUN python3 -m venv /opt/venv \
    && /opt/venv/bin/pip install --no-cache-dir -r /app/backend/requirements.txt

COPY app ./app
COPY components ./components
COPY lib ./lib
COPY public ./public
COPY next.config.ts postcss.config.mjs tailwind.config.ts tsconfig.json next-env.d.ts ./
COPY start.sh ./start.sh
RUN pnpm build \
    && pnpm install --prod --frozen-lockfile \
    && chown -R node:node /app

USER node
EXPOSE 3000
CMD ["/bin/sh", "/app/start.sh"]
