"""MYRA Bengali female TTS API powered by tiny-swara (BF voice)."""
import io
import re
from functools import lru_cache
from array import array
import os
import subprocess
import sys
import tempfile
import threading
import wave
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from pydantic import BaseModel, Field

MODEL_DIR = Path(os.getenv("TINY_SWARA_DIR", "/opt/tiny-swara"))
os.environ["TINY_VOCA_INVENTORY"] = str(MODEL_DIR / "inventory.json")
os.environ["TINY_VOCA_LEXICON"] = str(MODEL_DIR / "lexicon.json")
os.environ["TINY_VOCA_FRONTEND"] = "espeak"
sys.path.insert(0, str(MODEL_DIR))
from inference import TinySwara

app = FastAPI(title="MYRA Bengali Female Voice", version="1.2.1")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)
engine = None
engine_lock = threading.Lock()
# Use the full-precision reference model for a cleaner first-pass clarity test.
MODEL_FILE = os.getenv("TINY_SWARA_MODEL", str(MODEL_DIR / "onnx" / "tiny-swara.onnx"))


class SpeechRequest(BaseModel):
    text: str = Field(min_length=1, max_length=1200)
    # Gentle defaults; all controls are passed to tiny-swara's native inference CLI.
    speed: float = Field(default=0.88, ge=0.75, le=1.25)
    pitch_shift: float = Field(default=0.00, ge=-0.15, le=0.15)
    pitch_range: float = Field(default=1.00, ge=0.5, le=1.5)


@app.on_event("startup")
def load_engine():
    global engine
    # Keep the original fixed female identity. Never switch to BM.
    engine = TinySwara(voice="BF")


@app.get("/health")
def health():
    return {
        "ok": engine is not None,
        "service": "myra-bengali-female-tts",
        "voice": "BF",
        "model": "Xeven7/tiny-swara",
        "prosody_defaults": {
            "speed": 0.88,
            "pitch_shift": 0.00,
            "pitch_range": 1.00,
            "model": "FP32 reference",
        },
        "audio_cleanup": {"profile": "speech-clarity-v4", "lowpass_hz": 3600, "high_frequency_blend": 0.10, "peak_headroom": True},
    }



