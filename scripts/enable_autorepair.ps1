# =============================================================================
# 注册"自动修复"计划任务（一次性注册，升级后自动重新汉化）
#
# 重要：Windows 计划任务引擎无法正确执行含中文/非 ASCII 路径的命令，
# 因此本脚本先把修复工具链复制到 ASCII 路径
#   %APPDATA%\Antigravity\zh-cn\autorepair\
# 再让计划任务引用该路径，避免中文路径导致任务失败（0x80070002）。
#
# 触发：登录时 + 每 10 分钟（以当前用户身份运行，无需管理员）
# =============================================================================
param(
    [string]$ScriptDir = ""
)

$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

function Write-Step($msg) { Write-Host "[zh-cn] $msg" -ForegroundColor Cyan }
function Write-Ok($msg)   { Write-Host "[zh-cn] $msg" -ForegroundColor Green }
function Write-Fail($msg) { Write-Host "[zh-cn] $msg" -ForegroundColor Red }

if (-not $ScriptDir) { $ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path }
$ScriptDir = [System.IO.Path]::GetFullPath($ScriptDir)
$ProjectRoot = Split-Path -Parent $ScriptDir

# ---------------------------------------------------------------- 1. 部署工具链到 ASCII 路径
$AsciiDir = Join-Path $env:APPDATA "Antigravity\zh-cn\autorepair"
Write-Step "部署修复工具链到 ASCII 路径: $AsciiDir"
New-Item -ItemType Directory -Path $AsciiDir -Force | Out-Null

Copy-Item (Join-Path $ScriptDir "autorepair.ps1")        (Join-Path $AsciiDir "autorepair.ps1") -Force
Copy-Item (Join-Path $ScriptDir "patch.mjs")             (Join-Path $AsciiDir "patch.mjs") -Force
Copy-Item (Join-Path $ScriptDir "autorepair-launch.vbs") (Join-Path $AsciiDir "autorepair-launch.vbs") -Force
Copy-Item (Join-Path $ProjectRoot "resources\ui-zh-cn.js") (Join-Path $AsciiDir "ui-zh-cn.js") -Force

# node_modules（patch.mjs 的依赖）
$srcNodeModules = Join-Path $ScriptDir "node_modules"
if (Test-Path $srcNodeModules) {
    Copy-Item $srcNodeModules (Join-Path $AsciiDir "node_modules") -Recurse -Force
} else {
    Write-Step "项目缺少 node_modules，尝试在 ASCII 目录安装依赖…"
    Push-Location $AsciiDir
    npm install --no-fund --no-audit
    Pop-Location
}
if (-not (Test-Path (Join-Path $AsciiDir "node_modules\@electron\asar"))) {
    Write-Fail "补丁工具依赖缺失，无法部署。请先在 scripts 目录执行 npm install。"
    exit 1
}
Write-Ok "工具链已部署。"

# ---------------------------------------------------------------- 2. 注册计划任务
$TaskName = "AntigravityZhCN_AutoRepair"
$RepairScript = Join-Path $AsciiDir "autorepair.ps1"

# 动作：用 wscript 静默启动 autorepair-launch.vbs（内部以隐藏窗口运行 autorepair.ps1）
# 注意：
#   1. 本机 Task Scheduler 直接启动 powershell -File 会报 0x80070002，需间接启动；
#   2. 不能用 cmd /c 包装 —— cmd 是控制台程序，每次运行会闪黑窗口；
#   3. wscript 是 GUI 子系统进程，配合 VBS 的窗口参数 0，完全不会弹任何窗口。
$vbsPath = Join-Path $AsciiDir "autorepair-launch.vbs"
$action = New-ScheduledTaskAction -Execute "wscript.exe" -Argument "`"$vbsPath`""

# 触发：登录时 + 每 3 分钟重复（检测足够频繁，升级后能较快自动恢复中文）
# 注意：LogonTrigger 需显式 -User，否则非管理员注册会被拒绝
$triggerLogon = New-ScheduledTaskTrigger -AtLogOn -User "$env:USERNAME"
$triggerRepeat = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) -RepetitionInterval (New-TimeSpan -Minutes 3)

# 设置：错过触发后尽快补跑
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -ExecutionTimeLimit (New-TimeSpan -Minutes 10) -MultipleInstances IgnoreNew

try {
    Register-ScheduledTask -TaskName $TaskName -Action $action -Trigger $triggerLogon, $triggerRepeat -Settings $settings `
        -User "$env:USERNAME" `
        -Description "Antigravity Desktop Agent 中文汉化自动修复：应用升级后自动重新打补丁（登录时 + 每 10 分钟检测）" -Force | Out-Null
}
catch {
    Write-Fail "任务注册失败：$($_.Exception.Message)"
    exit 1
}

$task = Get-ScheduledTask -TaskName $TaskName
if ($task) {
    Write-Ok ""
    Write-Ok "=========================================================="
    Write-Ok "  ✅ 自动修复任务已注册：$TaskName"
    Write-Ok "=========================================================="
    Write-Ok "  触发方式：登录时 + 每 10 分钟自动检测"
    Write-Ok "  效果：Antigravity 升级后会自动重新打汉化补丁，无需手动操作。"
    Write-Ok "  工具链路径：$AsciiDir"
    Write-Ok "  如需取消，运行 disable-autorepair.bat。"
    # 立即运行一次确认可用
    Start-ScheduledTask -TaskName $TaskName
    Write-Ok "  已立即触发一次检测（结果见 %APPDATA%\\Antigravity\\zh-cn\\autorepair.log）。"
} else {
    Write-Fail "任务注册后未找到，请检查。"
    exit 1
}
