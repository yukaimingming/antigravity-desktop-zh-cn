@echo off
chcp 65001 >nul
title Antigravity Desktop Agent Chinese Patch - Enable Auto-Repair
echo.
echo ============================================================
echo   Antigravity Desktop Agent Chinese (zh-CN) Patch
echo   Enable Auto-Repair (survive app upgrades)
echo ============================================================
echo.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\enable_autorepair.ps1"
echo.
pause
