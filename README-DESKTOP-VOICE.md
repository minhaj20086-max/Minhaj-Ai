# MINHAJ AI — Windows Desktop Voice Companion

This is an optional local Python companion for Windows 10/11. It uses the microphone for Bengali speech recognition, Gemini for conversation/tool selection, and a local text-to-speech engine.

## Setup

1. Install Python 3.10 or newer and make sure the Python launcher (`py`) works in Command Prompt.
2. Open Command Prompt in the MINHAJ AI project folder.
3. Create and activate a virtual environment:

   ```bat
   py -m venv .venv
   .venv\Scripts\activate
   ```

4. Install dependencies:

   ```bat
   py -m pip install --upgrade pip
   py -m pip install -r requirements-desktop.txt
   ```

5. Set your Gemini key for this terminal session (replace the example with your own key; do not post it in chat or commit it):

   ```bat
   set GEMINI_API_KEY=PASTE_YOUR_GEMINI_API_KEY_HERE
   ```

6. Start the assistant:

   ```bat
   py desktop_assistant.py
   ```

Say “বন্ধ হও” to exit.

## Safety and limitations

- This runs locally as a companion process; it is not a background service and does not start automatically with the dashboard.
- Microphone speech recognition uses Google's online speech recognition service and needs internet access.
- Gemini requests use your API key and may be subject to the provider's usage limits.
- Supported app launchers are deliberately allowlisted. Arbitrary shell commands are not supported.
- Typing into the active window and closing the current window require typing `YES` in the terminal.
- Screenshots are saved as `minhaj-screenshot.png` in the current working directory.
- Bengali speech output depends on a Bengali voice installed in Windows. If none is installed, Windows may speak with another available voice or fail to pronounce Bengali correctly.
- PyAudio installation can vary by Python/Windows version. Use a supported 64-bit Python release if installation fails.
- Keep the API key private. Never put it in a source file, GitHub repository, screenshot, or public issue.
