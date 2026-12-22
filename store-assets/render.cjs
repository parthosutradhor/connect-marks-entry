const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {execFile}=require('node:child_process');
const run=require('node:util').promisify(execFile);
const root=path.resolve(__dirname,'..');
const items=['01-import','02-preview','03-marks','04-summary','05-review'];
const prefix='/app/exam-controller/mark-entry/final/';
const allowed=new Set([...require('../extension/manifest.json').content_scripts[0].js,'icon-48.png']);
const server=http.createServer((req,res)=>{
 const name=req.url.slice('/extension/'.length);
 if(req.url.startsWith(prefix)&&items.includes(req.url.slice(prefix.length))){
   res.setHeader('Content-Type','text/html; charset=utf-8');
   res.end(fs.readFileSync(path.join(__dirname,'capture.html')));
 }else if(req.url.startsWith('/extension/')&&allowed.has(name)){
   res.setHeader('Content-Type',name.endsWith('.js')?'application/javascript':'image/png');
   res.end(fs.readFileSync(path.join(root,'extension',name)));
 }else res.writeHead(404).end();
});
server.listen(0,'127.0.0.1',async()=>{
 const profile=fs.mkdtempSync(path.join(require('os').tmpdir(),'marks-render-'));
 try{
   for(const name of items){
     const target=path.join(__dirname,'screenshots',name+'.png');
     await run('C:/Program Files/Google/Chrome/Application/chrome.exe',[
       '--headless','--disable-background-networking','--no-first-run','--disable-extensions',
       '--user-data-dir='+profile,'--window-size=1280,800','--hide-scrollbars',
       '--force-device-scale-factor=1','--virtual-time-budget=5000','--screenshot='+target,
       'http://127.0.0.1:'+server.address().port+prefix+name],{windowsHide:true,timeout:25000});
     const png=fs.readFileSync(target);
     console.log(name,png.readUInt32BE(16),png.readUInt32BE(20),png.length);
   }
 }finally{server.close();}
});
