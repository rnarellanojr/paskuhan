(function(root){
  'use strict';
  const icons=['🦊','🐱','🐶','🐼','🐯','🦁','🐨','🐸','🐰','🐻','🐵','🐷','🦉','🐮','🦄'];
  const colors=['#c7d8fd','#f6c9d8','#c4e6d7','#f6d49f','#d9cdf7','#c2e1ec','#e6c4db','#cce1bb','#f2cbb8','#cdd5f5','#f5dfac','#d4c6eb','#bde0d5','#dfc9b6','#eec9cf'];
  function animalForId(id){return icons[(id-1)%icons.length];}
  function profile(id,name){return {id,name:name||'Participant '+id,icon:animalForId(id),color:colors[(id-1)%colors.length],avatar:null,active:true};}
  const clone=value=>JSON.parse(JSON.stringify(value));
  const baseDoors=['#bb5262','#4e86be','#9a73bd','#ce9447','#43a5a3','#789c50','#be9951'];
  const defaultSecret=[50,50,50,100,100,150,150,200,200,300,'Minor 1','Minor 2','Grand Prize'].map(prize=>({kind:typeof prize==='number'?'cash':'prize',label:typeof prize==='number'?'₱'+prize:prize,amount:typeof prize==='number'?prize:0}));
  function defaultConfig(id){return {...{enabled:true,doorColor:baseDoors[id-1],mechanics:'',showMechanics:id!==1},...({1:{rounds:3,winners:1,repeatWinners:false},2:{players:6,tileLabels:['1','2','3','4','5','6'],spinSpeed:1},3:{rounds:3,timer:20,repeatPlayers:false,roles:['Bluffer','Chooser']},4:{teamSize:3,teamNames:['Team A','Team B'],target:3,autoNext:true},5:{cash:50,boxValues:[50,50,100,100,300,...Array(11).fill(0)],priority:'unwon'},6:{players:6,levels:4,winners:1},7:{prizes:clone(defaultSecret),repeatWinners:true}}[id])};}
  function defaultEvent(){return {subtitle:'May maiuwi ka sana',background:'#0b342a',accent:'#f4cd7b',animations:true,revealSeconds:2.9,excludeWinners:true};}
  function gameConfig(s,id,live=false){return !live&&s?.games?.[id]?.config||s?.settings?.gameOptions?.[id]||defaultConfig(Number(id));}
  function configError(message){throw Error(message);}
  function validConfig(id,c){
    const integer=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max,amount=n=>integer(n,0,100000),text=(v,n)=>typeof v==='string'&&v.trim().length>0&&v.length<=n;
    if(!c||typeof c.enabled!=='boolean'||!/^#[0-9a-f]{6}$/i.test(c.doorColor)||typeof c.showMechanics!=='boolean'||typeof c.mechanics!=='string'||c.mechanics.length>2000)configError('Check the room color and mechanics.');
    if(id===1&&(!integer(c.rounds,1,20)||!integer(c.winners,1,20)||typeof c.repeatWinners!=='boolean'))configError('Use 1–20 rounds and winners per round.');
    if(id===2&&(!integer(c.players,2,12)||!Array.isArray(c.tileLabels)||c.tileLabels.length<c.players||c.tileLabels.length>12||new Set(c.tileLabels).size!==c.tileLabels.length||c.tileLabels.some(v=>!text(v,8))||![.5,1,1.5,2].includes(c.spinSpeed)))configError('Use 2–12 players and a different label for each tile.');
    if(id===3&&(!integer(c.rounds,1,15)||!integer(c.timer,0,600)||typeof c.repeatPlayers!=='boolean'||!Array.isArray(c.roles)||c.roles.length!==2||c.roles.some(v=>!text(v,40))))configError('Use 1–15 bluff rounds, a timer of 0–600 seconds, and two role names.');
    if(id===4&&(!integer(c.teamSize,1,10)||!integer(c.target,1,20)||typeof c.autoNext!=='boolean'||!Array.isArray(c.teamNames)||c.teamNames.length!==2||c.teamNames.some(v=>!text(v,60))||c.teamNames[0]===c.teamNames[1]))configError('Use two different team names, 1–10 members, and a target of 1–20.');
    if(id===5&&(!amount(c.cash)||!Array.isArray(c.boxValues)||c.boxValues.length<1||c.boxValues.length>60||c.boxValues.some(n=>!amount(n))||!['unwon','lowest','random'].includes(c.priority)))configError('Use 1–60 boxes and whole peso values from 0 to 100,000.');
    if(id===6&&(!integer(c.players,2,12)||!integer(c.levels,1,20)||!integer(c.winners,1,c.players)))configError('Use 2–12 die faces, 1–20 levels, and no more winners than players.');
    if(id===7&&(!Array.isArray(c.prizes)||c.prizes.length<1||c.prizes.length>100||c.prizes.some(p=>!p||!['cash','prize'].includes(p.kind)||!text(p.label,80)||!amount(p.amount)||p.kind==='prize'&&p.amount!==0)||typeof c.repeatWinners!=='boolean'))configError('Add 1–100 cash or named prizes. Named prizes have no cash value.');
    return c;
  }
  function setGameConfig(s,id,input){id=Number(id);if(id<1||id>7)configError('Choose a game.');const known=defaultConfig(id),next={};for(const key of Object.keys(known))next[key]=clone(input[key]??known[key]);validConfig(id,next);s.settings.gameOptions[id]=next;if(id===4&&s.games[4]?.config)s.games[4].config.teamNames=clone(next.teamNames);return next;}
  function setEvent(s,input){const next={...defaultEvent(),...input};if(typeof next.subtitle!=='string'||next.subtitle.length>120||!/^#[0-9a-f]{6}$/i.test(next.background)||!/^#[0-9a-f]{6}$/i.test(next.accent)||typeof next.animations!=='boolean'||typeof next.excludeWinners!=='boolean'||!Number.isFinite(next.revealSeconds)||next.revealSeconds<0||next.revealSeconds>8)configError('Check the appearance and draw-pool settings.');s.settings.event=Object.fromEntries(Object.keys(defaultEvent()).map(key=>[key,next[key]]));return next;}
  function fresh(){return {version:7,players:Array.from({length:15},(_,i)=>profile(i+1)),results:{},games:{},poolEpoch:0,revealed:[],prizes:{1:50,2:50,3:50,4:50,6:50},settings:{searchWords:[],event:defaultEvent(),gameOptions:Object.fromEntries([1,2,3,4,5,6,7].map(id=>[id,defaultConfig(id)]))}};}
  function gameSize(s,id){const c=gameConfig(s,id);return Number(id)===4?c.teamSize*2:[2,6].includes(Number(id))?c.players:0;}
  function newGame(s,id,roster=activePlayers(s).map(p=>p.id)){
    const c=clone(gameConfig(s,id,true));validConfig(id,c);if(id===1)return {mode:'winners-only',roster:roster.slice(),round:1,config:c};if(id===3)return {mode:'manual',roster:[],groups:Array.from({length:c.rounds},()=>[]),round:1,config:c};if(id===7)return {mode:'physical-draw',roster:roster.slice(),round:Math.min(nextSecretDraw(s),c.prizes.length),config:c};
    const required=id===4?c.teamSize*2:id===5?roster.length:c.players;if(roster.length!==required||new Set(roster).size!==roster.length||roster.some(pid=>!s.players.some(p=>p.id===pid))||!roster.length)configError('Choose the required number of different participants.');
    if(id===2)return {roster:roster.slice(),row:c.players,xs:Object.fromEntries(Array.from({length:c.players-1},(_,i)=>[i+2,randomInt(i+2)])),revealed:false,history:{},spinning:false,config:c};
    if(id===4)return {roster:roster.slice(),groups:[roster.slice(0,c.teamSize),roster.slice(c.teamSize)],wordIndex:0,wordRevealed:false,scores:[0,0],scoreHistory:[],config:c};
    if(id===5)return {roster:roster.slice(),queue:roster.slice(),boxes:shuffle(c.boxValues),opened:{},turn:0,phase:'ready',last:null,mode:c.priority,revealAll:false,config:c};
    return {mode:'individual',roster:roster.slice(),config:c};
  }
  function manualGame(s,id,roster){if(![2,4,6].includes(Number(id)))throw Error('This game uses its own participant assignment.');if(roster.some(pid=>!activePlayers(s).some(p=>p.id===pid)))throw Error('Choose active participants.');return newGame(s,Number(id),roster);}
  function activePlayers(s){return s.players.filter(p=>p.active!==false);}
  function addParticipant(s,name=''){if(s.players.length>=1000)throw Error('The participant list is full.');const id=Math.max(0,...s.players.map(p=>p.id))+1,p=profile(id,String(name).trim().slice(0,60));s.players.push(p);return p;}
  function setParticipantActive(s,id,active){const p=s.players.find(p=>p.id===Number(id));if(!p)throw Error('Participant not found.');p.active=!!active;return p;}
  function randomInt(max){
    if(!Number.isInteger(max)||max<1)throw Error('Invalid random range');
    if(root.crypto?.getRandomValues){const a=new Uint32Array(1),limit=Math.floor(4294967296/max)*max;do{root.crypto.getRandomValues(a);}while(a[0]>=limit);return a[0]%max;}
    return Math.floor(Math.random()*max);
  }
  function shuffle(items){const a=items.slice();for(let i=a.length-1;i>0;i--){const j=randomInt(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;}
  function totals(s,id){return Object.values(s.results).reduce((n,r)=>n+(r.winners.includes(id)?r.amount:0),0);}
  function winCount(s,id){return Object.values(s.results).filter(r=>r.winners.includes(id)).length;}
  function gameUnlocked(s,game){return Object.values(s.results).some(r=>r.game===Number(game)&&r.winners.length>0);}
  function winnerOnlyGame(s,round=1){return {...newGame(s,1),round};}
  function individualRace(roster,s){const c=clone(gameConfig(s,6));if(!Array.isArray(roster)||roster.length!==c.players||new Set(roster).size!==c.players||roster.some(id=>!Number.isSafeInteger(id)||id<1))throw Error('Choose '+c.players+' different participants.');return {mode:'individual',roster:roster.slice(),config:c};}
  function tileLabel(index,s){const labels=gameConfig(s,2).tileLabels;if(!Number.isInteger(index)||index<0||index>=labels.length)throw Error('Choose a valid tile.');return labels[index];}
  function winnerLimit(game,slot,s){game=Number(game);return game===4?gameConfig(s,4).teamSize:game===6&&['legacy-pair','pair'].includes(slot)?2:game===1||game===6?gameConfig(s,game).winners:1;}
  function roundWinnerCandidates(s,slot){const current=s.results['1:'+slot]?.winners||[],used=new Set(gameConfig(s,1).repeatWinners?[]:Object.values(s.results).filter(r=>r.game===1&&r.slot!==slot).flatMap(r=>r.winners));return s.players.filter(p=>current.includes(p.id)||p.active!==false&&!used.has(p.id)).map(p=>p.id);}
  function emptyBluff(s){const c=clone(gameConfig(s,3));return {mode:'manual',roster:[],groups:Array.from({length:c.rounds},()=>[]),round:1,config:c};}
  function setBluffPair(s,round,bluffer,chooser){
    round=Number(round);bluffer=Number(bluffer);chooser=Number(chooser);
    const config=gameConfig(s,3);if(!Number.isInteger(round)||round<1||round>config.rounds)throw Error('Choose a round from 1 to '+config.rounds+'.');
    const g=s.games[3]||emptyBluff(s),current=g.groups[round-1]||[],allowed=new Set([...activePlayers(s).map(p=>p.id),...current]);
    if(!allowed.has(bluffer)||!allowed.has(chooser))throw Error('Choose two active participants.');
    if(bluffer===chooser)throw Error('Bluffer and Chooser must be different participants.');
    const used=config.repeatPlayers?[]:g.groups.filter((_,i)=>i!==round-1).flat();
    if(used.includes(bluffer)||used.includes(chooser))throw Error('Each participant can play only one bluff round. Choose someone not assigned to another round.');
    const pair=[bluffer,chooser],key='3:round'+round,previous=s.results[key],cleared=!!previous&&previous.winners.some(id=>!pair.includes(id));
    if(cleared)delete s.results[key];
    g.mode='manual';g.groups[round-1]=pair;g.roster=[...new Set(g.groups.flat())];g.round=round;s.games[3]=g;
    return {cleared};
  }
  const secretPrizes=Object.freeze(defaultSecret.map((prize,i)=>Object.freeze({...prize,slot:'draw'+(i+1)})));
  function prizeList(s){return gameConfig(s,7).prizes.map((p,i)=>({...p,slot:'draw'+(i+1)}));}
  function secretPrize(slot,s){return prizeList(s).find(prize=>prize.slot===slot)||null;}
  function nextSecretDraw(s){const list=prizeList(s),index=list.findIndex(prize=>!s.results['7:'+prize.slot]);return index<0?list.length+1:index+1;}
  function secretDrawGame(s){return newGame(s,7);}
  function secretDrawCandidates(s,slot){const current=s.results['7:'+slot]?.winners||[],used=new Set(gameConfig(s,7).repeatWinners?[]:Object.values(s.results).filter(r=>r.game===7&&r.slot!==slot).flatMap(r=>r.winners));return s.players.filter(p=>current.includes(p.id)||p.active!==false&&!used.has(p.id)).map(p=>p.id);}
  function otherPrizes(s,id){return Object.values(s.results).filter(r=>r.game===7&&r.winners.includes(id)&&(r.prizeKind||secretPrize(r.slot,s)?.kind)==='prize').map(r=>r.prizeLabel||secretPrize(r.slot,s).label);}
  function eligible(s){const excluded=new Set(s.settings.event?.excludeWinners===false?[]:Object.values(s.results).filter(r=>r.epoch===s.poolEpoch).flatMap(r=>r.winners));return activePlayers(s).filter(p=>!excluded.has(p.id)).map(p=>p.id);}
  function saveResult(s,game,slot,winners,amount,source='Game Master'){
    const ids=[...new Set(winners.map(Number))];
    if(ids.some(id=>!s.players.some(p=>p.id===id)))throw Error('Choose valid participants.');
    if((Number(game)===1||Number(game)===6&&slot==='final')&&ids.length!==winnerLimit(game,slot,s))throw Error('Choose exactly '+winnerLimit(game,slot,s)+' winner(s).');
    if(Number(game)===1&&ids.some(id=>!roundWinnerCandidates(s,String(slot)).includes(id)))throw Error('Choose a different active winner for each Hulog-Jolen round.');
    amount=Number(amount);if(!Number.isFinite(amount)||amount<0||amount>100000||Math.round(amount)!==amount)throw Error('Enter a whole peso amount from 0 to 100,000.');
    if(Number(game)===7){
      const prize=secretPrize(slot,s),existing=s.results['7:'+slot];
      if(!prize||ids.length!==1||amount!==prize.amount)throw Error('Choose one winner for the specified prize.');
      if(!existing&&slot!=='draw'+nextSecretDraw(s))throw Error('Record the previous draw first.');
      if(!secretDrawCandidates(s,slot).includes(ids[0]))throw Error('Choose an active participant or the saved winner.');
    }
    const key=game+':'+slot;s.results[key]={game:Number(game),slot:String(slot),winners:ids,amount,source,epoch:s.poolEpoch,at:Date.now(),...(Number(game)===7?{prizeLabel:secretPrize(slot,s).label,prizeKind:secretPrize(slot,s).kind}:{})};return s.results[key];
  }
  function queue(s,mode='unwon',priority=null){const ids=shuffle(activePlayers(s).map(p=>p.id));if(mode==='unwon')ids.sort((a,b)=>(winCount(s,a)>0)-(winCount(s,b)>0));if(mode==='lowest')ids.sort((a,b)=>totals(s,a)-totals(s,b));if(priority){const i=ids.indexOf(Number(priority));if(i>=0)ids.unshift(ids.splice(i,1)[0]);}return ids;}
  function boxes(s){return shuffle(gameConfig(s,5).boxValues);}
  function tileSequence(size,target,cycles=Math.ceil(24/size)){if(!Number.isInteger(size)||size<2||size>12||!Number.isInteger(target)||target<0||target>=size)throw Error('Invalid tile selection.');const steps=size*cycles+target+1;return Array.from({length:steps},(_,i)=>({tile:i%size,delay:55+Math.round(420*Math.pow(i/(steps-1),3))}));}
  function parseWords(text){const words=String(text).split(/\r?\n/).map(w=>w.trim()).filter(Boolean);if(words.length>60||words.some(w=>w.length>80))throw Error('Use up to 60 words or phrases, with at most 80 characters per line.');return words;}
  function wordWinner(s){const scores=s.games[4]?.scores||[0,0];const index=scores.findIndex(score=>score>=gameConfig(s,4).target);return index<0?null:index;}
  function addWordPoint(s,team){
    const g=s.games[4];if(!g||![0,1].includes(team))throw Error('Choose a team.');if(wordWinner(s)!==null)throw Error('The first team to '+gameConfig(s,4).target+' has already won.');
    g.scores??=[0,0];g.scoreHistory??=[];g.scoreHistory.push({team,wordIndex:g.wordIndex||0,wordRevealed:!!g.wordRevealed});g.scores[team]++;
    if(gameConfig(s,4).autoNext&&(g.wordIndex||0)<s.settings.searchWords.length-1)g.wordIndex=(g.wordIndex||0)+1;g.wordRevealed=false;
    return {winner:wordWinner(s),scores:g.scores.slice()};
  }
  function undoWordPoint(s){
    const g=s.games[4];if(!g?.scoreHistory?.length)return {cleared:false};
    const winner=wordWinner(s),last=g.scoreHistory.pop(),award=s.results['4:team'];
    const cleared=winner!==null&&!!award?.source?.startsWith('Word search');if(cleared)delete s.results['4:team'];
    g.scores[last.team]--;g.wordIndex=Math.min(last.wordIndex,Math.max(0,s.settings.searchWords.length-1));g.wordRevealed=last.wordRevealed;return {cleared};
  }
  function migrate(input){
    if(!input||![1,2,3,4,5,6,7].includes(input.version))throw Error('This is not a Puksaan sa Paskuhan backup.');
    const s=JSON.parse(JSON.stringify(input));
    if(s.version===1){
      const h=s.games?.[1];if(h){delete h.races;delete h.racing;}
      const p=s.games?.[2];if(p)s.games[2]={roster:p.roster,row:p.row,xs:p.xs,revealed:p.revealed,history:Object.fromEntries([2,3,4,5,6].filter(n=>n>p.row).map(n=>[n,p.xs[n]])),spinning:false};
      const b=s.games?.[5];if(b){b.boxes=b.boxes.map((value,i)=>value===200&&!b.opened[i]?300:value);b.legacyOpenedTop=b.boxes.some((value,i)=>value===200&&b.opened[i]?.amount===200);}
      s.version=2;s.settings={searchWords:[]};
    }
    if(s.version===2){
      if(s.games?.[1])s.games[1]=winnerOnlyGame(s,s.games[1].round||1);
      if(s.games?.[6])s.games[6]=individualRace(s.games[6].roster);
      const oldPair=s.results?.['6:pair'];if(oldPair){s.results['6:legacy-pair']={...oldPair,slot:'legacy-pair'};delete s.results['6:pair'];}s.version=3;
    }
    if(s.version===3){
      for(const p of s.players){p.active=p.active!==false;p.icon=animalForId(p.id);}
      const bluff=s.games[3];if(bluff){bluff.groups=bluff.groups.slice(0,3);bluff.roster=bluff.groups.flat();bluff.round=Math.min(bluff.round||1,3);bluff.mode='manual';}
      const fourth=s.results['3:round4'];if(fourth){s.results['3:legacy-round4']={...fourth,slot:'legacy-round4'};delete s.results['3:round4'];}
      const words=s.games[4];if(words){words.scores=[0,0];words.scoreHistory=[];}
      s.version=4;
    }
    if(s.version===4){
      const words=s.games[4];
      if(words){
        if(!Array.isArray(words.scores)||words.scores.length!==2||words.scores.some(n=>!Number.isInteger(n)||n<0||n>5)||!Array.isArray(words.scoreHistory)||words.scoreHistory.length!==words.scores[0]+words.scores[1]||words.scores.some((n,i)=>words.scoreHistory.filter(h=>h.team===i).length!==n))throw Error('Invalid word-search scores.');
        const scores=[0,0],history=[];
        for(const point of words.scoreHistory){if(scores.includes(3))break;if(![0,1].includes(point.team))throw Error('Invalid word-search scores.');history.push(point);scores[point.team]++;}
        words.scores=scores;words.scoreHistory=history;
      }
      s.version=5;
    }
    if(s.version===5){
      s.settings={...s.settings,event:defaultEvent(),gameOptions:Object.fromEntries([1,2,3,4,5,6,7].map(id=>[id,defaultConfig(id)]))};
      for(const [id,g] of Object.entries(s.games)){g.config=clone(defaultConfig(Number(id)));if(Number(id)===5&&g.legacyOpenedTop)g.config.boxValues=g.boxes.slice();}
      for(const r of Object.values(s.results))if(r.game===7){r.prizeLabel=secretPrize(r.slot,s)?.label;r.prizeKind=secretPrize(r.slot,s)?.kind;}
      s.version=6;
    }
    if(s.version===6){
      for(const c of [s.settings?.gameOptions?.[2],s.games?.[2]?.config])if(Array.isArray(c?.tileLabels)&&c.tileLabels.length&&c.tileLabels.every((label,i)=>label===String.fromCharCode(65+i)))c.tileLabels=c.tileLabels.map((_,i)=>String(i+1));
      for(const c of [s.settings?.gameOptions?.[4],s.games?.[4]?.config])if(c?.teamNames?.[0]==='LosarTAPANG'&&c.teamNames[1]==='AmoxicLABAN')c.teamNames=['Team A','Team B'];
      s.version=7;
    }
    if(s.games?.[2])s.games[2].spinning=false;return s;
  }
  function validate(s){
    if(!s||s.version!==7||!Array.isArray(s.players)||s.players.length>1000||!s.games||Array.isArray(s.games)||!s.results||Array.isArray(s.results)||!s.prizes||!Number.isInteger(s.poolEpoch)||s.poolEpoch<0||!s.settings||!Array.isArray(s.settings.searchWords)||s.settings.searchWords.length>60||s.settings.searchWords.some(w=>typeof w!=='string'||w.length>80))throw Error('This is not a Puksaan sa Paskuhan backup.');
    for(const id of [1,2,3,4,5,6,7])validConfig(id,gameConfig(s,id,true));setEvent(s,s.settings.event);
    const ids=new Set();for(const p of s.players){if(!Number.isSafeInteger(p.id)||p.id<1||ids.has(p.id)||typeof p.name!=='string'||p.name.length>80||typeof p.active!=='boolean')throw Error('Invalid participant list.');ids.add(p.id);if(p.avatar&&!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(p.avatar))throw Error('Invalid avatar.');}
    for(const [key,r] of Object.entries(s.results))if(!/^[1-7]:/.test(key)||!Number.isInteger(r.game)||r.game<1||r.game>7||typeof r.slot!=='string'||key!==r.game+':'+r.slot||!Array.isArray(r.winners)||new Set(r.winners).size!==r.winners.length||r.winners.some(id=>!ids.has(id))||!Number.isInteger(r.amount)||r.amount<0||r.amount>100000||!Number.isInteger(r.epoch)||r.epoch<0||!Number.isFinite(r.at)||typeof r.source!=='string')throw Error('Invalid earnings record.');
    for(const r of Object.values(s.results))if(r.game===7&&(!secretPrize(r.slot,s)||r.winners.length!==1||r.amount!==secretPrize(r.slot,s).amount||r.prizeKind&&r.prizeKind!==secretPrize(r.slot,s).kind||r.prizeLabel&&typeof r.prizeLabel!=='string'))throw Error('Invalid secret prize record.');
    for(const n of Object.values(s.prizes))if(!Number.isInteger(n)||n<0||n>100000)throw Error('Invalid prize amount.');
    const validIDs=(list,n)=>Array.isArray(list)&&list.length===n&&new Set(list).size===n&&list.every(id=>ids.has(id));
    for(const [key,g] of Object.entries(s.games)){
      const id=Number(key),c=gameConfig(s,id),count=[1,3,5,7].includes(id)?g?.roster?.length:id===4?c.teamSize*2:[2,6].includes(id)?c.players:undefined;validConfig(id,c);
      if(!g||count===undefined||!validIDs(g.roster,count))throw Error('Invalid game roster.');
      if(id===1&&(g.mode!=='winners-only'||!Number.isInteger(g.round)||g.round<1||g.round>c.rounds))throw Error('Invalid Hulog-Jolen round.');
      if(id===3&&(g.mode!=='manual'||count>c.rounds*2||!Array.isArray(g.groups)||g.groups.length!==c.rounds||g.groups.some(pair=>!Array.isArray(pair)||![0,2].includes(pair.length)||!validIDs(pair,pair.length))||!validIDs([...new Set(g.groups.flat())],count)||!c.repeatPlayers&&new Set(g.groups.flat()).size!==g.groups.flat().length||g.groups.flat().some(pid=>!g.roster.includes(pid))||!Number.isInteger(g.round)||g.round<1||g.round>c.rounds))throw Error('Invalid manual bluff assignments.');
      if(id===7&&(g.mode!=='physical-draw'||!Number.isInteger(g.round)||g.round<1||g.round>c.prizes.length))throw Error('Invalid secret room progress.');
      if(id===6&&g.mode!=='individual')throw Error('Invalid individual race.');
      if(id===4){
        if(!Array.isArray(g.groups)||g.groups.length!==2||g.groups.some(group=>!validIDs(group,c.teamSize))||!validIDs(g.groups.flat(),c.teamSize*2)||g.groups.flat().some(pid=>!g.roster.includes(pid)))throw Error('Invalid word-search teams.');
        if(!Array.isArray(g.scores)||g.scores.length!==2||g.scores.some(n=>!Number.isInteger(n)||n<0||n>c.target)||g.scores.filter(n=>n===c.target).length>1||!Array.isArray(g.scoreHistory)||g.scoreHistory.length!==g.scores[0]+g.scores[1]||g.scoreHistory.some(h=>![0,1].includes(h.team)||!Number.isInteger(h.wordIndex)||h.wordIndex<0||typeof h.wordRevealed!=='boolean')||g.scores.some((score,i)=>g.scoreHistory.filter(h=>h.team===i).length!==score))throw Error('Invalid word-search scores.');
      }
      if(id===2){
        if(!Number.isInteger(g.row)||g.row<1||g.row>c.players||!g.xs||!g.history||typeof g.revealed!=='boolean')throw Error('Invalid pyramid progress.');
        for(const n of Array.from({length:c.players-1},(_,i)=>i+2))if(!Number.isInteger(g.xs[n])||g.xs[n]<0||g.xs[n]>=n)throw Error('Invalid pyramid layout.');
        for(const [n,tile] of Object.entries(g.history))if(!Number.isInteger(Number(n))||Number(n)<2||Number(n)>c.players||tile!==g.xs[n])throw Error('Invalid previous tile.');
      }
      if(id===5){
        const sorted=list=>list.slice().sort((a,b)=>a-b).join(',');
        if(count<1||!validIDs(g.queue,count)||g.queue.some(pid=>!g.roster.includes(pid))||!Array.isArray(g.boxes)||sorted(g.boxes)!==sorted(c.boxValues)||!g.opened||!Number.isInteger(g.turn)||g.turn<0||g.turn>count||!['ready','selectbox','result'].includes(g.phase))throw Error('Invalid mystery box progress.');
        for(const [i,box] of Object.entries(g.opened))if(!/^\d+$/.test(i)||Number(i)>=g.boxes.length||!g.roster.includes(box.pid)||box.amount!==g.boxes[Number(i)])throw Error('Invalid opened box.');
        if(g.phase==='result'&&(!g.last||g.turn>=count||g.last.pid!==g.queue[g.turn]||!Number.isInteger(g.last.amount)||!['cash','box'].includes(g.last.choice)))throw Error('Invalid last turn.');
      }
    }
    return s;
  }
  const api={defaultConfig,defaultEvent,gameConfig,setGameConfig,setEvent,validConfig,gameSize,newGame,manualGame,prizeList,fresh,activePlayers,addParticipant,setParticipantActive,animalForId,randomInt,shuffle,totals,winCount,gameUnlocked,winnerOnlyGame,individualRace,tileLabel,winnerLimit,roundWinnerCandidates,emptyBluff,setBluffPair,secretPrizes,secretPrize,nextSecretDraw,secretDrawGame,secretDrawCandidates,otherPrizes,eligible,saveResult,queue,boxes,tileSequence,parseWords,wordWinner,addWordPoint,undoWordPoint,migrate,validate};
  root.Perya=api;if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
