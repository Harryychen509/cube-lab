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
    CONTAINERS_REGISTRIES_CONF="$PWD/registries.conf" podman build \
        --build-arg NODE_REPOSITORY=cube-lab.invalid/node \
        -t "$image" -f Containerfile .
fi
podman run -d --rm --name "$name" -p 127.0.0.1:4107:4107 "$image"
echo "Cube Lab: http://127.0.0.1:4107/"
echo "Stop: podman stop $name"
