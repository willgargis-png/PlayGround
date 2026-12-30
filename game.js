(() => {
const canvas=document.querySelector('#game-canvas'),ctx=canvas.getContext('2d'),$=s=>document.querySelector(s),W=1000,H=560,TOP=80,BOT=480,LEFT=36,RIGHT=964;
const fields={park:{grass:'#5e9850',stripe:'#6fa35a',stand:'#26362c',weather:'☀ 72° · WIND 4 MPH'},beach:{grass:'#dbbd79',stripe:'#e5ca8c',stand:'#343632',weather:'☀ 81° · WIND 8 MPH'},neon:{grass:'#463b74',stripe:'#514581',stand:'#1e1b35',weather:'☾ 64° · WIND 2 MPH'}};
const keys=new Set(),touchDirs=new Set(),palette=['#f4e4bc','#e98058','#8eb8a0','#d3d5c4','#d2b85f','#8a9dc0','#c6a3c8','#eff0e2','#5f7770'];
let mode='match',field='park',soundOn=true,running=false,ended=false,home=0,away=0,elapsed=0,lastTime=0,crowdWave=0,crowd=2408,toastTimer=0,momentum=0,players=[],carrier=null,flight=null,particles=[],aim={x:800,y:280},lastMove={x:1,y:0},cheer=0,sprinting=false,gameAudio=null;
const spectators=Array.from({length:510},(_,i)=>({x:(i*73+19)%1000,y:Math.floor(i/62)*11+(i*23)%9,c:palette[(i*7+Math.floor(i/3))%palette.length],phase:Math.random()*6,h:4+Math.random()*4}));
function player(team,index,x,y){return{team,index,x,y,vx:0,vy:0,r:team==='home'&&index===0?14:12,hasDisc:false,flash:0}}
function setCarrier(p){players.forEach(x=>x.hasDisc=false);carrier=p||null;if(p){p.hasDisc=true;flight=null;$('#possession-label').textContent=`${p.team==='home'?'SKYHAWKS':'NIGHT OWLS'} POSSESSION`}}
function showToast(text){$('#toast-text').textContent=text;$('#game-toast').classList.add('show');toastTimer=2.5}
function showOverlay(kicker,title,copy,button){$('#overlay-kicker').textContent=kicker;$('#overlay-title').textContent=title;$('#overlay-copy').textContent=copy;$('#overlay-action').innerHTML=`${button} <span>→</span>`;$('#game-overlay').classList.remove('hidden')}
function updateHUD(){ $('#home-score').textContent=home;$('#away-score').textContent=away;const rem=Math.max(0,240-Math.floor(elapsed));$('#clock').textContent=mode==='sandbox'?'∞':`${String(Math.floor(rem/60)).padStart(2,'0')}:${String(rem%60).padStart(2,'0')}`;$('#clock-label').textContent=mode==='sandbox'?'PRACTICE':'MATCH';$('#crowd-count').textContent=(crowd+home*384+away*124).toLocaleString();$('#weather-label').textContent=fields[field].weather;$('#momentum-value').textContent=momentum===0?'READY':momentum>=5?'ON FIRE':`${momentum} / 5`;$('#momentum-meter').parentElement.querySelectorAll('i').forEach((el,i)=>el.classList.toggle('filled',i<momentum));}
function resetMatch(start=false){home=0;away=0;elapsed=0;ended=false;flight=null;particles=[];momentum=0;players=[player('home',0,245,280),player('home',1,330,200),player('home',2,370,360),player('home',3,445,280),player('away',0,650,280),player('away',1,720,200),player('away',2,730,360),player('away',3,790,280)];setCarrier(players[0]);running=!!start;updateHUD();if(start){$('#game-overlay').classList.add('hidden');showToast(mode==='sandbox'?'SANDBOX · PRACTICE YOUR BIG PLAY':'YOU\'RE ON DISC — LET\'S GO!')}else showOverlay('FIRST TO FIVE','THE FIELD IS YOURS.','Take it to the end zone. Make the stands roar.','START MATCH')}
function startGame(){if(ended)resetMatch(false);running=true;ended=false;$('#game-overlay').classList.add('hidden');lastTime=performance.now();showToast(mode==='sandbox'?'SANDBOX · NO CLOCK, ALL PLAY':'YOU\'RE ON DISC — LET\'S GO!');audioInit()}
function resetPositions(){flight=null;players.forEach(p=>{p.vx=0;p.vy=0;p.hasDisc=false});players.filter(p=>p.team==='home').forEach((p,i)=>{p.x=190+i*37;p.y=175+i*73});players.filter(p=>p.team==='away').forEach((p,i)=>{p.x=665+i*30;p.y=175+i*73});setCarrier(players.find(p=>p.team==='home'&&p.index===0))}
function score(team){if(!running)return;if(team==='home')home++;else away++;momentum=team==='home'?Math.min(5,momentum+1):Math.max(0,momentum-1);updateHUD();cheer=2.4;$('#cheer-burst').classList.remove('celebrate');void $('#cheer-burst').offsetWidth;$('#cheer-burst').classList.add('celebrate');showToast(team==='home'?'POINT SKYHAWKS! HEAR THAT CROWD?':'NIGHT OWLS SCORE · SHAKE IT OFF!');if(team==='home')playCheer();particles=[];for(let i=0;i<100;i++)particles.push({x:475+(Math.random()-.5)*550,y:235+Math.random()*90,vx:(Math.random()-.5)*170,vy:-70-Math.random()*190,life:1.4+Math.random()*1.2,color:['#f5e66d','#ff7049','#82d9f1','#fff'][i%4],size:3+Math.random()*5});running=false;setTimeout(()=>{if(mode==='match'&&(home>=5||away>=5||elapsed>=240)){ended=true;showOverlay('FINAL WHISTLE',home>away?'WHAT A FINISH!':home===away?'ALL SQUARE.':'GREAT RUN.',home>away?'Five points. One very loud stadium. You did that.':'Shake it off. The stands are still behind you.','PLAY AGAIN')}else{resetPositions();running=true;showToast(team==='home'?'POINT SKYHAWKS! YOUR DISC.':'POINT NIGHT OWLS · YOUR DISC.')}},2100)}
function clamp(p){p.x=Math.max(LEFT+8,Math.min(RIGHT-8,p.x));p.y=Math.max(TOP+17,Math.min(BOT-17,p.y))}
function moveTarget(p,x,y,dt,speed){const dx=x-p.x,dy=y-p.y,d=Math.hypot(dx,dy);let vx=0,vy=0;if(d>3){const s=Math.min(speed,d*5);vx=dx/d*s;vy=dy/d*s}const b=1-Math.exp(-6*dt);p.vx+=(vx-p.vx)*b;p.vy+=(vy-p.vy)*b;p.x+=p.vx*dt;p.y+=p.vy*dt;clamp(p)}
function update(dt){crowdWave+=dt;cheer=Math.max(0,cheer-dt);if(toastTimer>0&&(toastTimer-=dt)<=0)$('#game-toast').classList.remove('show');if(mode==='match'&&running&&!ended){elapsed+=dt;if(elapsed>=240){running=false;ended=true;showOverlay('FINAL WHISTLE',home>away?'WHAT A FINISH!':home===away?'ALL SQUARE.':'GREAT RUN.','The stands gave you everything. Want another round?','PLAY AGAIN')}}particles=particles.filter(p=>p.life>0);particles.forEach(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=160*dt;p.life-=dt});if(!running||ended){updateHUD();return}
const controlled=carrier?.team==='home'?carrier:null;if(controlled){let ix=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0),iy=(keys.has('s')||keys.has('arrowdown')?1:0)-(keys.has('w')||keys.has('arrowup')?1:0);for(const d of touchDirs){if(d==='right')ix++;if(d==='left')ix--;if(d==='down')iy++;if(d==='up')iy--}if(ix||iy){const n=Math.hypot(ix,iy);ix/=n;iy/=n;lastMove={x:ix,y:iy}}const sp=(controlled.hasDisc?130:180)*((keys.has('shift')||sprinting)?1.32:1),b=1-Math.exp(-10*dt);controlled.vx+=(ix*sp-controlled.vx)*b;controlled.vy+=(iy*sp-controlled.vy)*b;controlled.x+=controlled.vx*dt;controlled.y+=controlled.vy*dt;clamp(controlled)}
const homeHas=carrier?.team==='home'||flight?.team==='home';players.forEach(p=>{if(p===controlled||(mode==='sandbox'&&p.team==='away'))return;if(p===carrier){if(p.team==='away')moveTarget(p,p.x-112,Math.max(TOP+25,Math.min(BOT-25,p.y+(280-p.y)*.12)),dt,105);return}if(flight){const tx=flight.x+(flight.endX-flight.x)*Math.min(1,(flight.t+.28)/flight.duration),ty=flight.y+(flight.endY-flight.y)*Math.min(1,(flight.t+.28)/flight.duration);if(p.team===flight.team)moveTarget(p,tx-45+(p.index===1?-30:p.index===2?35:-5),ty+(p.index%2?35:-35),dt,p.team==='home'?155:143);else moveTarget(p,tx+(flight.team==='home'?-12:12),ty,dt,mode==='sandbox'?115:154)}else if(carrier){if(p.team===carrier.team){const dir=p.team==='home'?1:-1;moveTarget(p,carrier.x+dir*(74+(p.index%2)*45),Math.max(TOP+30,Math.min(BOT-30,TOP+72+p.index*78+(carrier.y-280)*.24)),dt,p.team==='home'?135:125)}else if(mode!=='sandbox')moveTarget(p,carrier.x+(p.team==='home'?1:-1)*(Math.abs(p.index-carrier.index)===0?4:26),carrier.y+(p.index%2?19:-19),dt,Math.abs(p.index-carrier.index)===0?160:140)}});
if(flight){flight.t+=dt;const t=Math.min(1,flight.t/flight.duration);flight.x=flight.sx+(flight.endX-flight.sx)*t;flight.y=flight.sy+(flight.endY-flight.sy)*t;if(mode!=='sandbox'&&flight.t>.2){const foe=players.filter(p=>p.team!==flight.team).sort((a,b)=>Math.hypot(a.x-flight.x,a.y-flight.y)-Math.hypot(b.x-flight.x,b.y-flight.y))[0];if(foe&&Math.hypot(foe.x-flight.x,foe.y-flight.y)<19){setCarrier(foe);showToast('TURNOVER! GET IT BACK!')}}if(flight&&t>=1){const near=players.map(p=>({p,d:Math.hypot(p.x-flight.x,p.y-flight.y)})).sort((a,b)=>a.d-b.d)[0];if(near&&near.d<70){setCarrier(near.p);near.p.flash=.4;if(near.p.team==='home')showToast('CLEAN CATCH! KEEP IT MOVING.')}else{const team=flight.team==='home'?'away':'home',closest=players.filter(p=>p.team===team).sort((a,b)=>Math.hypot(a.x-flight.x,a.y-flight.y)-Math.hypot(b.x-flight.x,b.y-flight.y))[0];setCarrier(closest);showToast('INCOMPLETE · TURNOVER')}}}
players.forEach(p=>p.flash=Math.max(0,p.flash-dt));if(mode==='match'&&carrier){const tackler=players.filter(p=>p.team!==carrier.team).sort((a,b)=>Math.hypot(a.x-carrier.x,a.y-carrier.y)-Math.hypot(b.x-carrier.x,b.y-carrier.y))[0];if(tackler&&Math.hypot(tackler.x-carrier.x,tackler.y-carrier.y)<carrier.r+8){setCarrier(tackler);showToast('TURNOVER! SHAKE A DEFENDER!')}}if(carrier&&((carrier.team==='home'&&carrier.x>RIGHT-43)||(carrier.team==='away'&&carrier.x<LEFT+43)))score(carrier.team);updateHUD()}
function pass(){if(!running||!carrier||carrier.team!=='home'||flight)return;let dx=aim.x-carrier.x,dy=aim.y-carrier.y;if(Math.hypot(dx,dy)<35){dx=lastMove.x;dy=lastMove.y}const n=Math.hypot(dx,dy)||1,ax=dx/n,ay=dy/n,dist=Math.hypot(aim.x-carrier.x,aim.y-carrier.y);const mates=players.filter(p=>p.team==='home'&&p!==carrier).map(p=>{const x=p.x-carrier.x,y=p.y-carrier.y,along=x*ax+y*ay,cross=Math.abs(x*ay-y*ax);return{p,along,cross}}).filter(o=>o.along>25).sort((a,b)=>(a.cross+Math.abs(a.along-Math.min(330,dist))*.22)-(b.cross+Math.abs(b.along-Math.min(330,dist))*.22));let ex=carrier.x+ax*Math.min(370,Math.max(125,dist)),ey=carrier.y+ay*Math.min(370,Math.max(125,dist));if(mates.length&&mates[0].cross<125){ex=mates[0].p.x+mates[0].p.vx*.28;ey=mates[0].p.y+mates[0].p.vy*.28}ex=Math.max(LEFT,Math.min(RIGHT,ex));ey=Math.max(TOP+20,Math.min(BOT-20,ey));flight={team:carrier.team,sx:carrier.x,sy:carrier.y,x:carrier.x,y:carrier.y,endX:ex,endY:ey,t:0,duration:Math.max(.36,Math.min(.9,Math.hypot(ex-carrier.x,ey-carrier.y)/470))};carrier.hasDisc=false;carrier=null;lastMove={x:ax,y:ay}}
function aimFromEvent(e){const r=canvas.getBoundingClientRect();aim.x=(e.clientX-r.left)/r.width*W;aim.y=(e.clientY-r.top)/r.height*H}
// DRAWING AND INPUT HANDLERS
function drawStadium(){
  const f=fields[field];
  ctx.clearRect(0,0,W,H);
  ctx.fillStyle='#b8a98b';ctx.fillRect(0,0,W,TOP);
  ctx.fillStyle=f.stand;ctx.fillRect(0,0,W,TOP);
  ctx.fillStyle='#141d16';ctx.fillRect(0,TOP-5,W,18);

  for(let i=0;i<510;i++){
    const s=spectators[i];
    let y=s.y;
    if(i<248)y=18+Math.floor(i/62)*11+(i*23)%9;
    else y=TOP-18-Math.floor((i-248)/44)*7;
    const x=i<248?(i*73+19)%1000:35+(i-248)%47*20;
    const bounce=cheer>0?(Math.sin(crowdWave*8+s.phase)*4):Math.sin(crowdWave*1.5+s.phase)*.5;
    ctx.fillStyle=s.c;ctx.beginPath();ctx.arc(x,y-bounce,3.5,0,Math.PI*2);ctx.fill();
    ctx.fillStyle=s.c==='?'?'#d7b58c':s.c;ctx.fillRect(x-2.5,y+3-bounce,5,s.h);
  }

  ctx.fillStyle=f.grass;ctx.fillRect(LEFT,TOP,RIGHT-LEFT,BOT-TOP);
  ctx.globalAlpha=.18;ctx.fillStyle=f.stripe;
  for(let x=LEFT;x<RIGHT;x+=74)ctx.fillRect(x,TOP,37,BOT-TOP);
  ctx.globalAlpha=1;

  ctx.fillStyle='rgba(255,255,255,.09)';ctx.fillRect(LEFT,TOP,RIGHT-LEFT,18);ctx.fillRect(LEFT,BOT-18,RIGHT-LEFT,18);
  ctx.strokeStyle='rgba(255,255,255,.72)';ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(LEFT,TOP);ctx.lineTo(RIGHT,BOT);ctx.moveTo(RIGHT,TOP);ctx.lineTo(LEFT,BOT);ctx.stroke();

  ctx.fillStyle='#3b7fa2';ctx.fillRect(LEFT,TOP,70,BOT-TOP);
  ctx.fillStyle='#89c8df';ctx.globalAlpha=.25;ctx.fillRect(LEFT+10,TOP+12,50,BOT-TOP-24);ctx.globalAlpha=1;
  ctx.fillStyle='#e9e4c8';ctx.fillRect(RIGHT-70,TOP,70,BOT-TOP);ctx.fillStyle='#f47a4f';ctx.globalAlpha=.35;ctx.fillRect(RIGHT-60,TOP+12,50,BOT-TOP-24);ctx.globalAlpha=1;

  ctx.strokeStyle='rgba(255,255,255,.8)';ctx.setLineDash([10,7]);ctx.strokeRect(LEFT+90,TOP+18,RIGHT-LEFT-180,BOT-TOP-36);ctx.setLineDash([]);

  ctx.fillStyle='rgba(18,24,18,.72)';ctx.font='800 15px Barlow Condensed, sans-serif';ctx.textAlign='left';ctx.fillText('SKYHAWKS',LEFT+18,TOP+28);
  ctx.textAlign='right';ctx.fillText('NIGHT OWLS',RIGHT-18,BOT-22);
}

