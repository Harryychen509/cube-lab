# Windows x64 内网入口

仅部署服务的电脑需要安装。先启动 Windows 离线版或 WSL2 中的 Podman 版，确认本机 http://127.0.0.1:4107/ 能运行查询。保持这个服务运行。

1. 将内网入口 ZIP 解压到独立目录，双击这个目录的 start.cmd。使用源码时需要 Node.js 22，可将官方 Windows node.exe 放到此目录。
2. 第一次运行时，对照 ipconfig 选择办公 WLAN 或以太网的编号，确认屏幕列出的网段是允许共享的范围。程序会在本地生成 config.json。已有同名文件时直接使用。升级时请将旧的 config.json 复制到新目录再启动。
3. 先在本机用输出的网址测试。若需放行入站访问，在获准的管理员 PowerShell 中进入此目录运行 .\firewall.ps1。规则仅适用于域或专用网络、指定来源、当前主机 IP 和此目录的 node.exe。移除规则可运行 Remove-NetFirewallRule -Name CubeLab-Local-4108。
4. 在内网浏览器中打开程序显示的网址，格式为 `http://部署电脑的内网IPv4:4108/`。点击“版本”，确认能看到两行结果。Ctrl+C 停止入口。

## 配置

手动配置时将 config.example.json 复制为 config.json。listenIP 填本机网卡的 IPv4，allowedIPs 填允许的来源，例如 ["192.0.2.0/24", "198.51.100.8"]（文档示例地址）。空数组只允许本机。多个办公区或 VPN 需要逐个添加经确认的网段。换网卡或地址变化后修改本地配置，重启入口，并重新应用防火墙规则。

此入口使用 HTTP 和 IP 白名单，无个人登录。请只在可信网络上使用模拟数据。允许访问的用户均可调用已启用的模型。AI 可选，baseURL 填 OpenAI 兼容地址（含 /v1 或完整 /chat/completions），model 填模型 ID。优先用进程环境变量 LAB_API_KEY 传递密钥，配置文件的 apiKey 可留空。带密钥时用 HTTPS。模型接收问题和模拟表结构，返回的查询由用户检查后执行。

仅分享 GitHub 上的原始下载链接。生成的 config.json 包含本机配置，请留在本机。
