// V0.30.1: conservative bounded foreground session; no thermal sensor access.
let nightActive=false,nightReason='',nightLastSaved=-1,nightDeadline=0,nightStarted=0,nightWake=null,nightTimer=null;
let NIGHT_TARGET=10000;const NIGHT_MAX_MS=6*60*60*1000;
function nightRest(ms){return new Promise(resolve=>{const end=performance.now()+ms;function tick(){if(labCancel||performance.now()>=end)return resolve();setTimeout(tick,Math.min(250,Math.max(1,end-performance.now())));}tick();});}
function nightUpdate(){if(!nightActive)return;let remain=Math.max(0,nightDeadline-Date.now()),sec=Math.floor(remain/1000);$('nightGen').textContent='G'+generation.toLocaleString();$('nightProgress').value=generation;$('nightPhase').textContent=nightReason|| (labPhase==='cooldown'?'휴식 중':labPhase==='checkpoint'?'저장 중':labPhase==='representation'?'표현 모델 학습 중':labPhase==='evaluation'?'평가 모델 학습 중':labRunning?'진화 학습 중':'준비 / 마무리 중');$('nightClock').textContent='최대 남은 시간 '+Math.floor(sec/3600)+'시간 '+Math.floor(sec%3600/60)+'분';$('nightSaved').textContent=nightLastSaved>=0?'마지막 자동 저장 G'+nightLastSaved:'자동 저장 확인 중';if(remain<=0&&!labCancel){nightReason='6시간 제한 도달';labStop();}}
function nightRequestStop(reason){if(!nightActive)return;nightReason=reason;labStop();nightUpdate();}
async function nightStart(){if(nightActive||!labCan())return;NIGHT_TARGET=+$('nightTarget').value;if(!Number.isSafeInteger(NIGHT_TARGET)||NIGHT_TARGET<=generation||NIGHT_TARGET>generation+1000000)return;$('nightProgress').max=NIGHT_TARGET;$('nightGoalLabel').textContent='저부하 학습 · 목표 G'+NIGHT_TARGET;if(document.hidden){$('nightInfo').textContent='화면이 보이는 상태에서만 시작할 수 있습니다.';return;}if(!confirm('누적 G'+NIGHT_TARGET+' 또는 최대 6시간까지 학습합니다. 실제 온도를 감지하지 못합니다. 첫 장시간 실험은 깨어 있을 때 진행하고, 통풍되는 단단한 곳에 두세요. 시작할까요?'))return;
 const old=Object.fromEntries(['labLimit','labChunk','labFast','labAutoSave','labHidden','labRest','labRep','labEval'].map(k=>[k,$(k).value]));
 nightActive=true;nightReason='';nightLastSaved=-1;nightStarted=Date.now();nightDeadline=nightStarted+NIGHT_MAX_MS;labCancel=false;labLock();simpleRefresh();++simpleJob;++simpleDetailJob;$('simpleDetail').hidden=true;$('nightScreen').hidden=false;nightTimer=setInterval(nightUpdate,1000);nightUpdate();
 try{
  // Wake Lock is optional and may be denied by the browser or OS.
  if(navigator.wakeLock){try{nightWake=await navigator.wakeLock.request('screen');nightWake.addEventListener('release',()=>{if(nightActive&&!labCancel&&labRunning)nightRequestStop('화면 유지 해제 · 안전 중지');});}catch(e){nightWake=null;}}
  if(!nightWake)$('nightInfo').textContent='화면 유지 권한 없음 · 화면이 꺼지면 중단될 수 있습니다.';
  $('labLimit').value=String(NIGHT_TARGET-generation);$('labChunk').value='25';$('labFast').value='1';$('labAutoSave').value='1';$('labHidden').value='1';$('labRest').value='2000';$('labEval').value='human';
  if(!coldReady){nightReason='장기 기억 저장소를 사용할 수 없어 야간 학습을 시작하지 않았습니다.';return;}if(!await labWrite()){nightReason='자동 저장을 사용할 수 없어 학습하지 않았습니다. JSON 백업 후 지원 브라우저에서 실행하세요.';return;}
  nightLastSaved=generation;nightUpdate();if(labCancel||document.hidden)return;
  await labRun();if($('labStatus').textContent.startsWith('오류'))nightReason=$('labStatus').textContent;
  if(!nightReason)nightReason=generation>=NIGHT_TARGET?'G'+NIGHT_TARGET+' 목표 달성':labCancel?'안전 중지':'학습 종료';
 }catch(e){nightReason='저부하 학습 오류: '+e.message;}finally{
  clearInterval(nightTimer);nightTimer=null;nightActive=false;try{await nightWake?.release();}catch(e){}nightWake=null;for(let [k,v] of Object.entries(old))$(k).value=v;labUnlock();$('nightScreen').hidden=true;$('nightInfo').textContent=(nightReason||'중지')+' · 현재 G'+generation+' · '+(nightLastSaved>=0?'마지막 저장 G'+nightLastSaved:'자동 저장 없음')+(nightLastSaved!==generation?' · JSON으로 직접 저장하세요.':' · JSON 백업 권장');simpleRefresh();simpleResults(true);
 }
}
function nightSetDefault(){if(+$('nightTarget').value<=generation)$('nightTarget').value=String((Math.floor(generation/10000)+1)*10000);}
function initNight(){$('nightTarget').oninput=simpleRefresh; $('nightStart').onclick=nightStart;$('nightRestore').onclick=async()=>{await labRead('night');$('nightInfo').textContent=$('labCheckpoint').textContent;simpleRefresh();simpleResults(true);};$('nightStop').onclick=()=>nightRequestStop('사용자 중지');document.addEventListener('visibilitychange',()=>{if(document.hidden&&nightActive)nightRequestStop('화면 숨김 · 안전 중지');});simpleRefresh();}


