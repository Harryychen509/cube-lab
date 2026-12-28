#!/bin/sh
set -eu
cd "$(dirname "$0")"
if [ "$(uname -m)" != x86_64 ]; then
    echo "This package requires Linux x86_64." >&2
    exit 1
fi
name=cube-lab-demo
image=localhost/cube-lab:podman
podman info >/dev/null
if podman container exists "$name"; then
    echo "Check podman ps -a. Container $name already exists." >&2
    exit 1
fi
sha256sum -c SHA256SUMS
podman load -i cube-lab-amd64.tar.gz
podman run --pull=never -d --rm --name "$name" -p 127.0.0.1:4107:4107 "$image"
echo "Cube Lab: http://127.0.0.1:4107/"
echo "Stop: podman stop $name"
