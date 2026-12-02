from http.server import BaseHTTPRequestHandler, HTTPServer
import json
import tempfile
import os

from run import Mithi
import torch

torch.set_num_threads(4)

print("MINHAJ AI: Charvi বাংলা নারী কণ্ঠ লোড হচ্ছে...")

tts = Mithi(device="cpu")

print("বাংলা ভয়েস প্রস্তুত!")


class VoiceHandler(BaseHTTPRequestHandler):

    def do_OPTIONS(self):
        self.send_response(200)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def do_POST(self):
        if self.path != "/speak":
            self.send_error(404)
            return

        try:
            length = int(self.headers.get("Content-Length", 0))

            if length <= 0 or length > 100000:
                self.send_error(400, "Invalid text size")
                return

            data = json.loads(self.rfile.read(length))
            text = str(data.get("text", "")).strip()

            if not text:
                self.send_error(400, "Text is empty")
                return

            # Only Bengali Charvi female voice
            audio = tts.synthesize(
                text,
                lang="bn",
                voice="charvi"
            )

            temp_path = None

            try:
                with tempfile.NamedTemporaryFile(
                    suffix=".wav",
                    delete=False
                ) as temp:
                    temp_path = temp.name

                tts.save(audio, temp_path)

                with open(temp_path, "rb") as file:
                    audio_data = file.read()

            finally:
                if temp_path and os.path.exists(temp_path):
                    os.remove(temp_path)

            self.send_response(200)
            self.send_header("Access-Control-Allow-Origin", "*")
            self.send_header("Content-Type", "audio/wav")
            self.send_header("Content-Length", str(len(audio_data)))
            self.end_headers()
            self.wfile.write(audio_data)

            print("বাংলা ভয়েস তৈরি হয়েছে!")

        except Exception as error:
            print("Voice Error:", error)
            self.send_error(500, "Voice generation failed")


server = HTTPServer(("127.0.0.1", 8765), VoiceHandler)

print("MINHAJ AI Voice Server চালু হয়েছে!")
print("Address: http://127.0.0.1:8765")

server.serve_forever()
