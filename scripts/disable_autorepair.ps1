# 删除"自动修复"计划任务
$ErrorActionPreference = "Continue"
$TaskName = "AntigravityZhCN_AutoRepair"
& schtasks /Delete /TN $TaskName /F
if ($LASTEXITCODE -eq 0) {
    Write-Host "已删除自动修复任务：$TaskName" -ForegroundColor Green
} else {
    Write-Host "任务不存在或删除失败：$TaskName" -ForegroundColor Yellow
}
