const test=require('node:test');
const assert=require('node:assert/strict');
const C=require('../dist/core.js');

test('winner exclusion, pool reset, and repeat wins preserve earnings',()=>{
  const s=C.fresh();C.saveResult(s,1,'round1',[1],50);
  assert.equal(C.eligible(s).length,14);assert.ok(!C.eligible(s).includes(1));
  s.poolEpoch++;assert.equal(C.eligible(s).length,15);assert.equal(C.totals(s,1),50);
  C.saveResult(s,3,'round1',[1],100);
  assert.equal(C.totals(s,1),150);assert.equal(C.winCount(s,1),2);assert.ok(!C.eligible(s).includes(1));
});
test('correcting a result replaces its payment and its excluded winner',()=>{
  const s=C.fresh();C.saveResult(s,1,'round1',[1],50);C.saveResult(s,1,'round1',[2],200);
  assert.equal(Object.keys(s.results).length,1);assert.equal(C.totals(s,1),0);assert.equal(C.totals(s,2),200);
  assert.ok(C.eligible(s).includes(1));assert.ok(!C.eligible(s).includes(2));
});
test('team and pair prizes are per person, not divided',()=>{
  const s=C.fresh();C.saveResult(s,4,'team',[1,2,3],50);C.saveResult(s,6,'pair',[4,5],100);
  assert.equal(s.players.reduce((sum,p)=>sum+C.totals(s,p.id),0),350);assert.equal(C.eligible(s).length,10);
});
test('zero boxes do not count as wins or exclude participants',()=>{
  const s=C.fresh();C.saveResult(s,5,'player-1',[],0,'Box 1');
  assert.equal(C.totals(s,1),0);assert.equal(C.winCount(s,1),0);assert.equal(C.eligible(s).length,15);
});
test('Kwarto o Kahon always includes all 15, puts nonwinners first, and supports a priority player',()=>{
  const s=C.fresh();C.saveResult(s,1,'round1',[1],50);C.saveResult(s,3,'round1',[2],100);
  for(let i=0;i<50;i++){const q=C.queue(s);assert.equal(q.length,15);assert.equal(new Set(q).size,15);assert.ok(q.indexOf(1)>=13);assert.ok(q.indexOf(2)>=13);}
  const lowest=C.queue(s,'lowest');assert.deepEqual(lowest.slice(-2),[1,2]);assert.equal(C.queue(s,'unwon',2)[0],2);
});
test('every shuffled box board has exactly the specified cash and zero distribution',()=>{
  for(let i=0;i<100;i++){const boxes=C.boxes();assert.equal(boxes.length,16);assert.equal(boxes.filter(x=>x===0).length,11);assert.equal(boxes.filter(x=>x===50).length,2);assert.equal(boxes.filter(x=>x===100).length,2);assert.equal(boxes.filter(x=>x===300).length,1);assert.equal(boxes.reduce((a,b)=>a+b,0),600);}
});
test('invalid cash awards cannot corrupt earnings',()=>{
  const s=C.fresh();for(const amount of [-1,NaN,Infinity,1.5,100001])assert.throws(()=>C.saveResult(s,1,'round1',[1],amount));
  assert.throws(()=>C.saveResult(s,1,'round1',[99],50));assert.equal(Object.keys(s.results).length,0);
});
test('backup validation accepts a complete event and rejects tampered box values',()=>{
  const s=C.fresh();const ids=s.players.map(p=>p.id);
  s.games[5]={roster:ids,queue:ids,boxes:C.boxes(),opened:{},turn:0,phase:'ready',last:null};
  C.saveResult(s,1,'round1',[1],50);assert.equal(C.validate(JSON.parse(JSON.stringify(s))).players.length,15);
  s.games[5].boxes[0]=500;assert.throws(()=>C.validate(s));
});

