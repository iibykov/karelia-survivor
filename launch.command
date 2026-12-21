#!/bin/zsh
cd -- "${0:A:h}"
if ! command -v node >/dev/null; then
  for bin in "$HOME"/.nvm/versions/node/v*/bin(NOn) /opt/homebrew/bin /usr/local/bin; do
    if [[ -x "$bin/node" ]]; then export PATH="$bin:$PATH"; break; fi
  done
fi
if ! command -v node >/dev/null; then
  echo 'На компьютере ведущего нужен Node.js 22 или 24 с nodejs.org'
  exit 1
fi
exec node lan.cjs --open