function drawPlayer(p){
  ctx.save();ctx.translate(p.x,p.y);
  ctx.shadowColor='rgba(0,0,0,.22)';ctx.shadowBlur=8;ctx.shadowOffsetY=5;
  ctx.fillStyle=p.team==='home'?'#ff7044':'#55aee9';ctx.beginPath();ctx.arc(0,0,p.r,0,Math.PI*2);ctx.fill();ctx.shadowColor='transparent';
  ctx.strokeStyle=p.flash>0?'#fff59b':'rgba(255,255,255,.9)';ctx.lineWidth=p.flash>0?4:2;ctx.beginPath();ctx.arc(0,0,p.r-3,0,Math.PI*2);ctx.stroke();
  ctx.fillStyle='#fff';ctx.font='900 12px DM Sans, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(p.team==='home'?String(p.index+1):String(p.index+1),0,1);
  if(p.team==='home'&&p.index===0){ctx.fillStyle='#f5ed8a';ctx.beginPath();ctx.arc(0,-p.r-7,4,0,Math.PI*2);ctx.fill()}
  if(p.hasDisc){ctx.fillStyle='#ffe65a';ctx.beginPath();ctx.ellipse(9,-9,8,3,-.2,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=1;ctx.stroke()}
  ctx.restore();
}

function draw(){
  drawStadium();
  if(running||carrier||flight){
    players.slice().sort((a,b)=>a.y-b.y).forEach(drawPlayer);
    if(flight){ctx.save();ctx.fillStyle='rgba(0,0,0,.2)';ctx.beginPath();ctx.ellipse(flight.x,flight.y+5,9,3,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#ffe66b';ctx.beginPath();ctx.ellipse(flight.x,flight.y-5,12,5,-.15,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=1.5;ctx.stroke();ctx.restore()}
  }
  particles.forEach(p=>{ctx.save();ctx.globalAlpha=Math.max(0,p.life/2);ctx.fillStyle=p.color;ctx.translate(p.x,p.y);ctx.rotate(p.life*5);ctx.fillRect(-p.size/2,-p.size/2,p.size,p.size);ctx.restore()});
  if(running&&carrier?.team==='home'){
    ctx.save();ctx.fillStyle='rgba(255,255,255,.15)';ctx.beginPath();ctx.arc(carrier.x,carrier.y,carrier.r+8+Math.sin(crowdWave*4)*2,0,Math.PI*2);ctx.fill();ctx.restore()
  }
}

function audioInit(){
  if(!soundOn||gameAudio)return;
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
  gameAudio=new AC();
}
function playCheer(){
  if(!soundOn)return;audioInit();if(!gameAudio)return;
  const now=gameAudio.currentTime;
  const gain=gameAudio.createGain();gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(.12,now+.08);gain.gain.exponentialRampToValueAtTime(.0001,now+1.8);gain.connect(gameAudio.destination);
  for(let i=0;i<18;i++){const osc=gameAudio.createOscillator(),g=gameAudio.createGain();osc.type=i%3?'sawtooth':'triangle';osc.frequency.value=180+((i*47)%240);g.gain.value=.018;osc.connect(g);g.connect(gain);osc.start(now+i*.03);osc.stop(now+1.3)}
}

canvas.addEventListener('pointermove',aimFromEvent);
canvas.addEventListener('pointerdown',e=>{e.prevent.preventDefault();aimFromEvent(e);pass()});
window.addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(['arrowup','arrowdown','arrowleft','arrowright',' ','w','a','s','d','shift'].includes(k))e.preventDefault();if(k===' '){pass();return}keys.add(k)});
window.addEventListener('keyup',e=>keys.delete(e.key.toLower()));

$('#overlay-action').addEventListener('click',()=>{startGame()});
$('#match-tab').addEventListener('click',()=>{mode='match';$('#match-tab').classList.add('active');$('#sandbox-tab').classList.remove('active');$('#match-tab').setAttribute('aria-selected','true');$('#sandbox-tab').setAttribute('aria-selected','false');$('#sandbox-note').classList.add('hidden');resetMatch(false)});
$('#sandbox-tab').addEventListener('click',()=>{mode='sandbox';$('#sandbox-tab').classList.add('active');$('#match-tab').classList.remove('active');$('#sandbox-tab').setAttribute('aria-selected','true');$('#match-tab').setAttribute('aria-selected','false');$('#sandbox-note').classList.remove('hidden');resetMatch(false)});
$('#reset-button').addEventListener('click',()=>resetMatch(false));
$('#sound-toggle').addEventListener('click',()=>{soundOn=!soundOn;$('#sound-toggle').querySelector('.sound-state').textContent=soundOn?'SOUND ON':'SOUND OFF';$('#sound-toggle').setAttribute('aria-label',soundOn?'Turn crowd sound off':'Turn crowd sound on');if(!soundOn&&gameAudio)gameAudio.suspend();if(soundOn&&gameAudio)gameAudio.resume();else if(soundOn)audioInit()});
document.querySelectorAll('.field-option').forEach(b=>b.addEventListener('click',()=>{field=b.dataset.field;document.querySelectorAll('.field-option').forEach(x=>x.classList.remove('selected'));b.classList.add('selected');showToast(field==='park'?'PARK FIELD · WARM & BRIGHT':field==='beach'?'BEACH FIELD · OPEN SKIES':'NIGHT FIELD · LIGHTS ON');updateHUD()}));
$('#fullscreen-btn').addEventListener('click',()=>{const el=$('.stadium-wrap');if(!document.fullscreenElement)el.requestFullscreen?.();else document.exitFullscreen?.()});

for(const b of document.querySelectorAll('[data-dir]')){
  const d=b.dataset.dir;
  b.addEventListener('pointerdown',e=>{e.preventDefault();touchDirs.add(d);b.setPointerCapture?.(e.pointerId)});
  const remove=()=>touchDirs.delete(d);b.addEventListener('pointerup',remove);b.addEventListener('pointercancel',remove);b.addEventListener('pointerleave',remove);
}
$('#touch-pass').addEventListener('pointerdown',e=>{e.preventDefault();pass()});
$('#touch-sprint').addEventListener('pointerdown',e=>{e.preventDefault();sprinting=true;$('#touch-sprint').classList.add('active')});
$('#touch-sprint').addEventListener('pointerup',()=>{sprinting=false;$('#touch-sprint').classList.remove('active')});
$('#touch-sprint').addEventListener('pointercancel',()=>{sprinting=false;$('#touch-sprint').classList.remove('active')});

function loop(now){const dt=Math.min(.033,(now-lastTime)/1000||0);lastTime=now;update(dt);draw();requestAnimationFrame(loop)}
resetMatch(false);requestAnimationFrame(t=>{lastTime=t;loop(t)});
})();
