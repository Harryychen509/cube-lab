#!/bin/sh
set -eu
cd "$(dirname "$0")"
image=localhost/cube-lab:podman
name=cube-lab-demo
podman info >/dev/null
if podman container exists "$name"; then
    echo "Container $name already exists. Check podman ps -a before starting again." >&2
    exit 1
fi
if [ "${1:-}" = "--build" ] || ! podman image exists "$image"; then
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
podman run --pull=never -d --rm --name "$name" -p 127.0.0.1:4107:4107 "$image"
echo "Cube Lab: http://127.0.0.1:4107/"
echo "Stop: podman stop $name"
