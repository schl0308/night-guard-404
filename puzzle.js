/* 才聚招聘 · 碎片化解谜链
   六环节：红雨衣 → 更衣镜突脸 → 私聊解锁群聊 → 值班日志 → 监控23:47 → 遗照兑付 → 真相页
   依赖全局：window.SFX / window.FX / window.PZ（本文件），以及 app.js 提供的 window.APP_API */
(() => {
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const api = () => window.APP_API || {};
const P = n => `generated-images/${n}.png`;
const SFX = () => window.SFX;
const FX = () => window.FX;

/* 安全期：解谜链的前两个环节也要过安全期才完全显现，但点击行为允许（属于玩家主动探索） */
function safeOver(){ return api().safeOver ? api().safeOver() : true; }

/* ---------- 环节1：红雨衣照片（藏在评价区） ---------- */
function decorateDetail(){
  const reviews = $('#reviews');
  if(!reviews) return;
  // 给"匿名用户"那条评价配一张可点的红雨衣照片
  const target = [...reviews.querySelectorAll('.review')].find(r => /投过一次|记不清/.test(r.textContent));
  if(target && !target.querySelector('.rev-photo')){
    const box = document.createElement('div');
    box.className = 'rev-photo';
    box.innerHTML = `<img src="${P('campus-night')}" alt="值班室照片"><small>值班室 · 照片（点击查看）</small>`;
    box.onclick = () => openRaincoat();
    target.querySelector('div:last-child').appendChild(box);
  }
  // 更衣镜变成可点物件
  const mirror = [...document.querySelectorAll('.facil > div')].find(d => /更衣镜/.test(d.textContent));
  if(mirror){
    mirror.classList.add('clickable');
    const got = (api().hasClue && api().hasClue('raincoat'));
    if(!got){ mirror.classList.add('locked'); mirror.insertAdjacentHTML('beforeend','<span class="lock-tip">（当前不可用）</span>'); }
    mirror.onclick = () => {
      if(api().hasClue && api().hasClue('raincoat')) mirrorScare();
      else { if(SFX())SFX().ding(); if(api().toast)api().toast('镜子当前不可用'); }
    };
  }
  // 监控屏点击 → 进入值班室（拿到时间线索后才有意义）
  const monitorItem = [...document.querySelectorAll('.facil > div')].find(d => /监控屏/.test(d.textContent));
  if(monitorItem){
    monitorItem.classList.add('clickable');
    monitorItem.onclick = () => { if(location.hash!=='#/duty') location.hash='#/duty'; };
  }
}

/* 红雨衣照片弹窗：第一次普通，第三次（且安全期后） beneath 多出一双鞋 */
function openRaincoat(){
  const got = api().hasClue && api().hasClue('raincoat');
  let seen = (api().getState && api().getState().photoSeen) || 0;
  seen++;
  if(api().setState) api().setState({ photoSeen: seen });
  const eerie = safeOver() && seen >= 3;
  const img = eerie ? P('suwan') : P('duty-room');
  const cap = eerie
    ? '<span style="color:#c0392b">（照片角落，雨衣下方似乎有一双没有离地的鞋）</span>'
    : '值班室挂钩上挂着一件红色雨衣，一直没人收。';
  const m = api().modal(`
    <span class="m-x">×</span>
    <div class="m-h">值班室 · 照片</div>
    <div class="m-b">
      <img src="${img}" style="width:100%;height:260px;object-fit:cover;border-radius:4px">
      <p style="font-size:13px;color:#666;line-height:1.7;margin-top:12px">${cap}</p>
      ${eerie ? '<p style="font-size:12px;color:#c0392b;margin-top:8px">上一位同事走的时候，没带走这件雨衣。</p>' : ''}
      <div class="m-btns">${!eerie?'<a class="btn line" id="rpAgain">再看一眼</a>':'<a class="btn" id="rpGot">记下了</a>'}</div>
    </div>`);
  if(eerie){
    if(FX()){ FX().bleed(1500); FX().voice('他走的时候，没带走这件雨衣。',{rate:.7,pitch:.45}); }
    if(api().addClue) api().addClue('raincoat');
    const g = $('#rpGot'); if(g) g.onclick = () => api().closeModal();
  } else {
    const a = $('#rpAgain');
    if(a) a.onclick = () => { api().closeModal(); setTimeout(openRaincoat, 260); };
  }
}

/* ---------- 环节2：更衣镜突脸（第一次强跳吓） ---------- */
function mirrorScare(){
  const gotBadge = api().hasClue && api().hasClue('badge04');
  if(gotBadge){ // 已看过，只做一次轻提示
    if(api().toast) api().toast('镜子里只剩下你自己了');
    if(FX()) FX().snow(600);
    return;
  }
  api().closeModal && api().closeModal();
  if(SFX()){ SFX().init(); SFX().droneOn(.5); }
  // 镜面渐暗 → 突脸：苏婉凑近问"你见过陈国栋吗"，胸牌 04 一闪
  setTimeout(()=>{
    if(FX()) FX().snow(400);
    setTimeout(()=>{
      if(FX()) FX().jump('suwan-jump','你见过陈国栋吗？', 1500);
      // 突脸后弹一个小对话框，给工号 04 线索
      setTimeout(()=>{
        const m = api().modal(`
          <span class="m-x">×</span>
          <div class="m-h">值班室 · 更衣镜</div>
          <div class="m-b">
            <img src="${P('suwan')}" style="width:100%;height:230px;object-fit:cover;border-radius:4px;filter:brightness(.75)">
            <p style="font-size:13px;color:#555;line-height:1.8;margin-top:12px">镜子里的人很快恢复了正常。你只记得她胸前有一枚工牌，上面写着 <b style="color:#c0392b;font-size:16px">04</b>。</p>
            <p style="font-size:12px;color:#aaa;margin-top:6px">她问的是……一个名字？</p>
            <div class="m-btns"><a class="btn" id="mGot">离开值班室</a></div>
          </div>`);
        if(api().addClue) api().addClue('badge04');
        const g = $('#mGot'); if(g) g.onclick = ()=>{ api().closeModal(); };
      }, 1500);
    }, 420);
  }, 260);
}

/* ---------- 环节3：苏婉私聊解锁群聊（被踢后触发） ---------- */
function startDM(){
  const st = api().getState ? api().getState() : {};
  if(!st.groupKicked || st.dmDone) return;
  if(SFX()){ SFX().init(); }
  if(api().openChat) api().openChat();
  if(api().setChatIdentity) api().setChatIdentity('suwan','苏婉',true);
  if(api().herSay) api().herSay([
    '你好。你也是来应聘夜班岗的吗？',
    '我在这栋楼里住了很久。你见过陈国栋吗？',
  ]);
  if(api().renderQuick) api().renderQuick();
}

/* 私聊问答（由 app.js 的 userSay 在 dmChat 模式下转交） */
function dmReply(text){
  const st = api().getState ? api().getState() : {};
  if(/陈国栋|见过|丈夫|找/.test(text)){
    return ['他上岗那天夜里就没回来。他们说调岗了，我不信。', '我穿着这件雨衣应聘进来，想自己找。'];
  }
  if(/04|工牌|工号/.test(text)){
    if(!st.dmDone){
      // 小解谜：让她给出对讲机频道线索，指向 04
      if(api().addClue) api().addClue('chen');
      if(api().setState) api().setState({ dmDone:true, groupLocked:false });
      return [
        '对讲机只有一个频道，恒定在 04。你物资里那台对讲机，调到 04 就能听见我。',
        '群我已经帮你解锁了。你再进去看看……但小心那几个名字后面带括号的人。',
      ];
    }
    return ['04，一直是 04。'];
  }
  if(/雨衣|衣服|红/.test(text)){
    return ['这是我走那天穿的。他们没帮我收，你也看到了。', '这件雨衣会一直挂在那里，交给下一个来的人。'];
  }
  if(/群|进去|锁/.test(text)){
    if(!st.dmDone) return ['先告诉我，你的对讲机是几号频道？答对了，群就开了。'];
    return ['你进去吧。我在里面等你。'];
  }
  return [
    '你也觉得这里不对劲，对吗。',
    '告诉我，你的对讲机是几号频道？','（提示：看看岗位「配备物资」里写着的数字）',
  ];
}

/* ---------- 环节4+5：值班室（值班日志 / 监控 23:47 / 遗照） ---------- */
function dutyRoom(){
  const st = api().getState ? api().getState() : {};
  const hasTime = st.clues && st.clues.includes('time2347');
  const hasYear = st.clues && st.clues.includes('year');
  const all = api().allClues && api().allClues();
  const app = $('#app');
  app.innerHTML = `<div class="main-wrap"><div class="crumb"><a href="#/">才聚招聘</a><span>›</span>长夜园区<span>›</span>值班室</div>
  <div class="duty">
    <h2>值班室</h2>
    <div class="duty-sub">长夜园区 · 13 号岗　·　交接物品都在这里</div>
    <div class="clue-badges">
      ${['raincoat','badge04','chen','year','time2347'].map(k=>`<span class="${(st.clues||[]).includes(k)?'got':''}">${({raincoat:'红雨衣',badge04:'工号 04',chen:'陈国栋',year:'年份',time2347:'23:47'})[k]}${(st.clues||[]).includes(k)?' ✓':''}</span>`).join('')}
    </div>
    <div class="duty-grid">
      <div class="duty-box">
        <h3>值班日志</h3>
        <div class="logbook" id="logbook"></div>
        <div class="log-nav"><button id="logPrev">上一页</button><span id="logPage">第 1 / 3 页</span><button id="logNext">下一页</button></div>
      </div>
      <div class="duty-box">
        <h3>监控回放</h3>
        <div class="monitor"><img id="camImg" src="${P('duty-room')}" alt=""><span class="cam-osd" id="camOsd">CH-02　REC</span></div>
        <div class="cam-times">
          ${['21:15','22:40','23:47','01:30'].map(t=>`<span class="${t==='23:47'&&hasTime?'hot':''}" data-t="${t}">${t}</span>`).join('')}
        </div>
        <p id="camNote" style="font-size:12px;color:#999;margin-top:10px">选择时间点查看回放。</p>
      </div>
    </div>
    <div class="duty-box" style="margin-top:16px">
      <h3>值班室照片</h3>
      <img src="${P('memorial')}" style="width:100%;max-height:220px;object-fit:cover;border-radius:4px" alt="">
      <p id="memorialNote" style="font-size:13px;color:#666;line-height:1.8;margin-top:10px">相框里并排放着两张旧照片。照片下沿写着日期，但看不太清。</p>
      ${hasYear?'<p style="font-size:13px;color:#8b0000;margin-top:6px">苏婉 1985—2004　·　陈国栋 1983—2004</p>':''}
    </div>
    <button class="final-btn ${all?'on':''}" id="finalBtn">确认值守（签下你的名字）</button>
    <p style="text-align:center;margin-top:16px"><a href="#/" style="color:#9aa7a2;font-size:12px">返回招聘首页</a></p>
  </div></div>`;

  renderLog(0, hasYear);
  let page=0;
  $('#logPrev').onclick=()=>{ if(page>0){page--;renderLog(page,hasYear);$('#logPage').textContent=`第 ${page+1} / 3 页`;} };
  $('#logNext').onclick=()=>{ if(page<2){page++;renderLog(page,hasYear);$('#logPage').textContent=`第 ${page+1} / 3 页`;} };
  $$('.cam-times span').forEach(s=>s.onclick=()=>viewCam(s.dataset.t,hasTime));
  $('#finalBtn').onclick=()=>{ if(api().allClues && api().allClues()) finalGuard(); };
  if(api().setState) api().setState({ dutyVisited:true });
}
function renderLog(page, hasYear){
  const el = $('#logbook'); if(!el) return;
  const pages = [
    [['11-02','22:00 到岗，园区正常。','23:10 巡查一圈，无异常。'],
     ['11-03','22:00 到岗。','对讲机里偶尔有杂音，可能信号不好。']],
    [['11-05','宿舍门口的鞋没动过。','主管说上一位的东西先别收。'],
     ['11-06','排班表上有我的名字，日期却写在入职之前。','也许是我记错了。']],
    [['11-08','昨晚镜子里像是有个人。','她问我是不是见过一个姓陈的人。'],
     ['——','他今天没回来。','我明天再找。','今天有个新来的，长得有点像。',
      `名字被人涂掉，隐约是一个「<span class="lg-scratch ${hasYear?'revealed':''}">陈</span>」字。`]],
  ];
  el.innerHTML = pages[page].map(([d,...lines])=>`<div class="lg-line">${d!=='——'?`<span class="lg-date">${d}</span>`:''}${lines.join('<br>')}</div>`).join('');
  if(page===2){
    if(FX()){ FX().bleed(1200); if(api().getState&&api().getState().clues.includes('badge04')) FX().voice('他今天没回来。我明天再找。',{rate:.7,pitch:.45}); }
    // 对照遗照线索：翻到最后一页且见过工号04后，获得年份线索
    if(!hasYear && api().hasClue && api().hasClue('badge04') && api().addClue){
      setTimeout(()=>{ if(api().toast)api().toast('姓名被涂改，去值班室照片里对照日期'); }, 900);
    }
  }
}
function viewCam(t, hasTime){
  const img=$('#camImg'), osd=$('#camOsd'), note=$('#camNote');
  if(t==='23:47'){
    img.src=P('cam-2347'); osd.textContent='CH-02　2023-10-20 23:47:12';
    if(note) note.innerHTML='回放画面里，单元门口站着一个穿长衣的人，一直没动。';
    if(hasTime){ if(FX()) FX().jump('suwan-jump','我在等他回来',1100); }
    else {
      // 拿到 23:47 线索：需要点开放大确认
      img.style.cursor='pointer';
      img.onclick=()=>{
        if(FX()){ FX().snow(700); FX().jump('suwan-jump','我在等他回来',1200); }
        if(api().addClue) api().addClue('time2347');
        // 年份线索：照片里能读出日期，和日志的"陈"字对照
        if(api().addClue) api().addClue('year');
        img.onclick=null;img.style.cursor='';
      };
      if(note) note.innerHTML='画面里似乎有个人。<b style="color:#13b16d;cursor:pointer">点击放大查看 →</b>';
    }
  } else {
    img.src=P('duty-room'); osd.textContent=`CH-02　2023-10-20 ${t}:00`;
    if(note) note.textContent='画面正常，没有异常。';
    img.onclick=null;img.style.cursor='';
  }
  $$('.cam-times span').forEach(s=>s.classList.toggle('on',s.dataset.t===t));
}

/* ---------- 环节6：终局交互 → 真相页 ---------- */
function finalGuard(){
  if(FX()){
    FX().bleed(2200);
    FX().snow(900);
    setTimeout(()=>FX().jump('suwan-jump','你见过陈国栋吗？',1600), 700);
  }
  if(SFX()){ SFX().droneOn(.6); SFX().heartbeat(120); }
  setTimeout(()=>{ if(api().showTruth) api().showTruth(); }, 2200);
}

window.PZ = { decorateDetail, openRaincoat, mirrorScare, startDM, dmReply, dutyRoom, finalGuard };
})();
