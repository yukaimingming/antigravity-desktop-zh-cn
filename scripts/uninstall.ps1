# =============================================================================
# Antigravity Desktop Agent 中文汉化补丁 - 还原脚本
# =============================================================================
param(
    [string]$ResourcesDir = ""
)

$ErrorActionPreference = "Stop"
$ProgressPreference = "SilentlyContinue"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

function Write-Step($msg)  { Write-Host "[zh-cn] $msg" -ForegroundColor Cyan }
function Write-Ok($msg)    { Write-Host "[zh-cn] $msg" -ForegroundColor Green }
function Write-Fail($msg)  { Write-Host "[zh-cn] $msg" -ForegroundColor Red }
function Write-Warn($msg)  { Write-Host "[zh-cn] $msg" -ForegroundColor Yellow }

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path

if (-not $ResourcesDir) {
    $candidates = @(
        (Join-Path $env:LOCALAPPDATA "Programs\antigravity\resources"),
        (Join-Path $env:ProgramFiles "antigravity\resources"),
        (Join-Path ${env:ProgramFiles(x86)} "antigravity\resources")
    )
    $ResourcesDir = $candidates | Where-Object { Test-Path (Join-Path $_ "app.asar") } | Select-Object -First 1
}
if (-not $ResourcesDir -or -not (Test-Path (Join-Path $ResourcesDir "app.asar"))) {
    Write-Fail "未找到 Antigravity resources 目录。"
    exit 1
}
$ResourcesDir = [System.IO.Path]::GetFullPath($ResourcesDir)
$AsarPath = Join-Path $ResourcesDir "app.asar"
$BackupPath = Join-Path $ResourcesDir "app.asar.zhcn-backup"

# 关闭进程
foreach ($p in @("Antigravity", "language_server", "webm_encoder")) {
    Get-Process -Name $p -ErrorAction SilentlyContinue | Stop-Process -Force
}
Start-Sleep -Seconds 1

if (-not (Test-Path $BackupPath)) {
    Write-Fail "未找到备份文件 $BackupPath 。若 app.asar 已被修改且无法还原，"
    Write-Fail "可重新运行 Antigravity 安装程序或等待应用自动更新来恢复原始文件。"
    exit 1
}

$node = Get-Command node -ErrorAction SilentlyContinue
if (-not $node) { Write-Fail "未找到 Node.js。"; exit 1 }

# 补丁工具依赖（首次使用自动安装）
if (-not (Test-Path (Join-Path $ScriptDir "node_modules\@electron\asar"))) {
    Write-Step "正在安装补丁工具依赖 @electron/asar …"
    Push-Location $ScriptDir
    npm install --no-fund --no-audit
    $npmExit = $LASTEXITCODE
    Pop-Location
    if ($npmExit -ne 0 -or -not (Test-Path (Join-Path $ScriptDir "node_modules\@electron\asar"))) {
        Write-Fail "依赖安装失败。请手动在 scripts 目录执行: npm install"
        exit 1
    }
}

Write-Step "从备份还原 app.asar …"
node (Join-Path $ScriptDir "patch.mjs") restore $ResourcesDir $AsarPath
if ($LASTEXITCODE -ne 0) { Write-Fail "还原失败。"; exit 1 }

# 删除翻译层
$zhcnDir = Join-Path $env:APPDATA "Antigravity\zh-cn"
if (Test-Path $zhcnDir) {
    Remove-Item $zhcnDir -Recurse -Force
    Write-Ok "已删除翻译层目录: $zhcnDir"
}

Write-Ok "=========================================================="
Write-Ok "  ✅ 已还原为原始英文版本，可以正常启动 Antigravity。"
Write-Ok "=========================================================="
