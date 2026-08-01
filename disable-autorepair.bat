@echo off
chcp 65001 >nul
title Antigravity Desktop Agent Chinese Patch - Disable Auto-Repair
echo.
echo ============================================================
echo   Antigravity Desktop Agent Chinese (zh-CN) Patch
echo   Disable Auto-Repair
echo ============================================================
echo.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\disable_autorepair.ps1"
echo.
pause
