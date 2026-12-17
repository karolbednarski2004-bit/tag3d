// Browser test of the page without Google tiles (fake key): checks owner card, calibration panel and errors.
// Run: node tools/page.test.js <local Cesium Build/Cesium dir>
const {chromium}=require('playwright');const http=require('http');const fs=require('fs');const path=require('path');
const ROOT=path.join(__dirname,'..'),CES=process.argv[2];
const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.wasm':'application/wasm','.png':'image/png','.jpg':'image/jpeg'};
const srv=http.createServer((q,s)=>{const u=decodeURIComponent(q.url.split('?')[0]);const f=path.join(ROOT,u==='/'?'index.html':u);
 fs.readFile(f,(e,d)=>{if(e){s.statusCode=404;return s.end()}s.setHeader('content-type',mime[path.extname(f)]||'application/octet-stream');s.end(d)})}).listen(8902);
let n=0,fail=0;const ok=(c,m)=>{n++;if(!c){fail++;console.log('FAIL',m)}};
(async()=>{
 const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 async function open(qs,vp){const ctx=await b.newContext({viewport:vp||{width:390,height:844}});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(String(e)));
  await p.route('https://cdn.jsdelivr.net/npm/cesium@1.120.0/Build/Cesium/**',rt=>{const rel=new URL(rt.request().url()).pathname.replace('/npm/cesium@1.120.0/Build/Cesium/','');
   fs.readFile(path.join(CES,rel),(e,d)=>e?rt.fulfill({status:404}):rt.fulfill({status:200,body:d,contentType:mime[path.extname(rel)]||'application/octet-stream'}))});
  await p.route('https://fonts.googleapis.com/**',rt=>rt.fulfill({status:200,body:'',contentType:'text/css'}));
  await p.route('https://tile.googleapis.com/**',rt=>rt.fulfill({status:400,body:'{"error":{"message":"API key not valid"}}',contentType:'application/json'}));
  await p.goto('http://localhost:8902/'+qs);await p.waitForTimeout(3000);return {p,ctx,errs};}
 const K='key=AIzaFAKE';
 let {p,ctx,errs}=await open('?'+K+'&villa=H1-001');
 let t=await p.textContent('#sheet');
 ok(t.includes('Villa 1 · Harmony 1'),'owner card title: '+t.slice(0,60));
 ok(t.includes('AED 400,000 a year (Apr 2026)'),'own rent shown');
 ok(t.includes('Nearest 4-bed villas'),'comparables shown');
 ok(t.includes('being finalised'),'uncalibrated note shown');
 const wa=await p.getAttribute('#sheet a.wa','href');ok(wa.startsWith('https://wa.me/971585237727?text=')&&decodeURIComponent(wa).includes('villa 1 in Harmony 1'),'WhatsApp link');
 ok(errs.length===0,'no page errors: '+errs.join(' | '));await ctx.close();
 ({p,ctx,errs}=await open('?'+K+'&villa=H1-999'));ok((await p.textContent('#sheet')).includes('Villa not found'),'unknown villa');ok(errs.length===0,'no errors unknown villa');await ctx.close();
 ({p,ctx,errs}=await open('?'+K+'&villa=H2-024'));t=await p.textContent('#sheet');ok(t.includes('Villa 24 · Harmony 2')&&!t.includes('Bedrooms'),'H2 villa card without rent data');ok(errs.length===0,'no errors H2');await ctx.close();
 ({p,ctx,errs}=await open('?'+K+'&calibrate=h1',{width:1280,height:800}));t=await p.textContent('#calib');
 ok(t.includes('Place Harmony 1 villas')&&t.includes('Villas appear once 3 are placed'),'calibration panel');ok(await p.locator('#calibVilla option').count()===243,'243 villas to choose from');
 ok(errs.length===0,'no errors calibrate: '+errs.join(' | '));await ctx.close();
 ({p,ctx,errs}=await open('?'+K));ok(!(await p.isVisible('#sheet'))&&!(await p.isVisible('#calib')),'plain page shows no card');ok(errs.length===0,'no errors plain');await ctx.close();
 console.log(`${n-fail}/${n} checks passed`);await b.close();srv.close();process.exit(fail?1:0);})();
