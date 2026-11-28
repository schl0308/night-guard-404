/* 才聚招聘 · 夜班保安 · 无言的恐惧 */
(() => {
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const app = $('#app'), body = document.body;
const KEY = 'caiju_night_v2';
const pad = n => String(n).padStart(2, '0');
const nowStr = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const rnd = a => a[Math.floor(Math.random() * a.length)];
const wait = ms => new Promise(r => setTimeout(r, ms));

/* ---------- 状态 ---------- */
const fresh = () => ({ lv: 0, acts: 0, name: '', from: '', applied: false, chat: 0, lvAt: Date.now(), actsAt: 0, start: Date.now(), ended: false, dialogs: 0, clues: [], otherViews: 0, agentNudged: false, tip: false, forced: false, white: false, seenPack: false, groupVisited: false, groupKicked: false,
  /* 解谜链状态 */
  mirrorUnlocked: false,   // 拿到红雨衣线索后解锁更衣镜
  groupLocked: false,      // 被踢后群聊锁定，需私聊解锁
  dmChat: false,           // 苏婉私聊是否开启
  dmDone: false,           // 私聊解谜是否完成
  dutyVisited: false,      // 是否进过值班室
  photoSeen: 0,            // 红雨衣照片查看次数
  truthShown: false        // 是否已看过真相页
});
let S;
try { S = Object.assign(fresh(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { S = fresh(); }
const urlFrom = (new URLSearchParams(location.search).get('from') || '').replace(/[<>'"&]/g, '').trim().slice(0, 10);
if (urlFrom && urlFrom !== S.from) { S = fresh(); S.from = urlFrom; }
if (location.hash === '#reset') { S = fresh(); S.from = urlFrom; location.hash = '#/'; }
if (S.lv === 4) S.lv = 3;
if (S.lv === 5) { S.lv = 0; S.ended = true; }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } };
const sinceLv = () => (Date.now() - S.lvAt) / 1000;
const visitName = () => S.name || '你';
/* 安全期：首次进入的前 60 秒，页面元素全部保持正常、不恐怖。sessionStorage 保证本次浏览会话内一致 */
const SAFE_SEC = 60;
let enteredAt = Number(sessionStorage.getItem('caiju_entered')) || 0;
if (!enteredAt) { enteredAt = Date.now(); try { sessionStorage.setItem('caiju_entered', String(enteredAt)); } catch (e) { } }
const safeOver = () => (Date.now() - enteredAt) / 1000 >= SAFE_SEC;

/* ---------- 城市识别 ---------- */
const CITY_MAP = { beijing:'北京', shanghai:'上海', guangzhou:'广州', shenzhen:'深圳', hangzhou:'杭州', chengdu:'成都', wuhan:'武汉', nanjing:'南京', chongqing:'重庆', xian:'西安', "xi'an":'西安', suzhou:'苏州', tianjin:'天津', changsha:'长沙', zhengzhou:'郑州', qingdao:'青岛', ningbo:'宁波', hefei:'合肥', fuzhou:'福州', xiamen:'厦门', kunming:'昆明', harbin:'哈尔滨', shenyang:'沈阳', dalian:'大连', jinan:'济南', wuxi:'无锡', foshan:'佛山', dongguan:'东莞', nanning:'南宁', guiyang:'贵阳', taiyuan:'太原', nanchang:'南昌', shijiazhuang:'石家庄', changchun:'长春', lanzhou:'兰州', haikou:'海口', wenzhou:'温州', jiaxing:'嘉兴', shaoxing:'绍兴', hohhot:'呼和浩特', huhehaote:'呼和浩特', urumqi:'乌鲁木齐', wulumuqi:'乌鲁木齐', lhasa:'拉萨', lasa:'拉萨', xining:'西宁', yinchuan:'银川', hongkong:'香港', 'hong kong':'香港', macau:'澳门', macao:'澳门', taipei:'台北' };
/* 我国主要省会 / 直辖市 / 计划单列市的内容储备 */
const CITY_DATA = {
  北京:{d:['朝阳','海淀','丰台','通州','昌平','大兴'],c:['望京花园','华清嘉园','芳古园一区','云景里','龙泽苑','天通苑']},
  上海:{d:['静安','徐汇','浦东','长宁','杨浦','闵行'],c:['田林新村','康健新村','张江汤臣','五角场佳园','莘庄名都','古美华庭']},
  天津:{d:['和平','河西','南开','河北','红桥','西青'],c:['华苑居住区','体院北里','小海地','梅江小区','双港新家园','瑞景新村']},
  重庆:{d:['渝中','江北','南岸','渝北','沙坪坝','九龙坡'],c:['观音桥花园','南坪万达旁','照母山名苑','三峡广场嘉园','杨家坪新村','大坪时代天街']},
  石家庄:{d:['长安','桥西','新华','裕华','井陉矿区','藁城'],c:['谈固小区','水源路里','联盟小区','世纪花园','卓达玫瑰园','柏林怡园']},
  太原:{d:['小店','迎泽','杏花岭','尖草坪','万柏林','晋源'],c:['亲贤街小区','长风花园','柳巷新村','双塔寺旁','下元小区','三给新苑']},
  呼和浩特:{d:['新城','回民','玉泉','赛罕','土默特左旗','托克托'],c:['新华广场小区','如意开发区','金桥花园','通道街里','石羊桥小区','坝堰新苑']},
  沈阳:{d:['和平','沈河','皇姑','铁西','大东','浑南'],c:['太原街小区','五里河花园','铁西广场里','北陵小区','张士新苑','奥体嘉园']},
  长春:{d:['朝阳','南关','宽城','二道','绿园','净月'],c:['桂林路小区','同志街里','红旗街花园','汽车厂家园','净月潭畔','北湖新苑']},
  哈尔滨:{d:['道里','南岗','道外','香坊','松北','平房'],c:['中央大街里','学府路小区','红旗小区','群力新苑','松北花园','平房嘉园']},
  南京:{d:['鼓楼','秦淮','玄武','建邺','江宁','雨花'],c:['龙江小区','河西奥体新城','百家湖花园','新街口嘉园','仙林湖名苑','月牙湖畔']},
  杭州:{d:['拱墅','西湖','滨江','上城','余杭','萧山'],c:['翠苑新村','桂花城','滨盛花园','未来科技城','万家花城','采荷小区']},
  合肥:{d:['蜀山','庐阳','包河','瑶海','高新','滨湖'],c:['三里庵小区','政务区花园','滨湖新苑','望江西路里','天鹅湖畔','淝河嘉园']},
  福州:{d:['鼓楼','台江','仓山','马尾','晋安','长乐'],c:['东街口里','宝龙花园','金山小区','五四路花园','三坊七巷旁','马尾新苑']},
  南昌:{d:['东湖','西湖','青云谱','青山湖','新建','红谷滩'],c:['八一广场里','红谷滩花园','滕王阁旁','青山湖小区','京东嘉园','象湖新苑']},
  济南:{d:['历下','市中','槐荫','天桥','历城','长清'],c:['趵突泉里','千佛山小区','奥体花园','洪家楼里','北园小区','西客站嘉园']},
  郑州:{d:['金水','二七','管城','惠济','中原','郑东新区'],c:['花园路小区','二七广场里','郑东新区花园','农业路嘉园','陇海路里','北环新苑']},
  武汉:{d:['江岸','武昌','洪山','江汉','汉阳','光谷'],c:['百步亭花园','徐东大街嘉园','光谷广场新苑','西北湖名邸','钟家村社区','南湖花园']},
  长沙:{d:['芙蓉','天心','岳麓','开福','雨花','望城'],c:['五一广场里','梅溪湖花园','岳麓山下','万家丽小区','雨花亭嘉园','星沙新苑']},
  广州:{d:['越秀','天河','海珠','番禺','白云','荔湾'],c:['淘金家园','骏景花园','客村丽影','祈福新邨','嘉禾望岗','珠江帝景']},
  深圳:{d:['罗湖','南山','福田','宝安','龙华','龙岗'],c:['翠竹苑','科技园花园','梅林一村','西乡碧海湾','红山华府','桃源居']},
  南宁:{d:['青秀','兴宁','西乡塘','江南','良庆','邕宁'],c:['民族大道里','青秀山花园','朝阳广场里','琅东小区','五象新苑','西乡塘嘉园']},
  海口:{d:['龙华','秀英','琼山','美兰','澄迈','文昌'],c:['国贸小区','海甸岛花园','骑楼老街里','万绿园旁','府城嘉园','新埠岛新苑']},
  成都:{d:['青羊','锦江','武侯','高新','成华','金牛'],c:['玉林小区','桐梓林花园','天府软件园','建设路嘉园','光华大道名苑','攀成钢华府']},
  贵阳:{d:['南明','云岩','花溪','乌当','白云','观山湖'],c:['甲秀楼里','观山湖花园','喷水池小区','花果园','中天新苑','金阳嘉园']},
  昆明:{d:['五华','盘龙','官渡','西山','呈贡','晋宁'],c:['翠湖小区','南屏街里','官渡花园','滇池畔','呈贡新苑','北市区嘉园']},
  拉萨:{d:['城关','堆龙德庆','达孜','柳梧','曲水','墨竹工卡'],c:['八廓街里','柳梧新区','城关花园','拉萨河畔','娘热路小区','色拉路嘉园']},
  西安:{d:['碑林','雁塔','高新','未央','莲湖','曲江'],c:['小寨嘉园','科技路花园','曲江池畔','凤城五路新苑','大唐西市旁','高新万达']},
  兰州:{d:['城关','七里河','西固','安宁','红古','皋兰'],c:['东方红广场里','张掖路小区','安宁花园','西固城嘉园','雁滩新苑','广场西口']},
  西宁:{d:['城中','城东','城西','城北','湟中','湟源'],c:['西门小区','海湖新区','城西花园','朝阳嘉园','湟中里','生物园区']},
  银川:{d:['兴庆','金凤','西夏','贺兰','灵武','永宁'],c:['鼓楼小区','金凤花园','阅海新苑','兴庆府里','西夏嘉园','灵州小区']},
  乌鲁木齐:{d:['天山','新市','水磨沟','头屯河','米东','达坂城'],c:['友好小区','铁路局花园','红山里','米泉嘉园','昌吉路小区','理工大学旁']},
  大连:{d:['中山','西岗','沙河口','甘井子','旅顺口','金州'],c:['青泥洼桥里','星海花园','西安路小区','甘井子嘉园','金石滩新苑','开发区里']},
  青岛:{d:['市南','市北','四方','李沧','崂山','黄岛'],c:['栈桥小区','台东花园','浮山后里','崂山嘉园','黄岛新苑','城阳小区']},
  宁波:{d:['海曙','江北','鄞州','镇海','北仑','奉化'],c:['天一广场里','鄞州花园','江北小区','镇海嘉园','北仑新苑','东钱湖畔']},
  厦门:{d:['思明','湖里','集美','海沧','翔安','同安'],c:['中山路里','湖里小区','集美花园','海沧嘉园','软件园里','同安新苑']},
  苏州:{d:['姑苏','园区','高新','吴中','相城','吴江'],c:['湖东邻里花园','狮山御园','木渎新城','独墅湖高教区','平江新城','金鸡湖畔']},
  无锡:{d:['梁溪','滨湖','新吴','锡山','惠山','江阴'],c:['崇安寺里','蠡湖花园','新区嘉园','锡山小区','惠山新苑','太湖广场']},
  温州:{d:['鹿城','龙湾','瓯海','洞头','瑞安','乐清'],c:['五马街里','温州大道小区','瓯海花园','龙湾嘉园','茶山新苑','柳市里']},
  佛山:{d:['禅城','南海','顺德','三水','高明','容桂'],c:['祖庙小区','千灯湖花园','大良嘉园','容桂里','西南新苑','高明小区']},
  东莞:{d:['莞城','东城','南城','万江','厚街','松山湖'],c:['鸿福路里','南城花园','东城嘉园','厚街小区','松山湖畔','莞太路里']},
  香港:{d:['中西区','湾仔','九龙城','油尖旺','沙田','屯门'],c:['铜锣湾里','旺角花园','沙田新苑','屯门嘉园','深水埗里','将军澳畔']},
};
const DEF_CITY = { d:['老城区','高新区','文教区','城南','城北','滨河区'], c:['锦绣花园东区','华清嘉园','芳古园一区','云景里','龙泽苑','翠微东里'] };
let CITY = sessionStorage.getItem('caiju_city') || '同城';
const cityLabel = () => CITY === '同城' ? '同城' : CITY;
const cityInfo = () => CITY_DATA[CITY] || DEF_CITY;
const oldDist = () => cityInfo().d[0];
const cityAddr = () => CITY === '同城' ? `${oldDist()}长夜园区` : `${CITY}市${oldDist()}长夜园区`;
/* 岗位配图池：按城市稳定地取不同组合，让每个城市"虚拟"出不一样的图片 */
const JOB_IMGS = ['campus-night','city-north','city-south','office-night','mall-night','duty-room','corridor'];
const cityHash = () => { let h = 0; for (const ch of CITY) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
function cityImgs(){ const h = cityHash(); return [JOB_IMGS[h % JOB_IMGS.length], JOB_IMGS[(h + 2) % JOB_IMGS.length], JOB_IMGS[(h + 4) % JOB_IMGS.length], JOB_IMGS[(h + 5) % JOB_IMGS.length]]; }
async function detectCity() {
  if (sessionStorage.getItem('caiju_city')) return;
  const norm = s => String(s || '').trim().replace(/(市|地区|特区)$/,'');
  const toCity = raw => {
    if (!raw) return '';
    const s = norm(raw), low = s.toLowerCase();
    if (CITY_DATA[s]) return s;
    if (CITY_MAP[low]) return CITY_MAP[low];
    if (CITY_MAP[low.replace(/[^a-z]/g,'')]) return CITY_MAP[low.replace(/[^a-z]/g,'')];
    if (/[\u4e00-\u9fa5]{2,}/.test(s)) return s;
    return '';
  };
  const sources = [
    ['https://ipwho.is/?lang=zh-CN', d => ({ city: d.city, region: d.region, ip: d.ip })],
    ['https://api.ip.sb/geoip', d => ({ city: d.city, region: d.region, ip: d.ip })],
    ['https://ipapi.co/json/', d => ({ city: d.city, region: d.region, ip: d.ip })],
  ];
  for (const [url, parse] of sources) {
    try {
      const ctrl = new AbortController(); const tm = setTimeout(() => ctrl.abort(), 3500);
      const r = await fetch(url, { signal: ctrl.signal }); clearTimeout(tm);
      if (!r.ok) continue;
      const d = await r.json(); const { city, region, ip } = parse(d);
      let c = toCity(city);
      if (!c) { const rc = toCity(region); if (CITY_DATA[rc]) c = rc; }
      if (c) {
        CITY = c; sessionStorage.setItem('caiju_city', c);
        try { sessionStorage.setItem('caiju_ip', ip || ''); } catch (e) { }
        if (S.lv < 3) { route(); applyLv(false); }
        return;
      }
    } catch (e) { }
  }
}

/* ---------- 岗位数据（平静的招聘文案） ---------- */
function getJobs() {
  const { d, c } = cityInfo();
  const im = cityImgs();
  return [
    { id:'n1', img:im[0], title:`${c[0]}园区 白班保安 包住`, area:`${d[1]}-${c[0].slice(0,4)}`, size:85, dir:'白班', floor:'园区岗', salary:'4-5K', num:4200, tags:['包住','有社保','环境好'], badge:'新发布' },
    { id:'n2', img:im[1], title:`${c[1]} 监控室值守 坐岗`, area:`${d[2]}-${c[1].slice(0,4)}`, size:56, dir:'坐岗', floor:'室内岗', salary:'3.5-4K', num:3800, tags:['坐岗','空调','轻松'] },
    { id:'n13', img:'campus-night', title:'长夜园区 夜班保安 包住 无需经验', area:`${d[0]}-长夜园区`, size:62, dir:'夜班', floor:'13号岗', salary:'5800', num:5800, tags:['包住','无需经验','即时到岗'], badge:'长期招聘', special:true },
    { id:'n3', img:im[2], title:`${c[3]} 商场保安 押一付一`, area:`${d[2]}-商圈`, size:38, dir:'晚班', floor:'商场岗', salary:'3-4K', num:3100, tags:['商圈','可预支'] },
    { id:'n4', img:im[0], title:`${c[4]} 小区门岗 限本地`, area:`${d[3]}-${c[4].slice(0,4)}`, size:46, dir:'白班', floor:'门岗', salary:'3.2K', num:3200, tags:['小区','稳定'] },
    { id:'n5', img:im[3], title:`${c[5]} 写字楼保安 双休`, area:`${d[4]}-${c[5].slice(0,4)}`, size:50, dir:'白班', floor:'写字楼', salary:'4.5K', num:4500, tags:['双休','电梯岗'] },
  ];
}
const getJob = id => { const js = getJobs(); return js.find(j => j.id === id) || js[0]; };
function imgOf(j) {
  // 无言风格：不突脸。异化图片只作为"多看几眼才发现"的细节，极克制
  return j.img;
}
const P = n => `generated-images/${n}.png`;
const titleOf = j => j.title;
function act(n = 1) {
  S.acts += n;
  // 操作累积恐怖度：操作越多，视觉等级上限越高（安全期内仍压住）
  if(safeOver()){
    const ceiling = S.acts >= 40 ? 3 : S.acts >= 18 ? 2 : 1;
    if(S.lv < ceiling) setLv(ceiling);
  }
  document.documentElement.dataset.acts=String(S.acts);
  save();
}

/* ---------- 路由 ---------- */
function route() {
  stopGroup();
  const h = location.hash;
  if (h.startsWith('#/job/')) detail(h.split('/')[2]);
  else if (h === '#/group') groupRoom();
  else if (h === '#/duty') { if(window.PZ) PZ.dutyRoom(); }
  else if (h === '#/truth') { if(window.PZ&&window.PZ.showTruth) PZ.showTruth(); else showTruth(); }
  else if (h === '#/list' || h.includes('search')) list();
  else home();
  window.scrollTo(0, 0);
}

/* ---------- 首页 ---------- */
function home() {
  const { c } = cityInfo();
  const heroImg = cityImgs()[0];
  const jobs = getJobs().filter(j => j.id !== 'n13');
  const cards = jobs.slice(0, 4).map(card).join('');
  app.innerHTML = `<div class="main-wrap">
    <div class="crumb"><a href="#/">才聚招聘</a><span>›</span>${cityLabel()}招聘</div>
    <div class="hero">
      <div class="slide"><img src="${P(heroImg)}" alt=""><div class="s-txt"><h2>好工作，就在家门口</h2><p>海量岗位，真实企业，放心投递</p><a class="btn" data-go="#/list">立即找工作</a></div></div>
      <div class="hero-side">
        <div class="hero-card"><h3>急招岗位</h3><div class="big">5800<small style="font-size:13px"> 元/月</small></div><p style="font-size:12px;color:#888">长夜园区 · 夜班保安 · 包住</p><a data-job="n13" style="color:#13b16d;font-size:12px">点击查看 &gt;</a></div>
        <div class="hero-card"><h3>热门职位榜</h3>
          <ul class="rank-list">${[['夜班保安','5800元'],['监控室值守','3800元'],['园区门岗','3200元'],['白班保安','4200元']].map(([n,p],i)=>`<li data-job="${i===0?'n13':'n1'}"><b>${i+1}</b>${n}<em>${p}</em></li>`).join('')}</ul>
        </div>
      </div>
    </div>
    <div class="filters"><div class="row"><span class="lab">职位</span><div class="opts"><span class="on">保安</span><span>保洁</span><span>物业</span><span>监控员</span></div></div><div class="row"><span class="lab">薪资</span><div class="opts"><span class="on">不限</span><span>3K以下</span><span>3-5K</span><span>5K以上</span></div></div></div>
    <div class="sec-h"><h3>为你推荐<small>根据你的位置（${cityLabel()}），为你精选优质岗位</small></h3></div>
    <div class="list-grid">${cards}</div>
  </div>`;
  if (S.lv >= 2 && safeOver() && Math.random() < 1) {
    // 留白式细节（仅在安全期后）：普通岗位照片里，偶尔短暂出现一个不该有的人影，快到无法确认
    const peek = () => { const im = $('#app .card[data-job="n1"] .pic img'); if (im) { const base = getJob('n1').img; im.src = P('monitor-ghost'); setTimeout(() => { if (document.contains(im)) im.src = P(base); }, 260); } };
    setTimeout(peek, 6500);
  }
}

/* ---------- 列表页 ---------- */
function list(q) {
  let shown = getJobs();
  if (S.lv >= 1) shown = [getJob('n13')].concat(shown.filter(r => r.id !== 'n13'));
  if (q) shown = shown.filter(j => j.title.includes(q) || j.area.includes(q));
  app.innerHTML = `<div class="main-wrap">
    <div class="crumb"><a href="#/">才聚招聘</a><span>›</span>${cityLabel()}招聘<span>›</span>保安</div>
    <div class="page-title">${cityLabel()}保安招聘 ${q ? `· 搜索"${q}"` : ''}　共 <b>${shown.length}</b> 个岗位</div>
    <div class="filters"><div class="row"><span class="lab">类型</span><div class="opts"><span class="on">全职</span><span>兼职</span><span>夜班</span><span>包住</span></div></div></div>
    <div class="list-grid">${shown.map(j => card(j)).join('') || '<p style="color:#999;padding:30px">没有找到相关岗位</p>'}</div>
  </div>`;
}
function card(j) {
  const watch = j.special ? `<span class="vr-ico" style="background:rgba(0,0,0,.55)">${(S.lv >= 2 && safeOver()) ? '4 人在看' : '14 人刚看过'}</span>` : '';
  return `<div class="card ${j.special && S.lv < 3 ? 'hot404' : ''}" data-job="${j.id}">
    <div class="pic"><img src="${P(imgOf(j))}" alt="">${j.badge ? `<span class="badge ${j.special?'hot':''}">${j.badge}</span>`:''}${watch}</div>
    <div class="info"><div class="t">${titleOf(j)}</div><div class="meta">${j.area} · ${j.size}㎡岗区 · ${j.floor}</div><div class="tags">${j.tags.map(t=>`<span>${t}</span>`).join('')}</div><div class="price">${j.salary}<small>${j.special?' / 月':''}</small></div><div class="agentline">招聘官 刘主管 · ${j.special ? '今天' : (j.size%5+1)+'天前'}更新 · ${j.special?14:j.size+13}人投递</div></div>
  </div>`;
}

/* ---------- 详情页 ---------- */
let gal = [], gi = 0, galSeen = {}, galSteps = 0, stayT = null;
function detail(id) {
  const j = getJob(id), is13 = id === 'n13';
  if (!is13 && S.lv < 2) {
    S.otherViews = (S.otherViews || 0) + 1; save();
    if (S.otherViews >= 4) { toast('该岗位刚刚已招满，为您推荐仍在招聘的岗位', 2600); location.replace('#/job/n13'); return; }
    if (S.otherViews >= 2 && !S.agentNudged) {
      S.agentNudged = true; save();
      setTimeout(() => { if (S.lv < 2 && !chatBusy) { openChat(); herSay([`您刚才看的几个岗位都招满了，现在还在招的是长夜园区夜班岗，方便的话可以看看～ <a data-job="n13" style="color:#13b16d;font-weight:bold;text-decoration:underline">点击查看 &gt;</a>`]); } }, 2400);
    }
  }
  if (is13 && S.lv < 2) setLv(2);
  if (is13) gal = [[cityImgs()[0],'园区 · 全景'], ['duty-room','值班室 · 夜间'], ['monitor-ghost','监控屏 · 画面'], ['guard-portrait','岗位 · 前任值守人员']];
  else gal = [[j.img,'园区'],['duty-room','值班室'],['monitor-ghost','监控室']];
  gi = 0; galSeen = {}; galSteps = 0;
  const reviews = is13 ? [
    ['用户7788','⭐⭐⭐','2026-11-02','工资确实按月发，没拖过。就是园区太安静了，晚上连虫叫都没有。'],
    ['小周','⭐⭐⭐⭐⭐','2026-10-12','刘主管人挺好，面试就聊了几句，让我今晚直接过去拿钥匙。效率挺高。'],
    ['Abby','⭐⭐⭐⭐','2026-09-03','在找工作的姐妹可以加这个群，里面有人分享内推消息，我这个岗就是群里看到的 → <a data-group style="color:#13b16d;text-decoration:underline">求职互助交流群</a>，群里挺热闹的。'],
    ['匿名用户','⭐⭐','2026-08-21','投过一次，记不清具体什么时候了。好像每年这个岗都在招。']] : [
    ['王','⭐⭐⭐⭐⭐','2026-11-02','岗位真实，结算及时，招聘官响应很快。'],
    ['用户2271','⭐⭐⭐⭐','2026-10-18','和描述基本一致，推荐。'],
    ['热心邻居','⭐⭐','昨天',`找工作可以加这个 <a data-group style="color:#13b16d;text-decoration:underline">求职互助交流群</a>，有人在里面分享岗位。`]];
  const desc13 = [
    '【岗位亮点】长期招聘，无需经验，当日可上岗。交接简单，工作物品留在值班室，直接取用即可。',
    '【工作内容】园区夜间巡查，每两小时一次。值班室内有监控屏与对讲机，熟悉一下就能上手。',
    '【工作时间】22:00 至次日 06:00，做一休一。具体以现场安排为准。',
    '【住宿】园区内单人间，水电全包。宿舍钥匙在值班室，入住前找主管领取。',
    '【薪资】5800 元/月，按月发放。主管说，工资不急，先住下来，安稳了再算。',
  ];
  const notes13 = {
    1:'<span class="late-reveal red-note">（巡查路线图在值班室抽屉第二层，第一层请勿打开）</span>',
    3:'<span class="late-reveal red-note">（入住时若房内已有行李，请勿询问，直接使用即可）</span>',
  };
  app.innerHTML = `<div class="main-wrap"><div class="crumb"><a href="#/">才聚招聘</a> &gt; <a href="#/list">${cityLabel()}招聘</a> &gt; <a>${oldDist()}</a> &gt; 夜班保安</div>
  <div class="detail">
    <div>
      <div class="d-title"><h1>${j.title}</h1>
        <div class="d-sub"><span>岗位编号：CJ2026110807</span><span>更新于：今天</span><span id="viewers">已有 14 人投递</span></div></div>
      <div class="gallery"><div class="g-big"><img id="gImg" src="${P(gal[0][0])}" alt=""><div class="g-cap" id="gCap">${gal[0][1]}</div><div class="g-arrow l" id="gL">‹</div><div class="g-arrow r" id="gR">›</div></div><div class="g-thumbs" id="gThumbs">${gal.map((g,i)=>`<img src="${P(g[0])}" data-i="${i}" class="${i?'':'on'}">`).join('')}</div></div>
      <div class="d-sec"><h3>岗位描述</h3><div class="d-desc">${is13?desc13.map((p,i)=>`<p>${p}${notes13[i]||''}</p>`).join(''):`<p>【岗位亮点】${j.title}，${j.tags.join('、')}。</p><p>【工作地点】园区门口即公交站，步行10分钟内到地铁。</p><p>【福利】包住、有社保，生活便利。<span class="late-reveal red-note">（宿舍为单人间，如房内已有他人物品请勿挪动）</span></p>`}</div></div>
      <div class="d-sec"><h3>配备物资</h3><div class="facil">${[
        ['🔦','手电筒',''],
        ['📻','对讲机','（夜间请勿回应呼叫）'],
        ['🛏','宿舍床位',''],
        ['🚪','值班室钥匙','（请勿转交他人）'],
        ['🪞','更衣镜','（最好不要使用）'],
        ['📹','监控屏','（画面仅供参考）'],
      ].map(([i,t,note])=>`<div class="${note?'with-note':''}"><i>${i}</i>${t}${note?`<small class="late-reveal">${note}</small>`:''}</div>`).join('')}</div></div>
      <div class="d-sec"><h3>位置及周边</h3><div class="map" id="map"><svg viewBox="0 0 1200 280" preserveAspectRatio="none"><rect width="1200" height="280" fill="#e9eef1"/><path d="M0 140H1200M600 0V280M0 60L1200 230M300 0V280M900 0V280" stroke="#fff" stroke-width="14"/><path d="M0 140H1200M600 0V280" stroke="#ffd98a" stroke-width="8"/><rect x="640" y="160" width="120" height="70" fill="#d6ead8"/></svg>
        <span class="pin red" style="left:50%;top:48%">${is13?'长夜园区':j.area.split('-')[1]}</span><span class="pin m" style="left:25%;top:45%">地铁站 650m</span><span class="pin m" style="left:72%;top:30%">菜市场 200m</span><span class="pin m" style="left:76%;top:72%">社区医院 500m</span><span class="pin m" id="mapExtra" style="display:none;left:38%;top:78%;background:#777"> </span><span class="pin m" style="left:15%;top:80%">小学 900m</span></div></div>
      <div class="d-sec"><h3>求职者评价（${is13?14:3}）</h3><div id="reviews">${reviews.map(r=>rev(...r)).join('')}</div>
        ${is13?'<a class="more-btn" id="moreRev">查看更多评价（10条）</a>':''}
      </div>
      <div class="d-sec"><h3>相似岗位推荐</h3><div class="grid">${getJobs().filter(x=>x.id!==id).slice(0,4).map(card).join('')}</div></div>
    </div>
    <div class="d-right">
      <div class="d-price"><span class="price" id="dPrice">${j.salary} <small>元/月</small></span><span class="pay">包住</span>${is13?'<span class="r">长期招聘</span>':''}</div>
      <div class="d-info"><p><span>岗位性质</span>全职</p><p><span>岗位类别</span>夜班保安 · ${j.floor}</p><p><span>班次</span>${j.dir}</p><p><span>住宿</span>${is13?'单人间':'可提供'}</p><p><span>到岗时间</span>随时到岗</p><p><span>面试时间</span>${is13?'晚上 21:00 后':'随时可面'}</p></div>
      <div class="agent ${is13?'bw':''}"><img id="agentImg" src="${P('hr-avatar')}" alt=""><div><b>刘主管</b><span class="lv">招聘官</span><small id="agentStat">好评率 98% · 近30天面试 ${is13?'14 次':'41 次'}</small><small>才聚招聘 · ${cityLabel()}${oldDist()}站</small></div></div>
      <div class="d-btns"><a class="btn" data-act="chat">在线咨询</a><a class="btn line" data-act="apply">立即报名</a></div>
      <div class="d-phone">☏ 400-878-6600 转 802</div>
    </div>
  </div></div>`;
  let galSteps2 = 0;
  const swapThumb = (idx,name)=>{const th=$(`#gThumbs img[data-i="${idx}"]`);if(th)th.src=P(name);};
  const show = (i, forceNext) => {
    clearTimeout(stayT); gi=(i+gal.length)%gal.length; galSteps++;
    let src=gal[gi][0], cap=gal[gi][1];
    // 留白细节：同一张监控图多看几次，发现画面里似乎多了个人影。不提示、不惊吓，几秒后恢复
    if (is13 && gi===2 && safeOver()) {
      galSeen[2]=(galSeen[2]||0)+1;
      if (forceNext || galSeen[2]>=3) { src='monitor-ghost'; cap='监控屏 · 画面'; swapThumb(2,src); }
      else if (galSeen[2]>=2) { stayT=setTimeout(()=>{ if(gi!==2||!$('#gImg'))return; $('#gImg').src=P('monitor-ghost'); swapThumb(2,'monitor-ghost'); },3200); }
    }
    $('#gImg').src=P(src); $('#gCap').textContent=cap;
    $$('#gThumbs img').forEach((t,k)=>t.classList.toggle('on',k===gi));
    act(0.5);
  };
  galSeen[2]=1;
  $('#gL').onclick=()=>show(gi-1); $('#gR').onclick=()=>show(gi+1);
  $$('#gThumbs img').forEach(t=>t.onclick=()=>show(+t.dataset.i));
  const more=$('#moreRev');
  if(more) more.onclick=()=>{
    const t=today();
    $('#reviews').insertAdjacentHTML('beforeend',[
      ['小林','⭐⭐⭐⭐⭐','2026-11-20','签了，明天上岗，终于有份稳定的工作 🏠'],
      ['用户9055','⭐⭐','2026-11-21','值班室的排班表上，我的名字比我入职那天早了一个月。也许是我记错了。'],
      ['用户9055','⭐⭐','2026-11-21','监控画面我截了图，第二天再看，截图里多了一个人。也许是压缩的问题。'],
      ['用户9055','⭐⭐','2026-11-22','我好像在哪见过群里的那几个人。想不起来了。'],
      ['小林','⭐⭐⭐⭐⭐','2026-11-22','挺好的，包住，不用操心别的。'],
      ['小林','⭐⭐⭐⭐⭐','2026-11-22','挺好的，包住，不用操心别的。'],
      ['小林','⭐⭐⭐⭐⭐',t,'我挺好的，别找我。'],
      ['用户3120','⭐⭐⭐',t,'有没有人和我一样，投完这个岗之后，求职群里就一直显示 14 个人在线？'],
      ['刘主管','⭐⭐⭐⭐⭐',t,'岗位一直在这里，需要人来。'],
      ...(S.from?[[S.from,'⭐⭐⭐⭐⭐','刚刚','我上岗了，这里挺好的。你也来吧。']]:[]),
    ].map(r=>rev(...r)).join(''));
    more.remove(); act(1); if(S.lv>=2){SFX.ding();clue('reviews');}
  };
  // 解谜链入口：评价区红雨衣照片、更衣镜、监控屏
  if(window.PZ) setTimeout(()=>PZ.decorateDetail(), 60);
}
function rev(n,star,d,t){return `<div class="review"><div class="av" style="background:${/9055|3120/.test(n)?'#8a8a8a':'#9fc4b2'}">${n[0]}</div><div><b>${n.length<3?n+'**':n}</b><span class="star">${star}</span><span class="date">${d}</span><p>${t}</p></div></div>`;}

/* ---------- 客服聊天（平静里的越界） ---------- */
const chat=$('#chat'), chatBody=$('#chatBody');
let chatOpened=false, chatBusy=false;
function chatMsg(html,who='her'){
  const el=document.createElement('div');el.className='msg '+(who==='me'?'me':who==='sys'?'sys':'');
  el.innerHTML=who==='her'?`<img class="av" src="${P('hr-avatar')}"><div class="bub">${html}</div>`:`<div class="bub">${html}</div>`;
  chatBody.appendChild(el);chatBody.scrollTop=1e6;
}
async function herSay(lines){
  chatBusy=true;
  for(const l of lines){
    const ty=document.createElement('div');ty.className='msg typing';ty.innerHTML=`<img class="av" src="${P('hr-avatar')}"><div class="bub">对方正在输入…</div>`;
    chatBody.appendChild(ty);chatBody.scrollTop=1e6;
    await wait(650+Math.min(l.length,30)*40+(S.lv>=3?500:0));
    ty.remove();chatMsg(l);SFX.ding();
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
  bar.innerHTML=`<img src="${P('hr-avatar')}"><div class="cb-t"><b>刘主管 <em>刚刚 · 点击回复</em></b><p>${plain}</p></div><span class="cb-x">×</span>`;
  bar.onclick=e=>{bar.remove();if(!e.target.classList.contains('cb-x'))openChat(true);};
  document.body.appendChild(bar);clearTimeout(bar._t);bar._t=setTimeout(()=>bar.remove(),7500);
}
function openChat(force){
  if(body.classList.contains('in-truth'))return; // 真相页禁止弹出聊天窗
  if(isMob()&&!force&&!chat.classList.contains('open')){
    refreshChatHead();
    if(!chatOpened){chatOpened=true;chatMsg(`${today()} ${nowStr()}`,'sys');herSay(['您好，我是招聘官刘主管 😊','关于岗位有问题可以直接问我。']);setUnread(unread+1);notifyBar('您好，关于岗位有问题可以直接问我');}
    renderQuick();return;
  }
  chat.classList.add('open');setUnread(0);const bar=$('.chat-bar');if(bar)bar.remove();refreshChatHead();
  if(!chatOpened){chatOpened=true;chatMsg(`${today()} ${nowStr()}`,'sys');herSay(['您好，我是招聘官刘主管 😊','关于岗位有问题可以直接问我。']);}
  renderQuick();
}
function refreshChatHead(){
  $('#chatStatus').textContent=S.lv>=3?'最后在线：昨天':'才聚招聘官 · 在线';
}
const QA={
  '岗位还在吗？':[['在的，一直都在招，随时可以来。']],
  '工资多少？':[['5800，按月发。主管说工资不急，先住下来。']],
  '宿舍几个人住？':[['单人间。上一位同事的东西还没来得及收，您需要的话可以清理一下。']],
  '面试在几点？':[['晚上九点以后，白天我不在园区。']],
  '上一位同事呢？':[['调岗了。'],['调岗了，具体不清楚。']],
};
const FREE=[['好的，我帮您记一下。'],['您是一个人过来吗？'],['那正好，宿舍是单人间。'],['留个称呼吧，我给您登记上。']];
const FREE3=()=>[[`这么晚了还在看岗位呀`],['您那边几点了？'],['没关系，我们这边一直是晚上。'],['您来过一次了吧，我有点印象。'],['不用记路，来过就认得了。'],['门开着，直接进来就行。']];
let freeI=0,free3I=0;
function renderQuick(){
  const qs=S.lv>=3?['上一位同事呢？','我不投了','工资多少？','面试在几点？']:Object.keys(QA);
  $('#chatQuick').innerHTML=qs.map(q=>`<span>${q}</span>`).join('');
  $$('#chatQuick span').forEach(s=>s.onclick=()=>userSay(s.textContent));
}
function userSay(text){
  if(!text.trim()||chatBusy)return;
  chatMsg(text.replace(/</g,'&lt;'),'me');S.chat++;save();act();
  if(S.lv===2&&S.chat>=2)clue('chat');
  // 苏婉私聊解谜模式
  if(S.dmChat && !S.dmDone && window.PZ){
    herSay(PZ.dmReply(text));
    return;
  }
  let r;
  if(text==='我不投了')r=S.lv>=3?['没关系，登记已经做了。','您今晚应该会过来的。']:['好的，那我先把您的简历留着。','有合适的再联系您。'];
  else if(QA[text])r=QA[text][S.lv>=3&&QA[text][1]?1:0];
  else if(S.lv>=3)r=FREE3()[free3I++%6];
  else r=FREE[freeI++%FREE.length];
  herSay(r);
}
$('#chatSend').onclick=()=>{userSay($('#chatInput').value);$('#chatInput').value='';};
$('#chatInput').onkeydown=e=>{if(e.key==='Enter')$('#chatSend').click();};
$('#chatX').onclick=()=>chat.classList.remove('open');

/* ---------- 报名问卷（平静里的越界） ---------- */
function apply(){
  if(S.applied)return applyDone();
  const m=modal(`<span class="m-x">×</span><div class="m-h">报名登记 · 长夜园区 夜班保安</div><div class="m-b">
    <div class="f"><label>您的称呼</label><input id="aName" placeholder="如：张先生 / 李女士" maxlength="10"></div>
    <div class="f"><label>手机号码</label><input id="aPhone" placeholder="请输入11位手机号" maxlength="11"></div>
    <div class="f"><label>可到岗时间</label><select><option>今晚 21:00 以后</option><option>今晚 22:00 以后</option><option>随时可以到岗</option></select></div>
    <div class="f"><label>入住人数</label><select><option>1 人</option><option>2 人</option><option>3 人及以上</option></select></div>
    <div class="m-btns"><a class="btn" id="aGo">提交报名</a></div><p style="font-size:12px;color:#aaa;margin-top:8px">提交即代表同意《才聚用户协议》与《隐私政策》</p></div>`);
  m.querySelector('#aGo').onclick=()=>{
    const n=m.querySelector('#aName').value.trim();
    if(!n){toast('请填写您的称呼');return;}
    S.name=n.slice(0,10);save();act(2);applyQ(0);
  };
}
const AQ=[
  ['您是否方便晚上工作？',['方便','不方便']],
  ['住处是否有多余的房间？',['有','没有']],
  ['宿舍是单人间，可以接受吗？',['可以','再想想']],
  ['巡查时如果排班表上已经有您的签名，您会怎么处理？',['继续巡查','先问一下主管']],
];
function applyQ(i){
  if(i>=AQ.length)return applyDone(true);
  const [q,opts]=AQ[i];
  const m=modal(`<div class="m-h">为了给您安排合适的班次，请确认（${i+1}/4）</div><div class="m-b"><p style="font-size:16px;margin:10px 0 16px">${q}</p><div class="opts">${opts.map(o=>`<span>${o}</span>`).join('')}</div></div>`);
  m.querySelectorAll('.opts span').forEach(s=>s.onclick=()=>{SFX.ding();applyQ(i+1);});
}
function applyDone(first){
  S.applied=true;save();
  modal(`<span class="m-x">×</span><div class="m-h" style="color:#13b16d">✔ 报名成功</div><div class="m-b">
    <p>${S.name}，您好！您的报名已提交。刘主管会在<b>今晚</b>与您联系，安排到岗事宜。</p>
    <p style="margin-top:8px;color:#666">值班室钥匙已为您准备好，到达后直接取用即可。</p>
    <p style="margin-top:8px;color:#999;font-size:13px">（您确定好一个人来了吗？）</p>
    <div class="m-btns"><a class="btn" onclick="document.getElementById('modalMask').classList.remove('open')">好的</a></div></div>`);
  if(first){SFX.ding();clue('apply');setTimeout(()=>{if(S.lv<3)setLv(3);},2600);}
}

/* ---------- 通用 UI ---------- */
let toastT=null;
function toast(msg,dur){const t=$('#toast');t.textContent=msg;t.classList.add('show');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('show'),dur||2400);}
function modal(html){const mask=$('#modalMask'),m=$('#modal');m.innerHTML=html;mask.classList.add('open');return m;}
function closeModal(){$('#modalMask').classList.remove('open');}

/* ---------- 阶段控制 ---------- */
function setLv(n){if(n<=S.lv)return;S.lv=n;S.lvAt=Date.now();S.actsAt=S.acts;save();applyLv(true);}
const inGroup=()=>location.hash==='#/group';
let commentNudgeDone = sessionStorage.getItem('caiju_comment_nudge') === '1';
function commentNudge(){
  const h=location.hash;
  if(commentNudgeDone||inGroup()||h==='#/duty'||h==='#/truth'||h==='#/job/n13')return; // 解谜子页面不弹评论引导
  if($('#modalMask').classList.contains('open')||chat.classList.contains('open'))return; // 不打断已有弹窗/对话
  commentNudgeDone=true;try{sessionStorage.setItem('caiju_comment_nudge','1');}catch(e){}
  modal(`<span class="m-x">×</span><div class="m-h" style="color:#13b16d">💬 有新评论</div><div class="m-b">
    <p style="font-size:14px;line-height:1.7;color:#555">刚刚有人发布了新的评论，快去评论区看看吧</p>
    <p style="font-size:12px;color:#aaa;margin-top:6px">长夜园区 夜班保安 · 求职者评价</p>
    <div class="m-btns"><a class="btn" id="cGo">去看看</a><a class="btn line" id="cLater">稍后再说</a></div></div>`);
  const m=$('#modal');
  m.querySelector('#cGo').onclick=()=>{closeModal();location.hash='#/job/n13';setTimeout(()=>{const rv=$('#reviews');if(rv)rv.scrollIntoView({behavior:'smooth',block:'center'});},120);};
  m.querySelector('#cLater').onclick=closeModal;
  SFX.ding();
}
function check(){
  // 20 秒评论引导（在主站，安全期内也会弹，但只是普通社区提示，不含恐怖）
  if(!inGroup()&&!commentNudgeDone&&(Date.now()-enteredAt)/1000>=20)commentNudge();
  if(inGroup())return; // 群聊页专注体验，不推进主站阶段、不弹窗
  const t=(Date.now()-S.start)/1000;
  if(S.lv===0&&(S.acts>=2||t>18))setLv(1);
  else if(S.lv===1&&!S.forced&&(S.acts>=5||sinceLv()>32))forceRecommend();
  else if(S.lv===2&&(S.chat>=4||sinceLv()>70||S.acts-S.actsAt>=12))setLv(3);
}
function forceRecommend(){
  if(inGroup())return;
  S.forced=true;save();
  const m=modal(`<span class="m-x">×</span><img src="${P('duty-room')}" style="width:100%;height:200px;object-fit:cover"><div class="m-b">
    <p style="font-size:13px;color:#999">根据您的浏览记录，为您推荐</p><h3 style="margin:6px 0">长夜园区 夜班保安</h3>
    <p>${cityLabel()}${oldDist()} · <b style="color:#fe5b4c;font-size:20px">5800</b> 元/月 · 包住</p>
    <div class="m-btns"><a class="btn" data-job="n13" onclick="document.getElementById('modalMask').classList.remove('open')">查看岗位</a></div></div>`);
}
let applied=-1;
function applyLv(changed){
  // 安全期内只呈现"正常招聘站"外观：视觉等级最高到 1，恐怖文案/音频全部不启用
  const lv=S.lv, visLv=safeOver()?lv:Math.min(lv,1);
  body.classList.remove('lv0','lv1','lv2','lv3','lv4','lv5','revealed');
  body.classList.add('lv'+visLv);
  if(safeOver())body.classList.add('revealed');
  document.documentElement.dataset.lv=String(visLv);
  const msgs=[`用户 186****2271 刚刚报名了 ${cityInfo().c[0]} 岗位`,'用户 135****8812 领取了 200元 新人礼包',`用户 139****7788 刚刚报名了 长夜园区 夜班保安`,`用户 177****3390 刚刚报名了 ${cityInfo().c[1]} 岗位`];
  if(visLv>=2)msgs.push('用户 138****3120 刚刚报名了 长夜园区 夜班保安','用户 138****3120 刚刚报名了 长夜园区 夜班保安');
  if(visLv>=3)msgs.splice(0,8,`用户 ${visitName()} 正在浏览 长夜园区 夜班保安`,`用户 林 已上岗 长夜园区 夜班保安`,`用户 刘主管 已上岗 长夜园区 夜班保安`,`用户 ${visitName()} 即将上岗 长夜园区 夜班保安`);
  if(S.ended)msgs.unshift(`用户 ${visitName()} 已成功上岗 长夜园区 夜班保安，给出了五星好评`);
  $('#tickerTrack').innerHTML=msgs.map(m=>`<span>${m}</span>`).join('');
  $('#ticker').classList.toggle('show',visLv>=1||S.ended);
  $('#icp').textContent='ICP备15032889号-6';
  $('#cityName').textContent=cityLabel();
  $('#appbarTxt').innerHTML=visLv>=3?'下载才聚APP，<b>岗位长期有效，随时欢迎</b>':'下载才聚APP，找工作更方便，新用户注册领 <b>200元</b> 求职礼包';
  $('#searchInput').placeholder=visLv>=3?'搜索岗位、公司或园区名':'请输入职位、公司或园区名';
  document.title=visLv>=3?'长夜园区 夜班保安 5800元/月 - 才聚招聘':S.ended?`【${cityLabel()}招聘】长夜园区 5800元/月 包住 - 才聚招聘`:`【${cityLabel()}急招夜班保安】5800元/月 包住 - 才聚招聘`;
  refreshChatHead();
  if(!changed||applied===lv){applied=lv;return;}
  applied=lv;
  if(lv===1&&!S.tip){
    S.tip=true;save();
    setTimeout(()=>{if(S.lv!==1||inGroup())return;const d=document.createElement('div');d.className='float-tip';d.innerHTML=`<span class="x">×</span><img src="${P('duty-room')}"><div>🔥 捡漏提醒：<b>长夜园区 夜班保安 5800元/月</b><br><small style="color:#fe5b4c">包住 · 无需经验 · 点击抢看 &gt;</small></div>`;d.onclick=e=>{d.remove();if(!e.target.classList.contains('x'))location.hash='#/job/n13';};document.body.appendChild(d);SFX.ding();},3400);
  }
  if(lv===2){
    setTimeout(()=>{if(S.lv===2&&!chat.classList.contains('open')){openChat();}},18000);
  }
  if(lv===3&&safeOver())enterLv3();
  if((lv===1||lv===2)&&(location.hash===''||location.hash==='#'||location.hash==='#/'))home();
}
/* 五条核心线索：红雨衣 / 工号04 / 陈国栋 / 1983-2004 / 23:47 */
const CORE_CLUES = ['raincoat','badge04','chen','year','time2347'];
const CLUE_LABEL = { raincoat:'红雨衣', badge04:'工号 04', chen:'陈国栋', year:'1983—2004', time2347:'23:47' };
const clueCount = () => CORE_CLUES.filter(k => (S.clues||[]).includes(k)).length;
const allClues = () => clueCount() >= CORE_CLUES.length;
function clue(k, silent){
  if(!Array.isArray(S.clues))S.clues=[];
  if(!S.clues.includes(k)){
    S.clues.push(k);
    // 拿到红雨衣 → 解锁更衣镜；拿到工号04 → 开启苏婉私聊
    if(k==='raincoat')S.mirrorUnlocked=true;
    if(k==='badge04')S.dmChat=true;
    save();applyLv(false);
    if(!silent){
      SFX.ding(true);
      toast(`发现线索：${CLUE_LABEL[k]||'新的信息'}`);
    }
    // 线索驱动的恐怖强度：每多一条线索，页面错乱加剧
    document.documentElement.dataset.clues=String(clueCount());
    if(allClues()&&!S.truthShown)onAllClues();
  }
}
function onAllClues(){
  // 五条线索集齐：开启终局交互入口（在值班室出现"确认值守"按钮）
  toast('所有线索已集齐，回到值班室完成最后的确认');
  SFX.whisper(2.2,.2);SFX.speak('都找齐了。你该回值班室了。',{rate:.72,pitch:.5});
  // 线索集齐 → 强交互强度拉满（但仍限时可恢复）
  if(window.HARD)HARD.setIntensity(5);
  if(location.hash==='#/duty'&&window.PZ)PZ.dutyRoom();
}

/* ---------- 供 puzzle.js / effects.js 调用的桥接 API ---------- */
window.APP_API = {
  getState: () => S,
  setState: (patch) => { Object.assign(S, patch); save(); },
  hasClue: (k) => Array.isArray(S.clues) && S.clues.includes(k),
  addClue: (k) => clue(k),
  allClues: () => allClues(),
  safeOver: () => safeOver(),
  toast: (m) => toast(m),
  modal: (html) => modal(html),
  closeModal: () => closeModal(),
  openChat: () => openChat(true),
  herSay: (lines) => herSay(lines),
  renderQuick: () => renderQuick(),
  setChatIdentity: (kind, name, gray) => {
    const img=$('#chatAvatar'), nm=$('#chatName'), st=$('#chatStatus');
    if(img){ img.src=P(kind==='suwan'?'suwan':'hr-avatar'); if(gray)img.style.filter='grayscale(1) contrast(1.15)'; }
    if(nm)nm.textContent=name||'刘主管';
    if(st)st.textContent=kind==='suwan'?'最后在线：昨天':'才聚招聘官 · 在线';
    if($('#chat'))$('#chat').classList.toggle('dm',!!gray);
  },
  showTruth: () => showTruth(),
};

/* ---------- 第3阶段：细节的错乱（无言，不弹窗不突脸） ---------- */
function enterLv3(){
  SFX.init();SFX.droneOn(.6);SFX.musicBox(true,.04);
  body.classList.add('flicker');setTimeout(()=>body.classList.remove('flicker'),500);
  if(location.hash.startsWith('#/job/n13')){
    setTimeout(()=>{
      const st=$('#agentStat');if(st)st.textContent='近30天面试 14 次 · 上岗 0 人';
      const me=$('#mapExtra');if(me){me.style.display='';me.textContent=' ';}
      const vw=$('#viewers');if(vw)vw.textContent='已有 14 人投递 · 4 人在岗';
    },1200);
  }
  setTimeout(()=>{openChat();if(!chatBusy)herSay([`${visitName()}，您之前是不是投过这个岗位？`,'没关系，再登记一次就好。']);renderQuick();},4200);
  setTimeout(()=>{if(S.lv===3&&!S.groupVisited&&!chatBusy){openChat();herSay(['群里有人讨论这个岗位，挺方便的。<br><a data-group style="color:#13b16d;font-weight:bold;text-decoration:underline">求职互助交流群 →</a>']);}},17000);
}
document.addEventListener('visibilitychange',()=>{
  if(S.lv<2)return;
  if(document.hidden){titleSaved=document.title;document.title='(1) 您有一条新消息';}
  else{titleSaved=document.title;document.title=titleSaved||document.title;if(S.lv>=3){toast('你回来了。');SFX.ding();}}
});
let titleSaved='';
/* 静默的错乱：只改数字与时间，不出现血字、鬼脸、尖叫 */
const quietGlitch=()=>{
  if(!safeOver())return; // 安全期：一切正常
  const v=$('#viewers');
  if(v&&location.hash.includes('n13')&&Math.random()<.10)v.textContent=rnd(['已有 14 人投递','已有 4 人投递','已有 14 人投递 · 4 人在岗','已有 14 人投递']);
  if(S.lv>=3&&Math.random()<.14){
    const dates=$$('#reviews .date');if(dates.length){const d=rnd(dates);d.textContent=rnd([today(),'刚刚','2026-11-22']);}
  }
  if(S.lv>=3&&Math.random()<.06){body.classList.add('flicker');SFX.staticBurst(.12,.06);setTimeout(()=>body.classList.remove('flicker'),320);}
  if(S.lv>=3&&Math.random()<.05)SFX.knock(2,.4,.18);
  if(Array.isArray(S.clues)&&S.clues.length>=1&&Math.random()<.02){body.classList.add('flicker');setTimeout(()=>body.classList.remove('flicker'),320);}
};
let safeFlushed=false;
function flushSafe(){
  if(safeFlushed||!safeOver())return;
  safeFlushed=true;
  applyLv(false);           // 切换视觉等级：显现红色提示、异化文案、噪点暗角
  if(S.lv>=3)enterLv3();    // 补上第3阶段的音频与引导
  if(!inGroup())toast('您浏览的岗位有新动态');
}
setInterval(()=>{
  check();flushSafe();quietGlitch();
  // 强交互强度 = 线索数（0..5），随时间也缓慢爬升
  if(window.HARD){
    const climb = (Date.now()-enteredAt)/1000 > 100 ? 1 : 0;
    HARD.setIntensity(Math.min(5, clueCount()+climb));
    const maskOpen=$('#modalMask').classList.contains('open')||$('#forceMask').classList.contains('on')||$('#jumpLayer').classList.contains('on');
    const onTruth=location.hash==='#/truth';
    if(safeOver()&&!maskOpen&&!onTruth){
      HARD.maybe();                                   // 限时强交互（自动恢复）
      if(clueCount()>=2&&Math.random()<0.06&&window.FX)FX.randomSound(); // 随机音效
    }
  }
},1000);

/* 噪点画布（很淡） */
const nc=$('#noise'),nx=nc.getContext('2d');
function noiseLoop(){
  if(S.lv>=3||document.documentElement.dataset.clue==='1'){
    nc.width=200;nc.height=112;const id=nx.createImageData(200,112);const d=id.data;
    for(let i=0;i<d.length;i+=4){const v=Math.random()*255;d[i]=d[i+1]=d[i+2]=v;d[i+3]=Math.random()*50;}
    nx.putImageData(id,0,0);
  }
  setTimeout(()=>requestAnimationFrame(noiseLoop),80);
}
noiseLoop();

/* ---------- 求职互助交流群（无言的恐惧 · 核心支线） ---------- */
let gTimers=[], gOnlineIv=null, gStart=0, gStage=-1, gMourningIv=null, gKicked=false;
function stopGroup(){
  gTimers.forEach(clearTimeout);gTimers=[];
  if(gOnlineIv){clearInterval(gOnlineIv);gOnlineIv=null;}
  if(gMourningIv){clearInterval(gMourningIv);gMourningIv=null;}
}
function gSay(name,text,sys){
  const box=$('#gMsgs');if(!box)return;
  const el=document.createElement('div');
  if(sys){el.className='g-sys';el.textContent=text;}
  else{
    el.className='g-msg';
    const mourn = /\[奠\]$/.test(name);
    el.innerHTML=`<div class="g-av" style="background:${mourn?'#4a4a4a':(name[0]==='*'?'#555':'#7ba98f')}">${name[0]}</div><div class="g-meta"><b class="${mourn?'mourn-name':''}">${name}</b><span>${nowStr()}</span><p class="${mourn?'mourn-text':''}">${text}</p></div>`;
  }
  box.appendChild(el);box.scrollTop=1e6;
}
function gSchedule(items){items.forEach(([sec,fn])=>gTimers.push(setTimeout(fn,sec*1000)));}
function groupRoom(){
  stopGroup();
  S.groupVisited=true;save();
  SFX.init();
  gKicked = !!S.groupKicked;          // 是否曾被踢出（再次进群走"奠"模式）
  app.innerHTML=`<div class="main-wrap"><div class="crumb"><a href="#/">才聚招聘</a><span>›</span>求职互助交流群</div>
    <div class="group-wrap">
      <div class="group-head"><div class="g-title"><b>求职互助交流群</b><small>找工作 · 内推 · 经验分享</small></div><div class="g-online">在线 <b id="gOnline">14</b> 人</div></div>
      <div class="g-msgs" id="gMsgs"><div class="g-sys">你已加入群聊</div></div>
      <div class="g-input"><input id="gInput" placeholder="说点什么…"><button id="gSend">发送</button></div>
    </div>
    <p style="text-align:center;color:#bbb;font-size:12px;margin-top:14px">本群由求职者自发建立，信息仅供参考　·　<a href="#/" style="color:#999">返回招聘首页</a></p>
  </div>`;
  gStart=Date.now();
  const online=$('#gOnline');
  $('#gSend').onclick=()=>sendGroup();
  $('#gInput').onkeydown=e=>{if(e.key==='Enter')sendGroup();};

  /* ===== 再次进群：全员带 [奠]，话看似正常却不是人能说出的逻辑 ===== */
  if(gKicked){gStage=9;startMourning(online);return;}

  /* ===== 首次进群 ===== */
  gStage=0;
  const s1=[
    [1.0,()=>gSay('小陈','有没有人面过长夜园区那边？那个夜班岗')],
    [2.6,()=>gSay('阿May','我投了，工资给得挺高，5800还包住')],
    [4.2,()=>gSay('老周','夜班是熬人，不过这个价在同城算可以了')],
    [6.0,()=>gSay('小陈','面试在晚上九点以后，有点奇怪，不过算了')],
    [8.0,()=>gSay('阿May','有人一起去吗，我一个人有点怕')],
    [10.0,()=>gSay('老周','去了再说呗，先投了')],
  ];
  // 阶段二：人数异常跳动——红色 + 扭曲
  const s2=[
    [14,()=>{gStage=2;online.classList.add('glitch');gSay('小陈','你们看在线人数，怎么一会儿14一会儿4的');SFX.staticBurst(.1,.05);}],
    [16,()=>gSay('阿May','群里一直显示14个人在线啊，可能卡了')],
    [18,()=>gSay('老周','可我数了下，说话的就我们三个')],
    [20,()=>gSay('用户9055','你们谁在现实里见过群里的人？')],
    [22,()=>gSay('小陈','我好像昨天就加过这个群了，但记录里没有')],
    [24,()=>gSay('阿May','主管让我今晚过去拿钥匙，说东西都准备好了')],
  ];
  // 阶段三：定格 99999，平静里的越界
  const s3=[
    [30,()=>{gStage=3;if(gOnlineIv)clearInterval(gOnlineIv);gOnlineIv=null;online.classList.remove('glitch');online.textContent='99999';online.classList.add('huge');gSay('老周','人数怎么变成99999了');SFX.knock(1,.3,.16);}],
    [32,()=>gSay('阿May','别刷了，越看越不对劲')],
    [34,()=>gSay('用户9055','我刚才发的消息被撤回了，但我没撤回过')],
    [36,()=>gSay('小陈','有个人头像和我的一样')],
    [38,()=>gSay('老周','这个岗好像去年就有人投过，也是这个价')],
    // 质疑 → 被踢
    [43,()=>{gSay('用户3120','这个群到底有多少人？你们谁能给我个准话');}],
    [46,()=>{gSay('小陈','你问这个干什么');}],
    [49,()=>{gSay('系统','因账号异常，您已被移出群聊');SFX.knock(2,.4,.2);groupKick();}],
  ];
  gSchedule([...s1,...s2,...s3]);

  // 人数闪烁：14 秒起在 4 / 14 之间来回（异常态）
  gTimers.push(setTimeout(()=>{
    let n=0;gOnlineIv=setInterval(()=>{online.textContent=(n++%2)?'4':'14';online.classList.toggle('glitch');},620);
  },14000));
}
/* 被踢出：强制离开聊天频道 */
function groupKick(){
  S.groupKicked=true;S.groupLocked=true;save();
  stopGroup();
  // 强交互：被踢瞬间来一次强制刷新 + 红色渗染（限时自动恢复）
  if(window.HARD){ setTimeout(()=>{HARD.forceReload(2000);},500); setTimeout(()=>{if(window.FX)FX.bleed(1400);},1400); }
  setTimeout(()=>{
    chat.classList.remove('open');
    modal(`<span class="m-x">×</span><div class="m-h">系统通知</div><div class="m-b">
      <p style="font-size:14px;line-height:1.7;color:#555">因账号异常，您已被移出群聊。</p>
      <p style="font-size:12px;color:#aaa;margin-top:6px">刚才群里有人想和您单独说话，请到「在线客服」查看。</p>
      <div class="m-btns"><a class="btn" id="kickBack">去查看消息</a></div></div>`);
    const kb=$('#kickBack');if(kb)kb.onclick=()=>{closeModal();location.hash='#/';setTimeout(()=>{if(window.PZ)PZ.startDM();},500);};
  },2600);
}
/* 再次进群：[奠] 模式——语气正常、语义错位，像人又不是人在说话 */
function startMourning(online){
  online.textContent='14';online.classList.remove('glitch','huge');
  gSay('系统','你已重新加入群聊');
  const lines=[
    ['小陈[奠]','大家早，今天也来找工作了吗'],
    ['阿May[奠]','我昨天就投了，今天又投了一次，很稳'],
    ['老周[奠]','工资5800，按月发，我每个月都拿到两次'],
    ['用户9055[奠]','这个群一直都是14个人，刚刚好'],
    ['小陈[奠]','我认识你们每一位，我们也从没见过'],
    ['阿May[奠]','面试在晚上九点以后，我已经面完了，还没开始'],
    ['老周[奠]','主管人很好，他让我别走，我就没走'],
    ['用户9055[奠]','刚才谁在说话？我没有说话'],
    ['小陈[奠]','宿舍是单人间，里面已经有一个人了，正好作伴'],
    ['阿May[奠]','我把简历投了，简历也把我投了'],
    ['老周[奠]','你们慢慢聊，我在这儿等下一位'],
    ['用户9055[奠]','今天几号来着？今天是入职那天'],
    ['小陈[奠]','不要开灯，这里一直亮着'],
    ['阿May[奠]','我挺好的，你们也挺好的，大家都挺好的'],
    ['老周[奠]',`${visitName()}来过很多次了，每次都是第一次`],
    ['用户9055[奠]','群里没有人，所以在线14人'],
  ];
  let i=0;
  const push=()=>{const [n,t]=lines[i%lines.length];gSay(n,t);i++;};
  push();push();
  gMourningIv=setInterval(push,3400);
}
function sendGroup(){
  const inp=$('#gInput');if(!inp)return;const v=inp.value.trim();if(!v)return;
  inp.value='';
  const el=document.createElement('div');el.className='g-msg';
  const dispName = gKicked ? `${visitName()}[奠]` : visitName();
  el.innerHTML=`<div class="g-av" style="background:${gKicked?'#4a4a4a':'#c9a227'}">${visitName()[0]}</div><div class="g-meta"><b class="${gKicked?'mourn-name':''}">${dispName}</b><span>${nowStr()}</span><p class="${gKicked?'mourn-text':''}">${v.replace(/</g,'&lt;')}</p></div>`;
  $('#gMsgs').appendChild(el);$('#gMsgs').scrollTop=1e6;
  gTimers.push(setTimeout(()=>{
    const replies=gKicked?['你一直都在','这句话你刚才说过','我也想这么说','你今天来了几次了','好的，收到，一直在']
      :gStage>=3?['在的','一直在','大家都来了','这里一直有位置','你不用走了']
      :gStage>=2?['嗯','你说','我也看到了','这群人真多']
      :['收到','好的','我也是看到群里分享来的','欢迎欢迎'];
    gSay(gKicked?rnd(['小陈[奠]','阿May[奠]','老周[奠]']):rnd(['小陈','阿May','老周']),rnd(replies));
  },900+Math.random()*900));
}

/* ---------- 真相页：集齐线索后，完整讲述整个故事 ---------- */
function showTruth(){
  S.truthShown=true;S.ended=true;save();
  chat.classList.remove('open');stopGroup();
  body.classList.add('in-truth');
  $$('.topbar,.header,.footer,.sidebar,.appbar').forEach(e=>e.style.display='none');
  $('#ticker').classList.remove('show');
  document.title='长夜园区 · 值班记录';
  window.scrollTo(0,0);
  const name=visitName();
  const app=$('#app');
  app.innerHTML=`<div class="truth">
    <div class="truth-head">
      <div class="seal-mini">内部档案 · 阅后归档</div>
      <h1>长夜园区 · 值守记录</h1>
      <p>你找齐了所有线索。下面是这里真正发生的事。</p>
    </div>
    <div class="truth-sec" id="ts1">
      <h3>一、这个岗位</h3>
      <p>长夜园区从来没有真正的夜班保安编制。你看到的招聘信息，年复一年地挂在那里。</p>
      <p>每一位来应聘的人，都会在上岗后的某个夜里“留下”——不是离职，是<span class="em">留在了园区里</span>：成为监控画面里多出的那一个，成为求职群里名字后带 [奠] 的那一个，成为宿舍里没来得及收走的行李。</p>
      <p>岗位于是永远空着，永远在招下一个人。所谓“包住”，是包你<span class="em">一直住下去</span>。</p>
    </div>
    <div class="truth-sec" id="ts2">
      <h3>二、苏婉与陈国栋</h3>
      <div class="truth-photos">
        <figure><img src="${P('memorial')}" alt=""><figcaption>值班室相框里的两张旧照片</figcaption></figure>
      </div>
      <p>陈国栋，1983—2004，长夜园区的第三任夜班保安。他上岗的第一夜之后，就再没人见过他。主管说“调岗了”。</p>
      <p>苏婉，1985—2004，是他的妻子。她不信“调岗”这句话，穿着那件红色雨衣应聘进来，想自己找。<span class="em">她找了很多个夜</span>，最后在更衣镜前照了一整夜。第二天，没有人看见她离开。</p>
    </div>
    <div class="truth-sec" id="ts3">
      <h3>三、14 与 4</h3>
      <p>求职群永远显示 <span class="em">14</span> 人在线，但真正还会说话的只有 <span class="em">4</span> 个。另外 10 个，是“留下的人”。</p>
      <p>苏婉不是要害谁。她只是在<span class="em">辨认</span>——她认定每个新来的保安里，有一个是陈国栋，或者知道他去了哪里。所以她凑近每一张新脸，平静地问一句：“你见过陈国栋吗？”</p>
      <p>被她看清的人，就留在了这里。刘主管也是留下的人之一，他负责把新人“引”进来——所以他说“工资不急，先住下来”“门开着，直接进来就行”。</p>
      <p>最残忍的是：<span class="em">她找了二十年，要找的人其实早在她之前就留下了，就在她身边，她却认不出来。</span></p>
    </div>
    <div class="truth-sec" id="ts4">
      <h3>四、你会成为下一任</h3>
      <p>监控里 23:47 的那个红衣身影，值班日志最后一页越来越淡的字迹，排班表上比你入职早一个月的名字——都是同一个人留下的痕迹。</p>
      <p>红雨衣会一直挂在值班室，交给下一个来的人。求职群里，很快会多出一个带 [奠] 的名字。</p>
      <div class="truth-photos">
        <figure><div class="replace">照片待上传<b>${name}</b></div><figcaption>下一位值守人员</figcaption></figure>
      </div>
    </div>
    <div class="truth-final" id="truthFinal">你在镜子里看到的，<br>是下一个正在找他的人。</div>
    <div class="truth-actions" id="truthActions">
      <a class="primary" id="truthRestart">重新投递</a>
      <a id="truthShare">把这个岗位推荐给朋友</a>
    </div>
  </div>`;
  if(SFX()){ SFX().stopAll(); SFX().droneOn(.4); }
  // 分段揭示靠 CSS 动画自动完成；这里只逐段配零星音效
  let i=0;
  const ambiance=()=>{ if(i<4){ if(window.FX)FX().randomSound(); i++; setTimeout(ambiance,1100); } };
  setTimeout(ambiance,700);
  $('#truthRestart').onclick=()=>{
    body.classList.remove('in-truth');
    if(SFX())SFX().stopAll();
    // 循环重置：回到首页，但"上一位同事的东西"变成了你的
    S.lv=0;S.ended=false;S.truthShown=false;S.clues=[];S.applied=false;S.chat=0;
    S.acts=0;S.dialogs=0;S.groupVisited=false;S.groupKicked=false;S.groupLocked=false;
    S.dmChat=false;S.dmDone=false;S.mirrorUnlocked=false;S.dutyVisited=false;S.photoSeen=0;
    S.lvAt=Date.now();S.start=Date.now();save();
    $$('.topbar,.header,.footer,.sidebar,.appbar').forEach(e=>e.style.display='');
    document.documentElement.style.filter='';applied=-1;chatOpened=false;chatBody.innerHTML='';
    location.hash='#/';route();
    setTimeout(()=>toast('上一位同事的东西，还没来得及收。'),900);
  };
  $('#truthShare').onclick=()=>{
    const url=location.href.split('#')[0]+'?from='+encodeURIComponent(name)+'#/';
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(url).then(()=>toast('链接已复制')).catch(()=>toast(url));
    else toast(url);
  };
}

/* ---------- 结局（无言：一条平静的登记通知） ---------- */
async function ending(){
  S.lv=5;S.ended=true;save();
  chat.classList.remove('open');stopGroup();
  $$('.topbar,.header,.footer,.sidebar,.appbar').forEach(e=>e.style.display='none');
  document.title='才聚招聘 · 登记完成';
  window.scrollTo(0,0);
  app.innerHTML=`<div class="end">
    <div class="end-card quiet">
      <div class="q-icon">✔</div>
      <h2>登记完成</h2>
      <p><b>${visitName()}</b>，您的信息已录入。</p>
      <p>岗位：长夜园区 · 夜班值守</p>
      <p>值班期：自 <u>${today()}</u> 起</p>
      <p>班次：<u>${nowStr()}</u> 起，每晚 22:00 — 次日 06:00</p>
      <p>备注：排班已生成，无需再次投递。</p>
    </div>
    <div class="quiet-note">请按时到岗。值班室钥匙已备好，门没有锁。</div>
    <div class="typer quiet" id="typer"></div>
    <div class="quiet-foot"><a href="#/" id="backHome">回到招聘首页</a></div>
  </div>`;
  SFX.droneOn(.5);
  await wait(1200);SFX.ding();
  const txt='登记完成，欢迎入职。',ty=$('#typer');
  for(const ch of txt){if(ty)ty.textContent+=ch;await wait(160);}
  $('#backHome').onclick=()=>{
    SFX.stopAll();
    S.lv=0;S.ended=true;S.lvAt=Date.now();S.start=Date.now();S.acts=0;S.chat=0;S.dialogs=0;S.clues=[];S.otherViews=0;S.agentNudged=false;S.tip=false;S.forced=false;S.groupVisited=false;save();
    $$('.topbar,.header,.footer,.sidebar,.appbar').forEach(e=>e.style.display='');
    document.documentElement.style.filter='';applied=-1;chatOpened=false;chatBody.innerHTML='';
    location.hash='#/';route();
  };
}

/* ---------- 分享（低调） ---------- */
function copyText(txt){if(navigator.clipboard&&navigator.clipboard.writeText)return navigator.clipboard.writeText(txt).catch(()=>copyFallback(txt));return Promise.resolve(copyFallback(txt));}
function copyFallback(txt){const ta=document.createElement('textarea');ta.value=txt;ta.style.cssText='position:fixed;opacity:0';document.body.appendChild(ta);ta.select();try{document.execCommand('copy');}catch(e){}ta.remove;}
function showGroupTip(){modal(`<span class="m-x">×</span><div class="m-h">求职互助交流群</div><div class="m-b"><p style="font-size:13px;color:#666;line-height:1.7">这是一个求职者自发建立的交流群，群里会分享岗位信息。点击页面中的群链接即可加入。</p><div class="m-btns"><a class="btn" data-group onclick="document.getElementById('modalMask').classList.remove('open')">进入交流群</a></div></div>`);}

/* ---------- 事件绑定 ---------- */
document.addEventListener('click',e=>{
  const go=e.target.closest('[data-go]');if(go){location.hash=go.dataset.go;return;}
  const job=e.target.closest('[data-job]');if(job){location.hash='#/job/'+job.dataset.job;return;}
  if(e.target.closest('[data-group]')||e.target.closest('#groupFoot')){
    if(S.groupLocked){
      SFX.ding();
      modal(`<span class="m-x">×</span><div class="m-h">求职互助交流群</div><div class="m-b">
        <p style="font-size:14px;color:#666;line-height:1.8">该群聊正在维护中，暂时无法进入。</p>
        <p style="font-size:12px;color:#aaa;margin-top:6px">请留意您的私信消息。</p>
        <div class="m-btns"><a class="btn line" onclick="document.getElementById('modalMask').classList.remove('open')">知道了</a></div></div>`);
      return;
    }
    location.hash='#/group';return;
  }
  const actEl=e.target.closest('[data-act]');
  if(actEl){
    const a=actEl.dataset.act;
    if(a==='chat'){openChat();}
    else if(a==='apply'){apply();}
    else if(a==='group'){location.hash='#/group';}
    else if(a==='login'){modal(`<span class="m-x">×</span><div class="m-h">登录 / 注册</div><div class="m-b"><div class="f"><label>手机号</label><input id="lPhone" placeholder="请输入手机号"></div><div class="f"><label>验证码</label><input id="lCode" placeholder="请输入验证码"><a id="lSend" style="color:#13b16d;font-size:12px">获取验证码</a></div><div class="m-btns"><a class="btn" id="lGo">登录</a></div></div>`);const m=$('#modal');m.querySelector('#lSend').onclick=()=>toast('验证码已发送，请注意查收');}
    else if(a==='city'){const cities=['北京','上海','广州','深圳','杭州','成都','武汉','南京','重庆','西安','苏州','同城'];const m=modal(`<span class="m-x">×</span><div class="m-h">切换城市</div><div class="m-b"><div class="opts" style="gap:8px">${cities.map(c=>`<span data-city="${c}" style="${c===CITY?'border-color:#13b16d;color:#13b16d;font-weight:bold':''}">${c}</span>`).join('')}</div></div>`);m.querySelectorAll('[data-city]').forEach(s=>s.onclick=()=>{CITY=s.dataset.city;sessionStorage.setItem('caiju_city',CITY);closeModal();route();applyLv(false);});}
    else if(a==='top'){window.scrollTo({top:0,behavior:'smooth'});}
    else if(a==='app'){toast('请使用手机扫码下载才聚APP');}
    else if(a==='soon'){toast('该功能正在升级中，敬请期待～');}
    return;
  }
  if(e.target.id==='appbarX'){$('#appbar').style.display='none';}
  if(e.target.classList&&e.target.classList.contains('m-x'))closeModal();
});
$('#searchBtn').onclick=()=>{const q=$('#searchInput').value.trim();if(q){location.hash='#/list';setTimeout(()=>list(q),50);}else{location.hash='#/list';}};
$('#searchInput').onkeydown=e=>{if(e.key==='Enter')$('#searchBtn').click();};
window.addEventListener('hashchange',route);

/* ---------- 启动 ---------- */
route();applyLv(false);detectCity();
if(S.lv===3){document.addEventListener('click',function f(){SFX.init();SFX.droneOn(.6);SFX.musicBox(true,.04);document.removeEventListener('click',f);});}
// 报名后：引导去值班室继续拼真相（不再自动进入平静登记页；真结局是集齐线索后的真相页）
let dutyPrompted=false;
setInterval(()=>{
  if(S.lv>=2&&S.applied&&!S.ended&&!allClues()&&!dutyPrompted&&sinceLv()>16&&!inGroup()&&location.hash!=='#/duty'){
    dutyPrompted=true;
    if(SFX())SFX.whisper(1.6,.14);
    toast('值班室还有交接的东西没看，去值班室看看 →');
    setTimeout(()=>{ if(!inGroup()&&Math.random()<.7&&location.hash!=='#/duty') location.hash='#/duty'; },3000);
  }
},3000);
})();