# English words are respelled into Bengali phonetic text before the BF model.
# This keeps MYRA's original Bengali female voice/model; it does not switch TTS engines.
_ENGLISH_BN = {
    "hello": "হ্যালো", "hi": "হাই", "hey": "হেই", "how": "হাউ",
    "the": "দ্য", "and": "অ্যান্ড", "this": "দিস", "that": "দ্যাট",
    "these": "দিজ", "those": "দোজ", "they": "দেই", "them": "দেম",
    "then": "দেন", "than": "দ্যান", "to": "টু", "too": "টু",
    "of": "অভ", "for": "ফর", "from": "ফ্রম", "without": "উইদাউট",
    "in": "ইন", "on": "অন", "at": "অ্যাট", "as": "অ্যাজ", "but": "বাট",
    "have": "হ্যাভ", "has": "হ্যাজ", "had": "হ্যাড",
    "do": "ডু", "does": "ডাজ", "did": "ডিড",
    "will": "উইল", "would": "উড", "could": "কুড", "should": "শুড",
    "not": "নট", "don't": "ডোন্ট", "doesn't": "ডাজেন্ট",
    "can't": "ক্যান্ট", "cannot": "ক্যানট", "won't": "ওন্ট",
    "it's": "ইটস", "i'm": "আইম", "you're": "ইউর", "we're": "উইয়ার",
    "they're": "দেয়ার", "i've": "আইভ", "we've": "উইভ",
    "goodmorning": "গুড মর্নিং", "goodnight": "গুড নাইট", "howareyou": "হাউ আর ইউ",
    "are": "আর", "you": "ইউ", "myra": "মায়রা", "minhaj": "মিনহাজ",
    "my": "মাই", "name": "নেম", "is": "ইজ", "i": "আই", "am": "অ্যাম",
    "can": "ক্যান", "help": "হেল্প", "with": "উইথ", "your": "ইয়োর",
    "phone": "ফোন", "computer": "কম্পিউটার", "assistant": "অ্যাসিস্ট্যান্ট", "clear": "ক্লিয়ার", "clearly": "ক্লিয়ারলি", "clarity": "ক্ল্যারিটি", "pronounce": "প্রোনাউন্স", "pronounced": "প্রোনাউন্সড",
    "english": "ইংলিশ", "pronunciation": "প্রোনান্সিয়েশন",
    "please": "প্লিজ", "thank": "থ্যাঙ্ক", "thanks": "থ্যাঙ্কস", "speech": "স্পিচ", "speak": "স্পিক", "voice": "ভয়েস",
    "good": "গুড", "morning": "মর্নিং", "night": "নাইট", "day": "ডে",
    "time": "টাইম", "date": "ডেট", "today": "টুডে", "tomorrow": "টুমরো",
    "internet": "ইন্টারনেট", "website": "ওয়েবসাইট", "youtube": "ইউটিউব",
    "google": "গুগল", "chatgpt": "চ্যাটজিপিটি", "openai": "ওপেনএআই",
    "ai": "এআই", "api": "এপিআই", "wifi": "ওয়াইফাই",
    "settings": "সেটিংস", "save": "সেভ", "start": "স্টার্ট",
    "stop": "স্টপ", "play": "প্লে", "music": "মিউজিক",
    "video": "ভিডিও", "voice": "ভয়েস", "female": "ফিমেল",
    "male": "মেল", "speaker": "স্পিকার", "volume": "ভলিউম",
    "clear": "ক্লিয়ার", "sound": "সাউন্ড", "beautiful": "বিউটিফুল",
    "world": "ওয়ার্ল্ড", "welcome": "ওয়েলকাম", "sorry": "সরি",
    "okay": "ওকে", "ok": "ওকে", "yes": "ইয়েস", "no": "নো",
    "boss": "বস", "goodbye": "গুডবাই", "what": "ওয়াট",
    "why": "ওয়াই", "where": "ওয়্যার", "when": "হোয়েন",
    "who": "হু", "which": "উইচ", "this": "দিস", "that": "দ্যাট",
    "open": "ওপেন", "close": "ক্লোজ", "morning": "মর্নিং",
    "hello": "হ্যালো", "friend": "ফ্রেন্ড", "live": "লাইভ",
    "please": "প্লিজ", "tell": "টেল", "me": "মি", "about": "অ্যাবাউট",
    "there": "দেয়ার", "here": "হিয়ার", "think": "থিংক", "know": "নো",
    "think": "থিংক", "because": "বিকজ", "people": "পিপল",
    "work": "ওয়ার্ক", "working": "ওয়ার্কিং", "ready": "রেডি",
    "listen": "লিসেন", "listening": "লিসেনিং", "speak": "স্পিক",
    "speaking": "স্পিকিং", "talk": "টক", "talking": "টকিং",
    "understand": "আন্ডারস্ট্যান্ড", "understood": "আন্ডারস্টুড",
    "language": "ল্যাঙ্গুয়েজ", "bengali": "বেঙ্গলি", "bangla": "বাংলা",
    "computer": "কম্পিউটার", "laptop": "ল্যাপটপ", "mobile": "মোবাইল",
    "android": "অ্যান্ড্রয়েড", "windows": "উইন্ডোজ", "application": "অ্যাপ্লিকেশন",
    "app": "অ্যাপ", "system": "সিস্টেম", "engine": "ইঞ্জিন",
    "server": "সার্ভার", "online": "অনলাইন", "offline": "অফলাইন",
    "connect": "কানেক্ট", "connected": "কানেক্টেড", "connection": "কানেকশন",
    "network": "নেটওয়ার্ক", "message": "মেসেজ", "question": "কোয়েশ্চন",
    "answer": "আনসার", "problem": "প্রবলেম", "solution": "সলিউশন",
    "feature": "ফিচার", "update": "আপডেট", "updated": "আপডেটেড",
    "version": "ভার্সন", "project": "প্রজেক্ট", "program": "প্রোগ্রাম",
    "developer": "ডেভেলপার", "development": "ডেভেলপমেন্ট",
    "beautiful": "বিউটিফুল", "amazing": "অ্যামেইজিং", "wonderful": "ওয়ান্ডারফুল",
    "great": "গ্রেট", "nice": "নাইস", "fine": "ফাইন", "well": "ওয়েল",
    "very": "ভেরি", "really": "রিয়েলি", "just": "জাস্ট", "only": "ওনলি",
    "now": "নাউ", "later": "লেটার", "again": "অ্যাগেইন", "always": "অলওয়েজ",
    "never": "নেভার", "maybe": "মেবি", "sure": "শিওর", "right": "রাইট",
    "correct": "কারেক্ট", "wrong": "রং", "try": "ট্রাই", "test": "টেস্ট",
    "testing": "টেস্টিং", "check": "চেক", "done": "ডান", "finished": "ফিনিশড",
    "start": "স্টার্ট", "stop": "স্টপ", "continue": "কন্টিনিউ",
    "first": "ফার্স্ট", "second": "সেকেন্ড", "third": "থার্ড",
    "one": "ওয়ান", "two": "টু", "three": "থ্রি", "four": "ফোর",
    "five": "ফাইভ", "six": "সিক্স", "seven": "সেভেন", "eight": "এইট",
    "nine": "নাইন", "ten": "টেন", "hundred": "হানড্রেড",
    "morning": "মর্নিং", "afternoon": "আফটারনুন", "evening": "ইভনিং",
    "tonight": "টুনাইট", "yesterday": "ইয়েস্টারডে",
    "minute": "মিনিট", "hour": "আওয়ার", "week": "উইক",
    "month": "মান্থ", "year": "ইয়ার", "monday": "মানডে",
    "tuesday": "টিউজডে", "wednesday": "ওয়েনজডে", "thursday": "থার্সডে",
    "friday": "ফ্রাইডে", "saturday": "স্যাটারডে", "sunday": "সানডে",
    "music": "মিউজিক", "song": "সং", "play": "প্লে", "pause": "পজ",
    "volume": "ভলিউম", "camera": "ক্যামেরা", "photo": "ফটো",
    "picture": "পিকচার", "file": "ফাইল", "folder": "ফোল্ডার",
    "download": "ডাউনলোড", "upload": "আপলোড", "search": "সার্চ",
    "find": "ফাইন্ড", "create": "ক্রিয়েট", "delete": "ডিলিট",
    "remove": "রিমুভ", "change": "চেঞ্জ", "choose": "চুজ",
    "select": "সিলেক্ট", "openai": "ওপেনএআই", "elevenlabs": "ইলেভেনল্যাবস",
}

