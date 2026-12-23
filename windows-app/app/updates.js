'use strict';
/* Deck versions: the app itself rarely changes. The deck is one HTML file that can be swapped at any time. */
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const FEED_OK=u=>{ try{const x=new URL(u);return x.protocol==='https:'&&(x.hostname==='raw.githubusercontent.com'||/\.(github\.io|pages\.dev)$/.test(x.hostname));}catch(e){return false;} };
function cmp(a,b){ const x=a.split('.').map(Number),y=b.split('.').map(Number); for(let i=0;i<Math.max(x.length,y.length);i++){const d=(x[i]||0)-(y[i]||0);if(d)return d;} return 0; }
/* Read the version from inside the file, so a browser renaming it to "(1)" does not matter. */
function inspect(html){
  if(html.length<5e4||html.length>4e7)return null;
  const m=/<h1>Club setup<small>alpha v(\d+\.\d+(?:\.\d+)?)<\/small>/.exec(html);
  if(!m||!html.includes('function clubEngine')||!html.trimEnd().endsWith('</html>'))return null;
  const f=/<meta name="club:feed" content="([^"]+)">/.exec(html); return {version:m[1],feed:f&&FEED_OK(f[1])?f[1]:null};
}
class Decks{
  constructor(dir,builtin){ this.dir=dir;this.builtin=builtin;this.stateFile=path.join(dir,'state.json'); fs.mkdirSync(dir,{recursive:true}); try{this.state=JSON.parse(fs.readFileSync(this.stateFile,'utf8'));}catch(e){this.state={};} if(!this.state||typeof this.state!=='object')this.state={}; }
  save(){ const t=this.stateFile+'.tmp'; fs.writeFileSync(t,JSON.stringify(this.state)); fs.renameSync(t,this.stateFile); }
  list(){ const out=[]; const add=(file,builtin)=>{ try{const i=inspect(fs.readFileSync(file,'utf8'));if(i&&!out.some(o=>o.version===i.version))out.push({...i,file,builtin});}catch(e){} };
    for(const f of fs.readdirSync(this.dir))if(/^deck_v[\d.]+\.html$/.test(f))add(path.join(this.dir,f),false); add(this.builtin,true); return out.sort((a,b)=>cmp(b.version,a.version)); }
  newest(){ return this.list()[0]; }
  active(){ const l=this.list(); return l.find(d=>d.version===this.state.active)||l[0]; }
  use(v){ this.state.previous=this.active().version; this.state.active=v; this.save(); }
  install(html){ const i=inspect(html); if(!i)throw new Error('That file is not a Club Setup deck, or it did not download completely.'); const f=path.join(this.dir,'deck_v'+i.version+'.html'),t=f+'.tmp'; fs.writeFileSync(t,html); fs.renameSync(t,f); this.use(i.version); return i; }
  rollback(){ const bad=this.state.active,l=this.list().filter(d=>d.version!==bad),p=l.find(d=>d.version===this.state.previous)||l[0]; if(bad&&p){ try{fs.unlinkSync(path.join(this.dir,'deck_v'+bad+'.html'));}catch(e){} this.state.active=p.version;this.save(); return p; } return null; }
  /* Newest deck file sitting in a folder such as Downloads, only if it beats everything installed. */
  scan(folder){ let best=null; let names=[]; try{names=fs.readdirSync(folder);}catch(e){return null;} for(const n of names){ if(!/^dj_club_setup.*\.html?$/i.test(n))continue; try{const p=path.join(folder,n);if(fs.statSync(p).size>4e7)continue;const html=fs.readFileSync(p,'utf8'),i=inspect(html);if(i&&(!best||cmp(i.version,best.version)>0))best={...i,html,path:p};}catch(e){} } return best&&cmp(best.version,this.newest().version)>0?best:null; }
  async online(feed,get){ const j=JSON.parse(await get(feed)); if(!j||!/^\d+\.\d+(\.\d+)?$/.test(j.version)||!/^[0-9a-f]{64}$/.test(j.sha256)||typeof j.file!=='string')throw new Error('The update list could not be read.'); if(cmp(j.version,this.newest().version)<=0)return null; return {version:j.version,notes:String(j.notes||'').slice(0,600),fetch:async()=>{ const u=new URL(j.file,feed); if(u.origin!==new URL(feed).origin)throw new Error('The update points somewhere unexpected.'); const html=await get(u.href); if(crypto.createHash('sha256').update(html,'utf8').digest('hex')!==j.sha256)throw new Error('The download did not match its checksum.'); const i=inspect(html); if(!i||i.version!==j.version)throw new Error('The download is not the version it claims to be.'); return html; }}; }
}
module.exports={Decks,inspect,cmp,FEED_OK};
