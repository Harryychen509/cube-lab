$ErrorActionPreference = "Stop"
$config = Get-Content -Raw -LiteralPath (Join-Path $PSScriptRoot "config.json") | ConvertFrom-Json
$peers = @($config.allowedIPs)
if (!$peers.Count) { throw "Specify colleague IPv4 addresses in allowedIPs first." }
function Test-IPv4([string]$ip) {
    return ($ip -match '^(0|[1-9][0-9]{0,2})(\.(0|[1-9][0-9]{0,2})){3}$' -and ($ip -as [ipaddress]))
}
if (!(Test-IPv4 $config.listenIP) -or $config.listenIP -eq '0.0.0.0') { throw 'Invalid listenIP' }
foreach ($entry in $peers) {
    $parts = $entry.Split('/')
    if ($parts.Count -gt 2 -or !(Test-IPv4 $parts[0])) { throw 'Invalid IPv4 address' }
    if ($parts.Count -eq 2) {
        if ($parts[1] -notmatch '^([1-9]|[12][0-9]|3[0-2])$') { throw 'Invalid CIDR prefix' }
        $number = 0.0
        foreach ($octet in $parts[0].Split('.')) { $number = 256 * $number + [int]$octet }
        if ($number % [math]::Pow(2, (32 - [int]$parts[1])) -ne 0) { throw 'Use the network address for CIDR' }
    }
}
Get-NetIPAddress -IPAddress $config.listenIP -AddressFamily IPv4 -ErrorAction Stop | Out-Null
$name = 'CubeLab-Local-4108'
if (Get-NetFirewallRule -Name $name -ErrorAction SilentlyContinue) {
    Remove-NetFirewallRule -Name $name
}
New-NetFirewallRule -Name $name -DisplayName $name -Direction Inbound -Action Allow -Profile Domain,Private -Protocol TCP -LocalPort 4108 -LocalAddress $config.listenIP -RemoteAddress $peers -Program (Join-Path $PSScriptRoot 'node.exe')
