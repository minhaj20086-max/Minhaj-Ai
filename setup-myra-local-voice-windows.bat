@echo off
setlocal
cd /d "%~dp0"
where py >nul 2>nul
if errorlevel 1 (
  echo Python 3 was not found. Install Python 3.10 or 3.11 and enable Add Python to PATH.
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
echo Checking Hugging Face login and XTTS model access...
where hf >nul 2>nul
if errorlevel 1 (
  echo Installing Hugging Face download tool...
  ".venv-myra-voice\Scripts\python.exe" -m pip install -U huggingface_hub
)
".venv-myra-voice\Scripts\hf.exe" auth whoami >nul 2>nul
if errorlevel 1 (
  echo.
  echo FIRST: accept the model conditions at:
  echo https://huggingface.co/EMTIAZZ/bangladeshi-bangla-tts-xtts-v2
  echo Then run: .venv-myra-voice\Scripts\hf.exe auth login
  echo Finally run this setup file again.
  pause
  exit /b 2
)
if not exist "xtts-bangla" mkdir "xtts-bangla"
".venv-myra-voice\Scripts\hf.exe" download EMTIAZZ/bangladeshi-bangla-tts-xtts-v2 model.pth config.json vocab.json --local-dir xtts-bangla
if errorlevel 1 goto failed
if not exist "myra-reference-voice.wav" (
  echo.
  echo Put the authorized reference clip here as:
  echo %CD%\myra-reference-voice.wav
  echo The supplied 4159.mp4 audio must first be converted to WAV.
  echo The local runtime will use it as MYRA's voice reference.
)
echo.
echo MYRA local voice software is installed.
echo Model files are in xtts-bangla. The model is about 5.65 GB.
echo Start MINHAJ AI desktop and open MYRA Settings to test.
pause
exit /b 0
:failed
echo.
echo Setup failed. Check Python 3.10/3.11, internet, disk space, and model access.
pause
exit /b 1
