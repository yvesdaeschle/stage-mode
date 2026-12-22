#!/bin/zsh
set -e
cd -- "${0:A:h}"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if [[ ! -x node_modules/.bin/tsc ]]; then npm ci; fi
npm run update