# Approximate IPA-to-Bengali sound mapping for English words not in the lexicon.
_IPA_TO_BN = {
    "tʃ": "চ", "dʒ": "জ", "aɪ": "আই", "eɪ": "এই", "oʊ": "ও",
    "aʊ": "আউ", "ɔɪ": "অই", "ju": "ইউ", "i": "ই", "u": "উ",
    "ɑ": "আ", "ɜ": "আর", "ɚ": "আর", "ɝ": "আর", "ɹ": "র",
    "ɾ": "র", "θ": "থ", "ð": "দ", "ʃ": "শ", "ʒ": "ঝ",
    "ŋ": "ং", "æ": "অ্যা", "ɛ": "এ", "ɪ": "ই", "ʊ": "উ",
    "ʌ": "আ", "ə": "অ", "ɐ": "অ্যা", "ɒ": "অ", "ɔ": "অ",
    "ɡ": "গ", "p": "প", "b": "ব", "t": "ট", "d": "ড",
    "k": "ক", "g": "গ", "f": "ফ", "v": "ভ", "s": "স",
    "z": "জ", "h": "হ", "m": "ম", "n": "ন", "l": "ল",
    "w": "ওয়", "j": "য়", "r": "র", "e": "এ", "o": "ও",
    "a": "আ", "ʔ": "",
}

