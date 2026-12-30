import { OpeningAudio } from './opening-audio.js';

const $ = id => document.getElementById(id);
const root = $('opening'), movie = $('intro-film');
const hostMenu = window.frameElement?.id === 'campaign-opening' ? window.frameElement : null;
const artifact = !!window.BQArtifactAssets;
const canonical = artifact || location.pathname.includes('/intro/');
const gameURL = artifact ? new URL('../game-entry.html', import.meta.url) : new URL(canonical ? '../index.html' : '/game/index.html', location.href);
$('review-link').hidden = canonical;
const storageKey = 'gs-opening-settings-v1';
const seenKey = 'gs-intro-minh-uoc-40-v3-complete';
const openingAudio = new OpeningAudio();
let config = {muted:false, musicVolume:.5, musicMixVersion:7};
try {
  const old = JSON.parse(localStorage.getItem(storageKey));
  if (old) {
    config.muted = !!old.muted;
    if (Number.isFinite(old.musicVolume) && !(old.musicMixVersion !== 7 && old.musicVolume === .2))
      config.musicVolume = Math.min(1, Math.max(0, old.musicVolume));
  }
} catch {}
let mode = 'loading', saveInfo = {kind:'none'}, navigating = false, watchOnly = false;
let completed = false, canSkip = false, resumeVisible = false, resumeDialog = false;
let retryAction, idleTimer, session = 0, watched = 0;
function hasSeen() {
  try { return completed || localStorage.getItem(seenKey) === '1' || localStorage.getItem('gs-intro-minh-uoc-54-v1-complete') === '1'; }
  catch { return completed; }
}
function applySound(save=false) {
  movie.muted = config.muted;
  movie.volume = config.musicVolume;
  openingAudio.configure(config);
  $('sound').textContent = config.muted ? 'Âm: Tắt' : 'Âm: Bật';
  $('sound').setAttribute('aria-pressed', String(!config.muted));
  $('sound').setAttribute('aria-label',config.muted ? 'Bật âm thanh' : 'Tắt âm thanh');
  $('mute-audio').checked = config.muted;
  $('music-volume').value = Math.round(config.musicVolume*100);
  $('music-value').textContent = $('music-volume').value+'%';
  if (save) try {
    const original = JSON.parse(localStorage.getItem(storageKey) || '{}');
    localStorage.setItem(storageKey, JSON.stringify({...original, ...config}));
  } catch {}
}
function setMode(next) {
  if (next !== 'title') openingAudio.stopMenu();
  mode = root.dataset.mode = next;
  for (const screen of ['loading','title','story']) $(screen+'-screen').hidden = screen !== next;
}
function fail(error, retry) {
  ++session;
  movie.pause();
  hostMenu?.failed?.(error);
  retryAction = retry;
  setMode('loading');
  $('load-label').textContent = 'Chưa thể mở hành trình';
  $('error-message').textContent = error.message;
  $('load-detail').textContent = 'Bản lưu được giữ nguyên.';
  $('load-error').hidden = false;
  $('retry').focus();
}
function videoError() {
  if (mode==='story') fail(Error('Không phát được phim dẫn truyện. Hãy thử tải lại.'), () => startIntro(watchOnly));
}
async function readSave(){
 // Read and validate only. Q.load may migrate a legacy save, so it is deliberately not called here.
 try{const raw=localStorage.getItem('bq_save_60_v1'),legacy=localStorage.getItem('bq_save_v1');if(raw===null){saveInfo={kind:legacy?'legacy':'none'};return;}const q=hostMenu?.validator || await (await import('./save-validator.js')).validator();const s=q.validate(JSON.parse(raw));saveInfo={kind:'valid',name:s.name,season:s.season,week:s.week,tier:s.tier};}catch(error){saveInfo={kind:'error',error:error.message};}
}

