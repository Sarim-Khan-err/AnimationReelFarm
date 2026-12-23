#!/usr/bin/env bash
# Installs Manim Community into engine/manim/.venv. Nothing outside this folder changes.
# Needs uv (https://docs.astral.sh/uv). On a Mac and on Linux also Cairo and pkg-config, see README.md.
set -e
cd "$(dirname "$0")"
command -v uv >/dev/null || { echo "Install uv first: https://docs.astral.sh/uv"; exit 1; }
uv venv --python 3.12 .venv
if ! uv pip install --python .venv -r requirements.txt; then
  echo
  echo "If the message above names cairo or pkg-config, install them and start this file again:"
  echo "  Mac:            brew install cairo pkgconf"
  echo "  Debian, Ubuntu: sudo apt install libcairo2-dev pkg-config python3-dev build-essential"
  exit 1
fi
.venv/bin/python -W ignore -m manim --version
