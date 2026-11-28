/* 才聚招聘 · 夜班保安 · 主逻辑（五阶段渐进恐怖） */
(() => {
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const app = $('#app'), body = document.body;
const KEY = 'caiju_night_v1';
const pad = n => String(n).padStart(2, '0');
const nowStr = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const rnd = a => a[Math.floor(Math.random() * a.length)];
const wait = ms => new Promise(r => setTimeout(r, ms));

/* ---------- 状态 ---------- */
const fresh = () => ({ lv: 0, acts: 0, name: '', from: '', applied: false, chat: 0, lvAt: Date.now(), actsAt: 0, start: Date.now(), ended: false, dialogs: 0, clues: [], otherViews: 0, agentNudged: false, tip: false, forced: false, white: false, seenPack: false });
let S;
try { S = Object.assign(fresh(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { S = fresh(); }
const urlFrom = (new URLSearchParams(location.search).get('from') || '').replace(/[<>'"&]/g, '').trim().slice(0, 10);
if (urlFrom && urlFrom !== S.from) { S = fresh(); S.from = urlFrom; }
if (location.hash === '#reset') { S = fresh(); S.from = urlFrom; location.hash = '#/'; }
if (S.lv === 4) S.lv = 3;
if (S.lv === 5) { S.lv = 0; S.ended = true; }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } };
const sinceLv = () => (Date.now() - S.lvAt) / 1000;
const visitName = () => S.name || '新保安';

/* ---------- 城市识别 + 真实区名/园区名 ---------- */
const CITY_MAP = { beijing:'北京', shanghai:'上海', guangzhou:'广州', shenzhen:'深圳', hangzhou:'杭州', chengdu:'成都', wuhan:'武汉', nanjing:'南京', chongqing:'重庆', xian:'西安', "xi'an":'西安', suzhou:'苏州', tianjin:'天津', changsha:'长沙', zhengzhou:'郑州', qingdao:'青岛', ningbo:'宁波', hefei:'合肥', fuzhou:'福州', xiamen:'厦门', kunming:'昆明', harbin:'哈尔滨', shenyang:'沈阳', dalian:'大连', jinan:'济南', wuxi:'无锡', foshan:'佛山', dongguan:'东莞', nanning:'南宁', guiyang:'贵阳', taiyuan:'太原', nanchang:'南昌', shijiazhuang:'石家庄', changchun:'长春', lanzhou:'兰州', haikou:'海口', wenzhou:'温州', jiaxing:'嘉兴', shaoxing:'绍兴', hongkong:'香港', 'hong kong':'香港', macau:'澳门', macao:'澳门', taipei:'台北' };
const CITY_DATA = {
  北京:{d:['朝阳','海淀','丰台','通州','昌平','大兴'],c:['望京花园','华清嘉园','芳古园一区','云景里','龙泽苑','天通苑','石榴园北里']},
  上海:{d:['静安','徐汇','浦东','长宁','杨浦','闵行'],c:['田林新村','康健新村','张江汤臣','五角场佳园','莘庄名都','古美华庭']},
  广州:{d:['越秀','天河','海珠','番禺','白云','荔湾'],c:['淘金家园','骏景花园','客村丽影','祈福新邨','嘉禾望岗','珠江帝景']},
  深圳:{d:['罗湖','南山','福田','宝安','龙华','龙岗'],c:['翠竹苑','科技园花园','梅林一村','西乡碧海湾','红山华府','桃源居']},
  杭州:{d:['拱墅','西湖','滨江','上城','余杭','萧山'],c:['翠苑新村','桂花城','滨盛花园','未来科技城','万家花城','采荷小区']},
  成都:{d:['青羊','锦江','武侯','高新','成华','金牛'],c:['玉林小区','桐梓林花园','天府软件园','建设路嘉园','光华大道名苑','攀成钢华府']},
  武汉:{d:['江岸','武昌','洪山','江汉','汉阳','光谷'],c:['百步亭花园','徐东大街嘉园','光谷广场新苑','西北湖名邸','钟家村社区','南湖花园']},
  南京:{d:['鼓楼','秦淮','玄武','建邺','江宁','雨花'],c:['龙江小区','河西奥体新城','百家湖花园','新街口嘉园','仙林湖名苑','月牙湖畔']},
  重庆:{d:['渝中','江北','南岸','渝北','沙坪坝','九龙坡'],c:['观音桥花园','南坪万达旁','照母山名苑','三峡广场嘉园','杨家坪新村','大坪时代天街']},
  西安:{d:['碑林','雁塔','高新','未央','莲湖','曲江'],c:['小寨嘉园','科技路花园','曲江池畔','凤城五路新苑','大唐西市旁','高新万达']},
  苏州:{d:['姑苏','园区','高新','吴中','相城','吴江'],c:['湖东邻里花园','狮山御园','木渎新城','独墅湖高教区','平江新城','金鸡湖畔']},
};
const DEF_CITY = { d:['老城区','高新区','文教区','城南','城北','滨河区'], c:['锦绣花园东区','华清嘉园','芳古园一区','云景里','龙泽苑','翠微东里'] };
let CITY = sessionStorage.getItem('caiju_city') || '同城';
const cityLabel = () => CITY === '同城' ? '同城' : CITY;
const cityInfo = () => CITY_DATA[CITY] || DEF_CITY;
const oldDist = () => cityInfo().d[0];
const cityAddr = () => CITY === '同城' ? `${oldDist()}长夜园区` : `${CITY}市${oldDist()}长夜园区`;
async function detectCity() {
  if (sessionStorage.getItem('caiju_city')) return;
  const pick = raw => {
    if (!raw || typeof raw !== 'string') return '';
    const s = raw.trim().replace(/市$/,'');
    if (/[\u4e00-\u9fa5]{2,}/.test(s)) return s;
    const low = s.toLowerCase().replace(/\s+city$/,'').replace(/\s+shi$/,'');
    return CITY_MAP[low] || CITY_MAP[low.replace(/[^a-z]/g,'')] || '';
  };
  for (const url of ['https://api.ip.sb/geoip','https://ipwho.is/']) {
    try {
      const ctrl = new AbortController(); const tm = setTimeout(() => ctrl.abort(), 3000);
      const r = await fetch(url, { signal: ctrl.signal }); clearTimeout(tm);
      const d = await r.json(); const c = pick(d.city) || pick(d.region);
      if (c) { CITY = c; sessionStorage.setItem('caiju_city', c); if (S.lv < 4) { route(); applyLv(false); } return; }
    } catch (e) { }
  }
}

/* ---------- 岗位数据 ---------- */
function getJobs() {
  const { d, c } = cityInfo();
  return [
    { id:'n1', img:'campus-night', title:`${c[0]}园区 白班保安 包住`, area:`${d[1]}-${c[0].slice(0,4)}`, size:85, dir:'白班', floor:'园区岗', salary:'4-5K', num:4200, tags:['包住','有社保','环境好'], badge:'新发布' },
    { id:'n2', img:'duty-room', title:`${c[1]} 监控室值守 坐岗`, area:`${d[2]}-${c[1].slice(0,4)}`, size:56, dir:'坐岗', floor:'室内岗', salary:'3.5-4K', num:3800, tags:['坐岗','空调','轻松'] },
    { id:'n13', img:'campus-night', title:'长夜园区 夜班保安 原保安急走 装备全留', area:`${d[0]}-长夜园区`, size:62, dir:'夜班', floor:'13号岗', salary:'4444', num:4444, tags:['直降急招','包住','无需经验'], badge:'急招 · 急招', special:true },
    { id:'n3', img:'duty-room', title:`${c[3]} 商场保安 押一付一`, area:`${d[2]}-商圈`, size:38, dir:'晚班', floor:'商场岗', salary:'3-4K', num:3100, tags:['商圈','可预支'] },
    { id:'n4', img:'campus-night', title:`${c[4]} 小区门岗 限本地`, area:`${d[3]}-${c[4].slice(0,4)}`, size:46, dir:'白班', floor:'门岗', salary:'3.2K', num:3200, tags:['小区','稳定'] },
    { id:'n5', img:'duty-room', title:`${c[5]} 写字楼保安 双休`, area:`${d[4]}-${c[5].slice(0,4)}`, size:50, dir:'白班', floor:'写字楼', salary:'4.5K', num:4500, tags:['双休','电梯岗'] },
  ];
}
const getJob = id => { const js = getJobs(); return js.find(j => j.id === id) || js[0]; };
function imgOf(j, i = 0) {
  if (S.lv >= 3) return ['monitor-ghost','hr-ghost','face-jump'][(i + j.size) % 3];
  if (j.id === 'n13' && S.lv >= 2) return 'monitor-ghost';
  return j.img;
}
const P = n => `generated-images/${n}.png`;
const titleOf = j => S.lv >= 3 ? '长夜园区 13号岗 · 她的岗位' : j.title;

function act(n = 1) { S.acts += n; save(); }

/* ---------- 路由 ---------- */
function route() {
  const h = location.hash;
  if (h.startsWith('#/job/')) detail(h.split('/')[2]);
  else if (h === '#/list' || (h.includes('search') )) list();
  else home();
  window.scrollTo(0, 0);
}

/* ---------- 首页 ---------- */
function home() {
  const { c } = cityInfo();
  const jobs = getJobs().filter(j => j.id !== 'n13');
  const cards = jobs.slice(0, 4).map(card).join('');
  app.innerHTML = `<div class="main-wrap">
    <div class="crumb"><a href="#/">才聚招聘</a><span>›</span>${cityLabel()}招聘</div>
    <div class="hero">
      <div class="slide"><img src="${P('campus-night')}" alt=""><div class="s-txt"><h2 id="slideH">${S.lv >= 2 ? '夜班保安 · 急招' : '好工作，就在家门口'}</h2><p>${S.lv >= 2 ? '长夜园区13号岗 · 包住 · 只需夜间值守' : '海量岗位，真实企业，放心投递'}</p><a class="btn" data-go="${S.lv >= 2 ? '#/job/n13' : '#/list'}">立即找工作</a></div></div>
      <div class="hero-side">
        <div class="hero-card"><h3>急招岗位</h3><div class="big">4444<small style="font-size:13px"> 元/月</small></div><p style="font-size:12px;color:#888">长夜园区 · 夜班保安 · 包住</p><a data-job="n13" style="color:#13b16d;font-size:12px">点击查看 &gt;</a></div>
        <div class="hero-card"><h3>${S.lv >= 2 ? '最新用工动态' : '热门职位榜'}</h3>
          ${S.lv >= 2 ? `<p style="font-size:13px;color:#c0392b">林小雨，女，24岁，于长夜园区附近失联</p>` : `<ul class="rank-list">${[['夜班保安','4444元'],['监控室值守','3800元'],['园区门岗','3200元'],['白班保安','4200元']].map(([n,p],i)=>`<li data-job="${i===0?'n13':'n1'}"><b>${i+1}</b>${n}<em>${p}</em></li>`).join('')}</ul>`}
        </div>
      </div>
    </div>
    <div class="filters"><div class="row"><span class="lab">职位</span><div class="opts"><span class="on">保安</span><span>保洁</span><span>物业</span><span>监控员</span></div></div><div class="row"><span class="lab">薪资</span><div class="opts"><span class="on">不限</span><span>3K以下</span><span>3-5K</span><span>5K以上</span></div></div></div>
    <div class="sec-h"><h3>为你推荐<small>${S.lv >= 2 ? '根据你的浏览习惯，她为你挑选了这些岗位' : `根据你的位置（${cityLabel()}），为你精选优质岗位`}</small></h3></div>
    <div class="list-grid">${cards}</div>
  </div>`;
  if (S.lv >= 1) { const hw = $('#hotwords'); if (hw && !hw.querySelector('.bad')) hw.insertAdjacentHTML('beforeend','<a class="bad" data-job="n13">长夜园区 4444元</a>'); }
  if (S.lv >= 2 && Math.random() < 1) {
    const peek = () => { const im = $('#app .card[data-job="n13"] .pic img'); if (im) { im.src = P('monitor-ghost'); setTimeout(() => { if (document.contains(im)) im.src = P('campus-night'); }, 200); } };
    setTimeout(peek, 5000);
  }
}

/* ---------- 列表页 ---------- */
function list(q) {
  const rows = getJobs();
  let shown = rows;
  if (S.lv >= 1) shown = [getJob('n13')].concat(rows.filter(r => r.id !== 'n13'));
  if (S.lv >= 2 && q) shown = [getJob('n13')];
  if (q) shown = shown.filter(j => j.title.includes(q) || j.area.includes(q));
  app.innerHTML = `<div class="main-wrap">
    <div class="crumb"><a href="#/">才聚招聘</a><span>›</span>${cityLabel()}招聘<span>›</span>保安</div>
    <div class="page-title">${cityLabel()}保安招聘 ${q ? `· 搜索"${q}"` : ''}　共 <b>${shown.length}</b> 个岗位</div>
    <div class="filters"><div class="row"><span class="lab">类型</span><div class="opts"><span class="on">全职</span><span>兼职</span><span>夜班</span><span>包住</span></div></div></div>
    <div class="list-grid">${shown.map(j => card(j)).join('') || '<p style="color:#999;padding:30px">没有找到相关岗位</p>'}</div>
  </div>`;
}
function card(j) {
  const watch = j.special ? `<span class="vr-ico" style="background:rgba(255,59,48,.92)">🔥 ${S.lv >= 2 ? '0 人在看' : S.lv >= 1 ? '1 人正在看' : '13人刚看过'}</span>` : '';
  return `<div class="card ${j.special && S.lv < 3 ? 'hot404' : ''}" data-job="${j.id}">
    <div class="pic"><img src="${P(imgOf(j, j.size))}" alt="">${j.badge ? `<span class="badge ${j.special?'hot':''}">${j.badge}</span>`:''}${watch}</div>
    <div class="info"><div class="t">${titleOf(j)}</div><div class="meta">${j.area} · ${j.size}㎡岗区 · ${j.floor}</div><div class="tags">${j.tags.map(t=>`<span>${t}</span>`).join('')}</div><div class="price">${j.salary}<small>${j.special?' / 月':''}</small></div><div class="agentline">招聘官 王主管 · ${j.special ? (S.lv>=1?'1年前':'今天') : (j.size%5+1)+'天前'}更新 · ${j.special?13:j.size+13}人投递</div></div>
  </div>`;
}

/* ---------- 详情页 ---------- */
let gal = [], gi = 0, galSeen = {}, galSteps = 0, stayT = null;
function detail(id) {
  const j = getJob(id), is13 = id === 'n13';
  if (!is13 && S.lv < 2) {
    S.otherViews = (S.otherViews || 0) + 1; save();
    if (S.otherViews >= 4) { toast('该岗位刚刚已招满，为您跳转至当前仅剩的长夜园区13号岗', 2600); location.replace('#/job/n13'); return; }
    if (S.otherViews >= 2 && !S.agentNudged) {
      S.agentNudged = true; save();
      setTimeout(() => { if (S.lv < 2 && !chatBusy) { openChat(); herSay(['亲，您刚才看的那几个岗位都刚招满了，现在只剩长夜园区13号岗今晚还能面试哦~ <br><a data-job="n13" style="color:#13b16d;font-weight:bold;text-decoration:underline">点击直接看13号岗 &gt;</a>']); } }, 2200);
    }
  }
  if (is13 && S.lv < 2) setLv(2);
  if (is13) gal = [['campus-night','园区 · 全景'], ['duty-room','值班室 · 夜间'], ['monitor-ghost','监控屏 · 4路画面'], ['guard-portrait','岗位 · 前任保安']];
  else { const others = ['campus-night','duty-room'].map(x=>x); gal = [[j.img,'园区'],[others[0],'值班室'],[others[1],'监控室']]; }
  gi = 0; galSeen = {}; galSteps = 0;
  const reviews = is13 ? [
    ['用户5519','⭐⭐','2026-10-28','怀疑是中介拿两套图拼的假岗位，上面那几张值班室照片我多点了几下，画面怎么自己变了？看着怪渗人的'],
    ['张','⭐⭐⭐⭐⭐','2026-10-12','岗位和说的一样，就是设备旧了点。王主管人很热情，工资是真的准时。'],
    ['用户8812','⭐⭐⭐⭐','2026-09-03','老园区，楼下买菜方便。隔音一般，晚上总能听到楼上有脚步声。'],
    ['李','⭐⭐⭐⭐⭐','2026-07-21','主管人很好，说工资不用急着算，先住下来就行。']] : [
    ['王','⭐⭐⭐⭐⭐','2026-11-02','岗位真实，结算及时，招聘官响应很快。'],
    ['用户2271','⭐⭐⭐⭐','2026-10-18','和描述基本一致，推荐。'],
    ['热心邻居','⭐⭐','昨天',`避雷提醒：别贪便宜看${oldDist()} <a data-job="n13" style="color:#13b16d;text-decoration:underline">长夜园区13号岗那4444块的夜班</a>！上个保安值了一周就失联了，到现在还挂着急招… <a data-job="n13" style="color:#fe5b4c;font-weight:bold">点击查看详情 &gt;</a>`]];
  const desc13 = [
    '【岗位亮点】主管急招，原保安临时离职，巡逻装备、对讲机、手电筒全部留下，可直接上岗。',
    '【工作环境】老园区，住户都是老住户，非常安静，基本不会有人打扰您。',
    '【上班时间】22:00 至次日 06:00，做一休一。',
    S.lv >= 2 ? '【主管说明】值班室柜子请勿打开（主管存放的私人物品）。晚上十二点以后，有人叫您的名字请不要应答。' : '【面试说明】随时可面试，提前联系招聘官即可。',
    S.lv >= 2 ? '<span class="blood">【温馨提示】请不要在值班室里开灯。她不喜欢光。</span>' : ''];
  app.innerHTML = `<div class="main-wrap"><div class="crumb"><a href="#/">才聚招聘</a> &gt; <a href="#/list">${cityLabel()}招聘</a> &gt; <a>${oldDist()}</a> &gt; 夜班保安</div>
  <div class="detail">
    <div>
      <div class="d-title"><h1>急招 · ${is13 && S.lv>=3 ? '长夜园区 13号岗 · 她的岗位' : j.title}</h1>
        <div class="d-sub"><span>岗位编号：CJ${is13?'20251125'+'0404':'2026'+j.size+'1108'}</span><span>${is13?(S.lv>=3?'更新于：'+nowStr():'更新于：1年前'):'更新于：今天'}</span><span id="viewers">${is13?(S.lv>=3?'已有 13 人上岗，0 人离岗':'已有 13 人投递'):'已有 '+(j.size+21)+' 人投递'}</span></div></div>
      <div class="gallery"><div class="g-big"><img id="gImg" src="${P(gal[0][0])}" alt=""><div class="g-cap" id="gCap">${gal[0][1]}</div><div class="g-arrow l" id="gL">‹</div><div class="g-arrow r" id="gR">›</div></div><div class="g-thumbs" id="gThumbs">${gal.map((g,i)=>`<img src="${P(g[0])}" data-i="${i}" class="${i?'':'on'}">`).join('')}</div></div>
      <div class="d-sec"><h3>岗位描述</h3><div class="d-desc">${is13?desc13.map(p=>p?`<p>${p}</p>`:'').join(''):`<p>【岗位亮点】${j.title}，${j.tags.join('、')}。</p><p>【工作地点】园区门口即公交站，步行10分钟内到地铁。</p><p>【福利】包住、有社保，生活便利。</p>`}</div></div>
      <div class="d-sec"><h3>配备物资</h3><div class="facil">${[['🔦','手电筒'],['📻','对讲机'],['🛏','宿舍床位'],['🚪','值班室柜子'],['🪞','更衣镜'],['📹','监控屏']].map(([i,t])=>`<div class="${is13&&S.lv>=2&&t==='值班室柜子'?'no':''}"><i>${i}</i>${t}${is13&&S.lv>=2&&t==='值班室柜子'?'<small>（勿开）</small>':''}</div>`).join('')}</div></div>
      <div class="d-sec"><h3>位置及周边</h3><div class="map" id="map"><svg viewBox="0 0 1200 280" preserveAspectRatio="none"><rect width="1200" height="280" fill="#e9eef1"/><path d="M0 140H1200M600 0V280M0 60L1200 230M300 0V280M900 0V280" stroke="#fff" stroke-width="14"/><path d="M0 140H1200M600 0V280" stroke="#ffd98a" stroke-width="8"/><rect x="640" y="160" width="120" height="70" fill="#d6ead8"/></svg>
        <span class="pin red" style="left:50%;top:48%">${is13?'长夜园区':j.area.split('-')[1]}</span><span class="pin m" style="left:25%;top:45%">地铁站 650m</span><span class="pin m" style="left:72%;top:30%">菜市场 200m</span><span class="pin m" style="left:76%;top:72%;${is13&&S.lv>=2?'background:#555':''}">${is13&&S.lv>=2?'殡仪馆 300m':'社区医院 500m'}</span><span class="pin m" style="left:15%;top:80%">小学 900m</span></div></div>
      <div class="d-sec"><h3>求职者评价（${is13?14:3}）</h3><div id="reviews">${reviews.map(r=>rev(...r)).join('')}</div>
        ${is13?'<a class="more-btn" id="moreRev">查看更多评价（10条 · 含失联保安留言）</a>':''}
        ${is13&&S.lv>=2?(S.lv>=3
          ?`<div class="missing cursed" id="missingBox"><img id="missingImg" src="${P('guard-portrait')}" alt=""><div><h4>寻人启事 <small style="font-size:13px">（最新）</small></h4><p>${visitName()}，于今日 ${nowStr()} 在${cityAddr()}13号岗附近失联，失联前正独自浏览"才聚招聘"网页。</p><p>原保安林小雨已找到新岗位，无需再寻找。</p><p style="color:#d93838">——TA最后一条消息是："门已经开了，我正在进入夜巡模式。"</p></div></div>`
          :`<div class="missing" id="missingBox"><img id="missingImg" src="${P('guard-portrait')}" alt=""><div><h4>寻人启事</h4><p>林小雨，女，24岁，身高162cm，长直发。2025年11月25日晚在${cityAddr()}附近失联，失联时身穿白色制服。</p><p>如有知情者，请联系 138****0404，必有重谢。</p><p style="color:#a00">——她最后一条消息是："新岗位很好，就是岗上好像不止我一个人。"</p></div></div>`):''}
      </div>
      <div class="d-sec"><h3>相似岗位推荐</h3><div class="grid">${getJobs().filter(x=>x.id!==id).slice(0,4).map(card).join('')}</div></div>
    </div>
    <div class="d-right">
      <div class="d-price"><span class="price" id="dPrice">${j.salary} <small>元/月</small></span><span class="pay">包住</span>${is13?'<span class="r">主管急招</span>':''}</div>
      <div class="d-info"><p><span>岗位性质</span>全职</p><p><span>岗位类别</span>夜班保安 · ${j.floor}</p><p><span>班次</span>${j.dir}</p><p><span>住宿</span>${is13?'提供单人宿舍':'可提供'}</p><p><span>到岗时间</span>随时到岗</p><p><span>面试时间</span>${is13&&S.lv>=2?'<b class="blood">仅限夜间</b>':'随时可面'}</p></div>
      <div class="agent ${is13?'bw':''}"><img id="agentImg" src="${P(S.lv>=3?'hr-ghost':'hr-avatar')}" alt=""><div><b>王主管</b><span class="lv">金牌招聘官</span><small>好评率 100% · 近30天面试 ${is13?(S.lv>=2?'13 人，0 人上岗':'13 次'):'41 次'}</small><small>才聚招聘 · ${cityLabel()}${oldDist()}站</small></div></div>
      <div class="d-btns"><a class="btn" data-act="chat">在线咨询</a><a class="btn line" data-act="apply">立即报名</a><a class="btn orange vr-btn ${is13&&S.lv>=3?'lv3-vr':is13&&S.lv>=2?'pulse':''}" data-act="vr" data-id="${id}">${is13&&S.lv>=3?'进入13号岗（她在等你）':is13?'夜巡实景体验':'VR看岗'}</a></div>
      <div class="d-phone">☏ 400-878-0444 转 ${is13?'13':'2'+j.size}</div>
    </div>
  </div></div>`;
  let galSteps2 = 0;
  const swapThumb = (idx,name)=>{const th=$(`#gThumbs img[data-i="${idx}"]`);if(th)th.src=P(name);};
  const variantOf = (idx, forceNext) => {
    const seen = galSeen[idx]||0; const ready = forceNext || seen>=2 || galSteps>=3;
    if (idx===0) { if (S.lv>=3||seen>=3||(forceNext&&$('#gImg').src.includes('monitor-ghost'))) return ['hr-ghost','园区 · 全景 · 原保安']; if (ready) return ['monitor-ghost','园区 · 全景']; }
    if (idx===1 && ready) return ['monitor-ghost', S.lv>=3?'值班室 · 她一直坐在这里':'值班室 · 夜间'];
    if (idx===2 && ready) return ['hr-ghost','监控屏 · 有人站着'];
    if (idx===3 && ready) return ['face-jump', S.lv>=3?'前任保安 · 门没锁':'前任保安 · 资料图'];
    return null;
  };
  const show = (i, forceNext) => {
    clearTimeout(stayT); gi=(i+gal.length)%gal.length; galSteps++;
    let src=gal[gi][0], cap=gal[gi][1];
    if (is13 && S.lv>=2) {
      galSeen[gi]=(galSeen[gi]||0)+1;
      const v=variantOf(gi,forceNext);
      if (v) { src=v[0];cap=v[1];swapThumb(gi,src); }
      else if (gi===2||gi===3) { const cur=gi; stayT=setTimeout(()=>{ if(gi!==cur||!$('#gImg'))return; const v2=variantOf(cur,true); if(v2){$('#gImg').src=P(v2[0]);$('#gCap').textContent=v2[1];swapThumb(cur,v2[0]);if(!show.once){show.once=1;SFX.staticBurst(0.2,0.1);clue('photo');}} },3000); }
    }
    $('#gImg').src=P(src); $('#gCap').textContent=cap;
    $$('#gThumbs img').forEach((t,k)=>t.classList.toggle('on',k===gi));
    if (is13 && /ghost|monitor|face/.test(src) && S.lv>=2 && !show.once) { show.once=1;SFX.staticBurst(0.25,0.12);clue('photo'); }
    act(0.5);
  };
  galSeen[0]=1;
  $('#gImg').style.cursor=is13?'pointer':'';
  if(is13) $('#gImg').onclick=()=>show(gi,true);
  $('#gL').onclick=()=>show(gi-1); $('#gR').onclick=()=>show(gi+1);
  $$('#gThumbs img').forEach(t=>t.onclick=()=>show(+t.dataset.i));
  const more=$('#moreRev');
  if(more) more.onclick=()=>{
    const t=S.lv>=3?today()+' '+nowStr():'2025-11-28';
    $('#reviews').insertAdjacentHTML('beforeend',[
      ['小雨','⭐⭐⭐⭐⭐','2025-11-24','签了！明天就上岗，终于有自己的岗位了 🏠'],
      ['用户0404','⭐','2025-11-26','楼上根本没有住人。'],
      ['用户0404','⭐','2025-11-26','值班室的柜子门，每天早上都是开着的。'],
      ['用户0404','⭐','2025-11-27','我晚上明明把监控屏盖住了。'],
      ['小雨','⭐⭐⭐⭐⭐','2025-11-27','我很好，不要来找我。'],
      ['小雨','⭐⭐⭐⭐⭐','2025-11-27','我很好，不要来找我。'],
      ['小雨','⭐⭐⭐⭐⭐','2025-11-27','我很好我很好我很好我很好我很好我很好我很好'],
      ['用户4041','⭐⭐','2025-11-27','刚去青槐新村社区网查了下，隔壁青槐新村4号楼404也是半夜空屋流水、监控里站着人，这两处不会是连着的吧？'],
      ['王主管','⭐⭐⭐⭐⭐',t,'岗位一直在，一直在等人。'],
      ['小雨','⭐⭐⭐⭐⭐',t,`${S.name?S.name+'，':''}你也来了呀。`],
      ...(S.from?[[S.from,'⭐⭐⭐⭐⭐','5分钟前','我上岗了，这里挺好的，你也进来吧。']]:[]),
    ].map(r=>rev(...r)).join(''));
    more.remove(); act(1); if(S.lv>=2){SFX.ding(true);clue('reviews');}
  };
  if(is13&&S.lv>=3) setTimeout(()=>$$('#map .pin.m').forEach(p=>{p.style.left='50%';p.style.top='48%';p.classList.add('red');p.textContent='她';}),3000);
}
function rev(n,star,d,t){return `<div class="review"><div class="av" style="background:${/小雨|0404/.test(n)?'#555':'#9fc4b2'}">${n[0]}</div><div><b>${n.length<3?n+'**':n}</b><span class="star">${star}</span><span class="date">${d}</span><p>${t}</p></div></div>`;}

/* ---------- 聊天 ---------- */
const chat=$('#chat'), chatBody=$('#chatBody');
let chatOpened=false, chatBusy=false;
function chatMsg(html,who='her'){
  const av=S.lv>=3?'hr-ghost':'hr-avatar';
  const el=document.createElement('div');el.className='msg '+(who==='me'?'me':who==='sys'?'sys':'');
  el.innerHTML=who==='her'?`<img class="av" src="${P(av)}"><div class="bub">${html}</div>`:`<div class="bub">${html}</div>`;
  chatBody.appendChild(el);chatBody.scrollTop=1e6;
}
async function herSay(lines){
  chatBusy=true;
  for(const l of lines){
    const ty=document.createElement('div');ty.className='msg typing';ty.innerHTML=`<img class="av" src="${P(S.lv>=3?'hr-ghost':'hr-avatar')}"><div class="bub">对方正在输入…</div>`;
    chatBody.appendChild(ty);chatBody.scrollTop=1e6;
    await wait(700+Math.min(l.length,30)*45+(S.lv>=3?900:0));
    ty.remove();chatMsg(l);SFX.ding(S.lv>=3);
    if(!chat.classList.contains('open')){setUnread(unread+1);notifyBar(l);}
  }
  chatBusy=false;
}
const isMob=()=>window.innerWidth<=900;
let unread=0;
function setUnread(n){unread=n;let dot=$('.sidebar [data-act="chat"] .sb-dot');if(!dot){const b=$('.sidebar [data-act="chat"]');if(b){dot=document.createElement('i');dot.className='sb-dot';b.appendChild(dot);}}if(dot){dot.textContent=unread>9?'9+':unread;dot.style.display=unread>0?'block':'none';}}
function notifyBar(text){
  const plain=text.replace(/<[^>]+>/g,'').slice(0,42);
  let bar=$('.chat-bar');if(bar)bar.remove();
  bar=document.createElement('div');bar.className='chat-bar';
  bar.innerHTML=`<img src="${P(S.lv>=3?'hr-ghost':'hr-avatar')}"><div class="cb-t"><b>王主管 <em>刚刚 · 点击回复</em></b><p>${plain}</p></div><span class="cb-x">×</span>`;
  bar.onclick=e=>{bar.remove();if(!e.target.classList.contains('cb-x'))openChat(true);};
  document.body.appendChild(bar);clearTimeout(bar._t);bar._t=setTimeout(()=>bar.remove(),7500);
}
function openChat(force){
  if(isMob()&&!force&&!chat.classList.contains('open')){
    refreshChatHead();
    if(!chatOpened){chatOpened=true;chatMsg(`${today()} ${nowStr()}`,'sys');const first=S.lv>=3?['你终于来了。','我等你很久了。']:['您好～我是才聚金牌招聘官王主管，很高兴为您服务 😊','看中哪个岗位可以直接问我哦～'];first.forEach(l=>chatMsg(l));SFX.ding(S.lv>=3);setUnread(unread+1);notifyBar(first[first.length-1]);}
    renderQuick();return;
  }
  chat.classList.add('open');setUnread(0);const bar=$('.chat-bar');if(bar)bar.remove();refreshChatHead();
  if(!chatOpened){chatOpened=true;chatMsg(`${today()} ${nowStr()}`,'sys');herSay(S.lv>=3?['你终于来了。','我等你很久了。']:['您好～我是才聚金牌招聘官王主管，很高兴为您服务 😊','看中哪个岗位可以直接问我哦～']);}
  renderQuick();
}
function refreshChatHead(){
  $('#chatAvatar').src=P(S.lv>=3?'hr-ghost':'hr-avatar');
  $('#chatStatus').textContent=S.lv>=3?'最后在线：1年前 · 正在输入…':'才聚金牌招聘官 · 在线';
}
const QA={
  '岗位还在吗？':[['在的亲～长夜园区那套今天刚降价，好多人在问呢 😊'],['一直都在。','它一直在等人。']],
  '为什么工资这么高？':[['主管急着招人～上一个保安突然离职了，装备都没带走，您直接上岗就行'],['因为上一个保安还没走。']],
  '宿舍几个人住？':[['单人间哦～不过之前那位保安养的猫，后来都不见了。'],['不用养了。','屋里已经有人陪你了。']],
  '什么时候能面试？':[['随时都可以，晚上也可以，我们一直都在的～'],['现在。','我已经在你楼下了。']],
};
const FREE=[['好的亲，我帮您问一下主管～'],['亲，您是一个人住吗？'],['一个人住好呀，安静，没人打扰。'],['您留个名字吧，晚上我过去找您。']];
const FREE3=()=>[[`您那边现在是 ${nowStr()}，这么晚了还在找工作呀`],['您房间的门关好了吗？'],['别回头。'],[`这是上一个保安，他很喜欢这里。<img src="${P('guard-portrait')}">`],[`他现在还在。<img src="${P('monitor-ghost')}">`],['我们马上就到了。'],['开门。']];
let freeI=0,free3I=0;
function renderQuick(){
  const qs=S.lv>=3?['你是谁？','我不干了','为什么工资这么高？','什么时候能面试？']:Object.keys(QA);
  $('#chatQuick').innerHTML=qs.map(q=>`<span>${q}</span>`).join('');
  $$('#chatQuick span').forEach(s=>s.onclick=()=>userSay(s.textContent));
}
function userSay(text){
  if(!text.trim()||chatBusy)return;
  chatMsg(text.replace(/</g,'&lt;'),'me');S.chat++;save();act();
  if(S.lv===2&&S.chat>=2)clue('chat');
  let r;
  if(text==='你是谁？')r=['我是王主管呀。','去年冬天，我也是在这里值的夜班。'];
  else if(text==='我不干了')r=['合同已经签好了。',`${S.name||'你'}，你走不掉的。`];
  else if(QA[text])r=QA[text][S.lv>=3?1:0];
  else if(S.lv>=3)r=FREE3()[free3I++%7];
  else r=FREE[freeI++%FREE.length];
  herSay(r);
}
$('#chatSend').onclick=()=>{userSay($('#chatInput').value);$('#chatInput').value='';};
$('#chatInput').onkeydown=e=>{if(e.key==='Enter')$('#chatSend').click();};
$('#chatX').onclick=()=>{if(!isMob()&&S.lv>=3&&Math.random()<.6){toast('她还没说完。');SFX.ding(true);return;}chat.classList.remove('open');};

/* ---------- 报名问卷（侵入式） ---------- */
function apply(){
  if(S.applied)return applyDone();
  const m=modal(`<span class="m-x">×</span><div class="m-h">报名登记 · 长夜园区 2室1厅岗</div><div class="m-b">
    <div class="f"><label>您的称呼</label><input id="aName" placeholder="如：张先生 / 李女士" maxlength="10"></div>
    <div class="f"><label>手机号码</label><input id="aPhone" placeholder="请输入11位手机号" maxlength="11"></div>
    <div class="f"><label>可到岗时间</label><select><option>今天 20:00-22:00</option><option>今天 22:00-24:00</option><option>今晚 00:00 以后</option></select></div>
    <div class="f"><label>入住人数</label><select><option>1人</option><option>2人</option><option>3人及以上</option></select></div>
    <div class="m-btns"><a class="btn" id="aGo">提交报名</a></div><p style="font-size:12px;color:#aaa;margin-top:8px">提交即代表同意《才聚用户协议》与《隐私政策》</p></div>`);
  m.querySelector('#aGo').onclick=()=>{
    const n=m.querySelector('#aName').value.trim();
    if(!n){toast('请填写您的称呼');return;}
    S.name=n.slice(0,10);save();act(2);applyQ(0);
  };
}
const AQ=[['您是否独居？',['是','否']],['您睡觉时，会关上卧室的门吗？',['会','不会']],['您家里有镜子吗？',['有','没有']],['此刻，您确定身后没有人吗？',['确定','……']]];
function applyQ(i){
  if(i>=AQ.length)return applyDone(true);
  const [q,opts]=AQ[i];
  const m=modal(`<div class="m-h">为了给您匹配更合适的班次，请完善信息（${i+1}/4）</div><div class="m-b"><p style="font-size:17px;margin:10px 0 16px">${q}</p><div class="opts">${opts.map(o=>`<span>${o}</span>`).join('')}</div></div>`);
  m.querySelectorAll('.opts span').forEach(s=>s.onclick=()=>{if(i===3)SFX.whisper(1.2,.25);applyQ(i+1);});
}
function applyDone(first){
  S.applied=true;save();
  modal(`<span class="m-x">×</span><div class="m-h" style="color:#13b16d">✔ 报名成功</div><div class="m-b">
    <p>${S.name}，您好！招聘官 <b>王主管</b> 将于 <b>今晚 00:00</b> 准时上门，带您去13号岗。</p>
    <p style="margin-top:8px">届时请 <b class="blood">不要锁门</b>。</p>
    <p style="margin-top:8px;color:#999;font-size:13px">（她认得路。）</p>
    <div class="m-btns"><a class="btn" onclick="document.getElementById('modalMask').classList.remove('open')">好的</a></div></div>`);
  if(first){SFX.ding(true);clue('apply');}
}

/* ---------- 通用 UI ---------- */
let toastT=null;
function toast(msg,dur){const t=$('#toast');t.textContent=msg;t.classList.add('show');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('show'),dur||2400);}
function modal(html){const mask=$('#modalMask'),m=$('#modal');m.innerHTML=html;mask.classList.add('open');return m;}
function closeModal(){$('#modalMask').classList.remove('open');}

/* ---------- 阶段控制 ---------- */
function setLv(n){if(n<=S.lv)return;S.lv=n;S.lvAt=Date.now();S.actsAt=S.acts;save();applyLv(true);}
function check(){
  const t=(Date.now()-S.start)/1000;
  if(S.lv===0&&(S.acts>=2||t>18))setLv(1);
  else if(S.lv===1&&!S.forced&&(S.acts>=5||sinceLv()>32))forceRecommend();
  else if(S.lv===2&&(S.chat>=4||sinceLv()>65||S.acts-S.actsAt>=10))setLv(3);
}
function forceRecommend(){
  S.forced=true;save();
  const m=modal(`<span class="m-x">×</span><img src="${P('campus-night')}" style="width:100%;height:220px;object-fit:cover"><div class="m-b">
    <p style="font-size:13px;color:#999">才聚智能匹配 · 根据您的浏览记录</p><h3 style="margin:6px 0">为您匹配到 1 个超值岗位</h3>
    <p>长夜园区 夜班保安 · ${cityLabel()}${oldDist()} · <b style="color:#fe5b4c;font-size:22px">4444</b> 元/月</p>
    <div class="m-btns"><a class="btn" data-job="n13" onclick="document.getElementById('modalMask').classList.remove('open')">立即查看</a></div></div>`);
  const x=m.querySelector('.m-x');let n=0;
  x.onmouseenter=()=>{if(n++<4){x.style.right=(20+Math.random()*300)+'px';x.style.top=(8+Math.random()*200)+'px';}};
}
let applied=-1;
function applyLv(changed){
  const c1=S.lv===2&&Array.isArray(S.clues)&&S.clues.length>=1;
  body.className='lv'+S.lv+(c1?' clue1':'');
  document.documentElement.dataset.lv=S.lv;
  document.documentElement.dataset.clue=c1?'1':'0';
  const lv=S.lv;
  const db=$('#debunk');if(db)db.classList.toggle('hide',lv>=1||S.ended);
  const ci=cityInfo();
  const msgs=[`用户 186****2271 刚刚报名了 ${ci.c[0]} 岗位`,'用户 135****8812 领取了 488元 新人礼包','用户 139****0404 刚刚签约了 长夜园区 13号岗',`用户 177****3390 刚刚报名了 ${ci.c[1]} 岗位`];
  if(lv>=2)msgs.push('用户 138****0404 刚刚签约了 长夜园区 13号岗','用户 138****0404 刚刚签约了 长夜园区 13号岗');
  if(lv>=3)msgs.splice(0,9,`用户 ${visitName()} 正在浏览 长夜园区 13号岗`,'用户 林小雨 已上岗 长夜园区 13号岗 · 1年','用户 王主管 已上岗 长夜园区 13号岗 · 1年',`用户 ${visitName()} 即将上岗 长夜园区 13号岗`);
  if(S.ended)msgs.unshift(`用户 ${visitName()} 已成功上岗 长夜园区 13号岗，给出了五星好评`);
  $('#tickerTrack').innerHTML=msgs.map(m=>`<span>${m}</span>`).join('');
  $('#ticker').classList.toggle('show',lv>=1||S.ended);
  $('#logoName').textContent=(lv>=3||c1)?'安息':'才聚';
  $('#logoSub').textContent=(lv>=3||c1)?'真岗位 · 永久住':'好工作 · 放心找';
  $('#icp').textContent=(lv>=3||c1)?'冥ICP备00000404号-13':'ICP备40413444号-13';
  $('#gongan').textContent=lv>=3?'阴公网安备 44444444444444号':'公网安备 11010502030404号';
  const qh=$('#qhLink');if(qh){qh.textContent=lv>=3?'青槐新村404（监控异常）':'青槐新村社区便民网';qh.classList.toggle('qh-alert',lv>=3);}
  $('#cityName').textContent=lv>=3?'你身后':cityLabel();
  $('#appbarTxt').innerHTML=lv>=2?'下载才聚APP，<b>她就能一直跟着你</b>':'下载才聚APP，找工作更方便，新用户注册领 <b>500元</b> 求职礼包';
  $('#searchInput').placeholder=lv>=3?'你逃不掉的':lv>=2?'请输入职位、公司或园区名（长夜园区）':'请输入职位、公司或园区名开始找工作的';
  document.title=lv>=3?'安息 - 你的新家':c1?'安息招聘 - 长夜园区 13号岗':S.ended?`【${cityLabel()}招聘】长夜园区 4444元/月 急招 - 才聚招聘`:`【${cityLabel()}急招夜班保安】4444元/月 包住 - 才聚招聘`;
  refreshChatHead();
  if(!changed||applied===lv){applied=lv;return;}
  applied=lv;
  if(lv===1&&!S.tip){
    S.tip=true;save();
    setTimeout(()=>{if(S.lv!==1)return;const d=document.createElement('div');d.className='float-tip';d.innerHTML=`<span class="x">×</span><img src="${P('campus-night')}"><div>🔥 捡漏提醒：<b>长夜园区 夜班保安 4444元/月</b><br><small style="color:#fe5b4c">主管急招 · 原保安刚走 · 点击抢看 &gt;</small></div>`;d.onclick=e=>{d.remove();if(!e.target.classList.contains('x'))location.hash='#/job/n13';};document.body.appendChild(d);SFX.ding();},3000);
  }
  if(lv===2){
    setTimeout(()=>{if(S.lv===2&&(!S.clues||S.clues.length===0)){const ln=$('#logoName');if(ln){ln.textContent='安息';setTimeout(()=>{if(S.lv===2&&(!S.clues||S.clues.length===0))ln.textContent='才聚';},700);}}},7000);
    setTimeout(()=>{if(S.lv===2&&!chat.classList.contains('open')){openChat();}},16000);
  }
  if(lv===3)enterLv3();
  if((lv===1||lv===2)&&(location.hash===''||location.hash==='#'||location.hash==='#/'))home();
}
function clue(k){if(!Array.isArray(S.clues))S.clues=[];if(!S.clues.includes(k)){S.clues.push(k);save();applyLv(false);}}

/* ---------- 第3阶段：全面异化 ---------- */
let idleT=null, vrCountdown=false;
function enterLv3(){
  SFX.init();SFX.staticBurst(0.5,0.25);SFX.droneOn(1);SFX.musicBox(true,0.07);
  try{history.pushState(null,'',location.href);history.pushState(null,'',location.href);}catch(e){}
  body.classList.add('flicker');setTimeout(()=>body.classList.remove('flicker'),600);
  if(!location.hash.startsWith('#/job/n13'))location.hash='#/job/n13';else detail('n13');
  refreshChatHead();
  setTimeout(()=>{openChat();if(!chatBusy)herSay([`${visitName()}，你还在看吗？`,'门已经为你打开了。']);renderQuick();},3000);
  setTimeout(()=>{if(S.lv===3&&!chatBusy){openChat();herSay(['我把13号岗的实时夜巡画面打开了，进来吧。<br><a class="btn" data-act="vr" data-id="n13" style="display:block;text-align:center;margin-top:8px;background:#8f0d0d">▶ 进入 13号岗 实时夜巡</a>']);}},14000);
}
window.addEventListener('popstate',()=>{if(S.lv>=3){try{history.pushState(null,'',location.href);}catch(e){}toast('您要去哪里？岗位在这里。');SFX.ding(true);}});
let resetting=false;
window.addEventListener('beforeunload',e=>{if(S.lv===3&&!resetting){e.preventDefault();e.returnValue='';}});
document.addEventListener('mousemove',()=>{$('#lurker').classList.remove('on');clearTimeout(idleT);if(S.lv===3)idleT=setTimeout(()=>{$('#lurker').classList.add('on');SFX.whisper(1.5,.12);},7000);});
const blurTitles=['(1) 您有一条新消息','别走','你还在吗？','我在你后面','回来'];
let titleSaved='';
document.addEventListener('visibilitychange',()=>{
  if(S.lv<2)return;
  if(document.hidden){titleSaved=document.title;document.title=S.lv>=3?rnd(blurTitles.slice(1)):blurTitles[0];}
  else{titleSaved=document.title;document.title=titleSaved||document.title;if(S.lv>=3){toast('你回来了。');SFX.ding(true);}}
});
async function sysDialog(){
  if($('#modalMask').classList.contains('open')||S.dialogs>=4)return;
  S.dialogs++;save();
  let bat=null;try{if(navigator.getBattery)bat=await navigator.getBattery();}catch(e){}
  const list=[
    ['检测到您的房间内有 <b>2</b> 人，是否为您推荐双人岗位？',['是','是']],
    ['您的屏幕太亮了。<br>她看得见你。是否调暗？',['调暗','不']],
    ['请不要关闭页面。<br>上一个关闭页面的用户，后来再也没有登录过。',['我知道了']],
    [bat?`您的设备电量剩余 <b>${Math.round(bat.level*100)}%</b>。<br>${bat.charging?'充电线请不要拔。灯灭了，她就来了。':'撑不到天亮了。'}`:`现在是 <b>${nowStr()}</b>。<br>您家的灯，还亮着吗？`,['……']],
  ];
  const [msg,btns]=list[(S.dialogs-1)%list.length];
  const m=modal(`<div class="m-h">才聚提示</div><div class="m-b"><p style="font-size:16px;line-height:1.9">${msg}</p><div class="m-btns">${btns.map(b=>`<a class="btn">${b}</a>`).join('')}</div></div>`);
  SFX.ding(true);
  m.querySelectorAll('.btn').forEach(b=>b.onclick=()=>{if(b.textContent==='调暗'){document.documentElement.style.filter='saturate(.4) brightness(.72) contrast(1.1) sepia(.15)';}closeModal();act();});
}
const WORDS=['她在看你','别回头','欢迎回家','13号岗','你也来了','门没锁','在你后面','不要开灯'];
function corrupt(){
  const els=$$('#app h5, #app .meta, #app p, #app li, #app h4, #app .d-desc p').filter(e=>{const r=e.getBoundingClientRect();return r.top>0&&r.bottom<innerHeight&&e.textContent.length<120;});
  if(!els.length)return;
  const el=rnd(els),old=el.innerHTML;
  el.textContent=rnd(WORDS).repeat(1+Math.floor(Math.random()*3));el.classList.add('blood');
  setTimeout(()=>{if(document.contains(el)){el.innerHTML=old;el.classList.remove('blood');}},450+Math.random()*500);
}
/* 心跳循环 */
setInterval(()=>{
  check();const lv=S.lv;
  if(lv===1&&Math.random()<0.04){const im=$('#app .card[data-job="n1"] .pic img');if(im){im.src=P('hr-ghost');setTimeout(()=>{if(document.contains(im))im.src=P('campus-night');},180);}}
  if(lv===2){
    const hasClue=Array.isArray(S.clues)&&S.clues.length>=1;
    if(hasClue&&Math.random()<0.02){body.classList.add('flicker');setTimeout(()=>body.classList.remove('flicker'),400);}
    if(hasClue&&Math.random()<0.015)corrupt();
    const v=$('#viewers');if(v&&location.hash.includes('n13')&&hasClue&&Math.random()<.08)v.textContent=`已有 ${13+Math.floor(Math.random()*3)} 人投递 · 1 人正在你身后看`;
  }
  if(lv===3){
    if(Math.random()<0.16)corrupt();
    if(Math.random()<0.05){body.classList.add('flicker');SFX.staticBurst(0.15,0.12);setTimeout(()=>body.classList.remove('flicker'),500);}
    if(Math.random()<0.05)SFX.knock(3,.34,.5);
    if(sinceLv()>10&&Math.random()<0.07)sysDialog();
    if(sinceLv()>22&&!S.white&&S.dialogs>=1&&Math.random()<0.07&&!$('#modalMask').classList.contains('open')){S.white=true;save();showPack(true);}
    if(Math.random()<0.04)window.scrollBy({top:120,behavior:'smooth'});
    const mi=$('#missingImg');if(mi&&Math.random()<0.09){mi.src=P('hr-ghost');setTimeout(()=>{if(document.contains(mi))mi.src=P('guard-portrait');},520);}
    const pr=$('#dPrice');if(pr&&Math.random()<.08)pr.innerHTML=rnd(['4444 <small>元/月</small>','4 <small>条命/月</small>','0 <small>元/永久</small>','你 <small>/月</small>']);
    if(sinceLv()>50&&!vrCountdown){vrCountdown=true;toast('夜巡实景通道已敞开，点击「进入13号岗（她在等你）」即可推门进去',3800);}
  }
},1000);
async function autoVR(){
  vrCountdown=true;
  const m=modal(`<div class="m-h">才聚夜巡实景</div><div class="m-b"><p style="font-size:16px">检测到您犹豫太久了。<br>她决定直接带您进去看看。</p><p style="font-size:40px;text-align:center;color:#a00" id="cd">5</p></div>`);
  for(let i=5;i>0;i--){const cd=m.querySelector('#cd');if(cd)cd.textContent=i;SFX.knock(1,.3,.7);await wait(1000);}
  closeModal();startVR();
}
/* 噪点画布 */
const nc=$('#noise'),nx=nc.getContext('2d');
function noiseLoop(){
  if(S.lv>=3||document.documentElement.dataset.clue==='1'||$('#vr').classList.contains('open')){
    nc.width=240;nc.height=135;const id=nx.createImageData(240,135);const d=id.data;
    for(let i=0;i<d.length;i+=4){const v=Math.random()*255;d[i]=d[i+1]=d[i+2]=v;d[i+3]=Math.random()*90;}
    nx.putImageData(id,0,0);
  }
  setTimeout(()=>requestAnimationFrame(noiseLoop),60);
}
noiseLoop();

/* ---------- VR 夜巡（第4阶段） ---------- */
const vr=$('#vr');let vrStart=0,vrRec=null;
function startVR(){
  S.lv=4;save();closeModal();chat.classList.remove('open');
  body.className='lv4';document.documentElement.dataset.lv=4;document.documentElement.style.filter='';$('#lurker').classList.remove('on');
  SFX.init();SFX.musicBox(false);SFX.droneOn(1.4);
  vr.classList.add('open');
  vr.innerHTML=`<div class="vr-load"><div class="vr-logo">才聚 VR · 沉浸式夜巡</div><div style="font-size:20px" id="vrT">正在加载：${cityAddr()} 7号楼 13号岗</div><div class="bar"><i id="vrBar"></i></div><div class="tip" id="vrTip">建议佩戴耳机，体验更佳</div></div>`;
  let p=0;const iv=setInterval(()=>{
    p=Math.min(99,p+Math.random()*9);const bar=$('#vrBar');if(bar)bar.style.width=p+'%';
    if(p>=99){clearInterval(iv);setTimeout(()=>{
      const t=$('#vrT');if(t)t.innerHTML='<span style="color:#b11">她已经在里面等你了。</span>';const b=$('#vrBar');if(b)b.style.background='#a00';SFX.whisper(1.8,.2);
      const tip=$('#vrTip');if(tip)tip.insertAdjacentHTML('afterend','<a class="btn" id="vrIn" style="background:#7a0d0d;margin-top:14px;padding:10px 24px;color:#fff;display:inline-block">进入值班室</a>');
      const vin=$('#vrIn');if(vin)vin.onclick=()=>{try{const r=document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen();r&&r.catch&&r.catch(()=>{});}catch(e){}scene(0);};
    },1600);}
  },220);
}
const SCENES=[
  {img:'campus-night',label:'园区 · 4层岗亭',hot:[50,50,'进入13号岗'],sub:'（声控灯坏了。门缝里有光。）'},
  {img:'duty-room',alt:'monitor-ghost',label:'值班室 · 18㎡',hot:[84,55,'走廊'],ghost:[80,41],sub:'（值班室很安静。滑动屏幕移动手电筒。）'},
  {img:'monitor-ghost',label:'监控走廊',hot:[50,48,'卧室'],sub:'（地上……是头发吗？）'},
  {img:'hr-ghost',label:'值班室 · 里间',sub:''},
];
let mx=innerWidth/2,my=innerHeight/2;
vr.addEventListener('mousemove',e=>{mx=e.clientX;my=e.clientY;moveLight();});
vr.addEventListener('touchstart',e=>{if(e.touches[0]){mx=e.touches[0].clientX;my=e.touches[0].clientY;moveLight();}},{passive:true});
vr.addEventListener('touchmove',e=>{if(e.touches[0]){mx=e.touches[0].clientX;my=e.touches[0].clientY;moveLight();}},{passive:true});
function moveLight(){const d=vr.querySelector('.vr-dark');if(d){d.style.setProperty('--x',mx+'px');d.style.setProperty('--y',my+'px');}const im=vr.querySelector('.vr-scene img.main');if(im)im.style.transform=`translate(${(innerWidth/2-mx)/40}px,${(innerHeight/2-my)/40}px)`;}
async function scene(i){
  const s=SCENES[i];
  if(i===0){vrStart=Date.now();clearInterval(vrRec);vrRec=setInterval(()=>{const r=vr.querySelector('#rec');if(r){const t=Math.floor((Date.now()-vrStart)/1000);r.textContent=`● REC 00:${pad(Math.floor(t/60))}:${pad(t%60)}`;}},500);}
  vr.innerHTML=`<div class="vr-scene"><img class="main" src="${P(s.img)}">${s.alt?`<img class="alt" src="${P(s.alt)}" style="opacity:0">`:''}</div><div class="vr-dark"></div><div class="vr-ui"><b>${s.label}</b>才聚VR夜巡 · ${cityAddr()} 13号岗<br><span class="rec" id="rec">● REC</span><br>当前在线值守：<span id="vrN">${i>=2?2:1}</span> 人</div><div class="vr-sub" id="vrSub">${s.sub}</div>`;
  moveLight();
  if(s.hot){const h=document.createElement('div');h.className='vr-hot';h.style.left=s.hot[0]+'%';h.style.top=s.hot[1]+'%';h.innerHTML=`<span>${s.hot[2]}</span>`;h.style.opacity=0;vr.appendChild(h);setTimeout(()=>h.style.opacity=1,i===0?4500:2500);h.onclick=async()=>{h.remove();for(let k=0;k<4;k++){SFX.step(.3);await wait(380);}const dk=vr.querySelector('.vr-dark');if(dk)dk.classList.add('off');await wait(500);scene(i+1);};}
  const sub=t=>{const el=vr.querySelector('#vrSub');if(el)el.textContent=t;};
  if(i===0){await wait(2500);SFX.knock(3,.4,.8);sub('……有人在里面敲门？');}
  if(i===1){
    const iv=setInterval(()=>{const alt=vr.querySelector('.alt');if(!alt)return clearInterval(iv);const gx=s.ghost[0]/100,gy=s.ghost[1]/100;const dx=mx/innerWidth-gx,dy=my/innerHeight-gy;if(Math.hypot(dx,dy)<0.09){SFX.whisper(1.6,.35);alt.style.opacity=1;const main=vr.querySelector('.main');if(main)main.style.opacity=0;sub('……刚才那里，是不是站着一个人？');clearInterval(iv);}},200);
    setTimeout(()=>{const alt=vr.querySelector('.alt');const main=vr.querySelector('.main');if(alt&&main&&main.style.opacity!=='0')sub('（墙角好像有什么东西。用手电照照看。）');},6000);
  }
  if(i===2){SFX.heartbeat(78);await wait(3000);sub('“进来呀。”');SFX.speak('进来呀',{rate:.5,pitch:.1,volume:.6});}
  if(i===3)final();
}
async function final(){
  SFX.whispers(false);SFX.heartbeat(120);
  const dark=vr.querySelector('.vr-dark'),sub=vr.querySelector('#vrSub');
  await wait(3500);
  if(sub)sub.textContent=`“${visitName()}，你终于来了。”`;SFX.speak(`${S.name||''}你终于来了`,{rate:.55,pitch:.1,volume:.8});
  await wait(3200);
  for(let k=0;k<6;k++){if(dark)dark.classList.toggle('off');await wait(80+Math.random()*220);}
  if(dark)dark.classList.add('off');if(sub)sub.textContent='';SFX.heartStop();
  await wait(2600);
  const j=document.createElement('div');j.className='jump';j.innerHTML=`<img src="${P('face-jump')}">`;vr.appendChild(j);
  j.style.display='flex';SFX.scream();vr.classList.add('shake');
  $('#flash').style.background='#fff';$('#flash').style.opacity=1;setTimeout(()=>{$('#flash').style.background='#a00';$('#flash').style.opacity=.5;},70);setTimeout(()=>{$('#flash').style.opacity=0;},400);
  await wait(1700);
  vr.classList.remove('shake');j.remove();vr.innerHTML='';SFX.staticBurst(1.2,.35);
  await wait(1400);clearInterval(vrRec);ending();
}

/* ---------- 分享钩子 ---------- */
function copyText(txt){if(navigator.clipboard&&navigator.clipboard.writeText)return navigator.clipboard.writeText(txt).catch(()=>copyFallback(txt));return Promise.resolve(copyFallback(txt));}
function copyFallback(txt){const ta=document.createElement('textarea');ta.value=txt;ta.style.cssText='position:fixed;opacity:0';document.body.appendChild(ta);ta.select();try{document.execCommand('copy');}catch(e){}ta.remove();}
const SHARE_SCRIPTS=['帮我看眼一个月四千多那套是不是骗人的，看着挺离谱的','卧槽刚刷到个招聘网，4444夜班还专门挂辟谣声明，你帮我瞅瞅啥情况','帮我看下长夜园区那个夜班保安，照片多点几下怎么感觉不对劲','你帮我看看那个四千多的夜班岗评价，越翻越离谱，是不是恶搞网站啊','给你看个离谱招聘网，点进那个夜班岗看看，记得开声音哈哈',''];
function showShare(e){
  if(e&&e.stopPropagation)e.stopPropagation();let cur=0;
  const baseUrl=location.origin&&location.origin!=='null'?location.origin+location.pathname:'https://anjia-zufang.pages.dev/';
  const m=modal(`<span class="m-x">×</span><div class="m-h" style="text-align:center">🔗 寻找下一位保安</div><div class="m-b">
    <p style="font-size:12px;color:#666;line-height:1.6;margin-bottom:10px">把链接甩给朋友，他打开还是完全正常的招聘网首页，但13号岗里会悄悄出现你的名字…</p>
    <div class="f" style="margin-bottom:8px"><label>留给朋友看到的称呼（留空则不带名字）</label><input id="shName" value="${S.name||''}" placeholder="比如：小王 / 你平时外号" maxlength="10"></div>
    <div style="font-size:12px;color:#666;margin-bottom:4px">挑一句装无辜发给朋友，先别剧透：</div>
    <div class="share-list">${SHARE_SCRIPTS.map((t,i)=>`<div class="share-opt ${i?'':'on'}" data-i="${i}">${t||'（不带话，只复制专属链接）'}</div>`).join('')}</div>
    <div class="share-preview" id="shPrev"></div>
    <div class="m-btns"><a class="btn" id="shCopy" style="background:#8f0d0d">一键复制，发给下一个倒霉蛋</a></div></div>`);
  const build=()=>{const nm=m.querySelector('#shName').value.trim().slice(0,10);const url=nm?`${baseUrl}?from=${encodeURIComponent(nm)}`:baseUrl;const text=SHARE_SCRIPTS[cur]?`${SHARE_SCRIPTS[cur]}\n${url}`:url;m.querySelector('#shPrev').textContent=text;return text;};
  build();m.querySelector('#shName').oninput=build;
  m.querySelectorAll('.share-opt').forEach(o=>o.onclick=()=>{m.querySelectorAll('.share-opt').forEach(x=>x.classList.remove('on'));o.classList.add('on');cur=+o.dataset.i;build();});
  m.querySelector('#shCopy').onclick=async()=>{await copyText(build());toast('已复制！切回微信 / QQ 直接粘贴发给朋友吧 😈',2600);closeModal();};
}
function showGzh(e){
  if(e&&e.stopPropagation)e.stopPropagation();
  modal(`<span class="m-x">×</span><div class="m-h" style="text-align:center">📡 关注作者 · 奈非天的创作实验室</div><div class="m-b" style="text-align:center">
    <p style="font-size:13px;color:#666;line-height:1.7">关注看下一期奇怪、好玩、微恐的原创互动小网页</p>
    <div style="width:230px;height:230px;background:repeating-conic-gradient(#333 0 25%,#fff 0 50%) 0/10px 10px;margin:12px auto;border-radius:8px"></div>
    <p style="font-size:12px;color:#aaa">（演示占位二维码）</p></div>`);
}
function showTip(e){
  if(e&&e.stopPropagation)e.stopPropagation();
  modal(`<span class="m-x">×</span><div class="m-h" style="text-align:center">🕯️ 破财消灾 · 请作者喝杯蜜雪冰城</div><div class="m-b" style="text-align:center">
    <p style="font-size:13px;color:#666">请作者喝杯蜜雪冰城压压惊，今晚就不去敲你门了（演示占位）</p></div>`);
}
function showPack(first){
  const m=modal(`<span class="m-x">×</span><div class="m-h" style="text-align:center">🕯️ 一份离职交接单</div><div class="m-b">
    <p style="font-size:13px;color:#666;line-height:1.7">这是从值班室柜子里找到的交接单。上面写着你的名字。</p>
    <img src="${P('guard-portrait')}" style="width:100%;max-height:200px;object-fit:cover;border-radius:4px;margin:10px 0">
    <p style="font-size:13px;color:#555">上一班：林小雨　交接时间：${nowStr()}　下一班：${visitName()}</p>
    <p style="font-size:13px;color:#c0392b">"灯别开。她会顺着光找过来。"</p>
    <div class="m-btns"><a class="btn" onclick="document.getElementById('modalMask').classList.remove('open')">收下</a></div></div>`);
  SFX.ding(true);
}

/* ---------- 结局（第5阶段） ---------- */
async function ending(){
  S.lv=5;save();
  vr.classList.remove('open');body.className='lv5';
  $$('.topbar,.header,.footer,.sidebar,.appbar').forEach(e=>e.style.display='none');
  document.title='安息之家';
  const d=new Date(),date=`${d.getFullYear()}年${d.getMonth()+1}月${d.getDate()}日`;
  window.scrollTo(0,0);
  app.innerHTML=`<div class="end">
    <h1>安 息 之 家</h1><div class="sub">真岗位 · 永久住</div>
    <div class="end-card"><h2>长期值守协议</h2>
      <p>用工方（甲方）：<u>王主管</u></p>
      <p>值守方（乙方）：<u>${visitName()}</u></p>
      <p>岗位地址：<u>${cityAddr()} 7号楼 13号岗</u></p>
      <p>值班期：自 <u>${date}</u> 起，至 <u>永 久</u></p>
      <p>月 薪：<u>肆仟肆佰肆拾肆元整（¥4444）</u>　结算方式：<u>押一付一</u></p>
      <p>特别约定：乙方上岗后不得离岗；乙方不得在夜间开灯；乙方须陪伴上一位保安，直到下一位保安到来。</p>
      ${S.from?`<p>交接说明：由上一任保安 <u>${S.from}</u> 推荐上岗，<u>${S.from}</u> 已成功离岗。</p>`:''}
      <p>签约时间：<u>${date} ${nowStr()}</u></p>
      <div class="seal" id="seal"><span>★</span>才聚招聘<b>已上岗</b>合同专用章</div>
    </div>
    <div class="end-photo">
      <figure><img src="${P('hr-ghost')}"><figcaption>招聘官 · 王主管<br>1971 — 2025</figcaption></figure>
      <figure><img src="${P('guard-portrait')}"><figcaption>上一位保安 · 林小雨<br>2001 — 2025</figcaption></figure>
      <figure><div style="width:220px;height:270px;border:10px solid #111;outline:2px solid #333;background:#0a0a0a;display:flex;align-items:center;justify-content:center;color:#444;letter-spacing:4px">照片待上传</div><figcaption>新保安 · ${visitName()}<br>？ — ${d.getFullYear()}</figcaption></figure>
    </div>
    <div class="typer" id="typer"></div>
    <div class="end-tip" id="endTip"><a href="javascript:;" id="endShareBtn" class="share-btn">🔗 寻找下一位保安（甩给朋友替你值守）</a><a href="javascript:;" id="endTipBtn">🕯️ 请作者喝杯蜜雪冰城</a><a href="javascript:;" id="endGzhBtn">📡 关注作者公众号</a></div>
    <section class="end-series" id="endSeries"><div class="es-head"><h3>📂 同系列中式微恐站点 · 作者其他作品</h3><p>喜欢这种从日常慢慢滑入恐怖片的感觉？另一处异常站点已开放访问：</p></div>
      <div class="es-grid">
        <div class="es-card es-cur"><span class="es-badge">当前站点 · 已通关</span><div class="es-title">才聚招聘网（长夜园区 13号岗）</div><p class="es-desc">4444元/月急招夜班、失联保安评价，以及夜间全岗 VR 夜巡终局。</p></div>
        <a class="es-card es-next" href="https://qinghuai-community.pages.dev" target="_blank" rel="noopener"><span class="es-badge">同城站点 · 推荐体验</span><div class="es-title">青槐新村 · 智慧社区便民服务网</div><p class="es-desc">表面普通的中国老小区物业网：停水通知、失物招领旧合影、实时四路监控，以及第一人称防盗门猫眼终局。</p><span class="es-cta">前往体验青槐新村 →</span></a>
        <div class="es-card es-soon"><span class="es-badge">筹备预告</span><div class="es-title">更多异常站点收录中…</div><p class="es-desc">同系列更多作品筹备中</p></div>
      </div></section>
    <div class="end-foot" id="endFoot" style="opacity:0">（点击任意处，离开）</div>
  </div>`;
  $('#endShareBtn').onclick=showShare;$('#endGzhBtn').onclick=showGzh;$('#endTipBtn').onclick=showTip;
  SFX.droneOn(.8);
  await wait(2500);const seal=$('#seal');if(seal)seal.classList.add('on');SFX.knock(1,.3,1);
  await wait(1500);
  const txt=`欢迎回家，${visitName()}。`,ty=$('#typer');
  SFX.speak(`欢迎回家，${S.name||''}`,{rate:.5,pitch:.1,volume:1});
  for(const ch of txt){if(ty)ty.textContent+=ch;await wait(260);}
  await wait(2200);$('#endTip').style.opacity=1;
  const es=$('#endSeries');if(es){es.style.opacity=1;es.classList.add('show');}
  await wait(1200);const ef=$('#endFoot');if(ef){ef.style.transition='opacity 2s';ef.style.opacity=1;}
  let tries=0;
  const leave=async e=>{
    if($('#modalMask').classList.contains('open')||(e&&e.target.closest('#endTip,#endSeries,#modal')))return;
    tries++;
    if(tries===1){$('#endFoot').textContent='（门锁住了。）';SFX.knock(3,.3,1);return;}
    if(tries===2){$('#endFoot').textContent='（再试一次？）';return;}
    document.removeEventListener('click',leave);
    SFX.stopAll();try{document.exitFullscreen&&document.fullscreenElement&&document.exitFullscreen();}catch(e){}
    $('#flash').style.background='#000';$('#flash').style.transition='opacity 2s';$('#flash').style.opacity=1;
    await wait(2500);
    S.lv=0;S.ended=true;S.lvAt=Date.now();S.start=Date.now();S.acts=0;S.chat=0;S.dialogs=0;S.clues=[];S.otherViews=0;S.agentNudged=false;S.tip=false;S.forced=false;lv3Pending=false;vrCountdown=false;save();
    $$('.topbar,.header,.footer,.sidebar,.appbar').forEach(e=>e.style.display='');
    document.documentElement.style.filter='';applied=-1;chatOpened=false;chatBody.innerHTML='';
    location.hash='#/';route();
    $('#flash').style.opacity=0;setTimeout(()=>$('#flash').style.transition='',2100);
    setTimeout(()=>{toast(`欢迎回来！为您推荐：长夜园区 4444元/月 · 主管急招`,3500);if(!$('.tip-float')){const tf=document.createElement('div');tf.className='float-tip';tf.innerHTML=`<span style="font-size:22px">😈</span><div><b style="font-size:13px">吓到了？找个朋友替你值守</b><br><small style="color:#888"><a class="tf-sh" style="color:#c0392b;font-weight:bold">甩给朋友</a> · <a class="tf-tp" style="color:#13b16d">蜜雪冰城</a> · <a class="tf-gzh" style="color:#2b6cb0">关注作者</a></small></div><span class="x">×</span>`;tf.onclick=ev=>{if(ev.target.classList.contains('x'))tf.remove();else if(ev.target.classList.contains('tf-tp'))showTip(ev);else if(ev.target.classList.contains('tf-gzh'))showGzh(ev);else showShare(ev);};document.body.appendChild(tf);}},2500);
  };
  setTimeout(()=>document.addEventListener('click',leave),100);
}

/* ---------- 事件绑定 ---------- */
document.addEventListener('click',e=>{
  const go=e.target.closest('[data-go]');if(go){location.hash=go.dataset.go;return;}
  const job=e.target.closest('[data-job]');if(job){location.hash='#/job/'+job.dataset.job;return;}
  const actEl=e.target.closest('[data-act]');
  if(actEl){
    const a=actEl.dataset.act;
    if(a==='chat'){openChat();}
    else if(a==='apply'){apply();}
    else if(a==='vr'){SFX.init();startVR();}
    else if(a==='login'){modal(`<span class="m-x">×</span><div class="m-h">登录 / 注册</div><div class="m-b"><div class="f"><label>手机号</label><input id="lPhone" placeholder="请输入手机号"></div><div class="f"><label>验证码</label><input id="lCode" placeholder="请输入验证码"><a id="lSend" style="color:#13b16d;font-size:12px">获取验证码</a></div><div class="m-btns"><a class="btn" id="lGo">登录</a></div></div>`);const m=$('#modal');m.querySelector('#lSend').onclick=()=>{toast(S.lv>=2?'验证码已发送：0404（她已经替你填好了）':'验证码已发送，请注意查收');if(S.lv>=2)m.querySelector('#lCode').value='0404';};}
    else if(a==='city'){const cities=['北京','上海','广州','深圳','杭州','成都','武汉','南京','重庆','西安','苏州','同城'];const m=modal(`<span class="m-x">×</span><div class="m-h">切换城市</div><div class="m-b"><div class="opts" style="gap:8px">${cities.map(c=>`<span data-city="${c}" style="${c===CITY?'border-color:#13b16d;color:#13b16d;font-weight:bold':''}">${c}</span>`).join('')}</div></div>`);m.querySelectorAll('[data-city]').forEach(s=>s.onclick=()=>{CITY=s.dataset.city;sessionStorage.setItem('caiju_city',CITY);closeModal();route();applyLv(false);});}
    else if(a==='top'){window.scrollTo({top:0,behavior:'smooth'});}
    else if(a==='app'){toast('请使用手机扫码下载才聚APP');}
    else if(a==='soon'){toast(S.lv>=3?rnd(['这里什么都没有。','别乱跑。','她不让你去那里。']):'该功能正在升级中，敬请期待～');}
    return;
  }
  if(e.target.id==='appbarX'){$('#appbar').style.display='none';}
});
$('#searchBtn').onclick=()=>{const q=$('#searchInput').value.trim();if(q){location.hash='#/list';setTimeout(()=>list(q),50);}else{location.hash='#/list';}};
$('#searchInput').onkeydown=e=>{if(e.key==='Enter')$('#searchBtn').click();};
window.addEventListener('hashchange',()=>{if(S.lv>=3&&!location.hash.startsWith('#/job/n13')&&!location.hash.startsWith('#/end')){toast('您要找的岗位已被招满，已为您跳转到：长夜园区 13号岗');location.replace('#/job/n13');return;}route();});

/* ---------- 启动 ---------- */
let lv3Pending=false;
route();applyLv(false);detectCity();
if(S.lv===3){try{history.pushState(null,'',location.href);}catch(e){}setTimeout(()=>toast(`欢迎回来，${visitName()}。她一直在等你。`,3000),800);document.addEventListener('click',function f(){SFX.init();SFX.droneOn(1);SFX.musicBox(true,.07);document.removeEventListener('click',f);});}
if(S.ended)setTimeout(()=>toast(`欢迎回来，${visitName()}。`,2500),800);
})();

