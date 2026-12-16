/* Five Christmas instrumentals; independent music and game sound controls. */
(() => {
  'use strict';
  const audio=document.querySelector('#christmas-music');
  const musicButton=document.querySelector('#music-toggle'),soundButton=document.querySelector('#sound-toggle');
  const musicSlider=document.querySelector('#music-volume'),soundSlider=document.querySelector('#sound-volume'),trackSelect=document.querySelector('#music-track');
  const tracks={
    jingle:'assets/christmas-bells.mp3?v=08c660e5b2',
    evergreen:'assets/evergreen-waltz.mp3?v=bda44eab90',
    snowfall:'assets/snowfall-lullaby.mp3?v=6f633dd216',
    workshop:'assets/santas-workshop.mp3?v=a37aed4415',
    mystery:'assets/north-pole-mystery.mp3?v=63c634c345'
  };
  const storageKey='pharmapremyo-music';
  let preferences={enabled:true,volume:.25,effectsEnabled:true,effectsVolume:.6,track:'jingle'},starting=false,failed=false,playRequest=0;
  try{const saved=JSON.parse(localStorage.getItem(storageKey));if(saved){for(const key of ['enabled','effectsEnabled'])if(typeof saved[key]==='boolean')preferences[key]=saved[key];for(const key of ['volume','effectsVolume'])if(Number.isFinite(saved[key]))preferences[key]=Math.min(1,Math.max(0,saved[key]));if(Object.hasOwn(tracks,saved.track))preferences.track=saved.track;}}catch{}
  audio.src=tracks[preferences.track];audio.volume=preferences.volume;
  function persist(){try{localStorage.setItem(storageKey,JSON.stringify(preferences));}catch{}}
  function sync(){
    const playing=!audio.paused&&!failed,effects=preferences.effectsEnabled&&preferences.effectsVolume>0;
    musicButton.classList.toggle('active',playing);musicButton.setAttribute('aria-pressed',String(playing));
    musicButton.setAttribute('aria-label',failed?'Retry Christmas music':playing?'Pause Christmas music':'Play Christmas music');
    musicButton.title=failed?'Retry this track or choose another song':playing?'Pause Christmas background music':'Play Christmas background music';
    soundButton.classList.toggle('active',effects);soundButton.setAttribute('aria-pressed',String(effects));
    soundButton.setAttribute('aria-label',effects?'Mute sound effects':'Unmute sound effects');soundButton.title=effects?'Mute game sound effects':'Unmute game sound effects';
    musicSlider.value=Math.round(preferences.volume*100);soundSlider.value=Math.round(preferences.effectsVolume*100);trackSelect.value=preferences.track;
    document.querySelector('#music-value').textContent=musicSlider.value+'%';
    document.querySelector('#sound-value').textContent=soundSlider.value+'%';
  }
  async function play(){if(starting||failed||!preferences.enabled)return;const request=++playRequest;starting=true;try{await audio.play();}catch{}finally{if(request===playRequest){starting=false;sync();}}}
  function firstGesture(event){
    if(!preferences.enabled||!audio.paused||failed||event.target.closest?.('.audio-controls'))return;
    if(event.type==='keydown'&&!['Enter',' '].includes(event.key))return;
    play();
  }
  document.addEventListener('pointerdown',firstGesture,{capture:true});document.addEventListener('keydown',firstGesture,{capture:true});
  musicButton.addEventListener('click',()=>{
    if(!audio.paused||starting){preferences.enabled=false;playRequest++;starting=false;audio.pause();}
    else{preferences.enabled=true;if(failed){failed=false;audio.load();}play();}
    persist();sync();
  });
  trackSelect.addEventListener('change',()=>{
    const selected=trackSelect.value;if(!Object.hasOwn(tracks,selected))return;
    preferences.track=selected;playRequest++;starting=false;audio.pause();failed=false;audio.src=tracks[selected];audio.load();audio.volume=preferences.volume;
    persist();sync();if(preferences.enabled)play();
  });
  soundButton.addEventListener('click',()=>{preferences.effectsEnabled=!(preferences.effectsEnabled&&preferences.effectsVolume>0);if(preferences.effectsEnabled&&preferences.effectsVolume===0)preferences.effectsVolume=.6;persist();sync();if(preferences.effectsEnabled)document.dispatchEvent(new Event('pharma-sound-test'));});
  musicSlider.addEventListener('input',()=>{preferences.volume=Number(musicSlider.value)/100;audio.volume=preferences.volume;sync();});musicSlider.addEventListener('change',persist);
  soundSlider.addEventListener('input',()=>{preferences.effectsVolume=Number(soundSlider.value)/100;preferences.effectsEnabled=preferences.effectsVolume>0;sync();});
  soundSlider.addEventListener('change',()=>{persist();document.dispatchEvent(new Event('pharma-sound-test'));});
  audio.addEventListener('play',sync);audio.addEventListener('pause',sync);audio.addEventListener('error',()=>{failed=true;sync();});
  window.PharmaAudio={soundVolume:()=>preferences.effectsEnabled?preferences.effectsVolume:0,settings:()=>({...preferences}),update:next=>{
    const selected=Object.hasOwn(tracks,next.track)?next.track:preferences.track,changed=selected!==preferences.track;
    for(const key of ['enabled','effectsEnabled'])if(typeof next[key]==='boolean')preferences[key]=next[key];
    for(const key of ['volume','effectsVolume'])if(Number.isFinite(next[key]))preferences[key]=Math.max(0,Math.min(1,next[key]));
    preferences.track=selected;playRequest++;starting=false;if(changed){audio.pause();failed=false;audio.src=tracks[selected];audio.load();}
    audio.volume=preferences.volume;if(!preferences.enabled)audio.pause();persist();sync();if(preferences.enabled)play();
  }};
  window.PharmaMusic={isPlaying:()=>!audio.paused&&!failed,volume:()=>audio.volume,currentTrack:()=>preferences.track};
  sync();
})();
