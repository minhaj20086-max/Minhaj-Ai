# MINHAJ AI

Bengali-first Electron desktop assistant for Windows.

## Requirements
- Windows 10/11 64-bit
- Internet access for Gemini chat and speech
- A Gemini API key from Google AI Studio

## Run from source
Install Node.js 22 LTS, download this repository, run npm install, then npm start.

## Build installer
Run npm run build. The installer is created in dist/. GitHub Actions uploads an artifact named MINHAJ-AI-Windows-Installer.

## Configure Gemini
Open MINHAJ AI, go to Settings, paste your Gemini API key, and save. The key is encrypted with Electron safeStorage for the current Windows account and is not committed to GitHub.

## Features
- Gemini chat
- Bengali speech input where Chromium speech recognition is supported
- Gemini text-to-speech
- Persistent local memory and notes
- Confirmation-protected Calculator, Notepad, File Explorer and Paint launching

## Voice limitation
Current cloud TTS uses Google's prebuilt Kore voice. The old Python Charvi server could not run because its imported run.py module was missing from the repository. Charvi is not yet available in this build.
