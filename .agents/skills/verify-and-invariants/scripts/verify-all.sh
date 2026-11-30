#!/usr/bin/env bash
set -euo pipefail

echo "==> Running Persona OS full verification (typecheck + worker + invariants + build)"
npm run verify
echo "==> All Persona OS verification gates passed."
