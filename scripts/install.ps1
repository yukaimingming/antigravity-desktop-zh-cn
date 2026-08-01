# =============================================================================
# Antigravity Desktop Agent 中文汉化补丁 - 安装脚本
# 用法:  powershell -ExecutionPolicy Bypass -File scripts\install.ps1
# 可选参数: -ResourcesDir <antigravity 安装目录下的 resources 路径>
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
$ProjectRoot = Split-Path -Parent $ScriptDir

# ---------------------------------------------------------------- 定位安装目录
if (-not $ResourcesDir) {
    $candidates = @(
        (Join-Path $env:LOCALAPPDATA "Programs\antigravity\resources"),
        (Join-Path $env:ProgramFiles "antigravity\resources"),
        (Join-Path ${env:ProgramFiles(x86)} "antigravity\resources")
    )
    $ResourcesDir = $candidates | Where-Object { Test-Path (Join-Path $_ "app.asar") } | Select-Object -First 1
}
if (-not $ResourcesDir -or -not (Test-Path (Join-Path $ResourcesDir "app.asar"))) {
    Write-Fail "未找到 Antigravity Desktop Agent 安装目录（app.asar 不存在）。"
    Write-Fail "请确认已安装 Antigravity Desktop Agent，或使用 -ResourcesDir 指定 resources 目录。"
    exit 1
}
$ResourcesDir = [System.IO.Path]::GetFullPath($ResourcesDir)
$AsarPath = Join-Path $ResourcesDir "app.asar"
Write-Step "Antigravity resources 目录: $ResourcesDir"

# ---------------------------------------------------------------- 检查运行状态
$running = @()
foreach ($p in @("Antigravity", "language_server", "webm_encoder")) {
    Get-Process -Name $p -ErrorAction SilentlyContinue | ForEach-Object { $running += "$p (PID $($_.Id))" }
}
if ($running.Count -gt 0) {
    Write-Warn "检测到以下进程正在运行，需要先关闭才能打补丁："
    $running | ForEach-Object { Write-Warn "  - $_" }
    $choice = Read-Host "是否立即关闭它们？(Y/N)"
    if ($choice -notmatch "^[Yy]") {
        Write-Fail "已取消。请先手动关闭 Antigravity 后重试。"
        exit 1
    }
    Get-Process -Name "Antigravity","language_server","webm_encoder" -ErrorAction SilentlyContinue | Stop-Process -Force
    Start-Sleep -Seconds 2
    Write-Ok "已关闭相关进程。"
}

# ---------------------------------------------------------------- 检查 Node.js
$node = Get-Command node -ErrorAction SilentlyContinue
if (-not $node) {
    Write-Fail "未找到 Node.js。请先安装 Node.js 18+（https://nodejs.org）。"
    exit 1
}
Write-Step "Node.js: $($node.Source)"

# ---------------------------------------------------------------- 检查补丁工具依赖
if (-not (Test-Path (Join-Path $ScriptDir "node_modules\@electron\asar"))) {
    Write-Step "未找到补丁工具依赖 @electron/asar，正在自动安装（npm install）…"
    Push-Location $ScriptDir
    npm install --no-fund --no-audit
    $npmExit = $LASTEXITCODE
    Pop-Location
    if ($npmExit -ne 0 -or -not (Test-Path (Join-Path $ScriptDir "node_modules\@electron\asar"))) {
        Write-Fail "依赖安装失败。请手动在 scripts 目录执行: npm install"
        exit 1
    }
    Write-Ok "依赖安装完成。"
}

# ---------------------------------------------------------------- 执行补丁
Write-Step "开始应用汉化补丁（修改 app.asar）…"
node (Join-Path $ScriptDir "patch.mjs") apply $ResourcesDir $AsarPath
if ($LASTEXITCODE -ne 0) { Write-Fail "补丁应用失败。"; exit 1 }

# ---------------------------------------------------------------- 部署翻译层
$zhcnDir = Join-Path $env:APPDATA "Antigravity\zh-cn"
$zhcnFile = Join-Path $zhcnDir "ui-zh-cn.js"
New-Item -ItemType Directory -Path $zhcnDir -Force | Out-Null
Copy-Item (Join-Path $ProjectRoot "resources\ui-zh-cn.js") $zhcnFile -Force
Write-Ok "翻译层已部署: $zhcnFile"

# ---------------------------------------------------------------- 校验
Write-Step "校验补丁状态…"
node (Join-Path $ScriptDir "patch.mjs") verify $ResourcesDir $AsarPath
if ($LASTEXITCODE -ne 0) { Write-Fail "校验失败！可运行 uninstall.bat 还原。"; exit 1 }

Write-Ok ""
Write-Ok "=========================================================="
Write-Ok "  ✅ Antigravity Desktop Agent 汉化补丁安装完成！"
Write-Ok "=========================================================="
Write-Ok "  现在可以重新启动 Antigravity。"
Write-Ok "  建议再运行 enable-autorepair.bat，升级后自动保持中文（一次性注册）。"
Write-Warn "  注意：应用自动更新后补丁会失效，未启用自动修复时需重新运行 install.bat。"
