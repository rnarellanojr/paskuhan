/* Puksaan sa Paskuhan — buildless, offline-friendly party app. */
(() => {
  'use strict';
  const C=window.Perya, KEY='pasko-perya-aguinaldo-v1';
  const games={
    1:{name:'Hulog-Jolen',count:0,tag:'Physical · 3 rounds · 3 winners',icon:'🔵',mechanics:''},
    2:{name:'Matira Matibay',count:6,tag:'Physical · 6 players · 1 winner',icon:'🔺',mechanics:'Pumuwesto sa pyramid sa sahig. Paikutin ang ilaw; ang tatamaan ng X ay matatanggal. Umakyat sa susunod na hanay hanggang isa na lang ang matira.'},
    3:{name:'May Pera o Wala!',count:6,tag:'Physical · 3 rounds · 3 winners',icon:'✉️',mechanics:'Dalawang sobre: isa may cash, isa wala. Bluffer lang ang sisilip sa sariling sobre at may 20 segundo para mangumbinsi. Chooser: KEEP o SWAP? Buksan pareho. Kung kanino ang cash, siya ang panalo. Tatlong rounds, bagong pares bawat round.'},
    4:{name:'Nasaan Ka, Word?',count:6,tag:'Physical · 2 teams of 3',icon:'🔎',mechanics:'Dalawang team, tig-3 miyembro, salitan sa paghahanap ng salitang ipapakita. Bawat tamang salita ay 1 point. Unang team na maka-3 points ang panalo. Walang time limit.'},
    5:{name:'Kwarta o Kahon',count:0,tag:'16 mystery boxes',icon:'🎁',mechanics:'Bawat isa: piliin ang siguradong cash O magbukas ng isang mystery box. Ang laman ng kahon ay mula ₱0 hanggang ₱300. Kung ano ang laman, iyon lang ang makukuha. Walang palitan. Isang turn bawat participant.'},
    6:{name:'Dice, Dice Baby!',count:6,tag:'Physical · 6 players · 1 winner',icon:'🎲',mechanics:'Anim na players, tig-isang numero mula 1 hanggang 6. Magsimula sa Level 0 at salitan sa paghagis ng dice. Kung kaninong numero ang lumabas, siya ang aabante ng isang level, kahit sino ang naghagis. Unang makarating sa Level 4 ang panalo.'},
    7:{name:'Secret Prize Room',hidden:true,count:0,tag:'Physical name draw · 13 prizes',icon:'🗝️',mechanics:'Bawat participant ay bubunot ng pangalan sa physical draw. Pagkatapos ng bawat bunot, piliin ng Game Master ang nanalo at i-record ang premyo. Sunod-sunod ang 13 prizes.'}
  };
  let state,view=0,modalKind='',gmTab='participants',busy=false,audioContext=null,drawTimeout=null,uiStage='lobby',openingTimer=null,settingsPage='overview';
  let timer={seconds:20,initial:20,running:false,handle:null};
  try{state=C.validate(C.migrate(JSON.parse(localStorage.getItem(KEY))));}catch{state=C.fresh();}
  if(state.games[2])state.games[2].spinning=false;
  const app=document.querySelector('#app'),modal=document.querySelector('#modal');
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const money=n=>'₱'+Number(n||0).toLocaleString('en-PH');
  const person=id=>state.players.find(p=>p.id===Number(id));
  const name=id=>esc(person(id)?.name||'Participant');
  const result=(g,slot)=>state.results[g+':'+slot];
  const resultCount=g=>Object.values(state.results).filter(r=>r.game===Number(g)).length;
  const gameRoster=g=>state.games[g]?.roster||[];
  const active=()=>C.activePlayers(state);
  const rewardLabel=r=>r.game===7?(esc(r.prizeLabel||C.secretPrize(r.slot,state)?.label||'Prize')):money(r.amount)+' each';
  const doorColors=[['#bb5262','#762a42'],['#4e86be','#284e83'],['#9a73bd','#5f3e88'],['#ce9447','#885a29'],['#43a5a3','#206c71'],['#789c50','#43612f'],['#be9951','#795823']];
  const cfg=id=>C.gameConfig(state,Number(id));
  const liveCfg=id=>C.gameConfig(state,Number(id),true);
  const totalSecret=()=>C.prizeList(state).length;
  const labels4=()=>cfg(4).teamNames;
  const shades=id=>{const color=liveCfg(id).doorColor;return [color,'#'+color.slice(1).match(/../g).map(x=>Math.round(parseInt(x,16)*.58).toString(16).padStart(2,'0')).join('')];};
  const range5=()=>{const values=state.games[5]?.boxes||cfg(5).boxValues;return money(Math.min(...values))+'–'+money(Math.max(...values));};
  function applyAppearance(){const e=state.settings.event;document.documentElement.style.setProperty('--gold',e.accent);document.body.style.background=`radial-gradient(ellipse at 50% 12%,${e.background},#051b17 100%)`;document.body.classList.toggle('no-motion',!e.animations);}
  function mechanics(id){
    const c=cfg(id);if(liveCfg(id).mechanics.trim())return liveCfg(id).mechanics.trim();
    return ({1:`Assign ${c.winners} winner${c.winners===1?'':'s'} in each of ${c.rounds} physical rounds.`,2:`Pumuwesto sa pyramid sa sahig. Paikutin ang ilaw; ang tatamaan ng X ay matatanggal. Mula ${c.players} players hanggang isa na lang ang matira.`,3:`Dalawang sobre: isa may cash, isa wala. ${c.roles?.[0]} ang sisilip at mangungumbinsi${c.timer?' sa loob ng '+c.timer+' segundo':''}. ${c.roles?.[1]}: KEEP o SWAP? Buksan pareho. Kung kanino ang cash, siya ang panalo. ${c.rounds} rounds.`,4:`Dalawang team, tig-${c.teamSize} miyembro. Bawat tamang salita ay 1 point. Unang team na maka-${c.target} points ang panalo. Walang time limit.`,5:`Bawat isa: piliin ang siguradong ${money(c.cash)} cash O magbukas ng isang kahon na may ${range5()}. Isang turn bawat participant.`,6:`${c.players} players, tig-isang numero mula 1 hanggang ${c.players}. Kung kaninong numero ang lumabas sa dice, siya ang aabante. Unang ${c.winners} makarating sa Level ${c.levels} ang panalo. ${c.winners} winner${c.winners===1?'':'s'}.`,7:`Bawat participant ay bubunot ng pangalan sa physical draw. Piliin ng Game Master ang nanalo at i-record ang premyo pagkatapos ng bawat bunot. Sundin ang ${c.prizes?.length} prizes sa listahan.`})[id];
  }
  function gameTag(id){const c=cfg(id);return ({1:`Physical · ${c.rounds} rounds · ${c.winners} winner${c.winners===1?'':'s'} each`,2:`Physical · ${c.players} players · 1 winner`,3:`Physical · ${c.rounds} rounds · manual assignments`,4:`Physical · 2 teams of ${c.teamSize} · first to ${c.target}`,5:`${state.games[5]?.queue.length??active().length} turns · ${c.boxValues?.length} mystery boxes`,6:`Physical · ${c.players} players · ${c.winners} winner${c.winners===1?'':'s'}`,7:`Physical name draw · ${c.prizes?.length} prizes`})[id];}
  function avatar(id,size='',extra=''){
    const p=person(id);if(!p)return '';
    const safeImage=p.avatar&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(p.avatar);
    return `<span class="avatar ${size} ${extra}" style="--avatar-color:${/^#[0-9a-f]{6}$/i.test(p.color)?p.color:'#d9cdf7'}" title="${esc(p.name)}">${safeImage?`<img src="${p.avatar}" alt="${esc(p.name)}">`:esc(p.icon||C.animalForId(p.id))}</span>`;
  }
  function toast(message){const el=document.querySelector('#toast');el.textContent=message;el.classList.add('show');clearTimeout(toast.timeout);toast.timeout=setTimeout(()=>el.classList.remove('show'),4000);}
  function save(){try{localStorage.setItem(KEY,JSON.stringify(state));}catch{toast('Browser storage is full or unavailable. Use Back up to keep your progress.');}}
  function beep(win=false){if(!window.PharmaAudio?.soundVolume())return;try{audioContext??=new(window.AudioContext||window.webkitAudioContext)();audioContext.resume();const t=audioContext.currentTime;for(let i=0;i<(win?4:1);i++){const o=audioContext.createOscillator(),g=audioContext.createGain();o.type='sine';o.frequency.value=win?[523,659,784,1047][i]:660;g.gain.setValueAtTime(0,t+i*.11);g.gain.linearRampToValueAtTime(Math.max(.001,.1*window.PharmaAudio.soundVolume()),t+i*.11+.01);g.gain.exponentialRampToValueAtTime(.001,t+i*.11+.2);o.connect(g);g.connect(audioContext.destination);o.start(t+i*.11);o.stop(t+i*.11+.21);}}catch{}}
  function celebrate(){beep(true);if(!state.settings.event.animations)return;if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;const holder=document.querySelector('#confetti');holder.innerHTML=Array.from({length:50},(_,i)=>`<i class="confetti-bit" style="left:${C.randomInt(100)}%;background:${['#f4cd7b','#74c997','#9bd8c1','#fff8ee'][i%4]};animation-delay:${C.randomInt(650)}ms;transform:rotate(${C.randomInt(180)}deg)"></i>`).join('');setTimeout(()=>holder.replaceChildren(),3700);}
  function openModal(html,kind=''){modalKind=kind;document.querySelector('#modal-content').innerHTML=html;if(!modal.open)modal.showModal();}
  function closeModal(){if(modalKind==='drawing')return;modal.close();modalKind='';}
  function modalHead(title){return `<div class="modal-head"><h2>${title}</h2><button class="modal-close" data-action="close" aria-label="Close dialog">×</button></div>`;}
  function stopTimer(){clearInterval(timer.handle);timer.running=false;}
  function go(id){
    if(busy)return;clearTimeout(openingTimer);stopTimer();view=Number(id);uiStage=view?'game':'lobby';
    if(view){state.revealed??=[];if(!state.revealed.includes(view)){state.revealed.push(view);save();}timer={seconds:cfg(3).timer,initial:cfg(3).timer,running:false,handle:null};}
    render();window.scrollTo({top:0,behavior:'instant'});
  }
  function doorArtwork(unlocked=false,extra=''){
    return `<span class="door-stage ${extra}" aria-hidden="true"><span class="door-glow"></span><span class="door-frame">${unlocked?'<span class="door-reward">🏆</span>':''}<span class="door-leaf"><span class="door-wreath"></span><span class="door-plaque">${unlocked?'✓':'?'}</span><span class="door-panel"></span><span class="door-knob"></span></span></span><span class="door-step"></span></span>`;
  }
  function openRoom(id){
    if(busy)return;stopTimer();view=Number(id);uiStage='opening';busy=true;render();window.scrollTo({top:0,behavior:'instant'});beep();
    openingTimer=setTimeout(finishOpening,!state.settings.event.animations||matchMedia('(prefers-reduced-motion: reduce)').matches?0:state.settings.event.revealSeconds*1000);
  }
  function finishOpening(){if(uiStage!=='opening')return;clearTimeout(openingTimer);busy=false;uiStage='title';state.revealed??=[];if(!state.revealed.includes(view)){state.revealed.push(view);save();}render();beep(true);}
  function openingScreen(){
    const colors=shades(view);
    app.innerHTML=`<section class="room-cinema room-opening" style="--door-color:${colors[0]};--door-dark:${colors[1]}"><span class="eyebrow">${view===7?'SECRET ROOM':'ROOM '+String(view).padStart(2,'0')}</span><div class="reveal-spotlight"></div><div class="opening-art">${doorArtwork(false,'opening-door')}</div><p class="opening-caption">Something’s waiting inside…</p><button class="text-button" data-action="skip-opening">Skip reveal</button></section>`;
  }
  function titleScreen(){
    app.innerHTML=`<section class="room-cinema game-title-screen"><span class="eyebrow">${view===7?'SECRET ROOM':'ROOM '+String(view).padStart(2,'0')} · UNWRAPPED</span><div class="title-game-icon" aria-hidden="true">${games[view].icon}</div><h1>${esc(games[view].name)}</h1><button class="button primary start-game-button" data-action="start-game" data-game="${view}">Start game</button><button class="text-button" data-action="home">Back to mystery rooms</button></section>`;
  }

  function render(){
    applyAppearance();document.body.classList.toggle('racing',busy);if(view!==1||uiStage!=='game')window.PaskuhanRace?.leave();
    if(!view){renderHome();return;}
    if(uiStage==='opening'){openingScreen();return;}
    if(uiStage==='title'){titleScreen();return;}
    if(view===1&&!state.games[1]){state.games[1]=C.winnerOnlyGame(state);save();}
    if(view===3&&!state.games[3]){state.games[3]=C.emptyBluff(state);save();}
    if(view===7&&!state.games[7]){state.games[7]=C.secretDrawGame(state);save();}
    const g=games[view],tag=gameTag(view);
    // Refresh awards independently to preserve the race panel's display state.
    if(view===1&&app.querySelector('#jolen-awards')&&app.querySelector('#hulog-race-panel')){
      app.querySelector('.game-title-row .badge').textContent=tag;
      const oldMechanics=app.querySelector('.page>.mechanics');
      if(liveCfg(1).showMechanics){if(oldMechanics)oldMechanics.textContent=mechanics(1);else{const p=document.createElement('p');p.className='mechanics';p.textContent=mechanics(1);app.querySelector('#game-content').before(p);}}else oldMechanics?.remove();
      app.querySelector('#jolen-awards').innerHTML=jolenAwards();return;
    }

    app.innerHTML=`<section class="page"><div class="page-top"><button class="text-button" data-action="home">‹ Mystery rooms</button>${![1,7].includes(view)?`<div class="row"><span class="pool-label">${C.eligible(state).length}/${active().length} in draw pool</span><button class="button small" data-action="pool-reset">Reset pool</button></div>`:''}</div><div class="game-title-row"><div><span class="badge">${tag}</span><h1>${g.name}</h1></div><div class="game-actions"><button class="button small" data-action="configure-game" data-game="${view}">Game settings</button><button class="button small" data-action="award" data-game="${view}">Assign winners</button>${state.games[view]?`<button class="button small" data-action="restart" data-game="${view}">Restart game</button>`:''}</div></div>${liveCfg(view).showMechanics?`<p class="mechanics">${esc(mechanics(view))}</p>`:''}<div id="game-content"></div></section>`;
    const content=document.querySelector('#game-content');
    if(!state.games[view]){content.innerHTML=drawScreen(view);return;}
    content.innerHTML=view===7?secretRoomScreen():view===1?jolenScreen():view===2?pyramidScreen():view===5?boxScreen():physicalScreen(view);if(view===1)window.PaskuhanRace?.init();
  }
  function renderHome(){
    app.innerHTML=`<section class="hero"><h1>Puksaan <em>sa Paskuhan</em></h1><p class="subtitle">${esc(state.settings.event.subtitle)}</p></section><section class="lobby"><div class="room-grid">${Object.keys(games).filter(id=>!games[id].hidden&&liveCfg(id).enabled).map((id,i)=>{
      const unlocked=C.gameUnlocked(state,id),title=unlocked?games[id].name:'Mystery Room '+String(i+1).padStart(2,'0'),colors=shades(id);
      return `<button class="room-card ${unlocked?'unlocked':''}" data-action="open-game" data-game="${id}" aria-label="${unlocked?'Open '+esc(games[id].name)+', unlocked':'Open mystery room '+(i+1)}" style="--door-color:${colors[0]};--door-dark:${colors[1]}"><span class="room-card-top"><span>${unlocked?'ROOM '+String(i+1).padStart(2,'0'):'THE CHRISTMAS ROOMS'}</span>${unlocked?'<span class="unlocked-badge">🔓 Unlocked</span>':'<span>✦</span>'}</span>${doorArtwork(unlocked)}<h2>${esc(title)}</h2><p>${unlocked?'View game':'Tap to enter'}</p></button>`;
    }).join('')}</div><div class="participants-strip"><p>THE MERRY COMPANY</p><div class="avatar-line">${active().map(p=>avatar(p.id,'',C.winCount(state,p.id)?'won':'')).join('')}</div><button class="text-button" data-action="gm">Manage ${active().length} participants</button></div></section>`;
  }

  function drawScreen(id){
    const available=C.eligible(state).length,c=cfg(id),count=C.gameSize(state,id);
    if(id===5)return `<div class="panel draw-stage"><div class="draw-symbol">🎁</div><h2>Everyone gets a turn.</h2><p class="muted">All ${active().length} active participants are included. Choose who gets first dibs.</p><div class="priority-settings"><div class="field"><label for="queue-mode">Priority order</label><select id="queue-mode">${[['unwon','No previous winners first'],['lowest','Lowest earnings first'],['random','Random order for everyone']].map(([value,label])=>`<option value="${value}" ${c.priority===value?'selected':''}>${label}</option>`).join('')}</select></div><div class="field"><label for="priority-player">Give first turn to</label><select id="priority-player"><option value="">Use priority order</option>${active().map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select></div></div><button class="button primary" data-action="draw" data-game="5">Shuffle the turn order</button><p class="muted">${c.boxValues.length} sealed boxes · ${c.boxValues.filter(n=>n>0).length} cash prizes</p></div>`;
    return `<div class="panel draw-stage"><div class="draw-symbol">${games[id].icon}</div><h2>Who’s playing?</h2><p class="muted">Draw ${count} participants${id===4?' into 2 teams of '+c.teamSize:id===6?', with one die face per player':''}.</p><div class="row" style="justify-content:center"><button class="button primary" data-action="draw" data-game="${id}">Draw participants</button><button class="button" data-action="manual-roster" data-game="${id}">Choose players manually</button></div><p class="muted">${available} draw-eligible participants</p></div>`;
  }

  function prizeControl(id){return `<div class="field"><label for="game-prize">Prize per winner</label><input id="game-prize" data-prize="${id}" aria-label="Prize per winner in pesos" type="number" min="0" max="100000" step="50" value="${state.prizes[id]??50}"></div>`;}
  function savedBanner(id,slot){const r=result(id,slot);return r?`<p class="award-summary">✓ Recorded: ${r.winners.length?r.winners.map(name).join(', ')+' · '+rewardLabel(r):'No cash prize'} <button class="text-button" data-action="award" data-game="${id}" data-slot="${esc(slot)}">Edit</button></p>`:'';}
  function winnerBanner(id,heading,sub=''){return `<div class="winner-banner">${avatar(id,'large')}<h2>${heading||name(id)}</h2>${sub?`<p>${esc(sub)}</p>`:''}</div>`;}
  async function drawGame(id){
    if(busy)return;
    if(id===1){awardModal(1);return;}
    if(id===3){bluffAssignmentModal();return;}
    const available=C.eligible(state);
    if(id===5&&!active().length){toast('Add or restore an active participant first.');return;}
    if(id!==5&&available.length<C.gameSize(state,id)){
      const enoughActive=active().length>=C.gameSize(state,id);
      openModal(`${modalHead(enoughActive?'A fresh chance for everyone?':'More players needed')}<p class="notice">This game needs ${C.gameSize(state,id)} players. ${enoughActive?`Only ${available.length} are draw-eligible. Reset the winner filter to include all ${active().length} active participants, keeping earnings.`:`Only ${active().length} are active. Add or restore participants in Game Master.`}</p><div class="form-actions"><button class="button" data-action="close">Cancel</button>${enoughActive?`<button class="button primary" data-action="reset-draw" data-game="${id}">Reset pool & draw</button>`:'<button class="button primary" data-action="manage-pool">Manage participants</button>'}</div>`,'draw-error');return;
    }
    const mode=document.querySelector('#queue-mode')?.value||cfg(5).priority,priority=document.querySelector('#priority-player')?.value||null;
    const ids=id===5?C.queue(state,mode,priority):C.shuffle(available).slice(0,C.gameSize(state,id));
    openModal(`<div class="draw-overlay"><div class="eyebrow">A little Christmas luck</div><div id="draw-avatar">${avatar(ids[0],'xl')}</div><div class="draw-name" id="draw-name">${name(ids[0])}</div><p class="muted">Drawing ${id===5?'the turn order':'your players'}…</p></div>`,'drawing');
    const cycle=setInterval(()=>{const id=ids[C.randomInt(ids.length)];document.querySelector('#draw-avatar').innerHTML=avatar(id,'xl');document.querySelector('#draw-name').textContent=person(id).name;},85);
    drawTimeout=setTimeout(()=>{
      clearInterval(cycle);
      state.games[id]=C.newGame(state,id,ids);if(id===5)state.games[5].mode=mode;
      save();modalKind='';modal.close();beep();render();
    },1100);
  }
  function roundTabs(id,count,label){const g=state.games[id];return `<div class="tabs">${Array.from({length:count},(_,i)=>{const n=i+1;return `<button class="tab ${g.round===n?'active':''}" data-action="round" data-game="${id}" data-round="${n}">${label} ${n}${result(id,'round'+n)?'<span class="round-status">✓ Recorded</span>':''}</button>`;}).join('')}</div>`;}
  function jolenScreen(){return `${window.PaskuhanRace?.html()||''}<section id="jolen-awards" aria-label="Hulog-Jolen winners and rounds">${jolenAwards()}</section>`;}
  function jolenAwards(){
    const c=cfg(1),round=state.games[1].round,r=result(1,'round'+round);
    return `${roundTabs(1,c.rounds,'Round')}<div class="panel"><div class="row spread"><span class="eyebrow">ROUND ${round} / ${c.rounds}</span>${prizeControl(1)}</div>${r?.winners.length?r.winners.map(pid=>winnerBanner(pid,name(pid),'Round '+round+' winner')).join(''):'<div class="winner-only-stage"><span class="completed-mark">♛</span><h2>Who won Round '+round+'?</h2></div>'}${savedBanner(1,'round'+round)}<div class="center"><button class="button primary" data-action="award" data-game="1" data-slot="round${round}">${r?'Change round winners':'Assign round winners'}</button></div>${round<c.rounds?`<div class="form-actions"><button class="button" data-action="round" data-game="1" data-round="${round+1}">Next round</button></div>`:''}</div>`;
  }

  function pyramidScreen(){
    const g=state.games[2],final=g.row===1,r=result(2,'final');
    return `<div class="panel"><div class="row spread"><span class="eyebrow">${final?'THE LAST ONE STANDING':`${g.row} PLAYERS · ${g.row} TILES`}</span>${prizeControl(2)}</div><div class="pyramid">${Array.from({length:cfg(2).players},(_,i)=>i+1).map(n=>{
      const active=!final&&n===g.row,chosen=active&&g.revealed?g.xs[n]:g.history[n];
      return `<div class="pyramid-row">${Array.from({length:n},(_,i)=>`<div class="spot ${active?'active-row':''} ${n>g.row?'past-row':''} ${chosen===i?'dead':''} ${n===1?'champion':''}" data-row="${n}" data-tile="${i}" role="img" aria-label="Row ${n}, tile ${esc(C.tileLabel(i,state))}${chosen===i?', X':''}">${n===1?'♛':esc(C.tileLabel(i,state))}${chosen===i?'<span class="xmark">×</span>':''}</div>`).join('')}</div>`;
    }).join('')}</div>${final?`${r?.winners.length?winnerBanner(r.winners[0],name(r.winners[0]),'Ikaw ang nag-iisang panalo!'):'<div class="winner-banner"><h2>May nag-iisang natira!</h2><p>Game Master, piliin ang huling nakatayo.</p></div>'}${savedBanner(2,'final')}<div class="center"><button class="button primary" data-action="pyramid-save">${r?'Edit final winner':'Assign final winner'}</button></div>`:g.revealed?`<div class="winner-banner"><h2>X sa Tile ${esc(C.tileLabel(g.xs[g.row],state))}!</h2><p>Ang nakatayo sa tile na ito ay tanggal. ${g.row-1} na lang ang matitira.</p><button class="button primary" data-action="pyramid-next">${g.row===2?'Finish the pyramid':'Move to the next row'}</button></div>`:`<p class="muted center" id="spin-status">Pumuwesto muna sa sahig. Ready na ang lahat?</p><div class="center"><button class="button primary" data-action="pyramid-spin" ${g.spinning?'disabled':''}>${g.spinning?'Selecting the X…':'Spin for the X'}</button></div>`}<p class="muted center">Participants: ${g.roster.map(name).join(', ')}</p></div>`;
  }
  function spinPyramid(){
    const g=state.games[2];if(busy||g.revealed||g.row<2)return;
    const row=g.row,sequence=C.tileSequence(row,g.xs[row]);
    busy=true;g.spinning=true;save();render();let step=0;
    function tick(){
      document.querySelector('.spot.sweep-active')?.classList.remove('sweep-active');
      if(step===sequence.length){g.spinning=false;g.revealed=true;g.history[row]=g.xs[row];busy=false;save();render();beep(true);return;}
      const item=sequence[step++];document.querySelector(`.spot[data-row="${row}"][data-tile="${item.tile}"]`)?.classList.add('sweep-active');
      const status=document.querySelector('#spin-status');if(status)status.textContent='Selecting… Tile '+C.tileLabel(item.tile,state);
      beep();setTimeout(tick,item.delay/cfg(2).spinSpeed);
    }
    tick();
  }
  function wordScreen(){
    const g=state.games[4],words=state.settings.searchWords;
    if(!words.length)return `<div class="word-stage"><span class="eyebrow">HINAHANAP-HANAP KITA</span><h2>Ikaw ang magbibigay ng salita.</h2><p class="muted">Add the words in Game Master settings before revealing them here.</p><button class="button" data-action="edit-words">Add search words</button></div>`;
    const index=Math.min(g.wordIndex||0,words.length-1),revealed=!!g.wordRevealed;
    return `<div class="word-stage"><div class="row spread"><span class="eyebrow">WORD ${index+1} / ${words.length}</span><button class="text-button" data-action="edit-words">Edit words</button></div><div class="search-word ${revealed?'':'hidden-word'}" aria-live="polite">${revealed?esc(words[index]):'?'}</div><div class="row" style="justify-content:center"><button class="button" data-action="word-previous" ${index===0?'disabled':''}>Previous word</button><button class="button primary" data-action="word-reveal">${revealed?'Hide word':'Reveal word'}</button><button class="button" data-action="word-next" ${index>=words.length-1?'disabled':''}>Next word</button></div></div>`;
  }

  function timerUI(initial){const text=String(Math.floor(timer.seconds/60)).padStart(2,'0')+':'+String(timer.seconds%60).padStart(2,'0');return `<div class="timer-bar"><span class="timer" id="timer-display" aria-live="off">${text}</span><button class="button small" data-action="timer-toggle" id="timer-toggle">${timer.running?'Pause':'Start timer'}</button><button class="text-button" data-action="timer-reset" data-seconds="${initial}">Reset</button></div>`;}
  function bluffPairForm(round){
    const g=state.games[3],pair=g.groups[round-1]||[],used=cfg(3).repeatPlayers?[]:g.groups.filter((_,i)=>i!==round-1).flat(),available=state.players.filter(p=>(p.active!==false||pair.includes(p.id))&&!used.includes(p.id));
    const field=(role,index)=>`<div class="field"><label for="bluff-${role}">${esc(cfg(3).roles[index])} · Round ${round}</label><select id="bluff-${role}" name="${role}" required><option value="">Choose a participant</option>${available.map(p=>`<option value="${p.id}" ${pair[index]===p.id?'selected':''}>${esc(p.name)}</option>`).join('')}</select></div>`;
    return `<form id="bluff-pair-form" data-round="${round}"><h2>Assign Round ${round}</h2><p class="muted">${esc(cfg(3).roles[0])} and ${esc(cfg(3).roles[1])}: choose two different participants.${cfg(3).repeatPlayers?'':' Each participant plays one round.'}</p><div class="assignment-fields">${field('bluffer',0)}${field('chooser',1)}</div>${result(3,'round'+round)?'<p class="notice">If you replace the recorded winner, saving clears this round’s previous result and updates earnings.</p>':''}<div class="form-actions"><button class="button primary" type="submit">Save participants</button></div></form>`;
  }
  function bluffAssignmentModal(){if(!state.games[3])state.games[3]=C.emptyBluff(state);openModal(`${modalHead('Assign bluff participants')}${bluffPairForm(state.games[3].round)}`,'bluff-assignment');}
  function bluffScreen(){
    const g=state.games[3],pair=g.groups[g.round-1]||[];
    return `${roundTabs(3,cfg(3).rounds,'Round')}<div class="panel"><div class="row spread"><span class="eyebrow">ROUND ${g.round} / ${cfg(3).rounds}</span>${prizeControl(3)}</div>${pair.length!==2?bluffPairForm(g.round):`<div class="row spread"><span class="muted">Participants assigned by the Game Master.</span><button class="button small" data-action="assign-bluff">Change participants</button></div>${cfg(3).timer?timerUI(cfg(3).timer):''}<div class="role-stage">${pair.map((pid,i)=>`${i===1?'<div class="vs">vs.</div>':''}<div class="role-card"><p class="role">${esc(cfg(3).roles[i])}</p>${avatar(pid,'large')}<h2>${name(pid)}</h2><p class="muted">${i===0?'Sisilip. Mangungumbinsi.':'KEEP o SWAP?'}</p><button class="button ${result(3,'round'+g.round)?.winners.includes(pid)?'green':'primary'}" data-action="quick-award" data-game="3" data-slot="round${g.round}" data-winners="${pid}">Declare winner</button></div>`).join('')}</div>${savedBanner(3,'round'+g.round)}`}</div>`;
  }
  function individualRaceScreen(){
    const g=state.games[6],r=result(6,'final'),faces=['⚀','⚁','⚂','⚃','⚄','⚅'];
    return `<div class="panel"><div class="row spread"><span class="eyebrow">FIRST TO LEVEL ${cfg(6).levels} · ${cfg(6).winners} WINNER${cfg(6).winners===1?'':'S'}</span>${prizeControl(6)}</div><div class="individual-racers">${g.roster.map((pid,i)=>`<div class="individual-racer ${r?.winners.includes(pid)?'selected-group':''}"><div class="die-face" aria-hidden="true">${faces[i]||i+1}</div><span class="badge">DIE FACE ${i+1}</span><div>${avatar(pid,'large')}</div><h2>${name(pid)}</h2><button class="button primary" data-action="quick-award" data-game="6" data-slot="final" data-winners="${pid}">Select winner${cfg(6).winners>1?'s':''}</button></div>`).join('')}</div>${r?.winners.length?r.winners.map(pid=>winnerBanner(pid,name(pid),'Reached Level '+cfg(6).levels)).join(''):''}${savedBanner(6,'final')}</div>`;
  }
  function wordScoreBoard(){
    const g=state.games[4],labels=labels4(),winner=C.wordWinner(state),linked=!!result(4,'team')?.source?.startsWith('Word search');
    return `<div class="word-scoreboard">${labels.map((label,i)=>`<div class="score-team ${winner===i?'score-champion':''}"><h2>${esc(label)}</h2><div class="score-number" aria-live="polite">${g.scores[i]}<small> / ${cfg(4).target}</small></div><button class="button primary" data-action="score-word" data-team="${i}" aria-label="Award point to ${esc(label)}" ${winner!==null?'disabled':''}>Correct word +1</button></div>`).join('')}</div><div class="row spread score-tools"><span class="badge">FIRST TO ${cfg(4).target} WINS</span><button class="button small" data-action="undo-word-point" ${!g.scoreHistory.length?'disabled':''}>${winner!==null&&linked?'Undo winning point & clear prize':'Undo last point'}</button></div>${winner!==null?`<div class="winner-banner"><h2>${esc(labels[winner])} wins!</h2><p>${cfg(4).target} correct answers. ${cfg(4).teamSize} team winners.</p><button class="button primary" data-action="quick-award" data-game="4" data-slot="team" data-winners="${g.groups[winner].join(',')}">Record team winners</button></div>`:''}`;
  }
  function physicalScreen(id){
    if(id===3)return bluffScreen();if(id===6)return individualRaceScreen();
    const g=state.games[4],labels=labels4(),saved=result(4,'team');
    return `<div class="panel"><div class="row spread"><span class="eyebrow">${esc(labels4().join(' vs '))}</span>${prizeControl(4)}</div>${wordScoreBoard()}${wordScreen()}<div class="groups">${g.groups.map((ids,i)=>`<div class="group ${saved&&ids.every(pid=>saved.winners.includes(pid))?'selected-group':''}"><span class="badge">${cfg(4).teamSize} MEMBERS</span><h2>${esc(labels[i])}</h2>${ids.map(pid=>`<div class="person-card">${avatar(pid)}<div><strong>${name(pid)}</strong><small>Relay member</small></div></div>`).join('')}</div>`).join('')}</div>${savedBanner(4,'team')}</div>`;
  }

  function boxScreen(){
    const g=state.games[5],finished=g.turn>=g.queue.length,pid=g.queue[g.turn],last=g.last;
    return `<div class="panel"><div class="row spread"><span class="eyebrow">${finished?'ALL '+g.queue.length+' TURNS COMPLETE':`TURN ${g.turn+1} / ${g.queue.length}`}</span>${g.turn===0&&g.phase==='ready'?'<button class="button small" data-action="edit-order">Edit turn order</button>':''}</div><div class="queue-list">${g.queue.map((id,i)=>`<span class="queue-person ${i<g.turn?'done':''} ${i===g.turn?'current':''}">${i+1}. ${avatar(id,'mini')}${name(id)}</span>`).join('')}</div>${finished?`<div class="winner-banner"><span class="completed-mark">✦</span><h2>Tapos na ang bigayan!</h2><p>${money(Object.values(state.results).filter(r=>r.game===5).reduce((n,r)=>n+r.winners.length*r.amount,0))} awarded in Kwarta o Kahon.</p><button class="button" data-action="reveal-remaining">${g.revealAll?'Remaining boxes revealed':'Reveal remaining boxes'}</button></div>`:`<div class="turn-stage"><div class="turn-player">${avatar(pid,'large')}<div><span class="eyebrow">YOUR TURN</span><h2>${name(pid)}</h2><span class="muted">${g.phase==='ready'?'Kwarta o kahon? Ikaw ang pipili.':g.phase==='selectbox'?'Choose one unopened box.':'Final choice recorded.'}</span></div></div><div class="choice-buttons"><button class="choice-button cash" data-action="take-cash" ${g.phase!=='ready'?'disabled':''}><span>THE SURE THING</span><strong>${money(cfg(5).cash)} Cash</strong><span>Take it. Keep it.</span></button><button class="choice-button box-choice ${g.phase==='selectbox'?'active':''}" data-action="choose-box" ${g.phase!=='ready'||Object.keys(g.opened).length>=g.boxes.length?'disabled':''}><span>THE MYSTERY</span><strong>Open a Box</strong><span>Could be ${range5()}.</span></button></div></div>${g.phase==='result'&&last?`<div class="winner-banner"><h2>${last.amount>0?money(last.amount)+' para kay '+name(last.pid):'Walang laman! Salamat sa pagsubok.'}</h2><p>${last.choice==='cash'?`Chose the guaranteed ${money(cfg(5).cash)}.`:`Opened Box ${last.box+1}.`}</p><button class="button primary" data-action="next-turn">${g.turn===g.queue.length-1?'Finish game':'Next participant'}</button></div>`:''}`}
    <div class="box-grid">${g.boxes.map((value,i)=>{const opened=g.opened[i],shown=opened||g.revealAll;return `<button class="mystery-box ${shown?'open':''} ${shown&&value>0?'win':''} ${g.phase==='result'&&last?.box===i?'current-box':''}" data-action="open-box" data-index="${i}" ${g.phase!=='selectbox'||opened||finished?'disabled':''} aria-label="Box ${i+1}${shown?', '+money(value):', sealed'}">${shown?`<span class="box-amount">${money(value)}</span><span class="box-number">Box ${i+1}</span>${opened?`<span class="box-owner">${name(opened.pid)}</span>`:'<span class="box-owner">Unclaimed</span>'}`:`<span class="box-emoji" aria-hidden="true">🎁</span><span class="box-number">${String(i+1).padStart(2,'0')}</span>`}</button>`;}).join('')}</div><div class="box-counts"><span>Prizes range from <b>${range5()}</b></span><span>${g.boxes.length-Object.keys(g.opened).length} unopened</span></div></div>`;
  }
  function boxOutcome(choice,index){
    const g=state.games[5];if(!g||g.turn>=g.queue.length||g.phase==='result')return;
    if(choice==='cash'&&g.phase!=='ready')return;
    if(choice==='box'&&(g.phase!=='selectbox'||!Number.isInteger(index)||index<0||index>=g.boxes.length||g.opened[index]))return;
    const pid=g.queue[g.turn],amount=choice==='cash'?cfg(5).cash:g.boxes[index];
    if(choice==='box')g.opened[index]={pid,amount};
    C.saveResult(state,5,'player-'+pid,amount>0?[pid]:[],amount,choice==='cash'?money(cfg(5).cash)+' cash':'Box '+(index+1));
    g.last={pid,amount,choice,box:choice==='box'?index:null};g.phase='result';save();render();if(amount>0)celebrate();else beep();
  }
  function secretRoomScreen(){
    const g=state.games[7],prize=C.prizeList(state)[g.round-1],r=result(7,prize.slot),done=resultCount(7),next=C.nextSecretDraw(state);
    return `<div class="panel secret-draw-panel"><div class="row spread"><span class="eyebrow">DRAW ${g.round} / ${totalSecret()}</span><span class="badge">${done} / ${totalSecret()} RECORDED</span></div><div class="secret-prize-stage"><span class="secret-prize-icon" aria-hidden="true">${prize.kind==='cash'?'✦':g.round===totalSecret()?'🏆':'🎁'}</span><p class="eyebrow">${g.round===totalSecret()?'THE GRAND FINALE':'THIS DRAW’S PRIZE'}</p><h2>${esc(prize.label)}</h2>${r?winnerBanner(r.winners[0],name(r.winners[0]),'Winner · '+prize.label):'<p class="muted">Draw a name physically, then assign the winner below.</p>'}<button class="button primary" data-action="award" data-game="7" data-slot="${prize.slot}">${r?'Edit this winner':'Assign drawn winner'}</button>${r&&g.round<totalSecret()?'<button class="button" data-action="secret-next">Next prize</button>':''}</div>${done===totalSecret()?`<div class="winner-banner"><h2>All ${totalSecret()} prizes awarded!</h2><p>${money(C.prizeList(state).reduce((sum,p)=>sum+p.amount,0))} cash and ${C.prizeList(state).filter(p=>p.kind==='prize').length} named prizes.</p></div>`:''}<div class="secret-prize-history"><h3>Prize order</h3>${C.prizeList(state).map((p,i)=>{const saved=result(7,p.slot);return `<button class="secret-prize-step ${i+1===g.round?'current':''} ${saved?'recorded':''}" data-action="secret-step" data-round="${i+1}" ${!saved&&i+1!==next?'disabled':''}><span class="secret-step-number">${saved?'✓':i+1}</span><strong>${esc(p.label)}</strong><span>${saved?name(saved.winners[0]):i+1===next?'Next draw':'Upcoming'}</span></button>`;}).join('')}</div></div>`;
  }
  function secretEntrance(){
    const done=resultCount(7);
    return `<div class="secret-entrance" style="--door-color:${shades(7)[0]};--door-dark:${shades(7)[1]}"><span class="eyebrow">GAME MASTER ACCESS</span>${doorArtwork(done>0)}<h3>Secret Prize Room</h3><p>A physical name draw with ${totalSecret()} prizes. This door stays hidden from the main screen.</p><p class="muted">${done} of ${totalSecret()} prizes recorded · ${money(C.prizeList(state).reduce((sum,p)=>sum+p.amount,0))} cash + ${C.prizeList(state).filter(p=>p.kind==='prize').length} named prizes</p><button class="button primary" data-action="open-secret-room">${done?'Return to secret room':'Open secret room'}</button></div>`;
  }
  function secretAwardModal(slot){
    const chosen=slot||'draw'+Math.min(C.nextSecretDraw(state),totalSecret()),prize=C.secretPrize(chosen,state),existing=result(7,chosen);
    if(!prize)return;if(!existing&&chosen!=='draw'+C.nextSecretDraw(state)){toast('Record the previous draw first.');return;}
    const allowed=C.secretDrawCandidates(state,chosen);if(!allowed.length){toast('Add or restore an active participant first.');return;}
    openModal(`${modalHead('Assign the drawn winner')}<p class="muted">Physical draw ${chosen.slice(4)} of ${totalSecret()}</p><h3 class="secret-award-label">${esc(prize.label)}</h3><form id="award-form" data-game="7"><input type="hidden" id="award-slot" value="${chosen}"><input type="hidden" id="award-amount" value="${prize.amount}"><p>Choose the name drawn physically.</p><div class="winner-picks">${allowed.map(pid=>`<label class="winner-pick"><input type="radio" name="winner" value="${pid}" ${existing?.winners.includes(pid)?'checked':''}>${avatar(pid,'mini')}<span>${name(pid)}</span></label>`).join('')}</div>${existing?'<p class="notice">Saving replaces this winner and updates the prize record.</p>':''}<div class="form-actions"><button type="button" class="button" data-action="close">Cancel</button><button type="submit" class="button primary">Save result</button></div></form>`,'award');
  }
  function slots(id){
    if(id===7)return C.prizeList(state).map((prize,i)=>[prize.slot,'Draw '+(i+1)+' · '+prize.label]);
    if(id===1||id===3)return [...Array.from({length:cfg(id).rounds},(_,i)=>['round'+(i+1),'Round '+(i+1)]),...(id===3&&result(3,'legacy-round4')?[['legacy-round4','Previous fourth round']]:[])];
    if(id===5)return state.players.map(p=>['player-'+p.id,p.name]);
    if(id===6)return [['final',cfg(6).winners===1?'Individual winner':'Race winners'],...(result(6,'legacy-pair')?[['legacy-pair','Previous pair winners']]:[])];
    return [[id===2?'final':'team',id===2?'Champion':'Winning team']];
  }
  function allowedForSlot(id,slot){
    if(id===1)return C.roundWinnerCandidates(state,slot);
    if(id===6&&slot==='legacy-pair'||id===3&&slot==='legacy-round4')return state.players.map(p=>p.id);
    if(id===4&&C.wordWinner(state)!==null)return state.games[4].groups[C.wordWinner(state)];
    const g=state.games[id];if(id===5)return [Number(slot.replace('player-',''))];
    if(!g)return [...new Set([...active().map(p=>p.id),...(result(id,slot)?.winners||[])])];
    if(id===3)return g.groups[Number(slot.replace('round',''))-1]||g.roster;
    return g.roster;
  }
  function awardModal(id,slot=null,preset=null){
    if(id===7){secretAwardModal(slot||'draw'+(state.games[7]?.round||Math.min(C.nextSecretDraw(state),totalSecret())));return;}
    const allSlots=slots(id);if(!allSlots.length){toast('Add or restore an active participant first.');return;}
    const chosen=slot||((id===1||id===3)?'round'+(state.games[id]?.round||1):id===5?'player-'+(state.games[5]?.queue[state.games[5]?.turn]||active()[0]?.id||state.players[0]?.id):allSlots[0][0]);
    const existing=result(id,chosen),wordWinner=C.wordWinner(state);
    if(id===4&&wordWinner===null&&!existing){toast('The first team to '+cfg(4).target+' points can be recorded as the winner.');return;}
    const ids=preset||existing?.winners||(id===4&&wordWinner!==null?state.games[4].groups[wordWinner]:[]),allowed=allowedForSlot(id,chosen),amount=existing?.amount??state.prizes[id]??50,expected=C.winnerLimit(id,chosen,state);
    if(!allowed.length){toast(id===3?'Assign the Bluffer and Chooser for this round first.':'Add or restore an active participant first.');return;}
    openModal(`${modalHead('Record the winners')}<p class="muted">${games[id].name} · ${expected} winner${expected>1?'s':''}${id===5?' (or no winner for a zero box)':''}</p><form id="award-form" data-game="${id}"><div class="row"><div class="field"><label for="award-slot">Result</label><select id="award-slot" data-award-game="${id}">${allSlots.map(([key,label])=>`<option value="${key}" ${key===chosen?'selected':''}>${esc(label)}</option>`).join('')}</select></div><div class="field"><label for="award-amount">Pesos per winner</label><input type="number" id="award-amount" required min="0" max="100000" step="1" value="${amount}"></div></div><div class="winner-picks">${allowed.map(pid=>`<label class="winner-pick"><input type="checkbox" name="winner" value="${pid}" ${ids.includes(pid)?'checked':''}>${avatar(pid,'mini')}<span>${name(pid)}</span></label>`).join('')}</div>${existing?'<p class="notice">Saving replaces this result and updates earnings. It does not add a second payment.</p>':''}<div class="form-actions"><button type="button" class="button" data-action="close">Cancel</button><button type="submit" class="button primary">Save result</button></div></form>`,'award');
  }

  function editOrder(){const g=state.games[5];if(g.turn!==0||g.phase!=='ready')return;openModal(`${modalHead('Set the turn order')}<p class="muted">Everyone is included. Move participants up or down before the first choice.</p>${g.queue.map((id,i)=>`<div class="log-entry"><div class="row">${avatar(id,'mini')}<strong>${i+1}. ${name(id)}</strong></div><div class="row"><button class="button small" data-action="move-order" data-index="${i}" data-step="-1" ${i===0?'disabled':''} aria-label="Move ${name(id)} earlier">Up</button><button class="button small" data-action="move-order" data-index="${i}" data-step="1" ${i===g.queue.length-1?'disabled':''} aria-label="Move ${name(id)} later">Down</button></div></div>`).join('')}<div class="form-actions"><button class="button primary" data-action="close">Done</button></div>`,'order');}
  function wordsSettings(){
    return `<form id="words-form" class="management-card words-settings"><h3>Game 4 · Nasaan Ka, Word?</h3><div class="field"><label for="search-words">Words to search · one word or phrase per line</label><textarea id="search-words" rows="7" maxlength="5000" placeholder="Type your search words here…">${esc(state.settings.searchWords.join('\n'))}</textarea></div><p>Reveal one word at a time for ${liveCfg(4).teamNames.map(esc).join(' vs ')}. First to ${liveCfg(4).target} correct answers wins. You can add up to 60 entries. Saving starts the word display from the first entry.</p><button class="button primary" type="submit">Save search words</button></form>`;
  }
  function participantSettings(){
    const removed=state.players.filter(p=>p.active===false);
    return `<div class="row spread"><p class="muted">${active().length} active participants</p><button class="button primary" data-action="add-player">Add participant</button></div><p class="notice">Only active participants join new selections. Removing someone keeps their earnings, past results, and current game assignments. You can restore them later.</p>${active().map(p=>`<div class="participant-editor pool-editor">${avatar(p.id)}<div class="participant-details"><label><span class="sr-only">Participant ${p.id} name</span><input type="text" maxlength="60" value="${esc(p.name)}" data-name="${p.id}" aria-label="Participant ${p.id} name"></label><span class="pool-earnings">${money(C.totals(state,p.id))} earned</span></div><div class="participant-controls"><label class="upload-label">Upload icon<input type="file" accept="image/png,image/jpeg,image/webp" data-avatar="${p.id}"></label><button class="button small danger" data-action="remove-player" data-player="${p.id}" aria-label="Remove ${esc(p.name)} from pool">Remove from pool</button></div></div>`).join('')}${!active().length?'<div class="empty-note">No active participants. Add someone or restore a removed participant.</div>':''}${removed.length?`<details class="removed-participants"><summary>Removed participants (${removed.length})</summary>${removed.map(p=>`<div class="removed-player"><span class="row">${avatar(p.id,'mini')}<span>${esc(p.name)} <small class="muted">${money(C.totals(state,p.id))}</small></span></span><button class="button small" data-action="restore-player" data-player="${p.id}" aria-label="Restore ${esc(p.name)} to pool">Restore</button></div>`).join('')}</details>`:''}`;
  }
  function manualRosterModal(id){
    const c=liveCfg(id),size=id===4?c.teamSize*2:c.players,available=active(),previous=state.games[id]?.roster||[];
    if(available.length<size){toast('This setup needs '+size+' active participants. Add or restore names in Game Master.');return;}
    openModal(`${modalHead(id===4?'Choose the two teams':'Choose participants')}<p class="muted">${games[id].name} · ${size} different participants</p><form id="manual-roster-form" data-game="${id}"><div class="settings-fields">${Array.from({length:size},(_,i)=>{const label=id===4?c.teamNames[Math.floor(i/c.teamSize)]+' · member '+(i%c.teamSize+1):id===6?'Die face '+(i+1):'Participant '+(i+1);return `<div class="field"><label for="manual-player-${i}">${esc(label)}</label><select id="manual-player-${i}" name="player${i}" required><option value="">Choose a participant</option>${available.map(p=>`<option value="${p.id}" ${previous[i]===p.id?'selected':''}>${esc(p.name)}</option>`).join('')}</select></div>`;}).join('')}</div><p class="settings-status" role="status"></p><div class="form-actions"><button type="button" class="button" data-action="close">Cancel</button><button type="submit" class="button primary">Start with these players</button></div></form>`,'manual-roster');
  }
  function settingsFeedback(form,message,error=false){const status=form?.querySelector('.settings-status');if(status){status.textContent=message;status.classList.toggle('settings-error',error);status.setAttribute('role',error?'alert':'status');}else toast(message);}
  function numberField(key,label,value,min,max,help=''){return `<div class="field"><label for="setting-${key}">${label}</label><input id="setting-${key}" name="${key}" type="number" min="${min}" max="${max}" step="1" required value="${value}">${help?`<small>${help}</small>`:''}</div>`;}
  function textField(key,label,value,max=80){return `<div class="field"><label for="setting-${key}">${label}</label><input id="setting-${key}" name="${key}" maxlength="${max}" required value="${esc(value)}"></div>`;}
  function toggleField(key,label,value,help=''){return `<label class="setting-toggle"><input name="${key}" type="checkbox" ${value?'checked':''}><span><strong>${label}</strong>${help?`<small>${help}</small>`:''}</span></label>`;}
  function boxRow(amount=0,count=1){return `<div class="config-prize-row box-editor-row"><label>Pesos<input type="number" data-box-amount min="0" max="100000" required value="${amount}" aria-label="Box prize amount"></label><label>Boxes<input type="number" data-box-count min="1" max="60" required value="${count}" aria-label="Number of boxes"></label><button type="button" class="button small danger" data-action="remove-config-row">Remove</button></div>`;}
  function secretRow(prize){return `<div class="config-prize-row secret-editor-row" data-auto-label="${prize.kind==='cash'&&prize.label===money(prize.amount)}"><label>Type<select data-secret-kind aria-label="Prize type"><option value="cash" ${prize.kind==='cash'?'selected':''}>Cash</option><option value="prize" ${prize.kind==='prize'?'selected':''}>Named prize</option></select></label><label>Prize name<input data-secret-label maxlength="80" value="${esc(prize.label)}" placeholder="e.g. Grand Prize" aria-label="Prize name"></label><label>Pesos<input data-secret-amount type="number" min="0" max="100000" value="${prize.amount}" ${prize.kind==='prize'?'disabled':''} aria-label="Cash prize amount"></label><div class="prize-row-actions"><button type="button" class="button small" data-action="move-config-row" data-step="-1" aria-label="Move prize earlier">Earlier</button><button type="button" class="button small" data-action="move-config-row" data-step="1" aria-label="Move prize later">Later</button><button type="button" class="button small danger" data-action="remove-config-row">Remove</button></div></div>`;}
  function configSummary(id){const c=liveCfg(id);return ({1:`${c.rounds} rounds · ${c.winners} winner${c.winners===1?'':'s'} each`,2:`${c.players} players · ${c.tileLabels?.slice(0,c.players).join(' / ')}`,3:`${c.rounds} rounds · ${c.timer?c.timer+'s timer':'no timer'}`,4:`${c.teamSize} per team · first to ${c.target}`,5:`${c.boxValues?.length} boxes · ${money(c.cash)} cash option`,6:`${c.players} players · Level ${c.levels} · ${c.winners} winner${c.winners===1?'':'s'}`,7:`${c.prizes?.length} ordered prizes`})[id];}
  function settingsHub(){
    const back=settingsPage!=='overview'?'<button class="text-button" data-action="settings-page" data-page="overview">All settings</button>':'';
    if(settingsPage.startsWith('game'))return back+gameSettingsForm(Number(settingsPage.slice(4)));
    if(settingsPage==='appearance'){const e=state.settings.event;return `${back}<form id="event-settings-form" class="settings-form"><h3>Appearance & draw pool</h3><p class="muted">Puksaan sa Paskuhan · fixed event title</p><div class="settings-fields">${textField('subtitle','Subheading',e.subtitle,120).replace(' required ',' ')}<div class="field"><label for="event-bg">Background color</label><input type="color" id="event-bg" name="background" value="${e.background}"></div><div class="field"><label for="event-accent">Highlight color</label><input type="color" id="event-accent" name="accent" value="${e.accent}"></div><div class="field"><label for="event-reveal">Door suspense (seconds)</label><input id="event-reveal" name="revealSeconds" type="number" min="0" max="8" step=".1" value="${e.revealSeconds}" required></div></div>${toggleField('animations','Play suspense and celebration animations',e.animations)}${toggleField('excludeWinners','Exclude winners from later random draws',e.excludeWinners,'Reset pool includes active participants again. Manual winner selection remains available.')}<div class="settings-save"><span class="settings-status" role="status"></span><button class="button primary" type="submit">Save appearance</button></div></form>`;}
    if(settingsPage==='audio')return `${back}${audioSettingsForm()}`;
    if(settingsPage==='backups')return `${back}<div class="settings-form"><h3>Backups & event tools</h3><p class="muted">Back up participant profiles, custom game settings, progress, and prizes. Restore on another browser when needed.</p><div class="row"><button class="button primary" data-action="backup">Download full backup</button><label class="upload-label">Restore backup<input type="file" id="restore-input" accept="application/json,.json"></label><button class="button" data-action="csv">Export earnings CSV</button></div><hr><h3>Draw pool</h3><p>${C.eligible(state).length} of ${active().length} active participants are currently included.</p><button class="button" data-action="pool-reset">Reset draw pool</button><details class="settings-advanced"><summary>Start a new event</summary><p class="muted">Clears game progress and results. Participant profiles and your custom settings stay saved.</p><button class="button danger" data-action="reset-event">Clear event results & progress</button></details></div>`;
    return `<div class="settings-intro"><h3>Make it your party.</h3><p>Choose a game to edit its rules and prizes. Game titles stay fixed.</p></div><div class="settings-shortcuts">${[['appearance','Appearance & draw pool','Colors, subheading, suspense and winner filter'],['audio','Music & sound','Five tracks, separate volume controls'],['backups','Backups & event tools','Save, restore and reset your event']].map(([page,title,sub])=>`<button class="settings-shortcut" data-action="settings-page" data-page="${page}"><strong>${title}</strong><span>${sub}</span></button>`).join('')}</div><div class="settings-games">${Object.keys(games).map(id=>`<button class="settings-game-card" data-action="settings-page" data-page="game${id}"><span class="settings-game-icon">${games[id].icon}</span><span><strong>${games[id].name}</strong><small>${esc(configSummary(Number(id)))}</small></span><span class="badge">Configure</span></button>`).join('')}</div>`;
  }
  function gameSettingsForm(id){
    if(!games[id])return '';const c=liveCfg(id),g=state.games[id];let fields='';
    if(id===1)fields=`${numberField('rounds','Rounds',c.rounds,1,20)}${numberField('winners','Winners per round',c.winners,1,20)}`;
    if(id===2)fields=`${numberField('players','Starting players / bottom-row tiles',c.players,2,12)}${textField('tileLabels','Tile labels, separated by commas',c.tileLabels.join(', '),150)}<div class="field"><label for="spin-speed">X selection speed</label><select name="spinSpeed" id="spin-speed">${[[.5,'Slow'],[1,'Normal'],[1.5,'Fast'],[2,'Very fast']].map(([value,label])=>`<option value="${value}" ${value===c.spinSpeed?'selected':''}>${label}</option>`).join('')}</select></div>`;
    if(id===3)fields=`${numberField('rounds','Rounds',c.rounds,1,15)}${numberField('timer','Bluff timer (seconds)',c.timer,0,600,'Use 0 to hide the timer.')}${textField('role0','First role name',c.roles[0],40)}${textField('role1','Second role name',c.roles[1],40)}`;
    if(id===4)fields=`${textField('team0','First team name',c.teamNames[0],60)}${textField('team1','Second team name',c.teamNames[1],60)}${numberField('teamSize','Members per team',c.teamSize,1,10)}${numberField('target','Correct answers to win',c.target,1,20)}`;
    if(id===5)fields=`${numberField('cash','Guaranteed cash option (₱)',c.cash,0,100000)}<div class="field"><label for="priority-setting">Default turn priority</label><select name="priority" id="priority-setting">${[['unwon','No previous winners first'],['lowest','Lowest earnings first'],['random','Random order']].map(([value,label])=>`<option value="${value}" ${value===c.priority?'selected':''}>${label}</option>`).join('')}</select></div>`;
    if(id===6)fields=`${numberField('players','Players / die faces',c.players,2,12)}${numberField('levels','Finish level',c.levels,1,20)}${numberField('winners','Number of winners',c.winners,1,c.players)}`;
    let extras='';
    if(id===1||id===7)extras+=toggleField('repeatWinners','Allow the same participant to win again in this game',c.repeatWinners);
    if(id===3)extras+=toggleField('repeatPlayers','Allow participants in more than one round',c.repeatPlayers);
    if(id===4)extras+=`<p class="muted">Defaults: Team A and Team B. Rename either team above; names update when you save, including during play.</p>${toggleField('autoNext','Advance to the next word after a correct answer',c.autoNext)}<div class="field"><label for="config-search-words">Search words · one per line</label><textarea id="config-search-words" name="words" rows="7" maxlength="5000">${esc(state.settings.searchWords.join('\n'))}</textarea><small>Up to 60 words or phrases. These can be edited during a game.</small></div>`;
    if(id===5){const amounts=[...new Set(c.boxValues)].sort((a,b)=>a-b);extras+=`<section class="settings-section"><h4>Box contents</h4><p>Set an amount and how many boxes contain it. Include zero-value boxes here.</p><div id="box-prize-rows">${amounts.map(value=>boxRow(value,c.boxValues.filter(n=>n===value).length)).join('')}</div><button type="button" class="button small" data-action="add-box-row">Add box amount</button><p class="muted box-preview">Up to 60 boxes. Current setup: ${c.boxValues.length} boxes · ${money(c.boxValues.reduce((a,b)=>a+b,0))} total cash inside.</p></section>`;}
    if(id===7)extras+=`<section class="settings-section"><h4>Prizes in draw order</h4><p>Each row is one physical draw. Add, remove, or move prizes. Cash updates earnings; named prizes are tracked separately.</p><div id="secret-prize-rows">${c.prizes.map(secretRow).join('')}</div><button type="button" class="button small" data-action="add-secret-row">Add prize</button></section>`;
    const payout=[1,2,3,4,6].includes(id)?numberField('payout','Cash per winner (₱)',state.prizes[id],0,100000,'Applies to future awards. Existing results keep their recorded amount.'):'';
    return `<form id="game-settings-form" data-game="${id}" class="settings-form"><div class="settings-heading"><span>${games[id].icon}</span><div><span class="eyebrow">GAME ${id} · TITLE LOCKED</span><h3>${games[id].name}</h3></div></div>${g?'<p class="notice">A game is already set up. New rules and prize boards apply after restarting it; recorded results stay saved. Cash per winner and search words can be updated now.</p>':'<p class="muted">Save your setup, then start the game when ready.</p>'}${[2,4,6].includes(id)?`<button type="button" class="button" data-action="manual-roster" data-game="${id}">${id===4?'Choose teams manually':'Choose players manually'}</button><p class="muted">Save any rule changes before choosing players.</p>`:''}<div class="settings-fields">${fields}${payout}</div>${extras}<details class="settings-advanced"><summary>Room appearance & instructions</summary><div class="settings-fields"><div class="field"><label for="door-color-setting">Door color</label><input id="door-color-setting" type="color" name="doorColor" value="${c.doorColor}"></div></div>${id!==7?toggleField('enabled','Show this room on the main screen',c.enabled):'<p class="muted">The secret room always stays hidden from the main screen.</p>'}${toggleField('showMechanics','Show short mechanics before play',c.showMechanics)}<div class="field"><label for="mechanics-setting">Custom mechanics (optional)</label><textarea id="mechanics-setting" name="mechanics" rows="4" maxlength="2000" placeholder="Leave blank to generate mechanics from your settings.">${esc(c.mechanics)}</textarea></div></details><div class="settings-save"><span class="settings-status" role="status"></span><button type="button" class="button" data-action="reset-config-form" data-game="${id}">Restore defaults</button><button class="button primary" type="submit">Save game settings</button></div></form>`;
  }
  function audioSettingsForm(){const a=window.PharmaAudio?.settings?.()||{volume:.25,effectsVolume:.6,enabled:true,effectsEnabled:true,track:'jingle'};return `<form id="audio-settings-form" class="settings-form"><h3>Music & sound</h3><p class="muted">Choose a Christmas mood. Music and game sounds have separate controls.</p><div class="field"><label for="gm-music-track">Christmas song</label><select id="gm-music-track" name="track">${document.querySelector('#music-track').innerHTML}</select></div><div class="settings-fields"><div class="field"><label for="gm-music-volume">Music volume</label><input id="gm-music-volume" name="volume" type="range" min="0" max="100" value="${Math.round(a.volume*100)}"></div><div class="field"><label for="gm-sound-volume">Sound effects volume</label><input id="gm-sound-volume" name="effectsVolume" type="range" min="0" max="100" value="${Math.round(a.effectsVolume*100)}"></div></div>${toggleField('enabled','Play background music',a.enabled)}${toggleField('effectsEnabled','Enable sound effects',a.effectsEnabled)}<div class="settings-save"><span class="settings-status" role="status"></span><button class="button primary" type="submit">Save audio settings</button></div></form>`;}
  function saveGameSettings(form){
    const id=Number(form.dataset.game),data=new FormData(form),next=JSON.parse(JSON.stringify(liveCfg(id))),number=key=>Number(data.get(key));
    for(const key of ['rounds','winners','players','spinSpeed','timer','teamSize','target','cash','levels'])if(data.has(key))next[key]=number(key);
    for(const key of ['enabled','showMechanics','repeatWinners','repeatPlayers','autoNext'])if(Object.hasOwn(next,key))next[key]=data.has(key);
    if(id===7)next.enabled=true;next.doorColor=data.get('doorColor');next.mechanics=data.get('mechanics').trim();
    if(id===2)next.tileLabels=String(data.get('tileLabels')).split(',').map(v=>v.trim()).filter(Boolean);
    if(id===3)next.roles=[data.get('role0').trim(),data.get('role1').trim()];
    if(id===4)next.teamNames=[data.get('team0').trim(),data.get('team1').trim()];
    if(id===5){next.priority=data.get('priority');next.boxValues=[];for(const row of form.querySelectorAll('.box-editor-row')){const count=Number(row.querySelector('[data-box-count]').value),amount=Number(row.querySelector('[data-box-amount]').value);if(!Number.isInteger(count)||count<1||count>60)throw Error('Use 1–60 boxes per amount.');next.boxValues.push(...Array(count).fill(amount));}}
    if(id===7)next.prizes=[...form.querySelectorAll('.secret-editor-row')].map(row=>{const kind=row.querySelector('[data-secret-kind]').value,amount=kind==='cash'?Number(row.querySelector('[data-secret-amount]').value):0,label=row.querySelector('[data-secret-label]').value.trim()||(kind==='cash'?money(amount):'');return {kind,amount,label};});
    C.validConfig(id,next);const payout=data.has('payout')?number('payout'):null;if(payout!==null&&(!Number.isInteger(payout)||payout<0||payout>100000))throw Error('Use a whole peso prize from 0 to 100,000.');const words=id===4?C.parseWords(data.get('words')):null;
    C.setGameConfig(state,id,next);if(payout!==null)state.prizes[id]=payout;if(words&&JSON.stringify(words)!==JSON.stringify(state.settings.searchWords)){state.settings.searchWords=words;if(state.games[4]){state.games[4].wordIndex=0;state.games[4].wordRevealed=false;}}
    const g=state.games[id];if(g&&!resultCount(id)&&([1,7].includes(id)||id===3&&!g.roster.length))delete state.games[id];
    save();render();gm('settings');settingsFeedback(document.querySelector('#game-settings-form'),state.games[id]?(id===4?'Saved. Team names updated; other rules apply next playthrough.':'Saved for next playthrough. Current game kept.'):'Saved. Ready to play.');
  }

  function gm(tab=gmTab){
    gmTab=tab;const total=state.players.reduce((n,p)=>n+C.totals(state,p.id),0),wins=Object.values(state.results).reduce((n,r)=>n+r.winners.length,0);
    let body='';
    if(tab==='participants')body=participantSettings();
    if(tab==='secret')body=secretEntrance();
    if(tab==='earnings')body=`<div class="summary-numbers"><div><strong>${money(total)}</strong><span>Total cash awarded</span></div><div><strong>${wins}</strong><span>Prize awards</span></div><div><strong>${C.eligible(state).length}/${active().length}</strong><span>Eligible for the next draw</span></div></div><table class="earnings-table"><thead><tr><th>Participant</th><th>Wins</th><th>Cash</th><th>Other prizes</th><th>Draw pool</th></tr></thead><tbody>${state.players.map(p=>`<tr><td><span class="person-cell">${avatar(p.id,'mini')}${esc(p.name)}</span></td><td>${C.winCount(state,p.id)}</td><td class="money">${money(C.totals(state,p.id))}</td><td>${C.otherPrizes(state,p.id).map(esc).join(', ')||'—'}</td><td>${p.active===false?'Removed':C.eligible(state).includes(p.id)?'Included':'Excluded'}</td></tr>`).join('')}</tbody></table><div class="modal-tools"><button class="button" data-action="csv">Export earnings CSV</button><button class="button" data-action="pool-reset">Reset draw pool</button></div>`;
    if(tab==='results')body=Object.keys(state.results).length?Object.entries(state.results).sort((a,b)=>b[1].at-a[1].at).map(([key,r])=>`<div class="log-entry"><div><strong>${games[r.game]?.name||'Game'} · ${esc(slots(r.game).find(([s])=>s===r.slot)?.[1]||r.slot)}</strong><p>${r.winners.length?r.winners.map(name).join(', ')+' · '+rewardLabel(r):'₱0 · No prize'} · ${esc(r.source)}</p></div><div class="row"><button class="button small" data-action="award" data-game="${r.game}" data-slot="${esc(r.slot)}">Edit</button><button class="button small danger" data-action="delete-result" data-key="${esc(key)}">Remove</button></div></div>`).join(''):'<div class="empty-note">No results yet. Play a game or assign the winners.</div>';
    if(tab==='settings')body=settingsHub();
    openModal(`${modalHead('Game Master')}<div class="tabs">${[['participants','Participants'],['settings','Settings'],['earnings','Earnings'],['results','Results'],['secret','Secret room']].map(([key,label])=>`<button class="tab ${tab===key?'active':''}" data-action="gm-tab" data-tab="${key}">${label}</button>`).join('')}</div>${body}`,'gm');if(tab==='settings'&&settingsPage==='audio')document.querySelector('#gm-music-track').value=window.PharmaAudio.settings().track;
  }
  function download(name,content,type){const blob=new Blob([content],{type}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  function backup(){download('puksaan-sa-paskuhan-backup.json',JSON.stringify({...state,audioPreferences:window.PharmaAudio.settings()},null,2),'application/json');toast('Backup downloaded.');}
  function csv(){const safe=v=>{let x=String(v);if(/^[=+\-@]/.test(x))x="'"+x;return '"'+x.replace(/"/g,'""')+'"';};const rows=[['Participant','Wins','Total earnings (PHP)','Other prizes'],...state.players.map(p=>[p.name,C.winCount(state,p.id),C.totals(state,p.id),C.otherPrizes(state,p.id).join('; ')])];download('puksaan-sa-paskuhan-earnings.csv','\ufeff'+rows.map(r=>r.map(safe).join(',')).join('\r\n'),'text/csv;charset=utf-8');}
  function resetPool(){state.poolEpoch++;save();render();if(modalKind==='gm')gm();toast(`${active().length} active participants are back in the draw pool. Earnings kept.`);}
  function restart(id){if(!confirm('Restart '+games[id].name+'? Its results and cash awards will be removed. Other games and participant profiles will stay.'))return;delete state.games[id];for(const [key,r] of Object.entries(state.results))if(r.game===id)delete state.results[key];save();render();toast('Game reset. Ready for a new draw.');}
  function updateTimer(){const el=document.querySelector('#timer-display'),btn=document.querySelector('#timer-toggle');if(el)el.textContent=String(Math.floor(timer.seconds/60)).padStart(2,'0')+':'+String(timer.seconds%60).padStart(2,'0');if(btn)btn.textContent=timer.running?'Pause':'Start timer';}
  document.addEventListener('click',event=>{
    const b=event.target.closest('[data-action]');if(!b||b.disabled)return;
    const action=b.dataset.action,id=Number(b.dataset.game||view);
    if(action==='skip-opening'){finishOpening();return;}
    if(busy)return;
    if(action==='home')go(0);
    if(action==='open-game'&&id!==7)openRoom(id);
    if(action==='open-secret-room'){closeModal();openRoom(7);}
    if(action==='secret-next'){const g=state.games[7];if(g&&g.round<totalSecret()&&result(7,'draw'+g.round)){g.round++;save();render();}}
    if(action==='secret-step'){const round=Number(b.dataset.round);if(round>=1&&round<=totalSecret()&&(result(7,'draw'+round)||round===C.nextSecretDraw(state))){state.games[7].round=round;save();render();}}
    if(action==='start-game')go(id);
    if(action==='gm')gm();
    if(action==='manual-roster')manualRosterModal(id);
    if(action==='configure-game'){settingsPage='game'+id;gm('settings');}
    if(action==='settings-page'){settingsPage=b.dataset.page;gm('settings');}
    if(action==='add-box-row')document.querySelector('#box-prize-rows').insertAdjacentHTML('beforeend',boxRow(0,1));
    if(action==='add-secret-row')document.querySelector('#secret-prize-rows').insertAdjacentHTML('beforeend',secretRow({kind:'prize',label:'',amount:0}));
    if(action==='remove-config-row')b.closest('.config-prize-row').remove();
    if(action==='move-config-row'){const row=b.closest('.config-prize-row'),previous=row.previousElementSibling,next=row.nextElementSibling;if(b.dataset.step==='-1'&&previous)row.parentNode.insertBefore(row,previous);if(b.dataset.step==='1'&&next)row.parentNode.insertBefore(next,row);}
    if(action==='reset-config-form'){if(confirm('Restore default settings for '+games[id].name+'? Saved game progress and results will stay.')){C.setGameConfig(state,id,C.defaultConfig(id));if(Object.hasOwn(state.prizes,id))state.prizes[id]=50;save();render();gm('settings');}}

    if(action==='manage-pool')gm('participants');
    if(action==='add-player'){const p=C.addParticipant(state);save();render();gm('participants');const input=modal.querySelector(`[data-name="${p.id}"]`);input?.focus();input?.select();}
    if(action==='remove-player'||action==='restore-player'){C.setParticipantActive(state,Number(b.dataset.player),action==='restore-player');save();render();gm('participants');toast(action==='remove-player'?'Removed from future selections. Earnings kept.':'Participant restored to the pool.');}
    if(action==='score-word'){try{const scored=C.addWordPoint(state,Number(b.dataset.team));save();render();if(scored.winner!==null)celebrate();else beep();}catch(error){toast(error.message);}}
    if(action==='undo-word-point'){const undone=C.undoWordPoint(state);save();render();if(undone.cleared)toast('Point undone. This game’s recorded prize was cleared.');}

    if(action==='gm-tab')gm(b.dataset.tab);
    if(action==='close')closeModal();
    if(action==='fullscreen'){try{const p=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();p?.catch(()=>toast('Use your browser’s full screen control.'));}catch{toast('Use your browser’s full screen control.');}}
    if(action==='assign-bluff')bluffAssignmentModal();
    if(action==='draw')drawGame(id);
    if(action==='pool-reset')resetPool();
    if(action==='reset-draw'){closeModal();resetPool();drawGame(id);}
    if(action==='restart')restart(id);
    if(action==='round'){stopTimer();timer.seconds=timer.initial;state.games[id].round=Number(b.dataset.round);save();render();}
    if(action==='award')awardModal(id,b.dataset.slot);
    if(action==='quick-award')awardModal(id,b.dataset.slot,b.dataset.winners.split(',').map(Number));
    if(action==='pyramid-spin')spinPyramid();
    if(action==='pyramid-next'){const g=state.games[2];if(!g.revealed||g.row<2)return;g.row--;g.revealed=false;save();render();if(g.row===1)celebrate();}
    if(action==='pyramid-save')awardModal(2,'final');
    if(action==='edit-words'){settingsPage='game4';gm('settings');}
    if(action==='word-reveal'){const g=state.games[4];g.wordRevealed=!g.wordRevealed;save();render();}
    if(action==='word-next'||action==='word-previous'){const g=state.games[4],next=(g.wordIndex||0)+(action==='word-next'?1:-1);if(next>=0&&next<state.settings.searchWords.length){g.wordIndex=next;g.wordRevealed=false;save();render();}}
    if(action==='timer-toggle'){if(timer.running)stopTimer();else{if(timer.seconds<=0)timer.seconds=timer.initial;timer.running=true;timer.handle=setInterval(()=>{timer.seconds--;if(timer.seconds<=0){stopTimer();beep(true);toast('Time’s up!');}updateTimer();},1000);}updateTimer();}
    if(action==='timer-reset'){stopTimer();timer.seconds=Number(b.dataset.seconds);timer.initial=timer.seconds;updateTimer();}
    if(action==='take-cash')boxOutcome('cash');
    if(action==='choose-box'){const g=state.games[5];if(g.phase==='ready'&&Object.keys(g.opened).length<g.boxes.length){g.phase='selectbox';save();render();}}
    if(action==='open-box')boxOutcome('box',Number(b.dataset.index));
    if(action==='next-turn'){const g=state.games[5];if(g.phase!=='result')return;g.turn++;g.phase='ready';g.last=null;save();render();}
    if(action==='reveal-remaining'){state.games[5].revealAll=true;save();render();}
    if(action==='edit-order')editOrder();
    if(action==='move-order'){const g=state.games[5],i=Number(b.dataset.index),j=i+Number(b.dataset.step);if(g.turn===0&&g.phase==='ready'&&j>=0&&j<g.queue.length){[g.queue[i],g.queue[j]]=[g.queue[j],g.queue[i]];save();render();editOrder();}}
    if(action==='backup')backup();
    if(action==='csv')csv();
    if(action==='delete-result'){if(confirm('Remove this result and its prize award?')){delete state.results[b.dataset.key];save();render();gm('results');}}
    if(action==='reset-event'){if(prompt('Type RESET to clear all game progress and earnings. Names and avatars will stay.')==='RESET'){const players=state.players,settings=state.settings;state=C.fresh();state.players=players;state.settings=settings;save();go(0);gm('settings');toast('New event ready. Participant profiles kept.');}}
  });
  document.addEventListener('change',event=>{
    const el=event.target;
    if(el.matches('[data-secret-kind]')){const input=el.closest('.secret-editor-row').querySelector('[data-secret-amount]');input.disabled=el.value==='prize';if(input.disabled){input.value='0';if(el.closest('.secret-editor-row').dataset.autoLabel==='true')el.closest('.secret-editor-row').querySelector('[data-secret-label]').value='';}else if(!el.closest('.secret-editor-row').querySelector('[data-secret-label]').value){el.closest('.secret-editor-row').querySelector('[data-secret-label]').value=money(input.value);el.closest('.secret-editor-row').dataset.autoLabel='true';}}

    if(el.dataset.prize){const n=Number(el.value);if(!Number.isFinite(n)||n<0||n>100000||!Number.isInteger(n)){toast('Enter a whole peso amount from 0 to 100,000.');el.value=state.prizes[el.dataset.prize];return;}state.prizes[el.dataset.prize]=n;save();render();}
    if(el.dataset.name){const p=person(el.dataset.name);p.name=el.value.trim()||'Participant '+p.id;el.value=p.name;save();render();}
    if(el.dataset.awardGame)awardModal(Number(el.dataset.awardGame),el.value);
    if(el.dataset.avatar&&el.files[0])uploadAvatar(Number(el.dataset.avatar),el.files[0]);
    if(el.id==='restore-input'&&el.files[0])restore(el.files[0]);
  });
  document.addEventListener('submit',event=>{
    if(event.target.id==='manual-roster-form'){event.preventDefault();try{const form=event.target,id=Number(form.dataset.game),ids=[...form.querySelectorAll('select')].map(el=>Number(el.value)),game=C.manualGame(state,id,ids);if(state.games[id]&&(!confirm('Start '+games[id].name+' with these players? Its current progress and awards will be cleared. Other games stay saved.')))return;for(const [key,r] of Object.entries(state.results))if(r.game===id)delete state.results[key];state.games[id]=game;save();closeModal();openRoom(id);}catch(error){settingsFeedback(event.target,error.message,true);}return;}

    if(event.target.id==='game-settings-form'){event.preventDefault();try{saveGameSettings(event.target);}catch(error){settingsFeedback(event.target,error.message,true);}return;}
    if(event.target.id==='event-settings-form'){event.preventDefault();try{const d=new FormData(event.target);C.setEvent(state,{subtitle:String(d.get('subtitle')).trim(),background:d.get('background'),accent:d.get('accent'),revealSeconds:Number(d.get('revealSeconds')),animations:d.has('animations'),excludeWinners:d.has('excludeWinners')});save();render();gm('settings');settingsFeedback(document.querySelector('#event-settings-form'),'Saved.');}catch(error){settingsFeedback(event.target,error.message,true);}return;}
    if(event.target.id==='audio-settings-form'){event.preventDefault();const d=new FormData(event.target);window.PharmaAudio.update({track:d.get('track'),volume:Number(d.get('volume'))/100,effectsVolume:Number(d.get('effectsVolume'))/100,enabled:d.has('enabled'),effectsEnabled:d.has('effectsEnabled')});settingsFeedback(event.target,'Saved.');return;}

    if(event.target.id==='bluff-pair-form'){
      event.preventDefault();const form=event.target;
      try{const updated=C.setBluffPair(state,Number(form.dataset.round),form.elements.bluffer.value,form.elements.chooser.value);stopTimer();timer.seconds=cfg(3).timer;timer.initial=cfg(3).timer;save();if(modalKind==='bluff-assignment')closeModal();render();toast(updated.cleared?'Participants saved. Previous result for this round cleared.':'Participants assigned.');}catch(error){toast(error.message);}return;
    }
    if(event.target.id==='words-form'){
      event.preventDefault();try{state.settings.searchWords=C.parseWords(document.querySelector('#search-words').value);if(state.games[4]){state.games[4].wordIndex=0;state.games[4].wordRevealed=false;}save();render();gm('settings');toast('Search words saved.');}catch(error){toast(error.message);}return;
    }
    if(event.target.id!=='award-form')return;event.preventDefault();const id=Number(event.target.dataset.game),slot=document.querySelector('#award-slot').value,amount=Number(document.querySelector('#award-amount').value),ids=[...event.target.querySelectorAll('input[name="winner"]:checked')].map(el=>Number(el.value)),expected=C.winnerLimit(id,slot,state);
    if(ids.length!==expected&&!(id===5&&ids.length===0&&amount===0)){toast('Choose exactly '+expected+' winner'+(expected>1?'s.':'.'));return;}
    try{C.saveResult(state,id,slot,ids,amount,id===7?'Physical name draw':id===4&&C.wordWinner(state)!==null?'Word search · first to '+cfg(4).target:'Game Master');save();closeModal();render();toast('Result saved. Earnings updated.');if(ids.length)celebrate();}catch(error){toast(error.message);}
  });
  document.addEventListener('input',event=>{const el=event.target,form=el.closest('.settings-form');if(form)settingsFeedback(form,'Unsaved changes');if(el.matches('[data-secret-amount]')){const row=el.closest('.secret-editor-row');if(row.dataset.autoLabel==='true')row.querySelector('[data-secret-label]').value=money(el.value);}if(el.matches('[data-secret-label]'))el.closest('.secret-editor-row').dataset.autoLabel='false';if(el.matches('[data-box-amount],[data-box-count]')){const rows=[...form.querySelectorAll('.box-editor-row')];const count=rows.reduce((sum,r)=>sum+Number(r.querySelector('[data-box-count]').value),0),cash=rows.reduce((sum,r)=>sum+Number(r.querySelector('[data-box-count]').value)*Number(r.querySelector('[data-box-amount]').value),0);form.querySelector('.box-preview').textContent='Draft: '+count+' boxes · '+money(cash)+' cash inside.';}});
  document.addEventListener('pharma-sound-test',()=>beep());
  modal.addEventListener('cancel',event=>{if(modalKind==='drawing')event.preventDefault();else modalKind='';});
  window.addEventListener('beforeunload',event=>{if(busy&&uiStage!=='opening'){event.preventDefault();event.returnValue='';}});
  async function uploadAvatar(id,file){
    if(!['image/png','image/jpeg','image/webp'].includes(file.type)){toast('Use a PNG, JPG, or WebP image.');return;}
    try{const reader=new FileReader();reader.onload=()=>{const image=new Image();image.onload=()=>{const canvas=document.createElement('canvas');canvas.width=180;canvas.height=180;const ctx=canvas.getContext('2d'),size=Math.min(image.width,image.height);ctx.drawImage(image,(image.width-size)/2,(image.height-size)/2,size,size,0,0,180,180);person(id).avatar=canvas.toDataURL('image/webp',.88);save();render();gm('participants');toast('Avatar updated.');};image.onerror=()=>toast('Could not open that image.');image.src=reader.result;};reader.readAsDataURL(file);}catch{toast('Could not upload that image.');}
  }
  async function restore(file){try{const next=C.validate(C.migrate(JSON.parse(await file.text())));if(!confirm('Replace this browser’s current event with the selected backup?'))return;stopTimer();state=next;if(next.audioPreferences)window.PharmaAudio.update(next.audioPreferences);save();go(0);gm('settings');toast('Backup restored.');}catch(error){toast(error.message||'Could not restore that backup.');}}
  render();
})();
