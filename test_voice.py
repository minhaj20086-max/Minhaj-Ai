import torch
from run import Mithi

torch.set_num_threads(4)

print("MINHAJ AI বাংলা নারী কণ্ঠ লোড হচ্ছে...")

tts = Mithi(device="cpu")

audio = tts.synthesize(
    "এই তো আমি ফিরে এসেছি",
    lang="bn",
    voice="charvi"
)

tts.save(audio, "charvi-test.wav")

print("বাংলা নারী কণ্ঠ তৈরি হয়েছে!")
print("ফাইল: charvi-test.wav")