test('tile spotlight visits each tile left to right, slows, and lands on the fixed X',()=>{
  for(let size=2;size<=6;size++)for(let target=0;target<size;target++){
    const sequence=C.tileSequence(size,target);
    assert.deepEqual(sequence.slice(0,size).map(s=>s.tile),Array.from({length:size},(_,i)=>i));
    assert.equal(sequence.at(-1).tile,target);assert.ok(sequence.length>=24);
    for(let i=1;i<sequence.length;i++){assert.equal(sequence[i].tile,(sequence[i-1].tile+1)%size);assert.ok(sequence[i].delay>=sequence[i-1].delay);}
    assert.ok(sequence.at(-1).delay>=400);assert.equal(sequence[0].delay,55);
  }
  assert.throws(()=>C.tileSequence(6,6));
});
test('search words retain phrases and case, remove blank lines, and limit oversized input',()=>{
  assert.deepEqual(C.parseWords('  Parol\n\nLosarTAPANG\r\n AmoxicLABAN \n Merry Christmas '),['Parol','LosarTAPANG','AmoxicLABAN','Merry Christmas']);
  assert.throws(()=>C.parseWords('a'.repeat(81)));assert.throws(()=>C.parseWords(Array(61).fill('word').join('\n')));
});
function legacyEvent(){
  const s=C.fresh(),ids=s.players.map(p=>p.id);s.version=1;delete s.settings;s.players[0].name='Original Name';
  s.games[1]={roster:ids,groups:[ids.slice(0,5),ids.slice(5,10),ids.slice(10,15)],round:1,races:{1:{winner:1}},racing:false};
  s.games[2]={roster:ids.slice(0,6),survivors:ids.slice(0,6),row:6,positions:{0:1},xs:{2:1,3:2,4:0,5:3,6:4},revealed:false,eliminated:[],selected:1};
  s.games[5]={roster:ids,queue:ids,boxes:[50,50,100,100,200,...Array(11).fill(0)],opened:{},turn:0,phase:'ready',last:null};
  C.saveResult(s,1,'round1',[1],50);return s;
}
test('upgrading an old event preserves names, earnings and X positions and upgrades unopened prizes',()=>{
  const legacy=legacyEvent(),s=C.validate(C.migrate(legacy));
  assert.equal(s.version,7);assert.equal(s.players[0].name,'Original Name');assert.equal(C.totals(s,1),50);assert.deepEqual(s.games[2].xs,legacy.games[2].xs);
  assert.equal(s.games[1].races,undefined);assert.equal(s.games[2].positions,undefined);assert.equal(s.games[5].boxes[4],300);
  assert.equal(legacy.games[5].boxes[4],200);assert.deepEqual(s.settings.searchWords,[]);
});
test('upgrading an already opened top prize keeps its awarded amount intact',()=>{
  const legacy=legacyEvent();legacy.games[5].opened[4]={pid:1,amount:200};legacy.games[5].phase='result';legacy.games[5].last={pid:1,amount:200,choice:'box',box:4};C.saveResult(legacy,5,'player-1',[1],200);
  const s=C.validate(C.migrate(legacy));assert.equal(s.games[5].boxes[4],200);assert.equal(C.totals(s,1),250);assert.equal(s.games[5].legacyOpenedTop,true);
});
test('physical pyramid progress validates through all five reveals without avatar assignments',()=>{
  const s=C.fresh();s.games[2]={roster:[1,2,3,4,5,6],row:6,xs:{2:1,3:2,4:0,5:3,6:4},revealed:false,history:{},spinning:false};
  for(let row=6;row>=2;row--){const g=s.games[2];g.revealed=true;g.history[row]=g.xs[row];C.validate(s);g.row--;g.revealed=false;C.validate(s);}
  assert.equal(s.games[2].row,1);
});

test('bluff pairs can be assigned one round at a time and survive backup validation',()=>{
  const s=C.fresh();C.setBluffPair(s,1,1,2);C.validate(s);assert.deepEqual(s.games[3].groups,[[1,2],[],[]]);
  C.setBluffPair(s,3,7,8);C.validate(C.migrate(s));assert.deepEqual(s.games[3].roster,[1,2,7,8]);
});
test('bluff assignments reject duplicate roles and participants already in another round',()=>{
  const s=C.fresh();assert.throws(()=>C.setBluffPair(s,1,1,1));assert.equal(s.games[3],undefined);
  C.setBluffPair(s,1,1,2);const before=JSON.stringify(s);assert.throws(()=>C.setBluffPair(s,2,1,3));assert.equal(JSON.stringify(s),before);
});
test('swapping bluff roles retains the result while replacing its winner clears only that round',()=>{
  const s=C.fresh();C.setBluffPair(s,1,1,2);C.setBluffPair(s,2,3,4);C.saveResult(s,3,'round1',[1],50);C.saveResult(s,3,'round2',[3],100);
  assert.equal(C.setBluffPair(s,1,2,1).cleared,false);assert.equal(C.totals(s,1),50);
  assert.equal(C.setBluffPair(s,1,5,2).cleared,true);assert.equal(C.totals(s,1),0);assert.equal(C.totals(s,3),100);C.validate(s);
});
test('rooms unlock only when a winner is recorded, including previously saved results',()=>{
  const s=C.fresh();s.revealed=[1,5];assert.equal(C.gameUnlocked(s,1),false);
  C.saveResult(s,5,'player-1',[],0);assert.equal(C.gameUnlocked(s,5),false);
  C.saveResult(s,1,'round1',[2],50);assert.equal(C.gameUnlocked(s,1),true);assert.equal(C.gameUnlocked(C.validate(C.migrate(s)),1),true);
  delete s.results['1:round1'];assert.equal(C.gameUnlocked(s,1),false);
});

