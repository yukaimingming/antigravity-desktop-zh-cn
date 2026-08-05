# =============================================================================
# Antigravity Desktop Agent 中文汉化 - 自动修复脚本
# 由 Windows 计划任务调用（登录时 + 每 10 分钟）：
#   应用升级后 app.asar 会被更新器整体替换导致汉化失效，
#   本脚本自动检测并重新打补丁，实现"一次注册、升级不掉"。
# =============================================================================
param(
    [string]$ResourcesDir = ""
)

$ErrorActionPreference = "SilentlyContinue"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$LogDir = Join-Path $env:APPDATA "Antigravity\zh-cn"
$LogFile = Join-Path $LogDir "autorepair.log"
try { New-Item -ItemType Directory -Path $LogDir -Force | Out-Null } catch {}

function Log($msg) {
    $line = "[{0}] {1}" -f (Get-Date -Format "yyyy-MM-dd HH:mm:ss"), $msg
    Write-Host $line
    try { Add-Content -Path $LogFile -Value $line -Encoding UTF8 } catch {}
}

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
    Log "未找到 Antigravity 安装（app.asar 不存在），跳过。"
    exit 0
}
$ResourcesDir = [System.IO.Path]::GetFullPath($ResourcesDir)
$AsarPath = Join-Path $ResourcesDir "app.asar"

# ---------------------------------------------------------------- 快速预检（无需启动 node）
# app.asar 内容未压缩，汉化标记以明文存储，直接字节搜索即可判断是否已汉化。
# 命中则本轮直接退出（近零开销，避免每次检测都启动 node）。
try {
    $marker = "// ===== [zh-cn]"
    $bytes = [System.IO.File]::ReadAllBytes($AsarPath)
    $text = [System.Text.Encoding]::UTF8.GetString($bytes)
    if ($text.Contains($marker)) { exit 0 }
} catch { }

# ---------------------------------------------------------------- 检查依赖
$node = Get-Command node -ErrorAction SilentlyContinue
if (-not $node) { Log "未找到 Node.js，跳过（需要 Node.js 18+ 才能打补丁）。"; exit 0 }
if (-not (Test-Path (Join-Path $ScriptDir "node_modules\@electron\asar"))) {
    Log "补丁工具依赖缺失，自动安装 @electron/asar …"
    Push-Location $ScriptDir
    npm install --no-fund --no-audit | Out-Null
    $npmExit = $LASTEXITCODE
    Pop-Location
    if ($npmExit -ne 0 -or -not (Test-Path (Join-Path $ScriptDir "node_modules\@electron\asar"))) {
        Log "依赖安装失败，跳过本轮。"
        exit 0
    }
}

# ---------------------------------------------------------------- 权威校验（快速预检未命中时）
node (Join-Path $ScriptDir "patch.mjs") verify $ResourcesDir $AsarPath | Out-Null
if ($LASTEXITCODE -eq 0) {
    # 已汉化，无需处理
    exit 0
}

Log "检测到 app.asar 未汉化（可能已升级），开始重新打补丁…"

# ---------------------------------------------------------------- 应用补丁
node (Join-Path $ScriptDir "patch.mjs") apply $ResourcesDir $AsarPath
if ($LASTEXITCODE -ne 0) {
    # 失败时二次确认（可能只是写入后瞬时锁导致的误报）
    node (Join-Path $ScriptDir "patch.mjs") verify $ResourcesDir $AsarPath | Out-Null
    if ($LASTEXITCODE -eq 0) {
        Log "补丁实际已生效（首次校验瞬时失败，复核通过）。"
    } else {
        Log "自动补丁失败。可能原因：新版 Antigravity 代码结构变化导致锚点不匹配。"
        Log "请更新本项目（antigravity-desktop-zh-cn）后重新运行 install.bat。"
        exit 0
    }
}

# 部署翻译层（升级不影响用户目录，但确保存在）
# 词典来源：优先使用脚本同目录的 ui-zh-cn.js（ASCII 工具链副本），否则用已部署的词典
$zhcnDir = Join-Path $env:APPDATA "Antigravity\zh-cn"
$zhcnFile = Join-Path $zhcnDir "ui-zh-cn.js"
$repoZhcn = Join-Path $ScriptDir "ui-zh-cn.js"
if (-not (Test-Path $repoZhcn)) {
    $repoZhcn = Join-Path (Split-Path -Parent $ScriptDir) "resources\ui-zh-cn.js"
}
if (Test-Path $repoZhcn) {
    New-Item -ItemType Directory -Path $zhcnDir -Force | Out-Null
    Copy-Item $repoZhcn $zhcnFile -Force
}

Log "✅ 自动补丁完成。"

# 若 Antigravity 正在运行：磁盘补丁已生效，但当前实例的主进程内存仍是旧代码，
# 必须重启才生效 —— 弹出不抢焦点的托盘气球通知提示用户
$appRunning = Get-Process -Name "Antigravity" -ErrorAction SilentlyContinue
if ($appRunning) {
    Log "提示：Antigravity 正在运行，重启应用后界面即为中文。"
    try {
        Add-Type -AssemblyName System.Windows.Forms | Out-Null
        $tip = New-Object System.Windows.Forms.NotifyIcon
        $tip.Icon = [System.Drawing.SystemIcons]::Information
        $tip.Visible = $true
        $tip.BalloonTipTitle = "Antigravity 汉化已自动恢复"
        $tip.BalloonTipText = "检测到 Antigravity 已升级，汉化补丁已自动应用。请重启 Antigravity 即可恢复中文界面。"
        $tip.ShowBalloonTip(12000)
        Start-Sleep -Seconds 12
        $tip.Dispose()
    } catch { }
}
