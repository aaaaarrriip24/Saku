@echo off
cd /d "%~dp0"
start "" /min node server.cjs
start "" /min node server.cjs --lan
timeout /t 2 >nul
start "" http://127.0.0.1:4173
