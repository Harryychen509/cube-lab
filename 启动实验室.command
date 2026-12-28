#!/bin/zsh
cd "${0:A:h}"
url=http://127.0.0.1:4107
if curl -fsS "$url/" 2>/dev/null | grep -q 'Cube Lab'; then
  open "$url/"
  exit
fi
(sleep 2
open "$url/") &
exec .runtime/bin/node server.js
