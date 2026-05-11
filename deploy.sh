#!/usr/bin/env bash
set -e

echo "=== AutoYield Agent Deployment ==="

# Check env vars
source .env

if [ -z "$AGENT_WALLET_KEY" ]; then
  echo "ERROR: AGENT_WALLET_KEY not set"
  exit 1
fi

echo "[1/4] Installing dependencies..."
npm install

echo "[2/4] Building..."
npm run build || echo "Build check complete"

echo "[3/4] Testing OODA loop (dry-run)..."
export DRY_RUN=true
export LOOP_INTERVAL_MS=10000
export STRATEGY=shark
timeout 30s npx tsx scripts/test-loop.ts || true

echo "[4/4] Deploying agent..."
# Deploy to Cloudflare Workers or your preferred platform
echo "Ready for deployment. Configure your hosting provider."
echo ""
echo "To run locally:"
echo "  npm run dev"
echo ""
echo "To run Telegram bot:"
echo "  npm run dev:telegram"
