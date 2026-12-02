# WorkBuddy 桥一键重连：清过期 token 缓存，强制桥重新读取 WorkBuddy 桌面端登录态
# 用途：WorkBuddy 桌面端重新登录后，桥若报 502 / 模型目录为空，跑这个即可恢复。
# 只做本地操作 + 一次模型目录读取，不调用模型、不消耗积分。

$ErrorActionPreference = 'Stop'

$stateDir   = Join-Path $env:USERPROFILE '.workbuddy-connect'
$bridgeJson = Join-Path $stateDir 'bridge.json'
$port       = 10108

if (-not (Test-Path -LiteralPath $bridgeJson)) {
    Write-Host "未找到桥状态文件：$bridgeJson" -ForegroundColor Red
    Write-Host "请先启动过一次桥（双击 start-bridge.cmd），再运行本脚本。" -ForegroundColor Yellow
    exit 1
}

$state = Get-Content -LiteralPath $bridgeJson -Raw | ConvertFrom-Json
if ($state.port) { $port = [int]$state.port }
$token = [string]$state.token

# 1) 确认桥在监听；不在则后台启动
function Test-Port([int]$p) {
    try {
        $c = New-Object Net.Sockets.TcpClient
        $c.Connect('127.0.0.1', $p)
        $c.Close()
        return $true
    } catch { return $false }
}

if (-not (Test-Port $port)) {
    Write-Host "端口 $port 未监听，先启动桥..." -ForegroundColor Yellow
    $startCmd = Join-Path $PSScriptRoot 'start-bridge.cmd'
    if (Test-Path -LiteralPath $startCmd) {
        Start-Process -FilePath 'cmd.exe' -ArgumentList '/c', "`"$startCmd`"" -WindowStyle Hidden
    }
    $deadline = (Get-Date).AddSeconds(30)
    while (-not (Test-Port $port) -and (Get-Date) -lt $deadline) { Start-Sleep -Milliseconds 500 }
    if (-not (Test-Port $port)) {
        Write-Host "桥仍未起来，请手动双击 start-bridge.cmd 后重试。" -ForegroundColor Red
        exit 1
    }
    Write-Host "桥已启动。" -ForegroundColor Green
}

# 2) 备份并移除过期 token 缓存（cn / global）
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
foreach ($region in 'cn', 'global') {
    $cache = Join-Path $stateDir "workbuddy-$region-auth.json"
    if (Test-Path -LiteralPath $cache) {
        $bak = "$cache.stale-$stamp"
        Move-Item -LiteralPath $cache -Destination $bak -Force
        Write-Host "已备份旧缓存 -> $(Split-Path $bak -Leaf)" -ForegroundColor Cyan
    }
}

# 3) 触发桥重新解密桌面端登录态（读取模型目录）
$headers = @{ Authorization = "Bearer $token" }
try {
    $resp = Invoke-RestMethod -Uri "http://127.0.0.1:$port/cn/v1/models" -Headers $headers -TimeoutSec 20
    $ids = @($resp.data | ForEach-Object { $_.id })
    if ($ids.Count -gt 0) {
        Write-Host ""
        Write-Host "重连成功，可用模型 $($ids.Count) 个：" -ForegroundColor Green
        Write-Host ($ids -join '  ')
    } else {
        Write-Host "模型目录为空。请打开 WorkBuddy 桌面端确认已登录，再重跑本脚本。" -ForegroundColor Yellow
        exit 1
    }
} catch {
    Write-Host "重连失败：$($_.Exception.Message)" -ForegroundColor Red
    Write-Host "若持续失败，请在 WorkBuddy 桌面端重新登录后再运行本脚本。" -ForegroundColor Yellow
    exit 1
}