function menuMusic() {
  if (mode==='title' && !document.hidden && openingAudio.context)
    openingAudio.playMenu().catch(()=>{});
}
function unlockMenu() {
  if (mode==='title') openingAudio.unlock().then(menuMusic).catch(()=>{});
}
function title() {
  opened = true;
  ++session;
  movie.pause();
  resumeVisible = navigating = false;
  setMode('title');
  const valid = saveInfo.kind==='valid', blocked = ['error','legacy'].includes(saveInfo.kind);
  $('begin').textContent = valid ? 'TIẾP TỤC PHỦ ›' : 'KHỞI ĐẦU MỚI ›';
  $('begin').hidden = blocked;
  $('new-journey').hidden = !valid;
  $('recover').hidden = !blocked;
  $('save-summary').hidden = saveInfo.kind==='none';
  const tier = {4:'Làng',3:'Huyện',2:'Trấn',1:'Quốc tuyển'}[saveInfo.tier];
  $('save-summary').textContent = valid ?
    [saveInfo.name,'Mùa '+saveInfo.season,'Tuần '+saveInfo.week,tier].join(' · ') :
    saveInfo.kind==='error' ? 'Bản lưu cần được kiểm tra. Dữ liệu gốc vẫn được giữ.' :
    saveInfo.kind==='legacy' ? 'Có bản lưu phiên bản trước. Mở để chuyển đổi an toàn.' : '';
  menuMusic();
  hostMenu?.ready?.();
}
// Hold the opening artwork for three visible seconds on first launch only.
// The title, save check and low-priority downloads all run during this interval.
let opened = false, warming;
function openingTime(pass) {
  if (opened || hostMenu) return Promise.resolve();
  return new Promise(resolve => {
    let remaining = 3000, previous;
    const reset = () => { previous = undefined; };
    function frame(now) {
      if (!document.hidden && previous !== undefined) remaining -= now - previous;
      previous = document.hidden ? undefined : now;
      if (remaining > 0 && pass === session) return requestAnimationFrame(frame);
      document.removeEventListener('visibilitychange', reset);
      resolve();
    }
    document.addEventListener('visibilitychange', reset);
    requestAnimationFrame(() => requestAnimationFrame(frame));
  });
}

// Prime the browser cache without executing the campaign, allocating WebGL
// textures or mounting a second copy of the game. Use the live page as its
// own script/style list so adding a screen doesn't require a second manifest.
async function warmManor(signal, report) {
  if (hostMenu || artifact || !canonical) { report(1); return; }
  const page = new URL('pc/son-ha/v6b/season.html?fromOpening=1&v=w4', gameURL);
  const options = {signal, priority:'low'};
  const response = await fetch(page, options);
  if (!response.ok) throw Error('Không tải trước được giao diện Phủ.');
  const template = document.createElement('template');
  template.innerHTML = await response.text();
  const paths = [
    'yard/colors.webp', 'yard/normals.webp', 'yard/preview.webp', '../concept-v5/table.webp',
    'yard/midday.webp', 'yard/moon.webp', 'yard/target.webp', 'son-ha.webp', 'giai-hoi.webp',
    '../../../pc/quan-su.css'
  ];
  for (const el of template.content.querySelectorAll('script[src], link[rel=stylesheet][href]')) {
    paths.push(el.getAttribute('src') || el.getAttribute('href'));
  }
  const loaded = new Set(performance.getEntriesByType('resource').filter(r => r.decodedBodySize > 0 && r.responseStatus === 200).map(r => r.name));
  const atlas = new URL('yard/colors.webp', page).href;
  const urls = [...new Set(paths.map(path => new URL(path, page).href))]
    .filter(url => new URL(url).origin === page.origin && !loaded.has(url));
  let next = 0, done = 0;
  async function worker() {
    while (!signal.aborted && next < urls.length) {
      const url = urls[next++];
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          if (url === atlas) {
            try {
              const {yardAtlas} = await import('../pc/son-ha/v6b/yard/atlas.js?v=w4');
              await yardAtlas(true, signal);
            } catch {
              const asset = await fetch(url, options);
              if (!asset.ok) throw Error('HTTP ' + asset.status);
              await asset.blob();
            }
          } else if (![...document.scripts].some(script => script.src === url)) {
            const reqUrl = attempt ? url + (url.includes('?') ? '&' : '?') + 'r=' + attempt : url;
            const asset = await fetch(reqUrl, options);
            if (!asset.ok) throw Error('HTTP ' + asset.status);
            await asset.blob();
          }
          report(++done / urls.length);
          break;
        } catch (error) {
          if (signal.aborted) return;
          if (attempt === 2) throw Error('Không tải được ' + url.split('/').pop().split('?')[0] + ' (' + error.message + ').');
          await new Promise(r => setTimeout(r, 450 * (attempt + 1)));
        }
      }
    }
  }
  await Promise.all(Array.from({length:4}, worker));
  if (!urls.length) report(1);
}

