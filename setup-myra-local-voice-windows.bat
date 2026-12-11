@echo off
setlocal
cd /d "%~dp0"
where py >nul 2>nul
if errorlevel 1 (
  echo Python 3 was not found. Install Python 3.10 or newer from python.org and enable Add Python to PATH.
  pause
  exit /b 1
)
if not exist ".venv-myra-voice\Scripts\python.exe" (
  py -3 -m venv .venv-myra-voice
  if errorlevel 1 goto failed
)
".venv-myra-voice\Scripts\python.exe" -m pip install --upgrade pip
if errorlevel 1 goto failed
".venv-myra-voice\Scripts\python.exe" -m pip install -r requirements-myra-local-voice.txt
if errorlevel 1 goto failed
echo.
echo MYRA Local Bengali Voice Engine is installed.
echo Start MINHAJ AI desktop app. It will start the local engine automatically.
echo The Bengali model downloads on first use; later speech generation is local.
pause
exit /b 0
:failed
echo.
echo Installation failed. Check Python, internet connection, and available disk space.
pause
exit /b 1
