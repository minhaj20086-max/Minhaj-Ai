const sharp = require("sharp");
const path = require("node:path");
const source = path.join(__dirname, "..", "assets", "minhaj-app-icon.svg");
const output = path.join(__dirname, "..", "assets", "minhaj-app-icon.png");
sharp(source).resize(512, 512, { fit: "contain" }).png().toFile(output)
  .then(info => console.log(`Rendered MINHAJ AI icon: ${info.width}x${info.height}`))
  .catch(error => { console.error(error); process.exit(1); });
