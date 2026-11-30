'use strict';
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const base = process.argv[2] || __dirname;
const source = fs.readFileSync(base + '/main.cjs', 'utf8');
const handlers = new Map(), submitted = [], paths = new Map();
const queues = [{name:'PPTII-A'},{name:'Xprinter LAN .11'}];
let windows = [], release = [];
const event = {};
function Window(){
  this.webContents = {mainFrame:{url:'https://pos.cours.ge/tables'}, setWindowOpenHandler(){}, on(){},
    getPrintersAsync:async()=>queues,
    print(opts, cb){submitted.push(opts);release.push(cb);}
  };
  this.loadURL = async url => {this.url=url;};
  this.isDestroyed = () => false;
  this.destroy = () => {};
  windows.push(this);
}
const fakeFs = {readFileSync(p){return paths.get(p) ?? JSON.stringify({kitchen:'PPTII-A',bar:'Xprinter LAN .11'});},mkdirSync(){},
  existsSync(p){return paths.has(p);},writeFileSync(p,v){paths.set(p,v);},renameSync(a,b){paths.set(b,paths.get(a));paths.delete(a);}};
const electron = {app:{requestSingleInstanceLock:()=>true,hasSingleInstanceLock:()=>true,whenReady:async()=>{},getPath:k=>'/tmp/'+k,quit(){},on(){}},
  BrowserWindow: Window, dialog:{showErrorBox(...v){throw new Error(v.join(' '));}},
  ipcMain:{handle(k,f){handlers.set(k,f);}},session:{fromPartition:()=>({setPermissionCheckHandler(){},setPermissionRequestHandler(){}})}};
vm.runInNewContext(source,{require:n=>n==='electron'?electron:n==='node:fs'?fakeFs:n.startsWith('./')?require(base+'/'+n.slice(2)):require(n),
  __dirname:base,setTimeout,clearTimeout,URL});
(async()=>{
 await new Promise(setImmediate);
 event.sender=windows[0].webContents; event.senderFrame=event.sender.mainFrame;
 assert.equal(await handlers.get('pos-print:ready')(event),true);
 await assert.rejects(handlers.get('pos-print:ready')({...event,senderFrame:{url:'https://example.org'}}));
 const fn=handlers.get('pos-print:batch');
 const data={batchId:'19-40',kitchen:{text:'მწვადი'},bar:{text:'ლიმონათი'}};
 let pending=fn(event,data);
 await new Promise(setImmediate);
 assert.equal(submitted.length,2);
 assert.deepEqual(submitted.map(x=>[x.deviceName,x.silent]),[['PPTII-A',true],['Xprinter LAN .11',true]]);
 assert.match(decodeURIComponent(windows[1].url),/მწვადი/);
 assert.doesNotMatch(decodeURIComponent(windows[1].url),/ლიმონათი/);
 release.splice(0).forEach(cb=>cb(true));
 const status=await pending; assert.equal(status.kitchen,'queued');assert.equal(status.bar,'queued');
 await fn(event,data);assert.equal(submitted.length,2);
 pending=fn(event,{batchId:'19-41',bar:{text:'წყალი'}});
 await new Promise(setImmediate);assert.equal(submitted.length,3);assert.equal(submitted[2].deviceName,'Xprinter LAN .11');
 release[0](true);await pending;
 release.splice(0);
 const mixed={batchId:'19-42', kitchen3:{text:'ხინკალი'}, kitchen1:{text:'ქათმის მწვადი'}, kitchen2:{text:'ხაჭაპური'}, bar:{text:'ლიმონათი'}};
 pending=fn(event,mixed);
 await new Promise(setImmediate);
 assert.deepEqual(submitted.slice(3).map(x=>x.deviceName), ['PPTII-A','Xprinter LAN .11']);
 assert.match(decodeURIComponent(windows[4].url), /ქათმის მწვადი/);
 assert.doesNotMatch(decodeURIComponent(windows[4].url), /ხინკალი|ხაჭაპური|ლიმონათი/);
 assert.match(decodeURIComponent(windows[5].url),/ლიმონათი/);
 release.shift()(true);
 await new Promise(setImmediate);
 assert.equal(submitted.length,6);
 assert.match(decodeURIComponent(windows[6].url),/ხაჭაპური/);
 release.pop()(false);
 await new Promise(setImmediate);
 assert.equal(submitted.length,7);
 assert.match(decodeURIComponent(windows[7].url),/ხინკალი/);
 release.pop()(true);
 release.shift()(true);
 const grouped=await pending;
 assert.equal(grouped.kitchen1,'queued'); assert.equal(grouped.kitchen2,'unknown');
 assert.equal(grouped.kitchen3,'queued'); assert.equal(grouped.bar,'queued');
 await fn(event,mixed);
 assert.equal(submitted.length,7);
 const blockedLegacy=await fn(event,{batchId:'19-42',kitchen:{text:'კომბინირებული'}});
 assert.equal(blockedLegacy.kitchen,'unknown');
 const blockedSplit=await fn(event,{batchId:'19-40',kitchen1:{text:'მწვადი'}});
 assert.equal(blockedSplit.kitchen1,'unknown');
 assert.equal(submitted.length,7);
 pending=fn(event,{batchId:'19-43',kitchen3:{text:'ხინკალი'}});
 await new Promise(setImmediate);
 assert.deepEqual(submitted.slice(7).map(x=>x.deviceName),['PPTII-A']);
 release.shift()(true);
 assert.deepEqual(Object.keys(await pending),['kitchen3']);
 console.log('Verified two concurrent silent dispatches, exact queues, isolated content, replay prevention, bar-only, foreign frame rejected.');
})().catch(e=>{console.error(e);process.exitCode=1;});
