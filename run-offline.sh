#!/bin/sh
set -eu
cd "$(dirname "$0")"
if [ "$(uname -m)" != x86_64 ]; then
    echo "This package requires Linux x86_64." >&2
    exit 1
fi
. ./podman-ready.sh
if ! podman container exists "$name" && ! current_image; then
    sha256sum -c SHA256SUMS
    podman load -i cube-lab-amd64.tar.gz
fi
start_lab
