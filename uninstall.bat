@echo off
chcp 65001 >nul
title Antigravity Desktop Agent Chinese Patch - Restore
echo.
echo ============================================================
echo   Antigravity Desktop Agent Chinese (zh-CN) Patch
echo   Restore / Uninstall
echo ============================================================
echo.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\uninstall.ps1"
echo.
if %errorlevel%==0 (
    echo Restore completed.
) else (
    echo Restore FAILED. Please check the messages above.
)
echo.
pause
