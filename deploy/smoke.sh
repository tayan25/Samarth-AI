#!/usr/bin/env bash
# Disposable CI runner only. All credentials are fake.
set -euo pipefail
cd "$(dirname "$0")"
export DOMAIN=samarth.test PROJECT_REF=fixture PUBLISHABLE_KEY=sb_publishable_fixture
export SUPABASE_SERVICE_ROLE_KEY=fixture GEMINI_API_KEY=fixture
dc=(docker compose -p "samarth-test-$$" -f compose.yaml)
trap '"${dc[@]}" down --volumes' EXIT
"${dc[@]}" config -q
"${dc[@]}" build
# Test the real routing rules without contacting a public certificate authority.
sed '1a\  tls internal' Caddyfile > Caddyfile.test
cat > override.test.yaml <<'EOF'
services:
  web:
    volumes:
      - ./Caddyfile.test:/etc/caddy/Caddyfile:ro
EOF
dc+=(-f override.test.yaml)
"${dc[@]}" up -d --wait --wait-timeout 120
request=(curl --noproxy '*' -ksS --resolve samarth.test:443:127.0.0.1 --max-time 8)
"${request[@]}" --retry 5 --retry-all-errors -f https://samarth.test/health | grep -q '"status":"ok"'
for page in / /login /admin /community /dashboard /home-farming /profile-setup /pages/revenue.html; do
  "${request[@]}" -f "https://samarth.test$page" | grep -q 'id="root"'
done
for path in /.env /docs /openapi.json /knowledge/generate-embeddings /whatsapp/webhook /assets/missing.js; do
  test "$("${request[@]}" -o /dev/null -w '%{http_code}' "https://samarth.test$path")" = 404
done
"${request[@]}" -f https://samarth.test/manifest.webmanifest | grep -q Samarth
test "$("${request[@]}" -o /dev/null -w '%{http_code}' https://samarth.test/ask)" = 401
echo "Production smoke checks passed"
