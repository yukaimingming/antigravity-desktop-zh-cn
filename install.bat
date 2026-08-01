@echo off
chcp 65001 >nul
title Antigravity Desktop Agent 中文汉化补丁 - 安装
echo.
echo  ============================================================
echo     Antigravity Desktop Agent 中文汉化补丁 - 安装
echo  ============================================================
echo.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\install.ps1"
echo.
if %errorlevel%==0 (
    echo  安装完成。
) else (
    echo  安装失败，请查看上方错误信息。
)
echo.
pause
