const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const manifest = require('./extension/manifest.json');
const source = file => fs.readFileSync('extension/' + file, 'utf8');
const origin = 'https://connect.bracu.ac.bd';
const path = '/app/exam-controller/mark-entry/';
const events = {};
const event = name => ({addListener(fn) { events[name] = fn; }});
const live = new Set();
let mounts = 0, observer, tick, rendered = false;
const title = {textContent:'Fictional section', getClientRects:()=>[{}]};
const toolbar = {querySelector:()=>title,after(host) {
  mounts++;
  live.add(host);
  host.isConnected = true;
}};
const student = {value:''};
const page = {
  querySelector:q=>q==='app-toolbar h1'?title:q==='app-toolbar'?toolbar:student,
  addEventListener(){},removeEventListener(){}
};
const document = {
  querySelectorAll:q=>rendered && q==='app-'+location.pathname.split('/')[4] ? [page] : [],
  getElementById:()=>[...live][0],
  createElement:()=>({
    dataset:{},remove(){live.delete(this);this.isConnected=false;},
    attachShadow(){
      const controls = {};
      return this.root = {querySelector:q=>controls[q]??={replaceChildren(){}}};
    }
  })
};
const location = new URL(origin+'/app/');
const runtime = {id:'test',getManifest:()=>manifest,onInstalled:event('install'),onStartup:event('startup')};
const content = vm.createContext({document,location,chrome:{runtime},
  window:{addEventListener(){},removeEventListener(){}},
  MutationObserver:class {constructor(cb){observer=cb} observe(){} disconnect(){}},
  setInterval:cb=>{tick=cb},clearInterval(){},setTimeout(){},clearTimeout(){}
});
let calls = 0;
const chrome = {runtime,tabs:{onUpdated:event('update'),query:async()=>[{id:1,url:location.href}]},
  scripting:{async executeScript({target,func,files}){
    calls++;
    if(func) return [{documentId:'doc',result:vm.runInContext('('+func+')()',content)}];
    assert.equal(target.documentIds[0],'doc');
    assert.deepEqual(files,manifest.content_scripts[0].js);
    for(const f of files.slice(-3)) vm.runInContext(source(f),content);
  }}};
vm.runInNewContext(source(manifest.background.service_worker),{chrome,URL,console});
const update=async()=>{
  events.update(1,{url:location.href},{status:'complete'});
  await new Promise(resolve=>setImmediate(resolve));
};
(async()=>{
  await events.install();
  events.update(1,{url:'https://example.org'+path+'final/1/1'},{});
  assert.equal(calls,0);
  location.pathname=path+'final/1/1';
  await update(); // A tab without the static script enters a form.
  assert.equal(calls,2);
  assert.equal(live.size,0);
  rendered=true;
  observer();
  const first=document.getElementById();
  assert.match(first.root.innerHTML,/Total marks column/);
  assert.match(first.root.innerHTML,/id="replace" checked/);
  assert.equal(first.root.querySelector('#file').disabled,true);
  student.value='99000001-Demo';
  observer();
  assert.equal(first.root.querySelector('#file').disabled,false);
  await events.startup();
  await update();
  assert.equal(mounts,1);
  first.remove();
  tick();
  assert.equal(live.size,1);
  location.pathname='/app/';
  tick();
  assert.equal(live.size,0);
  location.pathname=path+'non-numeric/3/2';
  await update();
  assert.match(document.getElementById().root.innerHTML,/Grade column/);
  assert.match(document.getElementById().root.innerHTML,/id="replace" checked/);
  assert.equal(live.size,1);
  console.log('First navigation, delayed form, remount, route switch and duplicate checks passed');
})().catch(error=>{console.error(error);process.exitCode=1});
