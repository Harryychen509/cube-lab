# Cube Lab v1.3.0 · PRG 查询实验室

**内网访问地址**　[http://10.119.167.238:4108/](http://10.119.167.238:4108/)

已获准访问的内网设备可以直接打开网页，无需安装。若工作电脑的 IP 发生变化，请以启动窗口显示的地址为准。

用 Cube Core、SQLite 和 144 条可复现的模拟预测记录练习 Cube Query。页面可编辑 JSON、运行查询、查看生成的 SQL 和参数。仓库包含两张表、两个 YAML 模型、五个内置示例、第六步「自由查询」和启动脚本。

## v1.3.0 · AI 生成并运行

在 Windows 内网入口输入问题，点击「生成并运行」。单次查询、占比及版本对比通过校验后自动执行。可查看结果、JSON 和 SQL，手动编辑后再运行。离线示例仍由用户点击运行。

入口包已包含系统 CA、TLS 检查、单次模型测试和响应解析补丁。已有 v1.2.1 后端可继续使用。关闭旧入口，将新版入口 ZIP 完整解压到原目录，保留 config.json 和已有的 company-ca.pem，双击 start.cmd。详见 [配置及诊断](lan/README.md)。

## 一条命令启动 Podman

升级前若旧版容器正在运行，先执行 `podman stop cube-lab-demo`。完整解压新版 Linux 离线 ZIP，保留所有文件。首次和后续启动都在解压目录执行 `sh run-offline.sh`。需要 Podman、curl 和 sha256sum。首次自动校验、导入镜像，以后复用对应版本。脚本等待 4107 首页 GET 和 HEAD 检查通过后显示 Cube Lab ready。重复运行不会再建同名容器。遇到其他版本或同名冲突会提示检查，不自动删除。

启动后可用 `curl -I http://127.0.0.1:4107/` 验证 HTTP 200。使用内网入口时，另行启动 Windows 入口 start.cmd，它会等待本机后端约一分钟。v1.2.0 用户只修复 4107 时更新后端即可。需要入口自动等待时一并更新 4108 包并保留 config.json。

## 从 v1.1.0 升级与功能介绍

- **数据库浏览** 在新标签页查看预测明细、产品目录、字段说明和汇总图表。刷新时直接读取随包模拟库。
- **SQL 阅读** 默认按子句排版，支持查看原始 SQL 和绑定参数。保留五个示例与自由查询，移除练习提示和参考答案。
- **多步分析** 在 4108 页面选择品牌排名、品牌占比或版本对比，预览后运行。生成新问题需配置模型。离线示例不依赖模型。

**升级必须同步更新后端和入口**。先关闭旧入口，备份本机 `config.json`。停止 4107 服务（Windows 按 Ctrl+C 或执行 `podman stop cube-lab-demo`）。将对应后端解压到新目录并按下表启动。Podman 升级时先执行新版 `sh run-offline.sh` 导入新镜像。再解压新版内网入口到独立目录，复制原配置并运行 `start.cmd`。检查防火墙规则是否匹配新路径。仅替换 HTML 会缺少新接口。

## 直接下载运行

[公开发行版](https://github.com/Harryychen509/cube-lab/releases/latest) 提供两个独立的离线包，任选一个。无需登录 GitHub 或安装 Node.js。请从下表下载，仓库顶部 **Code → Download ZIP** 提供的是开发用源码。

| 电脑环境 | 下载 | 解压后启动 |
| --- | --- | --- |
| Windows 10/11 x64 | [Windows 离线版](https://github.com/Harryychen509/cube-lab/releases/latest/download/cube-lab-windows-x64.zip) | 建议全部解压到 `C:\Lab`，双击 `start-offline.cmd`，保持窗口打开。无需 WSL 或 Podman。 |
| Linux x86_64 或 WSL2 Debian，已安装 Podman | [Podman 离线版](https://github.com/Harryychen509/cube-lab/releases/latest/download/cube-lab-linux-amd64.zip) | 只解压外层 ZIP，进入含有 `run-offline.sh` 的目录后运行 `sh run-offline.sh`。 |

**首次验证**　打开 [本地实验室](http://127.0.0.1:4107/)，点击“版本”并运行查询。确认页面显示查询结果和生成的 SQL。若页面打不开，请确认端口 4107 空闲，并查看启动窗口的提示。

**停止和重启**　Windows 版在命令窗口按 Ctrl+C 停止，下次双击启动。Podman 版执行 `podman stop cube-lab-demo` 停止。离线版再次启动仍在解压目录执行下方命令。

```sh
sh run-offline.sh
```

**校验下载**　可用 [SHA256SUMS.txt](https://github.com/Harryychen509/cube-lab/releases/latest/download/SHA256SUMS.txt) 核对压缩包。Windows PowerShell 执行 `Get-FileHash .\cube-lab-windows-x64.zip`，Linux 执行 `sha256sum cube-lab-linux-amd64.zip`。

## 在公司内网共享 · Windows x64 入口

[下载完整内网入口 ZIP](https://github.com/Harryychen509/cube-lab/releases/latest/download/cube-lab-lan-windows-x64.zip) · [详细配置与模型接入](lan/README.md)

只需在提供服务的工作电脑上部署。先启动上面的任一 4107 练习服务，再把内网入口 ZIP 解压到独立目录。双击入口目录的 `start.cmd`，按提示选择办公网卡，生成本机 `config.json`。已有配置时直接读取。只有来源在允许列表中的设备能通过主机 IP 和端口 4108 访问。防火墙还需允许访问，按详细说明配置。

在部署电脑打开 4108 页面，点击「AI 模型配置」可保存模型地址和模型 ID，立即生效。入口支持单个 IPv4 和 CIDR 网段。默认允许所选网卡的本地网段，跨办公区或 VPN 请按实际授权范围补充。入口 ZIP 的 SHA-256 见对应发行版的 SHA256SUMS.txt。

## 从源码运行 · Windows 10/11 x64

1. 点击 [下载 ZIP](https://github.com/Harryychen509/cube-lab/archive/refs/heads/main.zip)，选择“全部解压”。建议使用短的可写目录，如 `C:\Lab\cube-lab-main`。
2. 双击 **start.cmd**。首次启动使用 Windows 自带的 curl、PowerShell 和 tar，下载并核验 Node.js 22.24.0 x64，随后用 npm ci 安装锁定的依赖。需要能访问 nodejs.org、registry.npmjs.org、GitHub 及其发布文件下载域名。安装位于项目内，无需管理员权限、Git、Docker 或 Python。
3. 看到 `Cube Query OK` 后浏览器会打开 [实验室](http://127.0.0.1:4107/)。运行时保持首次启动的命令窗口打开，按 Ctrl+C 停止。以后双击同一个文件即可再次使用。

在解压目录的命令提示符执行 `start.cmd --test` 可以只做安装和自检。自检会验证按品牌和地区分组的查询。已有实验室运行时会复用该服务。切换项目版本前请先停止旧服务。

## 练习入口

- [prg.yml](model/cubes/prg.yml) 定义数量、记录数、版本、地区、月份和多对一关联。[product.yml](model/cubes/product.yml) 定义品牌、机型。
- [demo.sqlite](demo.sqlite) 已包含模拟数据。可选的 `python3 seed.py` 会重建两张表并覆盖其中的数据，运行前请备份自行修改过的数据。
- [server.js](server.js) 仅在本机 127.0.0.1:4107 提供教学接口，使用 JS 查询规划器和 SQLite 数值转换处理指标筛选。启动自检在 [launch.js](launch.js)。
- 在 macOS 源码目录中，使用 Node.js 22，先执行 `npm ci`，再执行 `node server.js`，打开上述本地地址。

## 常见问题

- 下载中断时，检查公司网络能否访问上述站点，恢复后重试。若设备策略阻止脚本运行，请联系 IT。
- 端口被占用时，关闭旧的实验室进程后重试。若要重新安装依赖，关闭服务，删除项目内的 `node_modules` 再启动。
- 电脑之间共享代码和模拟数据。浏览器里临时编辑的 JSON 请另行保存。

## Debian 或 WSL Debian 中的本地 Podman

在 Debian 终端进入解压后的项目目录。首次运行先安装 Podman，已安装时可跳过前两行。

```sh
sudo apt update
sudo apt install -y podman
sh start-podman.sh
```

打开 http://127.0.0.1:4107/ 。执行 `podman logs cube-lab-demo` 查看日志，执行 `podman stop cube-lab-demo` 停止。运行前请释放 4107 端口。

首次构建通过 CONTAINERS_REGISTRIES_CONF 加载项目内的 [registries.conf](registries.conf)，将逻辑名称 cube-lab.invalid/node 映射到 Amazon ECR Public。此名称只在构建中使用。若要改用 DaoCloud，将 location 改为 `"docker.m.daocloud.io/library/node"`。换源或更新代码后，先停止旧容器，再执行 `sh start-podman.sh --build`。npm 依赖和 GitHub 发布文件仍需单独联网下载。

## Windows Podman Machine

Windows 安装 [Podman CLI](https://podman.io/getting-started/installation) 后打开 PowerShell。使用 WSL 2 时需先在 Windows 启用它。执行 `podman machine list`，没有机器时执行 `podman machine init`，机器已停止时执行 `podman machine start`。用 `podman info` 验证连接。

关闭占用 4107 的本机版后，双击 **start-podman.cmd**。浏览器会打开 http://127.0.0.1:4107/ 。执行 `podman stop cube-lab-demo` 停止服务，容器自动删除，镜像留在本机供下次启动使用。

<a id="podman-registry"></a>
### 使用自己的 Podman 镜像源

**已下载 Linux x86_64 离线包**　直接执行 `sh run-offline.sh`。本机已有其他镜像源也无需更改。它用 `podman load` 导入本地镜像并以 `--pull=never` 启动。需要 AI 与多步查询功能时，请搭配上面的 4108 部署步骤。

**从源码构建**　先停止占用 4107 或同名的旧容器。以下方式任选一种。升级时使用 `--build` 避免复用旧镜像。

- Debian / WSL 已为 Docker Hub 配置 Podman 镜像加速时，使用 `NODE_REPOSITORY=docker.io/library/node sh start-podman.sh --build`，沿用 Podman 现有配置。Docker 的 daemon.json 不会传递给 Podman。
- 已有单独的 Podman 配置文件时，执行 `CONTAINERS_REGISTRIES_CONF=/实际路径/registries.conf sh start-podman.sh --build`，文件需配置 docker.io 的镜像规则。
- 有专用仓库时，用实际 Node 仓库路径替换下例中的示例值。Windows PowerShell 从源码目录执行第二段。

```sh
NODE_REPOSITORY=registry.example.com/library/node sh start-podman.sh --build
```

```powershell
$env:NODE_REPOSITORY = "registry.example.com/library/node"
.\start-podman.cmd --build
```

仓库路径不含协议、标签或摘要，可带端口。需要认证时先用 `podman login` 登录对应仓库。Containerfile 固定 Node 22.24.0 的多架构索引摘要，镜像源必须保留该摘要。缺少索引或 npm 无法联网时，优先选适配架构的离线包。默认使用 Amazon ECR Public。脚本不会改写系统镜像源。
