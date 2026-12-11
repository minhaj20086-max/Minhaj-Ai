async function main() {
  const endpoint = "https://minhaj-ai-voice-production.up.railway.app/api/tts/cartoon";
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text: "বাংলা কার্টুন ভয়েস পরীক্ষা।" }),
    signal: AbortSignal.timeout(90000)
  });
  if (!response.ok) {
    const detail = await response.text();
    throw new Error("Cartoon TTS endpoint failed: HTTP " + response.status + " " + detail.slice(0, 300));
  }
  const type = response.headers.get("content-type") || "";
  const audio = Buffer.from(await response.arrayBuffer());
  if (!type.startsWith("audio/") || audio.length < 500) {
    throw new Error("Cartoon TTS returned invalid audio: " + type + ", " + audio.length + " bytes");
  }
  console.log("Bengali cartoon male voice endpoint OK:", type, audio.length, "bytes");
}
main().catch(error => { console.error(error); process.exitCode = 1; });
