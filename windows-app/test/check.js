// Installs nothing itself: drives the already installed app the way a person would.
const {chromium}=require('playwright-core'),{spawn,execFileSync}=require('child_process'),fs=require('fs');
const exe=process.argv[2],from=process.argv[3],want=JSON.parse(fs.readFileSync('../latest.json','utf8')).version,out=process.argv[4];
const W=t=>new Promise(r=>setTimeout(r,t));let bad=0;const ok=(n,v,x)=>{if(!v)bad++;console.log((v?'PASS ':'FAIL ')+n+(x!==undefined?'  '+x:''));};
const ps=c=>execFileSync('powershell',['-NoProfile','-Command',c]).toString().trim();
const shot=f=>{try{ps("Add-Type -AssemblyName System.Windows.Forms,System.Drawing;$b=[System.Windows.Forms.Screen]::PrimaryScreen.Bounds;$i=New-Object System.Drawing.Bitmap $b.Width,$b.Height;[System.Drawing.Graphics]::FromImage($i).CopyFromScreen(0,0,0,0,$i.Size);$i.Save('"+out+'\\'+f+"')");}catch(e){console.log('no screenshot',e.message.split('\n')[0]);}};
async function open(){const c=spawn(exe,['--remote-debugging-port=9333'],{detached:true,stdio:'ignore'});c.unref();for(let i=0;i<40;i++){await W(1000);try{const b=await chromium.connectOverCDP('http://127.0.0.1:9333');const p=b.contexts()[0].pages()[0];if(p&&await p.evaluate(()=>!!window.__club))return {b,p};}catch(e){}}throw new Error('the app did not open');}
const ver=p=>p.evaluate(()=>document.querySelector('h1 small').textContent.replace('alpha v',''));
const close=()=>{try{ps("Get-Process 'Club Setup' -ErrorAction SilentlyContinue | Stop-Process -Force");}catch(e){}};
(async()=>{
  let {p}=await open();const v0=await ver(p);ok('opens with the version it shipped with',v0===from,v0);
  if(want!==from){ await W(6000);shot('1_update_offer.png');
    ps("$s=New-Object -ComObject WScript.Shell;[void]$s.AppActivate('Club Setup');Start-Sleep -Milliseconds 500;$s.SendKeys('{ENTER}')");
    let v='';for(let i=0;i<30&&v!==want;i++){await W(1000);try{v=await ver(p);}catch(e){}} ok('update offered online, accepted and installed',v===want,v); await W(2500);shot('2_after_update.png'); }
  await p.evaluate(()=>document.querySelector('#demo').click());await p.waitForFunction(()=>__club.D.every(d=>d.trk&&!d.busy),null,{timeout:120000});ok('demo tracks load',true);
  await p.evaluate(async()=>{const w=t=>new Promise(r=>setTimeout(r,t));await __club.A.ctx.resume().catch(()=>{});__club.play(0);await w(1500);__club.play(1);await w(2500);});
  const s=await p.evaluate(()=>({fallback:!!__club.A.fallback,state:__club.A.ctx.state,pos:__club.A.r?__club.A.r[0]/__club.A.sr:0,sr:__club.A.sr}));ok('good audio path in use',!s.fallback);console.log('INFO audio',JSON.stringify(s));shot('3_playing.png');
  close();await W(2500);({p}=await open());const v2=await ver(p);ok('still on that version after a restart',v2===want,v2);close();
  process.exit(bad?1:0);
})().catch(e=>{console.log('STOPPED',e.message);shot('9_failed.png');close();process.exit(1);});
