@echo off
chcp 65001 >nul
title Antigravity Desktop Agent 中文汉化补丁 - 还原
echo.
echo  ============================================================
echo     Antigravity Desktop Agent 中文汉化补丁 - 还原
echo  ============================================================
echo.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\uninstall.ps1"
echo.
if %errorlevel%==0 (
    echo  还原完成。
) else (
    echo  还原失败，请查看上方错误信息。
)
echo.
pause
