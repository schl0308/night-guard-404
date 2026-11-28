/* 才聚招聘 · 强特效与限时强交互模块
   设计底线：所有侵入式效果都限时自动恢复，绝不把玩家永久困住。 */
(() => {
const $ = s => document.querySelector(s);
const SFX = () => window.SFX;
let intensity = 0;          // 由剧情线索数驱动 0..5
let busy = false;           // 同一时刻只跑一个强交互，避免叠加失控
let restored = true;        // 标记当前是否有待恢复的劫持
const timers = [];

/* ---------- 通用小工具 ---------- */
function later(fn, ms) { const t = setTimeout(fn, ms); timers.push(t); return t; }
function rand(a){ return a[Math.floor(Math.random()*a.length)]; }
function canRun(){ return !busy && document.visibilityState === 'visible'; }

/* ---------- 视觉特效 ---------- */
const FX = {
  /* 突脸：全屏图片 + 一句话，配合强闪与音效 */
  jump(img, word, dur){
    const layer = $('#jumpLayer'); if(!layer) return;
    const im = $('#jumpImg'), wd = $('#jumpWord');
    im.src = `generated-images/${img}.png`;
    wd.textContent = word || '';
    layer.classList.remove('on'); void layer.offsetWidth; layer.classList.add('on');
    FX.flash(3, 70);
    try{ SFX() && SFX().scream(); }catch(e){}
    if(word){ try{ SFX() && SFX().speak(word,{rate:.66,pitch:.42,volume:.9}); }catch(e){} }
    later(()=>layer.classList.remove('on'), dur || 900);
  },
  /* 强闪烁：黑白高频闪 n 次 */
  flash(n, gap){
    const f = $('#flash'); if(!f) return;
    n = n || 4; gap = gap || 80;
    let i = 0;
    const beat = () => { f.style.opacity = (i%2 ? '0' : '.92'); i++; if(i < n*2) later(beat, gap); else f.style.opacity='0'; };
    beat();
  },
  /* 雪花屏：canvas 噪点 + 撕裂，限时 */
  snow(dur){
    const c = $('#snow'); if(!c) return;
    dur = dur || 1400;
    c.classList.add('on');
    later(()=>c.classList.remove('on'), dur + 300); // 兜底：即使 rAF 被节流也能按时恢复
    const cx = c.getContext('2d');
    const stopAt = Date.now() + dur;
    (function loop(){
      if(!c.classList.contains('on')) return;
      c.width = Math.floor(innerWidth/3); c.height = Math.floor(innerHeight/3);
      const id = cx.createImageData(c.width, c.height), d = id.data;
      for(let i=0;i<d.length;i+=4){ const v = Math.random()*255; d[i]=d[i+1]=d[i+2]=v; d[i+3]=255; }
      cx.putImageData(id,0,0);
      if(Date.now()<stopAt) requestAnimationFrame(loop); else c.classList.remove('on');
    })();
    try{ SFX() && SFX().staticBurst(dur/1000, .28); }catch(e){}
  },
  /* 红色渗染：红色类血渍从边缘渗入 */
  bleed(dur){
    const b = $('#redBleed'); if(!b) return;
    b.classList.remove('on'); void b.offsetWidth; b.classList.add('on');
    try{ SFX() && SFX().heartbeat(96); }catch(e){}
    later(()=>b.classList.remove('on'), dur || 1800);
  },
  voice(text, opt){ try{ SFX() && SFX().speak(text, opt||{rate:.72,pitch:.5}); }catch(e){} },
  /* 随机音效：在中后期不定时打出零星声音 */
  randomSound(){
    const pool = [
      ()=>{try{SFX().knock(2,.34,.32);}catch(e){}},
      ()=>{try{SFX().staticBurst(.18,.16);}catch(e){}},
      ()=>{try{SFX().whisper(1.4,.14);}catch(e){}},
      ()=>{try{SFX().step(.2);}catch(e){}},
      ()=>{try{SFX().ding(true);}catch(e){}},
      ()=>FX.voice(rand(['别回头','你在看什么','门没关','她就在你身后','你听，有人在走']),{rate:.7,pitch:.45}),
    ];
    rand(pool)();
  }
};

/* ---------- 限时强交互恐怖 ---------- */
const HARD = {
  setIntensity(n){ intensity = Math.max(0, Math.min(5, n|0)); },
  getIntensity(){ return intensity; },
  isBusy(){ return !restored || busy; },

  /* 屏幕不受控滑动：强制滚动若干秒后自动交还控制权 */
  hijackScroll(dur){
    if(!canRun()) return false; busy=true; restored=false;
    dur = dur || 3200;
    const dir = Math.random()<.7 ? 1 : -1;
    const stopAt = Date.now()+dur;
    document.body.classList.add('hijacked');
    const iv = setInterval(()=>{
      if(Date.now()>=stopAt){ clearInterval(iv); document.body.classList.remove('hijacked'); restored=true; busy=false; return; }
      window.scrollBy(0, dir*(14+Math.random()*26));
    }, 40);
    toastSoft('页面似乎自己在滚动…');
    return true;
  },

  /* 禁止返回：history 向前塞占位，限时内把返回键弹回，之后自行清理 */
  lockBack(dur){
    if(!canRun()) return false; busy=true; restored=false;
    dur = dur || 4200;
    const marker = 'caiju_lock_'+Date.now();
    // 塞入一个占位历史，玩家按返回会落到占位上而非离开
    history.pushState({caijuLock:marker}, '', location.href);
    const onPop = () => {
      if(Date.now() < stopAt){
        history.pushState({caijuLock:marker}, '', location.href);
        toastSoft('返回失败，请继续浏览');
        FX.flash(2,60);
      }
    };
    const stopAt = Date.now()+dur;
    window.addEventListener('popstate', onPop);
    later(()=>{
      window.removeEventListener('popstate', onPop);
      restored=true; busy=false;
      // 清掉占位历史，避免堆叠
      try{ if(history.state && history.state.caijuLock) history.back(); }catch(e){}
    }, dur);
    toastSoft('暂时无法返回上一页');
    return true;
  },

  /* 强制刷新：视觉模拟一次"页面重新载入"，不真的 reload（保住存档与线索） */
  forceReload(dur){
    if(!canRun()) return false; busy=true; restored=false;
    dur = dur || 2600;
    const mask = document.createElement('div');
    mask.className = 'reload-mask';
    mask.innerHTML = '<div class="rm-inner"><div class="rm-spin"></div><p>页面正在重新载入…</p><small id="rmPct">0%</small></div>';
    document.body.appendChild(mask);
    FX.snow(700);
    let pct = 0;
    const iv = setInterval(()=>{
      pct += 6 + Math.random()*16; if(pct>100) pct=100;
      const el = mask.querySelector('#rmPct'); if(el) el.textContent = Math.floor(pct)+'%';
      if(pct>=100){ clearInterval(iv); }
    }, 130);
    later(()=>{
      clearInterval(iv);
      mask.style.transition='opacity .4s'; mask.style.opacity='0';
      later(()=>mask.remove(),450);
      restored=true; busy=false;
    }, dur);
    return true;
  },

  /* 强制引导点击：遮罩只留一个按钮，但限时后自动放行（可跳过） */
  guideClick(dur, title, desc, btnText){
    if(!canRun()) return false; busy=true; restored=false;
    dur = dur || 4200;
    const m = $('#forceMask'); if(!m) return false;
    $('#fmTitle').textContent = title || '请完成确认';
    $('#fmDesc').textContent = desc || '点击下方按钮继续';
    $('#fmBtn').textContent = btnText || '继续';
    const btn = $('#fmBtn'), cnt = $('#fmCount');
    m.classList.add('on');
    let left = Math.ceil(dur/1000);
    cnt.textContent = `${left} 秒后可跳过`;
    const iv = setInterval(()=>{ left--; if(left>=0) cnt.textContent = `${left} 秒后可跳过`; }, 1000);
    const close = ()=>{
      clearInterval(iv); m.classList.remove('on');
      btn.onclick = null; restored=true; busy=false;
    };
    btn.onclick = close;
    later(close, dur);   // 限时自动恢复，玩家永远不会被永久卡住
    try{ SFX() && SFX().knock(1,.2,.3); }catch(e){}
    return true;
  },

  /* 调度器：由主逻辑按线索数定期调用；强度越高越频繁，但始终限时 */
  maybe(disturb){
    if(!canRun()) return;
    if(intensity<=0) return;
    // 概率随强度上升；有 busy 锁保证不会叠加
    if(Math.random() > (0.05 + intensity*0.045)) return;
    const acts = [
      ()=>HARD.hijackScroll(2400+intensity*300),
      ()=>HARD.forceReload(1800+intensity*200),
      ()=>HARD.lockBack(3000+intensity*300),
      ()=>HARD.guideClick(3200, '请确认您仍在浏览', '为节省资源，点击按钮继续保持页面开启', '我还在'),
    ];
    // 低强度只用轻量的滑动/刷新；高强度才加禁止返回和强制点击
    const pool = intensity>=4 ? acts : intensity>=2 ? acts.slice(0,3) : acts.slice(0,2);
    rand(pool)();
  }
};

/* 轻量提示，不遮挡操作 */
function toastSoft(msg){
  let t = $('#softToast');
  if(!t){ t=document.createElement('div'); t.id='softToast'; document.body.appendChild(t); }
  t.textContent = msg; t.classList.add('on');
  clearTimeout(t._t); t._t = setTimeout(()=>t.classList.remove('on'), 2000);
}

window.FX = FX;
window.HARD = HARD;
})();
