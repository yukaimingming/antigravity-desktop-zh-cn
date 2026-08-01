@echo off
chcp 65001 >nul
title Antigravity 中文汉化 - 停用自动修复
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\disable_autorepair.ps1"
echo.
pause
