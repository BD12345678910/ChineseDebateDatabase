@echo off
setlocal
cd /d "%~dp0"
python -c "import sys; sys.exit(sys.version_info < (3,10))" >nul 2>&1
if errorlevel 1 goto offline
python -B "%~dp0tools\serve.py"
if errorlevel 1 pause
exit /b
:offline
start "" "%~dp0docs\index.html"
