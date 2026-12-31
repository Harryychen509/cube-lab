# Sourced by both Podman launchers, in the extracted project directory.
image=localhost/cube-lab:podman
name=cube-lab-demo
url=http://127.0.0.1:4107/
command -v curl >/dev/null || { echo "Install curl first." >&2; exit 1; }
podman info >/dev/null

current_image() {
    [ "$(podman image inspect --format '{{ index .Labels "cube.lab.release" }}' "$image" 2>/dev/null)" = "1.3.0" ]
}

start_lab() {
    if podman container exists "$name"; then
        if ! current_image || [ "$(podman inspect --format '{{.Image}}' "$name")" != "$(podman image inspect --format '{{.ID}}' "$image")" ]; then
            echo "已有同名容器，未修改。请用 podman ps -a 检查。若是旧版 Cube Lab，请先执行 podman stop $name 再升级。" >&2
            exit 1
        fi
        if [ "$(podman inspect --format '{{.State.Running}}' "$name")" != true ]; then
            podman start "$name"
        fi
    else
        podman run --pull=never -d --rm --name "$name" -p 127.0.0.1:4107:4107 "$image"
    fi

    echo "等待 Cube Lab 启动…"
    deadline=$(( $(date +%s) + 60 ))
    while [ "$(date +%s)" -lt "$deadline" ]; do
        if curl --noproxy '*' -fs --max-time 2 "$url" | grep -F 'PRG 查询实验室 · v1.3.0' >/dev/null &&
           curl --noproxy '*' -fsI --max-time 2 "$url" >/dev/null; then
            echo "Cube Lab ready: $url"
            echo "Stop: podman stop $name"
            return 0
        fi
        [ "$(podman inspect --format '{{.State.Running}}' "$name" 2>/dev/null)" = true ] || break
        sleep 1
    done
    echo "4107 服务未就绪，请检查端口映射与容器日志。" >&2
    podman ps -a --filter "name=$name" >&2 || true
    podman logs --tail 15 "$name" >&2 || true
    exit 1
}