test('Hulog-Jolen directly selects winners even if the random draw pool is exhausted',()=>{
  const s=C.fresh();for(const p of s.players)C.saveResult(s,5,'player-'+p.id,[p.id],50);
  assert.equal(C.eligible(s).length,0);s.games[1]=C.winnerOnlyGame(s);assert.equal(s.games[1].groups,undefined);assert.equal(s.games[1].roster.length,15);
  C.saveResult(s,1,'round1',[15],50);C.saveResult(s,1,'round2',[14],50);C.saveResult(s,1,'round3',[13],50);C.validate(s);
  assert.equal(C.totals(s,15),100);assert.ok(!C.roundWinnerCandidates(s,'round2').includes(15));assert.ok(C.roundWinnerCandidates(s,'round1').includes(15));
});
test('Hulog-Jolen prevents selecting the same winner in different rounds',()=>{
  const s=C.fresh();C.saveResult(s,1,'round1',[1],50);assert.throws(()=>C.saveResult(s,1,'round2',[1],50));assert.equal(Object.keys(s.results).length,1);
});
test('pyramid labels are 1–6 while stored X positions and spin order stay unchanged',()=>{
  assert.deepEqual([0,1,2,3,4,5].map(C.tileLabel),['1','2','3','4','5','6']);assert.throws(()=>C.tileLabel(6));
  for(let n=2;n<=6;n++)for(let target=0;target<n;target++){const seq=C.tileSequence(n,target);assert.equal(C.tileLabel(seq.at(-1).tile),String(target+1));}
});
test('individual die race has six different players, six faces, and exactly one winning award',()=>{
  const s=C.fresh();s.games[6]=C.individualRace([1,2,3,4,5,6]);assert.equal(s.games[6].groups,undefined);assert.equal(C.winnerLimit(6,'final'),1);C.validate(s);
  assert.throws(()=>C.saveResult(s,6,'final',[1,2],50));assert.equal(Object.keys(s.results).length,0);
  C.saveResult(s,6,'final',[4],50);assert.equal(C.totals(s,4),50);assert.equal(C.eligible(s).length,14);assert.throws(()=>C.individualRace([1,1,2,3,4,5]));
});
test('upgrading saved grouped games keeps all cash and archives the former pair prize',()=>{
  const old=C.fresh(),ids=old.players.map(p=>p.id);old.version=2;
  old.games[1]={roster:ids,groups:[ids.slice(0,5),ids.slice(5,10),ids.slice(10,15)],round:2};
  old.games[6]={roster:ids.slice(0,6),groups:[[1,2],[3,4],[5,6]]};
  C.saveResult(old,1,'round1',[1],50);C.saveResult(old,6,'pair',[1,2],100);
  const before=ids.map(id=>C.totals(old,id)),s=C.validate(C.migrate(old));
  assert.equal(s.games[1].mode,'winners-only');assert.equal(s.games[1].round,2);assert.equal(s.games[1].groups,undefined);
  assert.equal(s.games[6].mode,'individual');assert.equal(s.games[6].groups,undefined);assert.deepEqual(s.results['6:legacy-pair'].winners,[1,2]);assert.equal(s.results['6:pair'],undefined);
  assert.deepEqual(ids.map(id=>C.totals(s,id)),before);assert.equal(C.winnerLimit(6,'legacy-pair'),2);
  C.saveResult(s,6,'final',[6],50);assert.equal(C.totals(s,6),50);assert.equal(C.totals(s,2),100);assert.equal(C.validate(C.migrate(s)).results['6:legacy-pair'].amount,100);
});

