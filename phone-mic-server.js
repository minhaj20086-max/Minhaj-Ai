const https = require("node:https");
const os = require("node:os");
const crypto = require("node:crypto");
const selfsigned = require("selfsigned");
function getLanAddress() {
  for (const entries of Object.values(os.networkInterfaces())) for (const item of entries || [])
    if (item.family === "IPv4" && !item.internal) return item.address;
  return null;
}
function createPhoneMicServer(onTranscript) {
  const token = crypto.randomBytes(18).toString("hex");
  const pems = selfsigned.generate([{ name: "commonName", value: "MINHAJ AI Phone Microphone" }], { days: 365, keySize: 2048 });
  const page = \`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>MINHAJ AI Microphone</title>
  <style>body{margin:0;background:#061426;color:#e8fbff;font:16px Arial;display:grid;min-height:100vh;place-items:center}.card{width:min(88vw,420px);text-align:center;padding:28px;border:1px solid #27dfff88;border-radius:24px;background:#0a2036;box-shadow:0 0 35px #00cfff22}.orb{width:130px;height:130px;border-radius:50%;margin:24px auto;background:radial-gradient(circle,#1679a5,#061426 70%);border:2px solid #38eaff;box-shadow:0 0 35px #00cfff77;display:grid;place-items:center;font-size:48px}.orb.on{animation:pulse 1s infinite alternate}@keyframes pulse{to{box-shadow:0 0 65px #00dfff}}button{padding:14px 24px;border:1px solid #31dff5;border-radius:12px;background:#0d4962;color:white;font-size:16px}small,p{color:#a8c9d8;line-height:1.5}</style>
  <main class="card"><h2>MINHAJ AI</h2><p>PHONE MICROPHONE</p><div id="orb" class="orb">🎙️</div><button id="toggle">START MICROPHONE</button><p id="status">Tap Start and allow microphone access.</p><small>Keep this page open while speaking. Your spoken words are sent to your paired computer over its Wi-Fi hotspot.</small></main>
  <script>const token="\${token}",status=document.getElementById("status"),btn=document.getElementById("toggle"),orb=document.getElementById("orb");const SR=window.SpeechRecognition||window.webkitSpeechRecognition;let rec=null,running=false;
  async function send(text){try{await fetch("/transcript?token="+token,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({text})})}catch(e){status.textContent="Computer connection lost.";stop()}}
  function stop(){running=false;try{rec&&rec.stop()}catch{}orb.classList.remove("on");btn.textContent="START MICROPHONE"}
  btn.onclick=()=>{if(running){stop();status.textContent="Microphone stopped.";return}if(!SR){status.textContent="Speech recognition is not supported. Try Chrome on Android.";return}
  rec=new SR();rec.lang="bn-BD";rec.continuous=true;rec.interimResults=false;rec.onresult=e=>{for(let i=e.resultIndex;i<e.results.length;i++)if(e.results[i].isFinal){const t=e.results[i][0].transcript.trim();if(t){status.textContent="Sent: "+t;send(t)}}};rec.onerror=e=>{status.textContent="Microphone error: "+e.error;stop()};rec.onend=()=>{if(running)try{rec.start()}catch{stop()}};try{rec.start();running=true;orb.classList.add("on");btn.textContent="STOP MICROPHONE";status.textContent="Listening…"}catch(e){status.textContent=e.message;stop()}}</script></html>\`;
  const server=https.createServer({key:pems.private,cert:pems.cert},(req,res)=>{
    const url=new URL(req.url,"https://localhost");
    if(url.searchParams.get("token")!==token){res.writeHead(403);return res.end("Forbidden");}
    if(req.method==="GET"&&url.pathname==="/"){res.writeHead(200,{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store"});return res.end(page);}
    if(req.method==="POST"&&url.pathname==="/transcript"){let body="";req.on("data",chunk=>{body+=chunk;if(body.length>12000)req.destroy()});req.on("end",()=>{try{const data=JSON.parse(body),text=String(data.text||"").trim().slice(0,1000);if(text)onTranscript(text);res.writeHead(204);res.end()}catch{res.writeHead(400);res.end()}});return;}
    res.writeHead(404);res.end();
  });
  return new Promise((resolve,reject)=>{server.once("error",reject);server.listen(0,"0.0.0.0",()=>{const address=getLanAddress();if(!address){server.close();return reject(new Error("Wi-Fi/Hotspot network পাওয়া যায়নি।"))}const port=server.address().port;resolve({server,url:\`https://\${address}:\${port}/?token=\${token}\`,address,port})})});
}
module.exports={createPhoneMicServer};