async function init() {
  navigating = false;
  setMode('loading');
  $('load-error').hidden = true;
  $('load-label').textContent = 'Đang tải tài nguyên…';
  $('load-detail').textContent = '0%';
  const progress = $('load-progress'), pass = ++session;
  progress.value = 0;
  try {
    const menu = $('menu-art'), gate = $('gate-art');
    if (retryAction === init && !menu.naturalWidth) menu.src = menu.getAttribute('src');
    // The background is optional. Keep the loader usable even if its image failed.
    const painted = hostMenu ? Promise.resolve() : gate.decode().catch(() => { gate.hidden = true; });
    const minimum = painted.then(() => openingTime(pass));
    const tasks = [menu.decode(), document.fonts.load('600 24px GS'), readSave()];
    if (hostMenu) {
      const logo = new Image();
      logo.src = $('wordmark').getAttribute('href');
      tasks.push($('title-screen').querySelector('.crest').decode(), logo.decode());
    } else tasks.push(painted);
    let ready = 0, cached = 0;
    const update = () => {
      if (pass !== session || navigating || mode !== 'loading') return;
      const value = Math.floor((ready + cached) * progress.max / (tasks.length + 1));
      if (value === progress.value) return;
      progress.value = value;
      $('load-detail').textContent = value + '%';
      if (value === progress.max) $('load-label').textContent = 'Sẵn sàng khởi hành';
    };
    warming?.abort();
    warming = new AbortController();
    const manor = warmManor(warming.signal, fraction => { cached = fraction; update(); });
    await Promise.all([manor, ...tasks.map(async task => {
      await task;
      ++ready;
      if (pass === session && hostMenu?.isConnected) hostMenu.ownerDocument.querySelector(".v6Boot")?.menuProgress?.(ready/tasks.length);
      update();
    })]);
    await minimum;
    if (pass === session) title();
  } catch (error) {
    if (pass !== session) return;
    warming.abort();
    fail(error, init);
  }
}
function enterGame(founding) {
  if (navigating) return;
  navigating = true;
  openingAudio.stop();
  if (hostMenu) {
    hostMenu.enter(founding);
    return;
  }
  $('load-detail').textContent = '';
  $('load-label').textContent = 'Đang mở võ phủ…';
  $('load-progress').removeAttribute('value');
  setMode('loading');
  const dest = new URL(gameURL);
  dest.searchParams.set('fromOpening','1');
  if (founding) dest.searchParams.set('entry','founding');
  location.assign(dest.href);
}
function controls() {
  clearTimeout(idleTimer);
  $('story-screen').classList.remove('idle');
  if (!movie.paused) idleTimer = setTimeout(()=>$('story-screen').classList.add('idle'),2200);
}
function pauseIcon() {
  $('pause').textContent = movie.paused ? '▶' : 'Ⅱ';
  $('pause').setAttribute('aria-label',movie.paused ? 'Tiếp tục dẫn truyện' : 'Tạm dừng dẫn truyện');
  controls();
}
function progress() {
  const pos=movie.currentTime, total=Number.isFinite(movie.duration)?movie.duration:40;
  $('story-progress').max=total;
  $('story-progress').value=pos;
  $('time').textContent='0:'+String(Math.floor(pos)).padStart(2,'0')+' / 0:'+Math.floor(total);
  if (!movie.seeking && mode==='story') {
    watched = Math.max(watched,pos);
    if (!canSkip && pos >= 2.5) { canSkip = true; $('skip').hidden = $('skip').disabled = false; controls(); }
  }
}
function play() {
  const token=session;
  movie.play().catch(error=>{
    if(token!==session || mode!=='story' || error.name==='AbortError') return;
    if(error.name==='NotAllowedError') {
      $('buffering').hidden=true;
      pauseIcon();
      $('pause').focus();
    } else videoError();
  });
}
function startIntro(replay=false) {
  if (navigating || mode==='story') return;
  ++session;
  watchOnly = replay;
  canSkip = hasSeen();
  resumeVisible = resumeDialog = false;
  watched = 0;
  $('skip').hidden = $('skip').disabled = !canSkip;
  if (!canSkip) {
    const tToken = session;
    clearTimeout(window.__earlySkipTimer);
    window.__earlySkipTimer = setTimeout(() => {
      if (mode === 'story' && session === tToken && !canSkip) {
        canSkip = true;
        $('skip').hidden = $('skip').disabled = false;
        controls();
      }
    }, 2500);
  }
  $('buffering').hidden = false;
  $('load-error').hidden = true;
  setMode('story');
  $('story-screen').focus({preventScroll:true});
  movie.load();
  progress();
  applySound();
  controls();
  play();
}
/** Match the film's final 1920x1080 plate to the live title layout. */
async function returnToMenu(ended) {
  const screen = $('story-screen'), menu = $('title-screen'), art = $('art-stage');
  const token = session;
  mode = root.dataset.mode = 'returning';
  screen.inert = menu.inert = true;
  menu.hidden = false;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const moves = [];
  function tween(el,frames,duration,delay=0) {
    moves.push(el.animate(frames,{duration,delay,fill:'both',easing:'cubic-bezier(.32,0,.18,1)'}));
  }
  try {
    if (!document.hidden) openingAudio.playMenu(.85).catch(()=>{});
    if (!ended || reduced) {
      tween(screen,[{opacity:1},{opacity:0}],reduced ? 140 : 320);
    } else {
      const w=root.clientWidth, h=root.clientHeight;
      const s=Math.min(w/1920,h/1080);
      const left=(w-1920*s)/2, top=(h-1080*s)/2;
      // Center on the visible crest, whose source artwork is taller than it is wide.
      function align(el,cx,cy,targetWidth) {
        const r=el.getBoundingClientRect();
        const x=left+cx*s-r.left-r.width/2, y=top+cy*s-r.top-r.height/2;
        const from='translate('+x+'px,'+y+'px) scale('+(targetWidth*s/r.width)+')';
        tween(el,[{transform:from},{transform:'none'}],660,225);
      }
      align($('brand-title'),437,633,704);
      const crest=menu.querySelector('.crest');
      align(crest,437,309,155);
      // Keep the paper and scenery fixed on 16:9. Ease out any letterbox on other screens.
      if (left>.5 || top>.5) {
        tween(art,[{inset:top+'px '+left+'px'},{inset:'0px 0px'}],660,225);
      }
      tween(screen,[{opacity:1},{opacity:0}],265);
      const labels=menu.querySelectorAll('.brand-subtitle,.edition,.title-actions,.title-footer');
      labels.forEach((el,i)=>tween(el,[
        {opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}
      ],380,450+i*60));
    }
    await Promise.all(moves.map(a=>a.finished));
  } finally {
    for(const move of moves)move.cancel();
    screen.inert = menu.inert = false;
    if(session===token && mode==='returning') {
      title();
      $('replay').focus({preventScroll:true});
    }
  }
}

