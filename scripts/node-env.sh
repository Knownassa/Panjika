#!/bin/bash
# Convenience wrapper: run the project's JS toolchain through the Freebuff workspace node.
# Not committed. Source it with: source ./scripts/node-env.sh
# Then `tsc --noEmit`, `eslint .`, `vitest run`, `vite build`, etc. all resolve on PATH.

NODE=/home/unknown/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node
if [ ! -x "$NODE" ]; then
  echo "PANJIKA_NODE_MISSING: expected node at $NODE but it is not executable." >&2
  return 2>/dev/null || exit 2
fi

export PATH="$(dirname "$NODE"):$PATH"
