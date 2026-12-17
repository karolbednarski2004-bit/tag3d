const {chromium}=require('playwright');const http=require('http');const fs=require('fs');const path=require('path');
const ROOT=process.argv[2], CES=process.argv[3], QS=process.argv[4]||'', SHOT=process.argv[5]||'';
const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.wasm':'application/wasm','.png':'image/png','.jpg':'image/jpeg','.glsl':'text/plain'};
const srv=http.createServer((q,s)=>{const u=decodeURIComponent(q.url.split('?')[0]);const f=path.join(ROOT,u==='/'?'index.html':u);
 fs.readFile(f,(e,d)=>{if(e){s.statusCode=404;return s.end()}s.setHeader('content-type',mime[path.extname(f)]||'application/octet-stream');s.end(d)})}).listen(8901);
(async()=>{
 const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'],proxy:process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY,bypass:'localhost,127.0.0.1'}:undefined});
 const ctx=await b.newContext({viewport:{width:390,height:844},ignoreHTTPSErrors:true});const p=await ctx.newPage();
 const errs=[],reqs={};p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{if(m.type()==='error')errs.push('console: '+m.text().slice(0,200))});
 p.on('response',r=>{const h=new URL(r.url()).host;reqs[h]=reqs[h]||{};reqs[h][r.status()]=(reqs[h][r.status()]||0)+1});
 await p.route('https://cdn.jsdelivr.net/npm/cesium@1.120.0/Build/Cesium/**',rt=>{const rel=new URL(rt.request().url()).pathname.replace('/npm/cesium@1.120.0/Build/Cesium/','');const f=path.join(CES,rel);
   fs.readFile(f,(e,d)=>e?rt.fulfill({status:404}):rt.fulfill({status:200,body:d,contentType:mime[path.extname(f)]||'application/octet-stream'}))});
 await p.route('https://fonts.googleapis.com/**',rt=>rt.fulfill({status:200,body:'',contentType:'text/css'}));
 await p.goto('http://localhost:8901/'+QS);await p.waitForTimeout(+process.env.WAIT||8000);
 const st=await p.evaluate(()=>{const s=document.getElementById('status');return {gone:s.classList.contains('gone'),text:s.innerText.replace(/\n/g,' | ')}});
 const info=await p.evaluate(()=>({cesium:typeof Cesium,chips:document.querySelectorAll('#chips button').length,webgl:!!document.createElement('canvas').getContext('webgl2')}));
 console.log(JSON.stringify({qs:QS,status:st,info,errs:errs.slice(0,6),hosts:reqs},null,1));
 if(SHOT)await p.screenshot({path:SHOT});
 await b.close();srv.close();})();
