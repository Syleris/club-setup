'use strict';
const {app,BrowserWindow,Menu,dialog,protocol,session,shell,net,powerSaveBlocker}=require('electron');
const fs=require('fs'),path=require('path'); const {Decks}=require('./updates.js');
const HOME='app://club/';
if(process.env.CLUB_DATA&&!app.isPackaged)app.setPath('userData',process.env.CLUB_DATA);
app.commandLine.appendSwitch('autoplay-policy','no-user-gesture-required');
app.setAppUserModelId('local.clubsetup.app');
protocol.registerSchemesAsPrivileged([{scheme:'app',privileges:{standard:true,secure:true,supportFetchAPI:true}}]);
let win=null,decks=null,asking=false; const declined=new Set();
if(!app.requestSingleInstanceLock())app.quit(); else app.on('second-instance',()=>{if(win){if(win.isMinimized())win.restore();win.focus();}});

const CSP="default-src 'none'; script-src 'unsafe-inline' blob: data:; style-src 'unsafe-inline'; font-src data:; img-src data: blob:; media-src blob: mediastream:; worker-src blob:; form-action 'none'; base-uri 'none'";
const box=o=>dialog.showMessageBox(win,{noLink:true,title:'Club Setup',...o});
const playing=()=>win&&win.webContents.isCurrentlyAudible();
const downloads=()=>process.env.CLUB_DOWNLOADS&&!app.isPackaged?process.env.CLUB_DOWNLOADS:app.getPath('downloads');

async function openDeck(){
  const d=decks.active(); menu(); await win.loadURL(HOME).catch(()=>{}); win.setTitle('Club Setup v'+d.version);
  // a deck that does not start is removed and the last good one comes back
  let ok=false; for(let i=0;i<20&&!ok;i++){ await new Promise(r=>setTimeout(r,250)); try{ok=await win.webContents.executeJavaScript('!!window.__club');}catch(e){} }
  if(!ok&&!d.builtin){ const p=decks.rollback(); await box({type:'warning',message:'Version '+d.version+' did not start, so version '+p.version+' is back.',buttons:['OK']}); return openDeck(); }
  return d;
}
async function install(html){ const i=decks.install(html); await openDeck(); return i; }
async function offer(u,where){
  asking=true; try{ const r=await box({type:'info',message:'Version '+u.version+' is ready to install',detail:(u.notes?u.notes+'\n\n':'')+where+' You have version '+decks.active().version+'. Your cues and settings stay as they are.',buttons:['Install','Not now'],defaultId:0,cancelId:1});
    if(r.response!==0){declined.add(u.version);return false;} await install(u.html||await u.fetch()); return true;
  }catch(e){ await box({type:'error',message:'The update was not installed.',detail:e.message,buttons:['OK']}); return false; } finally{asking=false;}
}
const get=async u=>{ const r=await net.fetch(u,{cache:'no-store',redirect:'error'}); if(!r.ok)throw new Error('The update server answered '+r.status+'.'); return r.text(); };
async function check(manual){
  if(asking||(!manual&&playing()))return;
  const l=decks.scan(downloads()); if(l&&(manual||!declined.has(l.version)))return offer(l,'It is in your Downloads folder.');
  const feed=decks.active().feed; let err=null; if(feed&&(manual||!check.last||Date.now()-check.last>36e5)){ check.last=Date.now(); try{const u=await decks.online(feed,get);if(u&&(manual||!declined.has(u.version)))return offer(u,'It was found online.');}catch(e){err=e;} }
  if(manual)await box({type:'info',message:err?'Could not check online.':'You have the latest version, '+decks.active().version+'.',detail:err?err.message:feed?'':'To update, download a newer deck file. This app looks in your Downloads folder.',buttons:['OK']});
}
async function fromFile(){ const r=await dialog.showOpenDialog(win,{title:'Install an update',defaultPath:downloads(),filters:[{name:'Deck file',extensions:['html','htm']}],properties:['openFile']}); if(r.canceled)return; try{const i=await install(fs.readFileSync(r.filePaths[0],'utf8'));await box({type:'info',message:'Now running version '+i.version+'.',buttons:['OK']});}catch(e){await box({type:'error',message:'The update was not installed.',detail:e.message,buttons:['OK']});} }
function menu(){
  const a=decks.active().version;
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    {label:'Updates',submenu:[{label:'Check for updates',click:()=>check(true)},{label:'Install from a file...',click:fromFile},{type:'separator'},{label:'Version',submenu:decks.list().map(d=>({label:d.version+(d.builtin?' (came with the app)':''),type:'radio',checked:d.version===a,click:()=>{if(d.version!==decks.active().version){decks.use(d.version);openDeck();}}}))}]},
    {label:'View',submenu:[{label:'Full screen',accelerator:'F11',click:()=>win.setFullScreen(!win.isFullScreen())}]},
    {label:'Close',submenu:[{label:'Close Club Setup',accelerator:'Alt+F4',click:()=>win.close()}]}
  ]));
}
app.whenReady().then(async()=>{
  decks=new Decks(path.join(app.getPath('userData'),'decks'),path.join(__dirname,'deck.html'));
  protocol.handle('app',q=>{ const u=new URL(q.url); if(u.hostname!=='club'||u.pathname!=='/')return new Response('',{status:404}); return new Response(fs.readFileSync(decks.active().file),{headers:{'content-type':'text/html; charset=utf-8','content-security-policy':CSP,'cache-control':'no-store'}}); });
  session.defaultSession.setSpellCheckerEnabled(false);
  const mine=u=>String(u||'').startsWith('app://club'),may=new Set(['media','speaker-selection','fullscreen','midi','midiSysex','clipboard-sanitized-write']);
  session.defaultSession.setPermissionRequestHandler((w,p,cb,d)=>cb(may.has(p)&&mine(d.requestingUrl)&&!(d.mediaTypes||[]).includes('video')));
  session.defaultSession.setPermissionCheckHandler((w,p,o)=>may.has(p)&&mine(o));
  session.defaultSession.on('will-download',(e,item)=>{ item.setSaveDialogOptions({defaultPath:path.join(app.getPath('music'),item.getFilename()),filters:[{name:'WAV audio',extensions:['wav']}]}); });
  win=new BrowserWindow({width:1440,height:920,minWidth:900,minHeight:600,backgroundColor:'#2a2a2e',show:false,icon:path.join(__dirname,'icon.png'),webPreferences:{contextIsolation:true,nodeIntegration:false,sandbox:true,backgroundThrottling:false,spellcheck:false}});
  win.on('page-title-updated',e=>e.preventDefault());
  win.webContents.on('will-navigate',(e,u)=>{if(!mine(u))e.preventDefault();}); win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
  win.webContents.on('will-prevent-unload',e=>{ if(dialog.showMessageBoxSync(win,{type:'question',title:'Club Setup',message:'Music is still playing or a recording is running.',detail:'Closing or updating now will stop it.',buttons:['Keep playing','Stop and continue'],defaultId:0,cancelId:0,noLink:true})===1)e.preventDefault(); });
  win.once('ready-to-show',()=>{win.maximize();win.show();}); powerSaveBlocker.start('prevent-display-sleep');
  if(!app.isPackaged)global.__t={decks,check,openDeck,install,win};
  await openDeck(); win.on('focus',()=>{setTimeout(()=>check(false),400);}); check(false);
});
app.on('window-all-closed',()=>app.quit());