@lru_cache(maxsize=1024)
def _english_word_to_bengali(word: str) -> str:
    known = _ENGLISH_BN.get(word.casefold())
    if known:
        return known
    try:
        result = subprocess.run(
            ["espeak-ng", "-q", "--ipa=3", "-v", "en-us", word],
            capture_output=True, text=True, timeout=3, check=False,
        )
        ipa = (result.stdout or "").strip()
        ipa = re.sub(r"[ˈˌː]", "", ipa).replace("\u200d", "").replace("\u0361", "")
        if result.returncode != 0 or not ipa:
            return word
        keys = sorted(_IPA_TO_BN, key=len, reverse=True)
        output, index = [], 0
        while index < len(ipa):
            match = next((key for key in keys if ipa.startswith(key, index)), None)
            if match:
                output.append(_IPA_TO_BN[match])
                index += len(match)
            elif ipa[index].isspace():
                output.append(" ")
                index += 1
            else:
                index += 1
        converted = "".join(output).strip()
        return converted or word
    except (OSError, subprocess.SubprocessError):
        return word

def prepare_text_for_bf(text: str) -> str:
    """Normalize spacing and convert English words to readable Bengali phonetics for BF."""
    # Keep the original Bengali wording intact; only normalize whitespace and punctuation.
    text = text.replace("\r\n", "\n").replace("\r", "\n")
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\s+([,।!?;:])", r"\1", text)
    text = re.sub(r"([,;:])(?=\S)", r"\1 ", text)
    text = re.sub(r"([.!?])(?=\S)", r"\1 ", text)
    text = re.sub(
        r"(?<![A-Za-z])([A-Za-z][A-Za-z'-]*)(?![A-Za-z])",
        lambda match: _english_word_to_bengali(match.group(1)),
        text,
    )
    return text.strip()


def clarify_wav(audio: bytes) -> bytes:
    """Gentle speech cleanup, dynamic leveling and safe peak control."""
    try:
        with wave.open(io.BytesIO(audio), "rb") as src:
            params = src.getparams()
            frames = src.readframes(src.getnframes())
        if params.sampwidth != 2 or not frames or params.framerate <= 0:
            return audio
        samples = array("h")
        samples.frombytes(frames)
        if sys.byteorder != "little":
            samples.byteswap()
        channels = max(1, params.nchannels)
        if not samples or len(samples) % channels:
            return audio

        # Remove sub-75 Hz rumble and gently soften scratchy upper harmonics.
        # The previous broad presence boost could exaggerate hiss/sibilance on BF.
        pi = 3.141592653589793
        alpha_hp = pow(2.718281828, -2.0 * pi * 75.0 / params.framerate)
        # Lower the smoothing corner and reduce the high-band residual more strongly.
        # This targets the papery/scratchy upper harmonics without muting Bengali consonants.
        alpha_soft = 1.0 - pow(2.718281828, -2.0 * pi * 3600.0 / params.framerate)
        previous_x = [0.0] * channels
        previous_hp = [0.0] * channels
        previous_soft = [0.0] * channels
        filtered = []
        for index, raw in enumerate(samples):
            ch = index % channels
            x = float(raw)
            hp = alpha_hp * (previous_hp[ch] + x - previous_x[ch])
            previous_x[ch] = x
            previous_hp[ch] = hp
            smooth = previous_soft[ch] + alpha_soft * (hp - previous_soft[ch])
            previous_soft[ch] = smooth
            # Retain only 10% of the high-frequency residual: soften scratchiness while
            # keeping enough consonant detail for intelligible Bengali speech.
            filtered.append(smooth + 0.10 * (hp - smooth))

        # Smooth peak compressor: reduces loud syllables without crushing quiet consonants.
        attack = pow(2.718281828, -1.0 / (0.008 * params.framerate))
        release = pow(2.718281828, -1.0 / (0.090 * params.framerate))
        envelope = [0.0] * channels
        compressed = []
        threshold = 9000.0
        ratio = 2.2
        for index, value in enumerate(filtered):
            ch = index % channels
            magnitude = abs(value)
            coeff = attack if magnitude > envelope[ch] else release
            envelope[ch] = coeff * envelope[ch] + (1.0 - coeff) * magnitude
            level = max(envelope[ch], 1.0)
            if level > threshold:
                target = threshold + (level - threshold) / ratio
                gain = target / level
            else:
                gain = 1.0
            compressed.append(value * gain)

        peak = max((abs(v) for v in compressed), default=0.0)
        if peak > 0:
            # Keep a little headroom; cap makeup gain to avoid lifting noise excessively.
            gain = min(30000.0 / peak, 1.6)
            compressed = [v * gain for v in compressed]
        output_samples = array("h", (max(-32768, min(32767, int(v))) for v in compressed))
        if sys.byteorder != "little":
            output_samples.byteswap()
        output = io.BytesIO()
        with wave.open(output, "wb") as dst:
            dst.setparams(params)
            dst.writeframes(output_samples.tobytes())
        return output.getvalue()
    except Exception:
        # Never block speech if a model release changes its WAV encoding.
        return audio