test('the default profiles use fifteen different animal icons',()=>{
  const s=C.fresh();assert.equal(s.players.length,15);assert.equal(new Set(s.players.map(p=>p.icon)).size,15);
  assert.deepEqual(s.players.map(p=>p.icon),['🦊','🐱','🐶','🐼','🐯','🦁','🐨','🐸','🐰','🐻','🐵','🐷','🦉','🐮','🦄']);
  assert.ok(s.players.every(p=>p.active));
});
test('removed participants stay out after pool reset and keep all cash and historical assignments',()=>{
  const s=C.fresh();s.games[6]=C.individualRace([1,2,3,4,5,6]);C.saveResult(s,6,'final',[1],100);
  C.setParticipantActive(s,1,false);C.setParticipantActive(s,2,false);s.poolEpoch++;
  assert.equal(C.activePlayers(s).length,13);assert.equal(C.eligible(s).length,13);assert.ok(!C.queue(s).includes(1));assert.ok(!C.queue(s).includes(2));
  assert.equal(C.totals(s,1),100);assert.equal(C.winCount(s,1),1);assert.equal(s.games[6].roster[0],1);C.validate(s);
  C.setParticipantActive(s,1,true);assert.ok(C.eligible(s).includes(1));assert.equal(C.queue(s).length,14);assert.equal(C.totals(s,1),100);
});
test('adding profiles beyond fifteen creates stable IDs and supports games and empty active pools',()=>{
  const s=C.fresh();const p=C.addParticipant(s,'Otter');assert.equal(p.id,16);assert.equal(p.icon,'🦊');assert.equal(p.name,'Otter');
  C.setParticipantActive(s,16,false);const next=C.addParticipant(s);assert.equal(next.id,17);
  s.games[6]=C.individualRace([1,2,3,4,5,17]);C.validate(s);
  for(const profile of s.players)C.setParticipantActive(s,profile.id,false);
  assert.deepEqual(C.eligible(s),[]);assert.deepEqual(C.queue(s),[]);assert.deepEqual(C.roundWinnerCandidates(s,'round1'),[]);C.validate(s);
});
test('the box game validates queues smaller and larger than fifteen while keeping sixteen boxes',()=>{
  for(const size of [1,8,14,17]){
    const s=C.fresh();while(s.players.length<size)C.addParticipant(s);for(const p of s.players)if(p.id>size)C.setParticipantActive(s,p.id,false);
    const ids=C.queue(s);s.games[5]={roster:ids,queue:ids.slice(),boxes:C.boxes(),opened:{},turn:0,phase:'ready',last:null};
    assert.equal(ids.length,size);assert.equal(new Set(ids).size,size);assert.equal(s.games[5].boxes.length,16);C.validate(s);
    s.games[5].turn=size;C.validate(s);
  }
});
test('only three manual bluff rounds are available and removed profiles cannot join a new pair',()=>{
  const s=C.fresh();for(let round=1;round<=3;round++)C.setBluffPair(s,round,round*2-1,round*2);
  assert.equal(s.games[3].groups.length,3);assert.equal(s.games[3].roster.length,6);assert.throws(()=>C.setBluffPair(s,4,7,8));
  C.setParticipantActive(s,7,false);assert.throws(()=>C.setBluffPair(s,1,7,8));C.validate(s);
});
function wordEvent(){const s=C.fresh();s.settings.searchWords=['Parol','Belen','Regalo','Pasko','Ligaya','Simbang Gabi','Aguinaldo','Noche Buena','Maligayang Pasko'];s.games[4]={roster:[1,2,3,4,5,6],groups:[[1,2,3],[4,5,6]],wordIndex:0,wordRevealed:true,scores:[0,0],scoreHistory:[]};return s;}
test('word-search ends at three correct answers and advances words without any timer',()=>{
  const s=wordEvent();for(let i=0;i<2;i++){C.addWordPoint(s,0);C.addWordPoint(s,1);assert.equal(C.wordWinner(s),null);C.validate(s);}
  assert.deepEqual(s.games[4].scores,[2,2]);const final=C.addWordPoint(s,1);assert.equal(final.winner,1);assert.deepEqual(final.scores,[2,3]);
  assert.throws(()=>C.addWordPoint(s,0));assert.equal(s.games[4].scoreHistory.length,5);assert.equal(s.games[4].wordRevealed,false);C.validate(s);
});
test('undoing the winning point restores its word and clears only the linked team prize',()=>{
  const s=wordEvent();for(let i=0;i<2;i++)C.addWordPoint(s,0);
  s.games[4].wordRevealed=true;const word=s.games[4].wordIndex;C.addWordPoint(s,0);
  C.saveResult(s,4,'team',[1,2,3],50,'Word search · first to 3');C.saveResult(s,1,'round1',[1],100);
  assert.equal(C.totals(s,1),150);assert.equal(C.undoWordPoint(s).cleared,true);assert.equal(C.wordWinner(s),null);assert.equal(C.totals(s,1),100);assert.equal(C.totals(s,2),0);
  assert.equal(s.games[4].wordIndex,word);assert.equal(s.games[4].wordRevealed,true);assert.deepEqual(s.games[4].scores,[2,0]);C.validate(s);
});
test('undo works after words are edited and invalid score history is rejected',()=>{
  const s=wordEvent();C.addWordPoint(s,0);C.addWordPoint(s,1);s.settings.searchWords=['Changed'];C.undoWordPoint(s);assert.equal(s.games[4].wordIndex,0);C.validate(s);
  s.games[4].scoreHistory[0].team=1;assert.throws(()=>C.validate(s));
});
test('version three upgrade changes default icons and archives the fourth bluff prize without losing earnings',()=>{
  const old=wordEvent();old.version=3;old.players[0].name='Saved Name';old.players[0].icon='👨';old.players[0].avatar='data:image/png;base64,YQ==';for(const p of old.players)delete p.active;
  old.games[3]={mode:'manual',roster:[1,2,3,4,5,6,7,8],groups:[[1,2],[3,4],[5,6],[7,8]],round:4};delete old.games[4].scores;delete old.games[4].scoreHistory;
  C.saveResult(old,3,'round4',[8],100);C.saveResult(old,4,'team',[1,2,3],50);const before=old.players.map(p=>C.totals(old,p.id));
  const s=C.validate(C.migrate(old));assert.equal(s.players[0].name,'Saved Name');assert.equal(s.players[0].icon,'🦊');assert.equal(s.players[0].avatar,'data:image/png;base64,YQ==');
  assert.equal(s.games[3].round,3);assert.equal(s.games[3].groups.length,3);assert.equal(s.results['3:round4'],undefined);assert.equal(s.results['3:legacy-round4'].amount,100);
  assert.deepEqual(s.players.map(p=>C.totals(s,p.id)),before);assert.deepEqual(s.games[4].scores,[0,0]);assert.deepEqual(s.games[4].scoreHistory,[]);assert.equal(old.players[0].icon,'👨');
});
test('the previous five-point game upgrades to the earliest three-point finish and retains earnings',()=>{
  const old=wordEvent();old.version=4;const teams=[1,0,1,0,1,0,0,0];old.games[4].scoreHistory=teams.map((team,i)=>({team,wordIndex:i,wordRevealed:false}));old.games[4].scores=[5,3];
  C.saveResult(old,4,'team',[1,2,3],50,'Word search · first to 5');C.saveResult(old,1,'round1',[15],100);
  const s=C.validate(C.migrate(old));assert.equal(s.version,7);assert.deepEqual(s.games[4].scores,[2,3]);assert.equal(C.wordWinner(s),1);assert.equal(s.games[4].scoreHistory.length,5);
  assert.equal(C.totals(s,1),50);assert.equal(C.totals(s,15),100);assert.equal(old.games[4].scoreHistory.length,8);
  assert.throws(()=>C.addWordPoint(s,0));
});

