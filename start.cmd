@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
 for /d %%d in ("..\*") do if exist "%%d\SenSUlu\.tools\node-v24.11.1-win-x64\node.exe" "%%d\SenSUlu\.tools\node-v24.11.1-win-x64\node.exe" server.mjs
) else (
 node server.mjs
)
pause
