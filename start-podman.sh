#!/bin/sh
set -eu
cd "$(dirname "$0")"
. ./podman-ready.sh
if podman container exists "$name"; then
    if [ "${1:-}" = "--build" ]; then
        echo "Stop $name before rebuilding." >&2
        exit 1
    fi
elif [ "${1:-}" = "--build" ] || ! current_image; then
    if [ -n "${NODE_REPOSITORY:-}" ]; then
        repo="$NODE_REPOSITORY"
    elif [ -n "${CONTAINERS_REGISTRIES_CONF:-}" ]; then
        repo=docker.io/library/node
    else
        export CONTAINERS_REGISTRIES_CONF="$PWD/registries.conf"
        repo=cube-lab.invalid/node
    fi
    podman build --build-arg "NODE_REPOSITORY=$repo" -t "$image" -f Containerfile .
fi
start_lab
