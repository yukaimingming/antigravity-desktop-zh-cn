@echo off
chcp 65001 >nul
title Antigravity Desktop Agent Chinese Patch - Install
echo.
echo ============================================================
echo   Antigravity Desktop Agent Chinese (zh-CN) Patch
echo   Install
echo ============================================================
echo.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\install.ps1"
echo.
if %errorlevel%==0 (
    echo Install completed.
) else (
    echo Install FAILED. Please check the messages above.
)
echo.
pause
