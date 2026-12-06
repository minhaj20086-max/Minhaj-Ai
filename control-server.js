'use strict';
// MINHAJ AI LAN remote-control bridge (Windows only).
// Pairing PIN is generated at startup; control is accepted only with that PIN.
const http = require('http');
const crypto = require('crypto');
const { spawn } = require('child_process');
const os = require('os');

const PIN = String(crypto.randomInt(100000, 1000000));
const PORT = Number(process.env.MINHAJ_CONTROL_PORT || 8765);
const allowed = new Set(['LEFT','RIGHT','UP','DOWN','ENTER','ESC','BACKSPACE','TAB','SPACE','CTRL','ALT','SHIFT']);
const keyMap = {LEFT:0x25,UP:0x26,RIGHT:0x27,DOWN:0x28,ENTER:0x0D,ESC:0x1B,BACKSPACE:0x08,TAB:0x09,SPACE:0x20,CTRL:0x11,ALT:0x12,SHIFT:0x10};

const psScript = String.raw`
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public class MinhajInput {
 [StructLayout(LayoutKind.Sequential)] public struct INPUT { public uint type; public MOUSEKEYBDHARDWAREINPUT U; }
 [StructLayout(LayoutKind.Explicit)] public struct MOUSEKEYBDHARDWAREINPUT { [FieldOffset(0)] public MOUSEINPUT mi; [FieldOffset(0)] public KEYBDINPUT ki; }
 [StructLayout(LayoutKind.Sequential)] public struct MOUSEINPUT { public int dx,dy; public uint mouseData,dwFlags,time; public IntPtr dwExtraInfo; }
 [StructLayout(LayoutKind.Sequential)] public struct KEYBDINPUT { public ushort wVk,wScan; public uint dwFlags,time; public IntPtr dwExtraInfo; }
 [DllImport("user32.dll",SetLastError=true)] static extern uint SendInput(uint n, INPUT[] p, int cb);
 [DllImport("user32.dll")] static extern bool SetCursorPos(int X,int Y);
 [DllImport("user32.dll")] static extern bool GetCursorPos(out POINT p);
 [StructLayout(LayoutKind.Sequential)] public struct POINT { public int X,Y; }
 public static void Move(int x,int y){ POINT p; GetCursorPos(out p); SetCursorPos(Math.Max(0,Math.Min(32767,p.X+x)),Math.Max(0,Math.Min(32767,p.Y+y))); }
 public static void Click(bool right){ INPUT i=new INPUT(); i.type=0; i.U.mi.dwFlags=right?0x0008u:0x0002u; SendInput(1,new INPUT[]{i},Marshal.SizeOf(typeof(INPUT))); i.U.mi.dwFlags=right?0x0010u:0x0004u; SendInput(1,new INPUT[]{i},Marshal.SizeOf(typeof(INPUT))); }
 public static void Wheel(int delta){ INPUT i=new INPUT(); i.type=0; i.U.mi.dwFlags=0x0800; i.U.mi.mouseData=(uint)delta; SendInput(1,new INPUT[]{i},Marshal.SizeOf(typeof(INPUT))); }
 public static void Key(int vk,bool up){ INPUT i=new INPUT(); i.type=1; i.U.ki.wVk=(ushort)vk; i.U.ki.dwFlags=up?2u:0u; SendInput(1,new INPUT[]{i},Marshal.SizeOf(typeof(INPUT))); }
}
"@
`;

function runPS(call) {
  return new Promise((resolve,reject)=>{
    const child=spawn('powershell.exe',['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-Command',psScript+'; '+call],{windowsHide:true});
    let err=''; child.stderr.on('data',d=>err+=d);
    child.on('error',reject); child.on('close',code=>code===0?resolve():reject(new Error(err||'Windows input command failed')));
  });
}
function send(res,status,obj){res.writeHead(status,{'Content-Type':'application/json','Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'Content-Type','Access-Control-Allow-Methods':'GET,POST,OPTIONS','Cache-Control':'no-store'});res.end(JSON.stringify(obj));}
const server=http.createServer(async(req,res)=>{
 if(req.method==='OPTIONS'){send(res,204,{});return;}
 if(req.method==='GET'&&req.url==='/health'){send(res,200,{ok:true,paired:false,service:'MINHAJ AI Control Bridge'});return;}
 if(req.method!=='POST'||req.url!=='/input'){send(res,404,{error:'Not found'});return;}
 let raw='';req.on('data',c=>{raw+=c;if(raw.length>4096)req.destroy();});
 req.on('end',async()=>{
  try{
   const d=JSON.parse(raw||'{}');
   if(d.pin!==PIN){send(res,401,{error:'Wrong pairing PIN'});return;}
   let action='';
   if(d.type==='move'){const x=Math.max(-300,Math.min(300,Math.round(Number(d.dx)||0)));const y=Math.max(-300,Math.min(300,Math.round(Number(d.dy)||0)));action='[MinhajInput]::Move('+x+','+y+')';}
   else if(d.type==='click'){action='[MinhajInput]::Click($false)';}
   else if(d.type==='rightClick'){action='[MinhajInput]::Click($true)';}
   else if(d.type==='wheel'){const n=Math.max(-1200,Math.min(1200,Math.round(Number(d.delta)||0)));action='[MinhajInput]::Wheel('+n+')';}
   else if(d.type==='key'&&allowed.has(String(d.key||'').toUpperCase())){const vk=keyMap[String(d.key).toUpperCase()];action='[MinhajInput]::Key('+vk+',$false); [MinhajInput]::Key('+vk+',$true)';}
   else {send(res,400,{error:'Unsupported input'});return;}
   await runPS(action);send(res,200,{ok:true});
  }catch(e){send(res,500,{error:'Control action failed'});}
 });
});
const lanAddresses=[];
server.listen(PORT,'0.0.0.0',()=>{
 const nets=os.networkInterfaces();const ips=lanAddresses;
 for(const list of Object.values(nets))for(const n of list||[])if(n.family==='IPv4'&&!n.internal)ips.push(n.address);
 console.log('MINHAJ AI Control Bridge running. Pairing PIN: '+PIN);
 console.log('Connect from the same trusted Wi-Fi: '+ips.map(ip=>'http://'+ip+':'+PORT).join(' | '));
});
module.exports={server,pin:PIN,port:PORT,get addresses(){return lanAddresses;}};
appCleanup();
function appCleanup(){process.on('SIGINT',()=>server.close(()=>process.exit(0)));process.on('SIGTERM',()=>server.close(()=>process.exit(0)));}
