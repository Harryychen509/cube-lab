# Cube Lab · PRG 查询实验室

用 Cube Core、SQLite 和 144 条可复现的模拟预测记录练习 Cube Query。页面可编辑 JSON、运行查询、查看生成的 SQL 和参数。仓库包含两张表、两个 YAML 模型、五个内置示例和启动脚本。

## Windows 10/11 x64

1. 点击 [下载 ZIP](https://github.com/Harryychen509/cube-lab/archive/refs/heads/main.zip)，选择“全部解压”。建议使用短的可写目录，如 `C:\Lab\cube-lab-main`。
2. 双击 **start.cmd**。首次启动使用 Windows 自带的 curl、PowerShell 和 tar，下载并核验 Node.js 22.24.0 x64，随后用 npm ci 安装锁定的依赖。需要能访问 nodejs.org、registry.npmjs.org、GitHub 及其发布文件下载域名。安装位于项目内，无需管理员权限、Git、Docker 或 Python。
3. 看到 `Cube Query OK` 后浏览器会打开 [实验室](http://127.0.0.1:4107/)。运行时保持首次启动的命令窗口打开，按 Ctrl+C 停止。以后双击同一个文件即可再次使用。

在解压目录的命令提示符执行 `start.cmd --test` 可以只做安装和自检。测试会验证 203502 版本按品牌和地区分组后大于 25000 的六行数据，其中 Orbito East 为 29050。已有实验室运行时会复用该服务。切换项目版本前请先停止旧服务。

## 练习入口

- [prg.yml](model/cubes/prg.yml) 定义数量、记录数、版本、地区、月份和多对一关联。[product.yml](model/cubes/product.yml) 定义品牌、机型。
- [demo.sqlite](demo.sqlite) 已包含模拟数据。可选的 `python3 seed.py` 会重建两张表并覆盖其中的数据，运行前请备份自行修改过的数据。
- [server.js](server.js) 仅在本机 127.0.0.1:4107 提供教学接口，使用 JS 查询规划器和 SQLite 数值转换处理指标筛选。启动自检在 [launch.js](launch.js)。
- 在 macOS 的原始项目中双击“启动实验室.command”。在全新克隆的 macOS 项目中，使用 Node.js 22，先执行 `npm ci`，再执行 `node server.js`，打开上述本地地址。

## 常见问题

- 下载中断时，检查公司网络能否访问上述站点，恢复后重试。若设备策略阻止脚本运行，请联系 IT。
- 端口被占用时，关闭旧的实验室进程后重试。若要重新安装依赖，关闭服务，删除项目内的 `node_modules` 再启动。
- 电脑之间共享代码和模拟数据。浏览器里临时编辑的 JSON 请另行保存。

## Podman 容器运行

Windows 请先按 [Podman Desktop 安装指南](https://podman-desktop.io/docs/installation/windows-install) 配置并启动 Podman machine。在 PowerShell 里执行 `podman info` 确认引擎可用。先停止占用 4107 的本机版，再双击 **start-podman.cmd**。首次构建需要联网下载 Node 镜像和 npm 依赖。后续启动复用已有镜像。启动后可在 Podman Desktop 的 Containers 查看 cube-lab-demo。

在含有 Containerfile 的目录也可以分别运行以下命令。更新代码或模型后，先停止旧容器，再重新构建并运行。

```sh
podman build -f Containerfile -t localhost/cube-lab:demo .
podman run -d --rm --name cube-lab-demo -p 127.0.0.1:4107:4107 localhost/cube-lab:demo
podman logs cube-lab-demo
```

浏览器访问 http://127.0.0.1:4107/ 。容器内运行 Node、Cube 和随镜像打包的 SQLite 模拟库。端口只映射到本机。结束练习后执行 `podman stop cube-lab-demo`，容器随即删除，镜像可继续使用。
