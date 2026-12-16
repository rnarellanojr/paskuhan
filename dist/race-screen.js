/* Hulog-Jolen's external race screen. The provider remains a separate website. */
(() => {
  'use strict';
  const url='https://wavespeed.ai/free-tools/random-name-race#marble-race-tool';
  let panel=null,fallback=false;
  function html(){return `<details class="hulog-race-screen" id="hulog-race-screen" open><summary>Race screen · WaveSpeed Random Name Race</summary><section class="race-panel" id="hulog-race-panel" aria-label="Hulog-Jolen race screen"><div class="race-toolbar"><div><span class="eyebrow">HULOG-JOLEN</span><strong>Random Name Race</strong></div><div class="race-toolbar-actions"><button type="button" class="button small" data-race-action="fullscreen" aria-pressed="false">Full screen</button><button type="button" class="button small" data-race-action="awards">Winners & rounds</button><a class="button small" href="${url}" target="_blank" rel="noopener noreferrer">Open race in new tab</a></div></div><div class="race-launcher" id="race-launcher"><span aria-hidden="true">🔵</span><h2>Ready for Hulog-Jolen?</h2><p>Run the race on WaveSpeed, then return here to record the winners.</p><div class="row"><a class="button primary" href="${url}" target="_blank" rel="noopener noreferrer">Open WaveSpeed race</a></div></div><div class="race-footnote"><span>Enter names in the race tool, then record the winners below. Internet connection required.</span></div></section></details>`;}
  function isFullscreen(){const full=document.fullscreenElement;return !!(fallback||full&&panel&&(full===panel||panel.contains(full)));}
  function sync(){const button=panel?.querySelector('[data-race-action="fullscreen"]');if(button){button.textContent=isFullscreen()?'Exit full screen':'Full screen';button.setAttribute('aria-pressed',String(isFullscreen()));}}
  async function exit(){fallback=false;panel?.classList.remove('race-expanded');document.body.classList.remove('race-expanded-page');if(document.fullscreenElement&&panel&&(document.fullscreenElement===panel||panel.contains(document.fullscreenElement))){try{await document.exitFullscreen();}catch{}}sync();}
  async function toggle(){if(!panel)return;if(isFullscreen()){await exit();return;}try{if(!panel.requestFullscreen)throw Error('Fullscreen unavailable');await panel.requestFullscreen();}catch{fallback=true;panel.classList.add('race-expanded');document.body.classList.add('race-expanded-page');}sync();}
  function init(){panel=document.querySelector('#hulog-race-panel');sync();}
  function leave(){exit();panel=null;}
  document.addEventListener('fullscreenchange',sync);
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&fallback)exit();});
  document.addEventListener('click',async event=>{const button=event.target.closest('[data-race-action]');if(!button)return;if(button.dataset.raceAction==='fullscreen')await toggle();if(button.dataset.raceAction==='awards'){await exit();const disclosure=document.querySelector('#hulog-race-screen');if(disclosure)disclosure.open=false;document.querySelector('#jolen-awards')?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});}});
  window.PaskuhanRace={html,init,leave,url};
})();
