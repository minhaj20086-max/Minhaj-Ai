// Fetch the official Mithi Tiny browser-demo runtime and model assets.
// The app remains usable with its existing voices if this optional download fails.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "mithi");
const SPACE = "https://huggingface.co/spaces/Oomni/mithi-tiny-demo/resolve/3638bcfb4a32ba0c0953e0fae7bfbfcb48b8c587/";
const MODEL = "https://huggingface.co/Oomni/mithi-tiny/resolve/b56ed156bbcbd059bc70985542c01c16ed1d06ef/";
const files = [
  ...[
    "worker.mjs", "decoder_worker.mjs", "engine.mjs", "espeak_g2p.mjs",
    "mithi_en.zip", "mithi_py.zip",
    "vendor/espeak/COPYING", "vendor/espeak/espeak-ng.data", "vendor/espeak/espeak-ng.js",
    "vendor/ort/ort-wasm-simd-threaded.mjs", "vendor/ort/ort.wasm.min.mjs"
  ].map(p => [SPACE + p, p]),
  ...[
    "decoder.onnx.gz", "reader.onnx.gz", "word_encoder.onnx.gz",
    "writer_kv.onnx.gz", "writer_mem.onnx.gz", "depth.bin.gz",
    "depth.json", "files.json", "mithi.json", "old2new.npy.gz",
    "spiece.model.gz", "voices.json"
  ].map(p => [MODEL + "onnx/" + p, "onnx/" + p])
];

const marker = path.join(root, "onnx", "voices.json");
if (fs.existsSync(marker) && fs.existsSync(path.join(root, "worker.mjs"))) {
  console.log("[MYRA Charvi] Browser model assets already cached.");
  process.exit(0);
}
try {
  for (const [url, relative] of files) {
    const response = await fetch(url, { signal: AbortSignal.timeout(120000) });
    if (!response.ok) throw new Error(relative + ": HTTP " + response.status);
    const target = path.join(root, relative);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    let bytes = Buffer.from(await response.arrayBuffer());
    if (relative === "worker.mjs") {
      const markerText = 'url.endsWith(".gz")&&(body=';
      const source = bytes.toString("utf8");
      if (!source.includes(markerText)) throw new Error("Upstream worker changed; refusing unsafe patch.");
      bytes = Buffer.from(source.replace(markerText,
        'url.endsWith(".gz")&&!/gzip/i.test(r.headers.get("content-encoding")||"")&&(body='), "utf8");
    }
    fs.writeFileSync(target, bytes);
  }
  console.log("[MYRA Charvi] Official browser runtime and model assets downloaded.");
} catch (error) {
  console.warn("[MYRA Charvi] Optional assets unavailable; existing MYRA voices remain active:", error.message);
}
