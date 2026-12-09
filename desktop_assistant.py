"""MINHAJ AI desktop voice companion (Windows).
Run locally from a trusted terminal. API keys are read from environment variables.
"""
import os
import platform
import subprocess
import urllib.parse
import webbrowser

import pyautogui
import pyttsx3
import speech_recognition as sr
from google import genai
from google.genai import types

SYSTEM_PROMPT = """
তুমি MINHAJ AI-এর বাংলা ডেস্কটপ সহকারী MYRA। সংক্ষিপ্ত, স্পষ্ট বাংলায় উত্তর দেবে।
শুধু প্রয়োজন হলে উপলব্ধ tools ব্যবহার করবে। কম্পিউটারে কোনো কাজ হয়েছে বলবে না যতক্ষণ tool সফল না হয়।
কোনো অজানা command, arbitrary shell command, file deletion, password access বা security bypass করবে না।
কাজটি ঝুঁকিপূর্ণ/অস্পষ্ট হলে আগে ব্যবহারকারীর কাছে স্পষ্টতা চাইবে।
"""

def speak(text: str) -> None:
    text = str(text or "").strip()
    if not text:
        return
    print(f"MYRA: {text}")
    engine.say(text)
    engine.runAndWait()

def listen() -> str:
    recognizer = sr.Recognizer()
    with sr.Microphone() as source:
        print("শুনছি... (বন্ধ করতে বলুন: বন্ধ হও)")
        recognizer.adjust_for_ambient_noise(source, duration=0.5)
        try:
            audio = recognizer.listen(source, timeout=8, phrase_time_limit=15)
        except sr.WaitTimeoutError:
            return ""
    try:
        text = recognizer.recognize_google(audio, language="bn-BD")
        print(f"তুমি: {text}")
        return text
    except sr.UnknownValueError:
        speak("কথাটি বুঝতে পারিনি। আবার বলো।")
        return ""
    except sr.RequestError:
        speak("ভয়েস শনাক্ত করতে ইন্টারনেট সংযোগে সমস্যা হচ্ছে।")
        return ""

def play_youtube(query: str) -> str:
    """Open YouTube search results for the requested query."""
    query = str(query or "").strip()[:200]
    if not query:
        return "কী খুঁজতে হবে তা বলা হয়নি।"
    url = "https://www.youtube.com/results?search_query=" + urllib.parse.quote_plus(query)
    webbrowser.open(url)
    return f"YouTube-এ {query} সার্চের ফলাফল খুলেছি।"

def open_application(app_name: str) -> str:
    """Open one of the supported Windows applications or websites."""
    if platform.system() != "Windows":
        return "এই অ্যাপ খোলার কমান্ডটি বর্তমানে Windows-এর জন্য।"
    key = str(app_name or "").strip().lower()
    apps = {
        "notepad": ["notepad.exe"], "নোটপ্যাড": ["notepad.exe"],
        "calculator": ["calc.exe"], "ক্যালকুলেটর": ["calc.exe"],
        "paint": ["mspaint.exe"], "পেইন্ট": ["mspaint.exe"],
        "explorer": ["explorer.exe"], "file explorer": ["explorer.exe"],
        "ফাইল ম্যানেজার": ["explorer.exe"],
    }
    if key in apps:
        subprocess.Popen(apps[key])
        return f"{app_name} খুলেছি।"
    websites = {
        "chrome": "https://www.google.com", "browser": "https://www.google.com",
        "youtube": "https://www.youtube.com", "ইউটিউব": "https://www.youtube.com",
    }
    if key in websites:
        webbrowser.open(websites[key])
        return f"{app_name} খুলেছি।"
    return "এই অ্যাপটি অনুমোদিত তালিকায় নেই। Notepad, Calculator, Paint বা File Explorer চেষ্টা করো।"

def control_system(action: str, text: str = "") -> str:
    """Perform a small allowlist of desktop actions. Destructive actions are not exposed."""
    action = str(action or "").strip().lower()
    if action == "type":
        value = str(text or "")[:500]
        if not value:
            return "কী লিখতে হবে তা দেওয়া হয়নি।"
        approval = input(f'সক্রিয় উইন্ডোতে এই লেখা টাইপ করব?\n{value}\nটাইপ করতে YES লিখুন: ').strip()
        if approval != "YES":
            return "টাইপ করা বাতিল হয়েছে।"
        pyautogui.write(value, interval=0.04)
        return "অনুমোদিত লেখাটি টাইপ করেছি।"
    if action == "press_enter":
        pyautogui.press("enter")
        return "Enter চাপা হয়েছে।"
    if action == "volume_up":
        pyautogui.press("volumeup", presses=5)
        return "ভলিউম বাড়িয়েছি।"
    if action == "volume_down":
        pyautogui.press("volumedown", presses=5)
        return "ভলিউম কমিয়েছি।"
    if action == "mute":
        pyautogui.press("volumemute")
        return "মিউট টগল করেছি।"
    if action == "screenshot":
        path = os.path.abspath("minhaj-screenshot.png")
        pyautogui.screenshot(path)
        return f"স্ক্রিনশট সংরক্ষণ করেছি: {path}"
    if action == "close_window":
        approval = input("বর্তমান উইন্ডো বন্ধ হবে। নিশ্চিত হলে YES লিখুন: ").strip()
        if approval != "YES":
            return "উইন্ডো বন্ধ করা বাতিল হয়েছে।"
        pyautogui.hotkey("alt", "f4")
        return "বর্তমান উইন্ডো বন্ধের নির্দেশ দিয়েছি।"
    return "এই সিস্টেম কমান্ডটি অনুমোদিত নয়।"

def main() -> None:
    if platform.system() != "Windows":
        raise SystemExit("এই companion বর্তমানে Windows 10/11-এর জন্য তৈরি।")
    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not api_key:
        raise SystemExit("GEMINI_API_KEY সেট করা নেই। API key-টি terminal environment variable হিসেবে সেট করুন; source code-এ লিখবেন না।")

    global engine
    engine = pyttsx3.init()
    engine.setProperty("rate", 175)
    client = genai.Client(api_key=api_key)
    chat = client.chats.create(
        model="gemini-2.5-flash",
        config=types.GenerateContentConfig(
            system_instruction=SYSTEM_PROMPT,
            tools=[play_youtube, open_application, control_system],
            temperature=0.4,
        ),
    )
    speak("সিস্টেম চালু হয়েছে। বলো কী করতে হবে।")
    while True:
        user_input = listen()
        if not user_input:
            continue
        if any(word in user_input.lower() for word in ("বন্ধ হও", "সিস্টেম বন্ধ", "exit", "quit")):
            speak("সিস্টেম বন্ধ করা হচ্ছে।")
            break
        try:
            response = chat.send_message(user_input)
            answer = getattr(response, "text", None)
            if answer:
                speak(answer)
            else:
                speak("কাজটি সম্পন্ন হয়েছে।")
        except Exception as exc:
            print("ERROR:", exc)
            speak("দুঃখিত, অনুরোধটি সম্পন্ন করা যায়নি। টার্মিনালে error দেখুন।")

if __name__ == "__main__":
    main()
