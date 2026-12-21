// Real-tile visitor test (needs a Cesium ion token added by the proxy for api.cesium.com).
// Run: node tools/user.test.js <project dir> <local Cesium Build/Cesium dir> <screenshot dir> [all|desk|owner|calib|pin]
const {chromium}=require('playwright');const http=require('http');const fs=require('fs');const path=require('path');
const ROOT=process.argv[2],CES=process.argv[3],OUT=process.argv[4],STEP=process.argv[5]||'all';
const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.wasm':'application/wasm','.jpg':'image/jpeg','.png':'image/png'};
const srv=http.createServer((q,s)=>{const u=decodeURIComponent(q.url.split('?')[0]);const f=path.join(ROOT,u==='/'?'index.html':u);fs.readFile(f,(e,d)=>{if(e){s.statusCode=404;return s.end()}s.setHeader('content-type',mime[path.extname(f)]||'application/octet-stream');s.end(d)})}).listen(8920);
let n=0,fail=0;const ok=(c,m)=>{n++;console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++};
(async()=>{
 const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'],proxy:{server:process.env.HTTPS_PROXY,bypass:'localhost,127.0.0.1'}});
 async function open(qs,vp){const ctx=await b.newContext({viewport:vp,ignoreHTTPSErrors:true,permissions:['clipboard-read','clipboard-write']});const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push(String(e)));
  await p.route('https://cdn.jsdelivr.net/npm/cesium@1.120.0/Build/Cesium/**',rt=>{const rel=new URL(rt.request().url()).pathname.replace('/npm/cesium@1.120.0/Build/Cesium/','');fs.readFile(path.join(CES,rel),(e,d)=>e?rt.fulfill({status:404}):rt.fulfill({status:200,body:d,contentType:mime[path.extname(rel)]||'application/octet-stream'}))});
  await p.route('https://api.cesium.com/**',rt=>{const u=new URL(rt.request().url());u.searchParams.delete('access_token');rt.continue({url:u.toString()})});
  await p.route('https://assets.ion.cesium.com/**',rt=>rt.fulfill({status:200,body:'',contentType:'image/svg+xml'}));
  await p.goto('http://localhost:8920/'+qs);
  await p.waitForFunction(()=>document.getElementById('status').classList.contains('gone'),null,{timeout:120000}).catch(()=>{});
  return {p,ctx,errs};}
 const settle=async p=>{for(let i=0;i<60;i++){const done=await p.evaluate(()=>{const v=window.__viewer;const t=v&&v.scene.primitives.get(0);return !!(t&&t.tilesLoaded)});if(done)break;await p.waitForTimeout(1000)}await p.waitForTimeout(1200)};
 const cam=p=>p.evaluate(()=>{const c=window.__viewer.camera.positionCartographic;return {lon:c.longitude*180/Math.PI,lat:c.latitude*180/Math.PI,h:c.height}});
 const D={width:1280,height:800},P={width:390,height:844};
 if(STEP==='all'||STEP==='desk'){
  let {p,ctx,errs}=await open('?ion=proxy-injected',D);await settle(p);await p.screenshot({path:OUT+'/desk-start.png'});
  ok(await p.evaluate(()=>document.getElementById('status').classList.contains('gone')),'loading cover goes away');
  const chips=p.locator('#chips button');const nc=await chips.count();ok(nc===9,'9 place buttons');
  for(let i=0;i<nc;i++){await chips.nth(i).click();await p.waitForTimeout(250)}   // impatient visitor
  await p.waitForTimeout(3500);ok(await p.locator('#chips button.on').count()===1,'exactly one button highlighted after rapid taps');
  ok((await p.locator('#chips button.on').textContent())==='Harmony 2','last tapped button wins');
  await settle(p);await p.screenshot({path:OUT+'/desk-harmony2.png'});
  // drag to pan
  const c0=await cam(p);await p.mouse.move(640,500);await p.mouse.down();await p.mouse.move(400,420,{steps:12});await p.mouse.up();await p.waitForTimeout(600);
  const c1=await cam(p);ok(Math.hypot(c1.lon-c0.lon,c1.lat-c0.lat)>1e-5,'dragging moves the view');
  // zoom hard in: never below ~40 m over the ground
  await p.mouse.move(640,450);for(let i=0;i<60;i++){await p.mouse.wheel(0,-600);await p.waitForTimeout(25)}await p.waitForTimeout(1500);
  const zin=await cam(p);zin.ground=await p.evaluate(()=>{const v=window.__viewer;const c=v.camera.positionCartographic;const g=v.scene.sampleHeight(new Cesium.Cartographic(c.longitude,c.latitude));return g});console.log('  ground height under camera:',zin.ground);zin.h=zin.h-(zin.ground||0);console.log('  height after zooming in:',Math.round(zin.h),'m');
  ok(zin.h>30,'zooming in stops above the roofs');
  await settle(p);await p.screenshot({path:OUT+'/desk-zoomed-in.png'});
  for(let i=0;i<80;i++){await p.mouse.wheel(0,800);await p.waitForTimeout(25)}await p.waitForTimeout(1500);
  const zout=await cam(p);console.log('  height after zooming out:',Math.round(zout.h),'m');ok(zout.h<12000,'zooming out stops at about 9 km');
  // idle orbit starts after 8 s, stops on touch
  await chips.nth(1).click();await p.waitForTimeout(4000);const a=await cam(p);await p.waitForTimeout(11000);const bb=await cam(p);
  ok(Math.hypot(bb.lon-a.lon,bb.lat-a.lat)>2e-5,'slow orbit starts when left alone');
  await p.mouse.move(600,400);await p.mouse.down();await p.mouse.up();await p.waitForTimeout(300);const c2=await cam(p);await p.waitForTimeout(3000);const c3=await cam(p);
  ok(Math.hypot(c3.lon-c2.lon,c3.lat-c2.lat)<1e-7,'orbit stops as soon as the visitor touches the map');
  await p.setViewportSize({width:820,height:1100});await p.waitForTimeout(1500);await p.setViewportSize(D);await p.waitForTimeout(800);
  ok(errs.length===0,'no errors on desktop: '+errs.join(' | '));await ctx.close();
 }
 if(STEP==='all'||STEP==='owner'){
  let {p,ctx,errs}=await open('?ion=proxy-injected&villa=H1-001',P);await settle(p);await p.waitForTimeout(3000);await settle(p);
  await p.screenshot({path:OUT+'/phone-owner-uncalibrated.png'});
  const c=await cam(p);ok(Math.abs(c.lon-55.2306)<0.02&&Math.abs(c.lat-25.0229)<0.02,'owner page flies to Harmony 1 while not calibrated');
  ok((await p.textContent('#sheet')).includes('Villa 1 · Harmony 1'),'owner card shown');
  const h0=(await p.locator('#sheet').boundingBox()).height;await p.click('#sheet .min');await p.waitForTimeout(300);const h1=(await p.locator('#sheet').boundingBox()).height;await p.screenshot({path:OUT+'/phone-owner-hidden.png'});ok(h1<h0/2,'Hide shrinks the card ('+Math.round(h0)+' -> '+Math.round(h1)+')');ok(await p.locator('#sheet a.wa').isVisible(),'WhatsApp button stays visible');await p.click('#sheet .min');await p.waitForTimeout(300);ok(Math.abs((await p.locator('#sheet').boundingBox()).height-h0)<2,'Show restores the card');ok(errs.length===0,'no errors owner page: '+errs.join(' | '));await ctx.close();
 }
 if(STEP==='all'||STEP==='calib'){
  let {p,ctx,errs}=await open('?ion=proxy-injected&calibrate=h1',D);await settle(p);await p.waitForTimeout(2500);await settle(p);
  await p.screenshot({path:OUT+'/desk-calibrate-start.png'});
  const pick=async(k,x,y)=>{await p.selectOption('#calibVilla',k);await p.mouse.dblclick(x,y);await p.waitForTimeout(700)};
  await pick('001',500,350);await pick('045',800,500);await pick('221',450,560);
  const t=await p.textContent('#calib');ok(/Villa 1/.test(t)&&/Villa 45/.test(t)&&/Villa 221/.test(t),'three picked villas listed');
  ok(/off by/.test(t),'shows how far off each point is');
  const ents=await p.evaluate(()=>window.__viewer.entities.values.length);ok(ents>=243,'all 243 villas drawn after 3 points ('+ents+')');
  await settle(p);await p.screenshot({path:OUT+'/desk-calibrate-dots.png'});
  await p.click('text=Copy calibration');await p.waitForTimeout(400);
  const clip=await p.evaluate(()=>navigator.clipboard.readText()).catch(()=>'');let js=null;try{js=JSON.parse(clip)}catch(_){}
  ok(js&&js.h1&&js.h1.length===3&&js.h1.every(q=>q.k&&q.lon>55&&q.lat>25),'copied calibration is valid JSON with 3 points');
  await p.click('text=Undo last');await p.waitForTimeout(300);const li=await p.locator('#calib ol li').allTextContents();ok(li.length===2&&!li.some(t=>/Villa 221/.test(t)),'undo removes the last point');
  ok(errs.length===0,'no errors calibrating: '+errs.join(' | '));
  fs.writeFileSync(OUT+'/test-calibration.json',clip);await ctx.close();
 }
 if(STEP==='all'||STEP==='pin'){
  let {p,ctx,errs}=await open('?ion=proxy-injected&pin',D);await settle(p);await p.mouse.dblclick(640,430);await p.waitForTimeout(600);
  const t=await p.textContent('#coord');ok(/^Pin: 25\.\d{6}, 55\.\d{6}$/.test(t),'pin mode shows coordinates: '+t);ok(errs.length===0,'no errors pin mode');await ctx.close();
 }
 console.log(`${n-fail}/${n} checks passed`);await b.close();srv.close();process.exit(fail?1:0);})();