function finish() {
  if (mode!=='story' || navigating || !(canSkip || movie.ended)) return;
  if (movie.ended) {
    completed = true;
    try { localStorage.setItem(seenKey,'1'); } catch {}
  }
  ++session;
  clearTimeout(idleTimer);
  movie.pause();
  if (watchOnly) returnToMenu(movie.ended);
  else enterGame(true);
}
function togglePause() {
  if (mode!=='story' || $('skip-dialog').open) return;
  if(movie.paused) play(); else movie.pause();
}
movie.addEventListener('timeupdate',progress);
movie.addEventListener('loadedmetadata',progress);
movie.addEventListener('seeking',()=>{
  if(mode==='story' && !canSkip && movie.currentTime>watched+.4) movie.currentTime=watched;
});
movie.addEventListener('pause',pauseIcon);
movie.addEventListener('play',pauseIcon);
movie.addEventListener('playing',()=>{
  $('buffering').hidden=true;
  if(document.hidden || $('skip-dialog').open) {
    resumeVisible=document.hidden && !$('skip-dialog').open;
    movie.pause();
  }
});
movie.addEventListener('waiting',()=>{$('buffering').hidden=false;});
movie.addEventListener('ended',finish);
movie.addEventListener('error',videoError);
movie.addEventListener('contextmenu',e=>e.preventDefault());
movie.addEventListener('click',togglePause);
$('story-screen').addEventListener('pointermove',controls);
$('story-screen').addEventListener('focusin',controls);
$('begin').onclick=()=>saveInfo.kind==='valid'?enterGame(false):startIntro();
$('new-journey').onclick=()=>startIntro();
$('replay').onclick=()=>startIntro(true);
$('recover').onclick=()=>enterGame(false);
$('skip').onclick=()=>{if(canSkip)finish();};
$('pause').onclick=togglePause;
$('sound').onclick=()=>{ config.muted=!config.muted; applySound(true); };
if(!artifact&&['http://127.0.0.1:5492','https://giangson.pages.dev'].includes(location.origin)){
 const online=document.createElement('button')
 online.className='text-button'
 online.id='playOnline'
 online.textContent='Chơi online'
 online.onclick=()=>{const dest=new URL('../pc/son-ha/v6b/season.html?online=1',location.href);(hostMenu?parent:window).location.assign(dest.href)}
 $('begin').after(online)
}
$('settings').onclick=()=>$('settings-dialog').showModal();
$('mute-audio').oninput=()=>{config.muted=$('mute-audio').checked;applySound(true);};
$('music-volume').oninput=()=>{config.musicVolume=Number($('music-volume').value)/100;applySound(true);};
$('retry').onclick=()=>{ $('load-error').hidden=true;retryAction?.(); };
$('load-back').onclick=()=>{if($('menu-art').naturalWidth)title();else location.reload();};
$('keep-watching').onclick=()=>$('skip-dialog').close();
$('confirm-skip').onclick=()=>{
  resumeDialog=false;
  $('skip-dialog').close();
  if(canSkip)finish();
};
$('skip-dialog').onclose=()=>{if(mode==='story' && resumeDialog)play();};
document.addEventListener('keydown',e=>{
  if(mode!=='story' || $('skip-dialog').open || e.altKey || e.metaKey || e.ctrlKey) return;
  controls();
  if(e.key==='Escape') {
    e.preventDefault();
    if(!canSkip || e.repeat)return;
    resumeDialog=!movie.paused;
    movie.pause();
    $('skip-dialog').showModal();
  } else if(e.code==='Space' && !e.target.closest('button')) {
    e.preventDefault();
    if(!e.repeat)togglePause();
  }
});
addEventListener('storage',e=>{
  if((mode==='title'||mode==='returning') && ['bq_save_60_v1','bq_save_v1',null].includes(e.key))
    readSave().then(()=>{if(mode==='title')title();});
});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden) {
    openingAudio.stopMenu();
    if(mode==='story' && !movie.paused){resumeVisible=true;movie.pause();}
  } else if(mode==='title')menuMusic();
  else if(mode==='story' && resumeVisible) {resumeVisible=false;play();}
});
document.addEventListener('pointerdown',unlockMenu);
document.addEventListener('keydown',unlockMenu);
addEventListener('pagehide',()=>{++session;warming?.abort();movie.pause();openingAudio.stop();});
addEventListener('pageshow',e=>{if(e.persisted)init();});
window.GSOpening={getState:()=>({mode,time:movie.currentTime,duration:movie.duration,paused:movie.paused,
  watchOnly,canSkip,storyReady:movie.readyState>=2,navigating,saveKind:saveInfo.kind,
  settings:{...config},audio:{...openingAudio.diagnostics,running:mode==='story'&&!movie.paused}}),gameURL:gameURL.href};
applySound();
if (!hostMenu && window===top && canonical && !artifact && ['localhost','127.0.0.1','[::1]','game.batquoc'].includes(location.hostname)) {
  location.replace(new URL('../pc/son-ha/v6b/season.html?opening=1',import.meta.url));
} else init();
