#!/bin/bash
# Source this file to use the Node.js installation on PATH.
# Set NODE_BIN to an executable path to override the default.
NODE="${NODE_BIN:-$(command -v node)}"
if [ -z "$NODE" ] || [ ! -x "$NODE" ]; then
  echo "PANJIKA_NODE_MISSING: install Node.js or set NODE_BIN." >&2
  return 2 2>/dev/null || exit 2
fi
export PATH="$(dirname "$NODE"):$PATH"
