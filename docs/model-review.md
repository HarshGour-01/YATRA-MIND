# YatraMind assistant model review

Checked against the live Manus model catalog on 2026-11-13 using the supplied `manus-node` catalog script. Source: `manus-node "/home/ubuntu/skills/builtin-llm-models/scripts/models.mjs"`; project model access was also verified from the server-side `GET $BUILT_IN_FORGE_API_URL/v1/models` catalog. Do not copy model credentials into this document.

## Selected model

- Exact ID: `gemini-3.8-flash` (Google, current catalog entry; not marked deprecated/superseded in the returned description).
- Catalog positioning: middle in reasoning/instruction following and bottom in factual accuracy/writing; per-task cost rated medium. It may produce slow, token-heavy reasoning traces; audio/video input is unverified.
- Capabilities returned: tools, vision, JSON-schema, and thinking are supported; streaming is not. The thinking parameter is `reasoning: { "effort": "low" }`.
- Catalog price when checked: USD $0.75 / 1M input tokens; $3.75 / 1M output tokens. Credit conversion in the catalog: 150 credits/USD. Rates may change; the application should not quote an exact per-chat cost.
- Gemini responses require `max_tokens`, not `max_completion_tokens`; the API call uses `max_tokens: 1024` and low reasoning effort.

## Product safeguards

This assistant consumes the project-managed AI credit balance, only runs for a verified signed-in user, and has a limit of 20 attempted AI replies per account per UTC day. Its system instructions prohibit fabricated current prices, availability, ratings, hours, weather, events, exchange rates, visas, safety status, bookings, and supplier confirmations. It does not call web search or a travel-data supplier. The UI calls replies AI guidance and tells users to verify dynamic facts with official sources. Demo-mode assistant replies remain local samples and do not call the model.

## Connectivity smoke check

On 2026-11-14, one server-side `gemini-3.8-flash` request using low reasoning effort and `max_tokens` returned HTTP 200 with non-empty text; 34 total tokens were reported. This call consumed managed project AI credits. This verifies the selected ID/request parameter path only—it is not an answer-quality, factual-grounding, latency, or live-travel-data evaluation.
