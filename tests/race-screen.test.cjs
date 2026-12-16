const test=require('node:test');const assert=require('node:assert/strict');const vm=require('node:vm');const fs=require('node:fs');
function race(native=false){
 const events={},classes=new Set(),bodyClasses=new Set(),button={textContent:'',setAttribute(name,value){this[name]=value;}},details={open:true},awards={scrolled:false,scrollIntoView(){this.scrolled=true;}};
 const panel={classList:{add:x=>classes.add(x),remove:x=>classes.delete(x)},querySelector:()=>button,contains:el=>el===panel};
 const document={fullscreenElement:null,body:{classList:{add:x=>bodyClasses.add(x),remove:x=>bodyClasses.delete(x)}},querySelector:s=>({'#hulog-race-panel':panel,'#hulog-race-screen':details,'#jolen-awards':awards}[s]),addEventListener:(name,fn)=>{events[name]=fn;},exitFullscreen:async()=>{document.fullscreenElement=null;}};
 if(native)panel.requestFullscreen=async()=>{document.fullscreenElement=panel;};
 const window={};vm.runInNewContext(fs.readFileSync(require.resolve('../dist/race-screen.js'),'utf8'),{window,document,matchMedia:()=>({matches:true})});window.PaskuhanRace.init();
 const click=action=>events.click({target:{closest:()=>({dataset:{raceAction:action}})}});
 return {window,document,panel,classes,bodyClasses,button,details,awards,click,events};
}
test('native fullscreen toggles the race panel and exits cleanly',async()=>{const r=race(true);await r.click('fullscreen');assert.equal(r.document.fullscreenElement,r.panel);assert.equal(r.button.textContent,'Exit full screen');await r.click('fullscreen');assert.equal(r.document.fullscreenElement,null);assert.equal(r.button.textContent,'Full screen');});
test('unavailable native fullscreen uses the expanded panel and Escape restores it',async()=>{const r=race();await r.click('fullscreen');assert.ok(r.classes.has('race-expanded'));assert.ok(r.bodyClasses.has('race-expanded-page'));r.events.keydown({key:'Escape'});assert.equal(r.classes.size,0);assert.equal(r.bodyClasses.size,0);assert.equal(r.button.textContent,'Full screen');});
test('winner controls close fullscreen and return to manual awards',async()=>{const r=race();await r.click('fullscreen');await r.click('awards');assert.equal(r.details.open,false);assert.equal(r.awards.scrolled,true);assert.equal(r.classes.size,0);});
test('leaving Hulog-Jolen restores document scrolling',async()=>{const r=race();await r.click('fullscreen');r.window.PaskuhanRace.leave();assert.equal(r.bodyClasses.size,0);});
