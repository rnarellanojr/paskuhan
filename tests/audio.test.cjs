const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
function controls(saved=null){
  class Element{
    constructor(){this.events={};this.attributes={};this.classList={toggle(){}};this.value='';this.textContent='';}
    addEventListener(name,callback){(this.events[name]??=[]).push(callback);}
    setAttribute(name,value){this.attributes[name]=value;}
    trigger(name){for(const callback of this.events[name]||[])callback();}
  }
  const names=['christmas-music','music-toggle','sound-toggle','music-volume','sound-volume','music-value','sound-value','music-track'];
  const nodes=Object.fromEntries(names.map(name=>[name,new Element()]));
  const audio=nodes['christmas-music'];audio.paused=true;audio.volume=1;audio.currentTime=0;audio.loads=0;audio.load=()=>{audio.loads++;audio.currentTime=0;};audio.play=async()=>{audio.paused=false;audio.trigger('play');};audio.pause=()=>{audio.paused=true;audio.trigger('pause');};
  let stored=saved;const window={};const document={querySelector:selector=>nodes[selector.slice(1)],addEventListener(){},dispatchEvent(){}};
  vm.runInNewContext(fs.readFileSync(require.resolve('../dist/music.js'),'utf8'),{window,document,Event:class{},localStorage:{getItem:()=>stored?JSON.stringify(stored):null,setItem:(key,value)=>{stored=JSON.parse(value);}}});
  return {nodes,audio,window,saved:()=>stored};
}
test('sound effects remain available while music is paused or its volume is zero',()=>{
  const c=controls({enabled:false,volume:0,effectsEnabled:true,effectsVolume:.7});assert.equal(c.audio.paused,true);assert.equal(c.audio.volume,0);assert.equal(c.window.PharmaAudio.soundVolume(),.7);
});
test('music and sound sliders control separate channels and remember both values',()=>{
  const c=controls();c.nodes['music-volume'].value='12';c.nodes['music-volume'].trigger('input');c.nodes['music-volume'].trigger('change');
  c.nodes['sound-volume'].value='80';c.nodes['sound-volume'].trigger('input');c.nodes['sound-volume'].trigger('change');
  assert.equal(c.audio.volume,.12);assert.equal(c.window.PharmaAudio.soundVolume(),.8);assert.equal(c.saved().volume,.12);assert.equal(c.saved().effectsVolume,.8);
});
test('muting sound does not pause or change the volume of playing music',async()=>{
  const c=controls();c.nodes['music-toggle'].trigger('click');await Promise.resolve();c.nodes['sound-toggle'].trigger('click');
  assert.equal(c.window.PharmaAudio.soundVolume(),0);assert.equal(c.audio.paused,false);assert.equal(c.audio.volume,.25);
});
test('pausing music leaves sound effects and their volume unchanged',async()=>{
  const c=controls();c.nodes['music-toggle'].trigger('click');await Promise.resolve();c.nodes['music-toggle'].trigger('click');
  assert.equal(c.audio.paused,true);assert.equal(c.window.PharmaAudio.soundVolume(),.6);
});
test('all five Christmas choices load different local tracks and remember the choice',async()=>{
  const c=controls();const sources=new Set();
  for(const track of ['jingle','evergreen','snowfall','workshop','mystery']){
    c.nodes['music-track'].value=track;c.nodes['music-track'].trigger('change');await Promise.resolve();
    assert.equal(c.window.PharmaMusic.currentTrack(),track);assert.equal(c.saved().track,track);assert.equal(c.audio.paused,false);
    sources.add(c.audio.src);const asset=c.audio.src.split('?')[0];assert.ok(fs.statSync(require('node:path').join(__dirname,'../dist',asset)).size>100000);
  }
  assert.equal(sources.size,5);assert.equal(c.audio.loads,5);
});
test('a song switch keeps music paused, preserves both volumes, and starts at the beginning',()=>{
  const c=controls({enabled:false,volume:.14,effectsEnabled:false,effectsVolume:.8});c.audio.currentTime=30;
  c.nodes['music-track'].value='snowfall';c.nodes['music-track'].trigger('change');
  assert.equal(c.audio.paused,true);assert.equal(c.audio.currentTime,0);assert.equal(c.audio.volume,.14);assert.equal(c.saved().enabled,false);
  assert.equal(c.saved().effectsVolume,.8);assert.equal(c.window.PharmaAudio.soundVolume(),0);
});
test('saved song choices are restored while old preferences and unknown choices fall back to Jingle Bells',()=>{
  const c=controls({track:'mystery',enabled:false,volume:.42,effectsVolume:.3});assert.equal(c.nodes['music-track'].value,'mystery');assert.match(c.audio.src,/north-pole-mystery\.mp3/);assert.equal(c.audio.paused,true);assert.equal(c.audio.volume,.42);
  for(const track of [undefined,'missing','__proto__'])assert.equal(controls({track,volume:.2}).window.PharmaMusic.currentTrack(),'jingle');
});
test('switching away from a failed track restores playback without changing sound effects',async()=>{
  const c=controls();c.audio.trigger('error');assert.equal(c.nodes['music-toggle'].attributes['aria-label'],'Retry Christmas music');
  c.nodes['music-track'].value='workshop';c.nodes['music-track'].trigger('change');await Promise.resolve();
  assert.equal(c.window.PharmaMusic.isPlaying(),true);assert.equal(c.window.PharmaAudio.soundVolume(),.6);
});
test('rapid song changes and pause cancel pending playback without re-enabling music',async()=>{
  const c=controls(),pending=[];c.audio.play=()=>new Promise(resolve=>{c.audio.paused=false;c.audio.trigger('play');pending.push(resolve);});
  c.nodes['music-toggle'].trigger('click');c.nodes['music-track'].value='evergreen';c.nodes['music-track'].trigger('change');
  c.nodes['music-toggle'].trigger('click');for(const resolve of pending)resolve();await Promise.resolve();await Promise.resolve();
  assert.equal(c.audio.paused,true);assert.equal(c.saved().enabled,false);assert.equal(c.saved().track,'evergreen');assert.equal(c.window.PharmaAudio.soundVolume(),.6);
});
test('Game Master audio updates share the existing music and sound preferences',async()=>{const c=controls();c.window.PharmaAudio.update({track:'snowfall',volume:.4,effectsVolume:.2,enabled:true,effectsEnabled:false});await Promise.resolve();assert.equal(c.audio.paused,false);assert.equal(c.nodes['music-track'].value,'snowfall');assert.equal(c.audio.volume,.4);assert.equal(c.window.PharmaAudio.soundVolume(),0);assert.equal(c.saved().effectsVolume,.2);assert.equal(c.window.PharmaAudio.settings().track,'snowfall');c.window.PharmaAudio.update({enabled:false,effectsEnabled:true});assert.equal(c.audio.paused,true);assert.equal(c.window.PharmaAudio.soundVolume(),.2);});
