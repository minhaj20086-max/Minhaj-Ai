# MINHAJ AI — Windows 10 Desktop Build

The desktop wrapper is configured for a Windows x64 NSIS installer.

## Requirements
- Windows 10 x64 (use a supported, updated Windows 10 release)
- Node.js LTS and npm
- Internet access for the first dependency installation

## Build
1. Clone or download this repository.
2. Open a terminal in the project folder.
3. Run `npm install`.
4. Ensure the real dashboard entry file `index.html` is present in the project root.
5. Run `npm run dist:win`.
6. Find the installer in the `dist` folder.

The expected installer name begins with `MINHAJ-AI-Setup-`.

## Current limitation
The repository did not contain an `index.html` dashboard when this wrapper was added. The desktop shell is prepared, but a usable branded installer cannot be completed until the actual dashboard HTML and its assets are added. AI chat also needs a secure backend endpoint. Do not put provider API keys in browser files.
