#!/bin/sh
# Publish the site and the plan box to Cloudflare (the Worker in server/wrangler.toml).
# It runs the plan box tests, makes the list of known lines, builds dist/ (with the files for AI agents), checks that agents can
# learn every feature (scripts/test-agent.mjs), and uploads in two steps (scripts/publish.mjs).
# Needs Wrangler, and in the environment:
#   CLOUDFLARE_API_TOKEN   a token with: Account > Workers Scripts > Edit, Account > D1 > Edit, and for the domain Zone > DNS > Edit
#   CLOUDFLARE_ACCOUNT_ID  the account
set -eu
cd "$(dirname "$0")/.."
node scripts/test-plans.mjs
node scripts/known-lines.mjs
node scripts/build-site.mjs
node scripts/test-agent.mjs   # every feature on the screen is described for AI agents (src/features.js), and the agent files and MCP tools work
node scripts/publish.mjs "$@"   # two steps: new files first, then the new page (see the script)