test('the secret draw has exactly thirteen prizes in the requested order and PHP 1350 cash',()=>{
  assert.deepEqual(C.secretPrizes.map(p=>p.label),['₱50','₱50','₱50','₱100','₱100','₱150','₱150','₱200','₱200','₱300','Minor 1','Minor 2','Grand Prize']);
  assert.equal(C.secretPrizes.reduce((sum,p)=>sum+p.amount,0),1350);assert.equal(C.secretPrizes.filter(p=>p.kind==='prize').length,3);assert.equal(C.secretPrize('draw14'),null);assert.equal(C.secretPrize('draw01'),null);
});
test('physical draw awards must follow the prize order and record exactly one valid winner',()=>{
  const s=C.fresh();s.games[7]=C.secretDrawGame(s);assert.equal(C.nextSecretDraw(s),1);
  for(const args of [['draw2',[1],50],['draw1',[],50],['draw1',[1,2],50],['draw1',[1],100],['draw1',[99],50],['draw14',[1],0]])assert.throws(()=>C.saveResult(s,7,...args));
  assert.equal(Object.keys(s.results).length,0);C.saveResult(s,7,'draw1',[1],50,'Physical name draw');assert.equal(C.nextSecretDraw(s),2);C.validate(s);
});
test('physical draw selection allows the actual name drawn regardless of earlier wins or random pool status',()=>{
  const s=C.fresh();C.saveResult(s,1,'round1',[1],100);assert.ok(!C.eligible(s).includes(1));assert.ok(C.secretDrawCandidates(s,'draw1').includes(1));
  C.saveResult(s,7,'draw1',[1],50);C.saveResult(s,7,'draw2',[1],50);assert.equal(C.totals(s,1),200);C.validate(s);
});
test('all thirteen physical prizes survive backup restore and special prizes are not counted as cash',()=>{
  const s=C.fresh();s.games[7]=C.secretDrawGame(s);
  C.secretPrizes.forEach((prize,i)=>{C.saveResult(s,7,prize.slot,[i+1],prize.amount,'Physical name draw');s.games[7].round=i+1;C.validate(s);});
  assert.equal(C.nextSecretDraw(s),14);assert.equal(s.players.reduce((sum,p)=>sum+C.totals(s,p.id),0),1350);
  assert.deepEqual(C.otherPrizes(s,11),['Minor 1']);assert.deepEqual(C.otherPrizes(s,12),['Minor 2']);assert.deepEqual(C.otherPrizes(s,13),['Grand Prize']);assert.equal(C.totals(s,13),0);assert.equal(C.winCount(s,13),1);
  const restored=C.validate(C.migrate(JSON.parse(JSON.stringify(s))));assert.deepEqual(restored,s);assert.equal(C.secretDrawGame(restored).round,13);
});
test('correcting a physical cash or special-prize winner transfers its record without duplicate payments',()=>{
  const s=C.fresh();for(const prize of C.secretPrizes)C.saveResult(s,7,prize.slot,[1],prize.amount);
  C.saveResult(s,7,'draw6',[2],150);assert.equal(C.totals(s,1),1200);assert.equal(C.totals(s,2),150);
  C.saveResult(s,7,'draw13',[3],0);assert.deepEqual(C.otherPrizes(s,1),['Minor 1','Minor 2']);assert.deepEqual(C.otherPrizes(s,3),['Grand Prize']);assert.equal(Object.keys(s.results).length,13);C.validate(s);
});
test('removed participants are excluded from new physical awards but their existing winner can be edited',()=>{
  const s=C.fresh();C.saveResult(s,7,'draw1',[1],50);C.setParticipantActive(s,1,false);
  assert.ok(C.secretDrawCandidates(s,'draw1').includes(1));assert.ok(!C.secretDrawCandidates(s,'draw2').includes(1));C.saveResult(s,7,'draw1',[1],50);assert.throws(()=>C.saveResult(s,7,'draw2',[1],50));C.validate(s);
});
test('invalid secret room progress and altered special-prize cash values are rejected on restore',()=>{
  const s=C.fresh();s.games[7]=C.secretDrawGame(s);s.games[7].round=14;assert.throws(()=>C.validate(s));s.games[7].round=1;
  for(const prize of C.secretPrizes)C.saveResult(s,7,prize.slot,[1],prize.amount);
  s.results['7:draw11'].amount=100;assert.throws(()=>C.validate(s));s.results['7:draw11'].amount=0;s.results['7:draw13'].winners=[];assert.throws(()=>C.validate(s));
});
test('a deleted earlier draw can be repaired while later prize records stay intact',()=>{
  const s=C.fresh();for(const prize of C.secretPrizes)C.saveResult(s,7,prize.slot,[1],prize.amount);
  delete s.results['7:draw2'];assert.equal(C.nextSecretDraw(s),2);C.validate(s);C.saveResult(s,7,'draw2',[2],50);assert.equal(C.nextSecretDraw(s),14);assert.equal(C.totals(s,1),1300);assert.equal(C.totals(s,2),50);C.validate(s);
});
