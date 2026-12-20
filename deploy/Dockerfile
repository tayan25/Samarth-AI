FROM node:24-bookworm-slim AS bundle
WORKDIR /web
COPY frontend/package*.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/src src
COPY frontend/public public
COPY frontend/index.html frontend/vite.config.js ./
ARG DOMAIN
ARG PROJECT_REF
ARG PUBLISHABLE_KEY
RUN node -e "const e=process.env;if(!/^[a-z0-9.-]+[.][a-z]+$/.test(e.DOMAIN)||!/^[a-z0-9]+$/.test(e.PROJECT_REF)||!e.PUBLISHABLE_KEY.startsWith('sb_publishable_'))process.exit(1)" && \
    VITE_API_URL=https://$DOMAIN VITE_SUPABASE_URL=https://$PROJECT_REF.supabase.co VITE_SUPABASE_PUBLISHABLE_KEY=$PUBLISHABLE_KEY npm run build

FROM caddy:2-alpine AS web
COPY deploy/Caddyfile /etc/caddy/Caddyfile
COPY --from=bundle /web/dist /srv

FROM python:3.13-slim-bookworm AS api
WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
COPY docs/setup/runtime.txt .
RUN pip install --no-cache-dir -r runtime.txt && pip check
COPY backend/main.py .
COPY backend/samarth samarth
USER 10001:10001
CMD ["python","-m","uvicorn","main:app","--host","0.0.0.0","--port","8000","--no-access-log","--proxy-headers","--forwarded-allow-ips","172.28.74.2","--ws-max-size","65536","--ws-max-queue","16","--no-server-header"]