def generate_bf_audio(text: str, output_path: str, request: SpeechRequest | None = None):
    """Use tiny-swara's own inference CLI so speed and pitch controls are applied."""
    args = [
        sys.executable,
        str(MODEL_DIR / "inference.py"),
        "--text", text,
        "--voice", "BF",
        "--output", output_path,
        "--model", MODEL_FILE,
    ]
    if request is not None:
        args.extend([
            "--speed", str(request.speed),
            "--pitch-shift", str(request.pitch_shift),
            "--pitch-range", str(request.pitch_range),
        ])
    else:
        args.extend(["--speed", "0.88", "--pitch-shift", "0.00", "--pitch-range", "1.00"])

    # Retry one failed inference: the model CLI can occasionally fail transiently
    # under constrained CPU/RAM. Keep the same BF model and request settings.
    last_detail = "tiny-swara inference failed"
    for attempt in range(2):
        result = subprocess.run(
            args,
            cwd=str(MODEL_DIR),
            capture_output=True,
            text=True,
            timeout=90,
            check=False,
        )
        output = Path(output_path)
        if result.returncode == 0 and output.exists() and output.stat().st_size > 44:
            return
        last_detail = (result.stderr or result.stdout or last_detail)[-1200:]
        output.unlink(missing_ok=True)
    raise RuntimeError(last_detail)


@app.get("/self-test")
def self_test():
    """Generate a short Bengali BF sample and validate the actual WAV output."""
    if engine is None:
        raise HTTPException(status_code=503, detail="MYRA voice model is still loading")
    output_path = None
    try:
        with engine_lock:
            with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
                output_path = tmp.name
            generate_bf_audio("আমি মায়রা, আমি বাংলায় কথা বলছি।", output_path)
            audio = clarify_wav(Path(output_path).read_bytes())
        with wave.open(io.BytesIO(audio), "rb") as wav:
            info = {
                "ok": True,
                "voice": "BF",
                "sample_rate": wav.getframerate(),
                "channels": wav.getnchannels(),
                "sample_width_bytes": wav.getsampwidth(),
                "duration_seconds": round(wav.getnframes() / wav.getframerate(), 2),
                "audio_bytes": len(audio),
                "message": "আমি মায়রা, আমি বাংলায় কথা বলছি।",
                "prosody": {"speed": 0.88, "pitch_shift": 0.00, "pitch_range": 1.00},
                "model": "FP32 reference",
            }
        if info["sample_rate"] != 24000 or info["audio_bytes"] < 1000:
            raise ValueError("Generated WAV failed audio validation")
        return info
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"BF audio self-test failed: {str(exc)[:500]}") from exc
    finally:
        if output_path:
            Path(output_path).unlink(missing_ok=True)


@app.post("/api/tts")
def synthesize(request: SpeechRequest):
    if engine is None:
        raise HTTPException(status_code=503, detail="MYRA voice model is still loading")
    text = request.text.strip()
    if not text:
        raise HTTPException(status_code=400, detail="Text is empty")
    text = prepare_text_for_bf(text)
    output_path = None
    try:
        with engine_lock:
            with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
                output_path = tmp.name
            generate_bf_audio(text, output_path, request)
            # Apply the same clarity processing to the actual speech returned to MYRA.
            audio = clarify_wav(Path(output_path).read_bytes())
        return Response(
            content=audio,
            media_type="audio/wav",
            headers={"Cache-Control": "no-store"},
        )
    except subprocess.TimeoutExpired as exc:
        raise HTTPException(status_code=504, detail="BF speech generation timed out") from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Speech generation failed: {str(exc)[:500]}") from exc
    finally:
        if output_path:
            Path(output_path).unlink(missing_ok=True)
