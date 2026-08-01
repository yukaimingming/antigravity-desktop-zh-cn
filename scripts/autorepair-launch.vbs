' Antigravity zh-CN patch - silent launcher (ASCII only, do NOT add non-ASCII chars here)
' Called by the scheduled task via wscript.exe.
' Key points:
'   1. wscript is a GUI-subsystem process, so it never opens a console window.
'   2. shell.Run's 2nd arg 0 (SW_HIDE) hides the cmd console window,
'      so there is no visible window flash at all.
'   3. Launching powershell directly with SW_HIDE silently fails on PS 5.1,
'      so we must go through cmd /c.
Option Explicit
Dim shell, scriptPath, args
Set shell = CreateObject("WScript.Shell")
scriptPath = Left(WScript.ScriptFullName, Len(WScript.ScriptFullName) - Len(WScript.ScriptName)) & "autorepair.ps1"
' 2nd arg 0 = hidden window; 3rd arg False = do not wait
args = "cmd /c powershell -NoProfile -ExecutionPolicy Bypass -File """ & scriptPath & """"
shell.Run args, 0, False
