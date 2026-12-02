// ==UserScript==
// @name         B站图文聚合器 - 图片瀑布流版
// @namespace    https://github.com/ZhiShuide77/bilibili-opus-aggregator
// @version      5.5.9
// @description  聚合关注UP主的图文动态，在独立标签页以卡片墙/瀑布流展示。支持可调列数、大图查看、评论、点赞，以及分层过滤；新增收藏集图片/视频视图（动态里点「收藏集」进入）。
// @author       zhishui (GitHub: ZhiShuide77)
// @license      MIT (https://github.com/ZhiShuide77/bilibili-opus-aggregator/blob/main/LICENSE)
// @changelog    v5.5.9: 「UP收藏集」链接发现加缓存——B站动态列表是虚拟滚动，滚出视口的<a>会被移除导致扫不到。新增cacheDlcLinks()每1.5秒扫B站页面DOM里的收藏集链接(act_id+lottery_id)存localStorage(按act_id去重、不覆盖已有)；点按钮时优先读缓存再扫当前DOM。按用户思路"读页面时顺手扫链接，匹配就存进收藏集"。
// @changelog    v5.5.8: 「UP收藏集」按钮改为自动从B站页面DOM发现收藏集链接——收藏集URL只存在于浏览器渲染后的<a href="…digital-card/home?…act_id=X&lottery_id=Y">里，API正文只有"网页链接"文字(实测)。点按钮→外层space页扫DOM所有a[href]找act_id+lottery_id→回传actId→当前聚合页内切收藏集标签(不新开浏览器标签页，按用户要求)。找不到退回输入框。
// @changelog    v5.5.7: ①scope标签去掉「只看」字样(改「UP图文 · <名字>」)；②收藏集视图里点顶部「UP图文」标签也能切回图文(与「返回图文」按钮共用backToPosts)；③修「投稿999+图文」挤一起(tab间距bug复发)——alignTabGap原用徽标999+做参照量出≈0间距，改固定margin-left=20px兜底。
// @changelog    v5.5.6: 修收藏集视图「返回图文」按钮失效——原实现改location.href的hash，但blob页hash已是#only=...时设成同值不触发重载，actDlcView隐藏的#grid/.bar永远恢复不了。改为直接调actDlcView(false)恢复视图+清空卡片+replaceState清掉#dlc=防止刷新又回收藏集。
// @changelog    v5.5.5: 修粘贴收藏集链接报"链接无效"——parseDlcUrl 改用纯正则抠 id/lottery_id，对首尾空白/换行/&amp;转义免疫，new URL 作兜底；报错文案带"实际读到的内容"便于定位。实测正则对5种粘贴变体全部正确解析。
// @changelog    v5.5.4: 修 HTTP 412 抓取中断——GM_xmlhttpRequest 分支补带 document.cookie(登录态)；fetchAuthorAll 遇风控(412/-352/-799)退避重试2次(2s/5s)再放弃；错误信息带响应体前60字便于诊断。实测该接口免登录也200，412多为短时频繁请求触发的临时限流，提示稍等再试。
// @changelog    v5.5.3: header「UP收藏集」按钮改为单UP页始终显示——v5.5.2虽加了按钮但默认display:none、只有成功提取到收藏集链接才显示，而链接提取未实测成功导致按钮永远看不见。现在SCOPED页必显(主页隐藏)；点击时自动找到就进收藏集，找不到就进视图并亮出输入框让用户粘贴链接，不再只提示什么都不做。
// @changelog    v5.5.2: ①单UP页恢复显示排序条(之前被display:none隐藏)，且「时间」模式在visiblePosts里按pubTs倒序真正生效；②header「UP图文」标签旁加「UP收藏集」按钮，从本页动态里的收藏集传送门直达收藏集视图；③修复收藏集按钮不出现——webLinks提取扩大到所有富文本节点的URL字段(link/url/jump_url/web_url/biz_src/orig_text/text/href)+正文文本正则捞URL+additional附加卡递归收URL；dlcLinkOf放宽为同时有id/act_id与lottery_id即认(不强制type=dlc)。
// @changelog    v5.5.1 修回归：v5.4.7安全审计把内层所有 opener.postMessage 目标源写死 t.bilibili.com，导致从 space.bilibili.com 动态卡片打开的单UP页抓取请求被浏览器丢弃(目标源不匹配)→一直0条。改用 OPENER_ORIGIN(动态读 opener.location.origin，blob页继承创建者域)，15处全覆盖。另修 spinner 显示成 <span class=spin></span> 文本的bug(setStatus用textContent收到HTML)——新增 setStatusHtml 供5处spinner调用，SCOPED_NAME做esc防XSS。
// @changelog    v5.5.0: 新增收藏集视图——动态正文里的收藏集传送门(type=dlc链接)解析出act_id/lottery_id，卡片上加「收藏集」按钮打开独立视图，展示该收藏集全部卡片：静态卡显示图片(无水印/带水印)，动态卡内联video播放3档画质并可选档下载。图片/视频下载走外层fetch→blob代理(带bilibili/hdslb/bilivideo/akamaized白名单)。API: x/vas/dlc_act/lottery_home_detail，实测「歌予梦恋」13卡全有图有视频。
// @changelog    v5.4.8: 设置页「导出配置」按钮配色跟随主题——之前粉底白字在浅色主题下与周围白底按钮格格不入，改为 var(--card)底色+var(--accent)描边文字，hover用var(--accent-soft)，深浅主题都协调。
// @changelog    v5.4.7 安全审计：①双层message监听器加来源校验(外层只认aggWins自己开的窗口、内层只认opener)，堵住恶意窗口诱导抓数据/注入假数据；②biliAggOpen的URL白名单限bilibili.com，杜绝钓鱼链接；③11处发给opener的postMessage目标源由'*'改为https://t.bilibili.com；④备份导出只含配置不含图文数据缓存/浏览历史。网络请求仍只连B站API。
// @changelog    v5.4.6: 源头修复工具栏误收起(举一反三)——v5.4.5只锁了切tab/展开fab，点筛选按钮仍触发。改为在 onHdrScroll 检测文档高度突变(>24px即布局刚变化)时忽略本次滚动，一次覆盖所有改高度操作(筛选展开/切tab/render/展开全文/改列数/视图切换)；并在#hdr上加点击委托统一刷新800ms冻结窗，不再逐个操作点补锁。真实连续滚动(高度不变)照常收起，测试验证无误伤。
// @changelog    v5.4.5: 修「手动展开工具栏后从设置/作者切回过滤，工具栏瞬间收起」——切tab时各pane高度差异巨大(过滤页内容多)，切换引发浏览器自动滚动被 onHdrScroll 当成用户向下滚、downAcc累加触发hdrHide。加 HDR.holdUntil 冻结窗：切tab/手动展开后800ms内只跟踪滚动位置不累计收起量。单向bug(只有切回过滤触发)根因即此。
// @changelog    v5.4.4: ①动态卡片UP名与「图文」按钮间距加大(6→12px)；②补上设置页「页间延迟/最多翻」输入框的初始化填充(syncPanel之前漏了导致空)；③修备份导入/重置——blob页里location.reload会让blob URL失效白屏，改为不刷新、提示用户关页重开；导出改用隐藏a.download并给出拦截提示。
// @changelog    v5.4.3: 按用户提供的真实DOM修正动态卡片「图文」按钮注入——卡片是普通div.bili-dyn-item(非web component)，UP名是 span.bili-dyn-title__text[biliscope-userid]，mid直接读该属性(v5.4.2猜的选择器没命中)。
// @changelog    v5.4.2: 动态页 t.bilibili.com 每条动态卡片的UP名后注入「图文」小按钮，点击直达该UP的单UP图文聚合页(带筛选/大图)。穿透 bili-dyn-item 的 shadowRoot 找作者链接取mid，data标记防重复，每900ms重扫适配SPA。
// @changelog    v5.4.1: 粉色圆按钮改为只在 www.bilibili.com 首页出现——t.bilibili.com(已有tab入口)、space.bilibili.com(有页内tab)、www子页面(视频/分区等)一律不再注入。另：默认设置调整——过滤项除onlyPic全关、关键词留空、外层批4页/内层5页、waterHigh5.5/maxBuffer7.0、suMaxPages=0无限制。
// @changelog    v5.4.0: 设置标签页新增「配置备份」——导出/导入/重置。导出把全部 localStorage 键(主/单UP配置、主题、作者名单快照、图片分类与比例缓存、数据缓存)打包成 .json 下载；导入校验 app 标记后全量写回并刷新；重置只清本页配置不动图文数据。跨浏览器/设备迁移设置。
// @changelog    v5.3.11: 右下角粉色圆形「图文」按钮保持原样，只把位置向上挪到顶部分区栏「社区中心」那一行（右侧），不再改成导航栏tab。
// @changelog    v5.3.4: 修「图文」与前面「投稿 277」贴太近——数字徽标后面没有 gap，克隆项直接插在徽标后就紧贴数字。新增 tabGap() 量相邻原生 tab 的实际间距，给克隆项设等值的 margin-left，与其它 tab 等距。
// @changelog    v5.3.3: 修「图文」跟着「投稿」一起变蓝、共用下划线——cloneNode 把模板的激活态 class(on/active/selected 等)、aria-selected、下划线节点全复制过来了。克隆后剥离所有激活标记与下划线 span、清掉内联激活色、显式 aria-selected=false，hover 只轻微变淡不用主题蓝；图文是独立入口，视觉上不再像投稿的一部分。
// @changelog    v5.3.2: 修两个偶发问题：①头部收起后顶部留大片空白——.hdr.hid 只用 transform 移走视觉，sticky 元素仍占文档流；收起改 position:fixed 脱离文档流，内容自然上移。②「投稿 23」被插成「投稿 图文 23」——真实页面数字徽标是 tab 的后续兄弟节点而非内部子元素，插入前用 afterBadges() 跳过连续徽标兄弟再插，投稿和数字作为整体不被拆开。
// @changelog    v5.3.1: 页内入口融入 tab 栏——v5.3.0 自己造的 button 把「投稿 999+」劈成「投稿 | 图文聚合 | 999+」且没有B站tab的图标/结构/激活态。改成克隆完整 tab 项(整块 cloneNode)后只换图片图标+文字「图文」、清掉数字徽标，class/样式/间距全继承，徽标跟着原 tab 不分离。两个入口名字统一改为「图文」，浮动圆按钮也去掉「聚合」两字。
// @changelog    v5.3.0: 新增两个页内入口：①动态页 t.bilibili.com 的 tab 栏「专栏」右边插入「图文聚」按钮，点开关注图文聚合页；②UP 空间页 space.bilibili.com/{mid} 的「投稿」与「合集和系列」之间插入「图文聚合」按钮，点开该UP全部历史图文单页。@match 增加 space.bilibili.com/*。B站是 SPA，tab 会被路由重建，用 setInterval 持续检测，按钮被移除就重插；tab 用文字匹配 + 位置/尺寸过滤定位（避开正文和弹层）。
// @changelog    v5.2.2: 发布到 GitHub（ZhiShuide77/bilibili-opus-aggregator）：脚本头 @author/@license/@namespace 换成 GitHub 账号与 MIT 协议链接，README/LICENSE 同步署名。功能无改动。
// @changelog    v5.2.1: ①瀑布流图注UP名在浅色主题下看不见——遮罩 --grad-info 两种主题都刻意保持深色,而 .pic .info 没设 color 继承 var(--fg)（浅色下是深灰#1f2329）,深字压深底;改成固定用现成的 --on-scrim 浅白,hover 的 UP 名也从 --accent（浅色深粉压深底对比度不够）改成 --on-scrim。②主题文案「白天/夜间」统一改「浅色/深色」。③主题不再两个页面各存一份——原来 cfg.theme 存在各自的 FKEY（UP页是 _su）,动态页切了UP页不变;抽成全局单一来源 bili_opus_agg_theme,head 早期脚本与 applyTheme/按钮都读它,老用户首次打开自动迁移固化。
// @changelog    v5.2.0: 新增白天主题（顶栏太阳/月亮图标一键切换，存 cfg.theme，UP图文页与动态图文页各存一份）。做法：把散落的 41 处硬编码颜色全部收敛成 CSS token（:root 定义深色基准，html[data-theme="light"] 整组覆盖），命名按用途而非颜色（--on-accent/--hairline/--scrim/--fill-soft）。浅色配色不是凭感觉挑的，是**按 WCAG AA 求解**的：B站品牌粉 #fb7299 在白底上只有 2.64 对比度，直接沿用等于文字看不清；浅色主题改用 #d53971（白字在其上 4.51、它作文字于白底 4.51，双向达标），状态色同理（绿 #278652 / 黄 #8a6100 / 红 #c83b2d / 蓝 #0a6f96）。发丝线与填充色从「白透明」翻成「黑透明」；大图遮罩刻意保持深色（看图是暗房场景）。另在 <head> 加一段早期脚本先读 localStorage 定 data-theme，否则主脚本在 body 末尾才跑，浅色用户会看到「先黑一下再变白」。还设了 color-scheme，让原生控件（input/range/滚动条/复选框）跟着变白。
// @changelog    v5.1.0: 加载参数默认值改为 一次拉3页 / 补到5屏 / 低于4.5屏补（含 6 处 fallback 同步）；性能优化——归因实验发现 syncMore 独占重渲染 86% 成本（每卡「读clientHeight→写临时样式→读scrollHeight→还原」读写交替强制同步布局，400卡=800+次 layout thrashing）。改为 ①溢出结果按 id+卡宽+正文长度 缓存，数据未变直接命中零测量；②未命中的批量测，读写分趟，强制布局从 2N 降到 2；③改列数/窗口尺寸时整体失效。实测 400 条：首次渲染 413→102ms，无变化重渲染 286→35ms（8倍），488ms 长任务消失；按钮显隐判定 4 轮（首次/缓存/宽卡/窄卡）与 clamped 真值 100% 一致。
// @changelog    v5.0.3: 紧凑模式卡片边界不清——旧写法是 column-gap:0 + 卡片透明无边框，只靠相邻选择器 .card+card 的 border-top 画一条 5% 白的线。两个问题：①5% 白叠在深色底上几乎看不见；②相邻选择器匹配的是 DOM 顺序不是视觉位置，columns 分栏后左右并排的两张卡往往不是 DOM 相邻，所以横向根本没有界线。改成发丝线网格：容器铺一层分隔色 rgba(255,255,255,.16)，卡片之间留 2px 缝（列间 column-gap、行间 margin-bottom），缝里透出的就是分隔线；卡片本身给实色底 var(--card)。实测横竖缝隙均为 2px、分隔色 (50,52,56) 与卡片底 (22,24,28) 差 28 肉眼可辨；常规模式不受影响（仍是 grid+12px gap）。注意分隔色不能太暗：rgba .10 只有差 13，看不见。
// @changelog 更早的更新记录（v2.9.7 ~ v5.0.2 共 41 条）见同目录《交接文档-B站图文聚合器.md》，含每版的根因、实测数据与踩坑编号。此处只保留最新三版，避免文件头过长。
// @match        https://t.bilibili.com/*
// @match        https://www.bilibili.com/*
// @match        https://space.bilibili.com/*
// @grant        GM_addStyle
// @grant        GM_xmlhttpRequest
// @connect      api.bilibili.com
// @run-at       document-idle
// ==/UserScript==

(function () {
  'use strict';

  /* ===== 加载参数集中在这里，改批次大小只动 batchPages =====
     一批条数 ≈ batchPages × 接口每页条数（B站这个接口固定约 20 条/页，不可配）。
     所以 batchPages=3 → 约 60 条原始动态 → 过滤后约 20~35 条 → 4列卡片约 4~7 屏。
     若把 batchPages 调大，返回变慢，内层的 WATER_HIGH 会自动多抓几批来补，无需同步改。 */
  const CFG = {
    batchPages: 4,        // ← 改这里即可调整一批抓几页（内层 cfg.batchPages 优先）
    delayMs: 300,         // 页间休眠，防风控；调太小吃警告概率上升
    retryGapMs: 60000,    // 「到底了」之后再试的间隔（1分钟），避免无限重试
    DATA_KEY: 'bili_opus_agg_data_v6',
  };
  const FEED_API = 'https://api.bilibili.com/x/polymer/web-dynamic/v1/feed/all';
  const FEATURES = 'itemOpusStyle,opusBigCover,onlyfansVote,decorationCard';
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  let feed = { seen: new Set(), posts: [], offset: '', hasMore: true };
  // B站返回的 jump_url 常是 //xxx 协议相对地址，blob 页里必须补 https: 才能打开
  const absUrl = (u) => u ? (u.indexOf('//') === 0 ? 'https:' + u : u) : '';
  /* 聚合页是 https 源下的 blob: 页面，加载 http:// 图片属于混合内容，Chrome 会直接拦掉。
     而 opus/detail 返回的图片 URL 恰好是 http://i0.hdslb.com/...（列表的 cover 也是）。
     图床支持 https，统一升级。 */
  const httpsUrl = (u) => {
    if (!u) return '';
    const s = String(u);
    return s.indexOf('http://') === 0 ? 'https://' + s.slice(7) : s;
  };

  function request(url) {
    return new Promise((resolve, reject) => {
      if (typeof GM_xmlhttpRequest === 'function') {
        /* v5.5.4：带上 B站登录 cookie —— GM_xmlhttpRequest 默认不携带 cookie，
           x/polymer/... 图文接口要求登录态，不带会被 412 风控拒绝。 */
        GM_xmlhttpRequest({
          method: 'GET', url,
          headers: {
            Referer: 'https://t.bilibili.com/', Origin: 'https://t.bilibili.com',
            Cookie: document.cookie || ''
          },
          timeout: 20000,
          onload: (res) => {
            try { resolve(JSON.parse(res.responseText)); }
            catch (e) {
              var body=String(res.responseText||'').slice(0,60).replace(/\s+/g,' ');
              reject(new Error('JSON解析失败: '+res.status+(body?(' · '+body):'')));
            }
          },
          onerror: (e) => reject(new Error('网络错误: ' + (e.error || ''))),
          ontimeout: () => reject(new Error('请求超时')),
        });
      } else {
        fetch(url, { credentials: 'include', headers: { Referer: 'https://t.bilibili.com/' } })
          .then((r) => r.json()).then(resolve).catch(reject);
      }
    });
  }

  function getCsrf() {
    const m = document.cookie.match(/(?:^|;\s*)bili_jct=([^;]+)/);
    return m ? m[1] : '';
  }
  // 通用 POST（带 cookie），用于点赞/评论
  function postReq(url, body, isJson) {
    return new Promise((resolve, reject) => {
      const data = isJson ? JSON.stringify(body) :
        Object.keys(body).map((k) => encodeURIComponent(k) + '=' + encodeURIComponent(body[k])).join('&');
      const headers = {
        Referer: 'https://t.bilibili.com/', Origin: 'https://t.bilibili.com',
        'Content-Type': isJson ? 'application/json' : 'application/x-www-form-urlencoded',
      };
      if (typeof GM_xmlhttpRequest === 'function') {
        GM_xmlhttpRequest({
          method: 'POST', url, headers, data, timeout: 20000,
          onload: (res) => { try { resolve(JSON.parse(res.responseText)); } catch (e) { reject(new Error('解析失败 ' + res.status)); } },
          onerror: (e) => reject(new Error('网络错误 ' + (e.error || ''))),
          ontimeout: () => reject(new Error('超时')),
        });
      } else {
        fetch(url, { method: 'POST', credentials: 'include', headers, body: data })
          .then((r) => r.json()).then(resolve).catch(reject);
      }
    });
  }

  function nodeText(node) {
    if (!node) return '';
    if (typeof node === 'string') return node;
    if (node.text || node.orig_text) return node.text || node.orig_text;
    if (Array.isArray(node)) return node.map(nodeText).join('');
    if (node.rich_text_nodes) return node.rich_text_nodes.map(nodeText).join('');
    if (node.nodes) return node.nodes.map(nodeText).join('');
    if (node.paragraphs) return node.paragraphs.map(nodeText).join('\n');
    if (node.content) return nodeText(node.content);
    return '';
  }

  function parseOpusItem(item) {
    const mods = item.modules || {};
    const author = mods.module_author || {};
    const dynamic = mods.module_dynamic || {};
    const major = dynamic.major || {};
    const opus = major.opus || {};
    const draw = major.draw || {};
    const article = major.article || {};
    const rich = dynamic.desc || {};
    const stat = mods.module_stat || {};
    const basic = item.basic || {};   // 评论 oid/type 在这里
    const isOpus = !!major.opus || !!major.draw || !!major.article ||
      item.type === 'DYNAMIC_TYPE_DRAW' || item.type === 'DYNAMIC_TYPE_ARTICLE' ||
      (item.type === 'DYNAMIC_TYPE_WORD' && !!rich.text);
    if (!isOpus) return null;

    let text = nodeText(opus.summary) || nodeText(rich.rich_text_nodes) ||
      rich.text || article.desc || '';
    if (Array.isArray(text)) text = text.join('\n');

    let picUrls = [];
    const addPics = (arr) => {
      (arr || []).forEach((p) => {
        const u = typeof p === 'string' ? p : (p.url || p.src || (p.orig && p.orig.url));
        if (u && picUrls.indexOf(u) === -1) picUrls.push(u);
      });
    };
    addPics(opus.pics);
    addPics((draw.items || []).map((i) => i.src || i.url));
    addPics(article.covers);
    const collectRichPics = (nodes) => {
      (nodes || []).forEach((n) => {
        if (!n || typeof n !== 'object') return;
        if (n.type === 'RICH_TEXT_NODE_TYPE_PIC' || n.pic) addPics([n.pic || n.url]);
        if (n.nodes) collectRichPics(n.nodes);
      });
    };
    collectRichPics(rich.rich_text_nodes);
    /* v5.5.2：提取正文里的「网页链接」，用于识别收藏集传送门。
       实测 B站节点字段名不固定（link/url/jump_url/web_url/biz_src/orig_text/text 都可能），
       故对**所有**富文本节点扫描常见URL字段，并从文本里正则捞 http(s) 链接。 */
    const webLinks = [];
    const pushWeb = (v) => {
      if (!v) return;
      const s = String(v);
      const found = s.match(/https?:\/\/[^\s"'<>）)】\]]+/g) || [];
      found.forEach((u) => { const a=absUrl(u); if(a&&webLinks.indexOf(a)<0)webLinks.push(a); });
    };
    const collectWebLinks = (nodes) => {
      (nodes || []).forEach((n) => {
        if (!n || typeof n !== 'object') return;
        // 常见 URL 字段全扫（不限节点类型，WEB/URL/AT 节点都可能带）
        ['link','url','jump_url','web_url','biz_src','orig_text','text','href'].forEach((k) => {
          if (n[k] && /^https?:|^\/\//.test(String(n[k]))) pushWeb(n[k]);
        });
        if (n.nodes) collectWebLinks(n.nodes);
      });
    };
    collectWebLinks(rich.rich_text_nodes);
    // 兜底：整段正文文本里也捞一遍（有些「网页链接」URL 直接拼在 text 里）
    pushWeb(text);

    /* ---- 结构化信号：这些字段以前被丢掉了，全靠正文正则猜。现在原样带过去，内层直接判定 ---- */
    // 1) 动态类型（DRAW/ARTICLE/WORD/VIDEO/COMMON_SQUARE...）
    const dynType = String(item.type || '').replace(/^DYNAMIC_TYPE_/, '');

    // 2) 官方话题标签 module_tag，形如 {text:'#话题#'} 或 {text:'#推广#'}
    const tagTexts = [];
    const pushTag = (t) => {
      if (!t) return;
      const s = typeof t === 'string' ? t : (t.text || t.name || '');
      const v = String(s).replace(/^#|#$/g, '').trim();
      if (v && tagTexts.indexOf(v) < 0) tagTexts.push(v);
    };
    pushTag(mods.module_tag);
    (major.opus && major.opus.tag && major.opus.tag.text) && pushTag(major.opus.tag);

    // 3) additional：商品/直播/活动/UGC 卡片，是「这是推广」最硬的结构化证据
    const addTypes = [];
    const collectAdd = (add) => {
      if (!add) return;
      const walk = (o) => {
        if (!o || typeof o !== 'object') return;
        if (o.type) addTypes.push(String(o.type));
        Object.keys(o).forEach((k) => {
          const v = o[k];
          /* v5.5.2：附加卡(网页链接/活动卡)里的 URL 也要收进 webLinks，用于识别收藏集传送门 */
          if (typeof v === 'string' && /^https?:|^\/\//.test(v)) pushWeb(v);
          if (v && typeof v === 'object') walk(v);
        });
      };
      walk(add);
    };
    collectAdd(dynamic.additional);
    // 直播推荐卡 / 商品卡 也算结构化推广
    if (major.live_rcmd) addTypes.push('LIVE_RCMD');
    if (major.common) addTypes.push('MAJOR_COMMON');
    if (dynamic.additional_v2) collectAdd(dynamic.additional_v2);

    // 4) 正文里无双但标题/正文只有链接：交给内层做占比判定，这里只统计链接数
    const linkCount = (String(text).match(/https?:\/\/[^\s)）"'<>]+/g) || []).length;

    const iid = item.id_str || String(item.id || '');
    return {
      id: iid,
      name: author.name || '未知UP',
      mid: String(author.mid || ''),     // UP主 uid，用于主页/图文页跳转
      face: author.face || '',
      pubText: author.pub_time || '',
      pubTs: author.pub_ts || 0,
      // 标题只取真正的标题字段，不用正文兜底 —— 否则"无标题"动态被误判为有标题
      title: opus.title || article.title || '',
      text: String(text),
      pics: picUrls,
      picCount: picUrls.length,
      like: (stat.like || {}).count ?? stat.like ?? 0,
      comment: (stat.comment || {}).count ?? stat.comment ?? 0,
      liked: !!(stat.like || {}).is_like,
      commentId: String(basic.comment_id_str || basic.rid_str || iid || ''),
      commentType: basic.comment_type || 11,
      // ---- 新增结构化字段（内层过滤用；老缓存没有这些，内层全部有兜底） ----
      dynType: dynType,                 // 'DRAW' | 'ARTICLE' | 'WORD' | 'VIDEO' ...
      tags: tagTexts,                   // ['推广','抽奖',...]
      addTypes: addTypes.filter(function (v, i, a) { return a.indexOf(v) === i; }), // ['ADDITIONAL_TYPE_GOODS',...]
      linkCount: linkCount,             // 正文里的链接条数
      webLinks: webLinks,               // v5.5.0 正文里的网页链接（含收藏集传送门）
      // jump_url 带真实 opus ID 最准；但常是 // 开头，必须补 https: 协议头
      url: absUrl(opus.jump_url || article.jump_url) ||
        (iid ? 'https://t.bilibili.com/' + iid : ''),
    };
  }

  /* ===== 排序策略（v3.8.0 新增「追加模式」）=====
     time    = 按发布时间倒序（旧行为）。新抓到的旧动态会插到中间，导致已显示卡片"换位置"。
     append  = 按出现顺序：首批之后的每一批都**直接追加到末尾**，永不重排。
               滚动位置绝对稳定，代价是时间不再是严格倒序（可能新旧交错）。
     切换存在 cfg 里，内层读；外层通过 shareOrderMode() 同步给 inner 用于显示。 */

  function sortPosts(force) {
    // 追加模式下不重排；首批（force=true）例外，保证首屏最新在前
    if (ORDER_MODE === 'append' && !force) return;
    feed.posts.sort((a, b) => {
      const dt = (b.pubTs || 0) - (a.pubTs || 0);
      if (dt !== 0) return dt;
      return String(b.id || '').localeCompare(String(a.id || ''));
    });
  }
  /* 首批（reset）无论如何都按时间排一次，让首屏是"最新的在前"；
     之后 append 模式就不再碰顺序了。 */
  let ORDER_MODE = 'append';   // 由主页侧从 localStorage 读后同步
  function setOrderMode(m) { ORDER_MODE = (m === 'time' ? 'time' : 'append'); }

  async function fetchBatch(onProgress, reset) {
    if (reset) feed = { seen: new Set(), posts: [], offset: '', hasMore: true };
    /* v4.2.0 关键修复：以前 hasMore 一旦为 false 就永久锁死，
       「到底了」之后再怎么滚动都不会抓 → 表现为"不会自动刷新、一直没有新内容"。
       现在区分两种情况：
         - 下拉"加载更多"（reset=false）：真的到底了就直接返回（省流量）
         - 但**允许重新探测**：距上次请求超过 RETRY_GAP_MS 就重置 offset 再试一次。
           B站 feed 的 offset 是游标，刷新/新动态会改变游标，重新探测能拿到新内容。 */
    if (!feed.hasMore) {
      var since=Date.now()-(feed.lastEndAt||0);
      if (!reset && since < CFG.retryGapMs) {
        onProgress('已经没有更多动态了', feed.posts.slice(), false, true);
        return;
      }
      // 重新探测：清掉游标，从最新开始
      feed.hasMore=true; feed.offset='';
    }
    feed.lastEndAt=0;
    for (let i = 0; i < CFG.batchPages && feed.hasMore; i++) {
      const url = FEED_API + '?type=ALL&features=' + FEATURES +
        (feed.offset ? '&offset=' + encodeURIComponent(feed.offset) : '');
      let data;
      try { data = await request(url); }
      catch (e) { onProgress('第 ' + (i + 1) + ' 页失败：' + e.message, feed.posts.slice(), false); break; }
      if (data.code !== 0) {
        onProgress('接口返回 ' + data.code + '：' + (data.message || ''), feed.posts.slice(), false);
        break;
      }
      const d = data.data || {};
      const items = d.items || [];
      let added = 0;
      for (const it of items) {
        const p = parseOpusItem(it);
        if (p && !feed.seen.has(p.id)) { feed.seen.add(p.id); feed.posts.push(p); added++; }
      }
      /* 首批强制按时间排一次，保证首屏"最新在前"；
         之后的批次在 append 模式下直接追加到末尾，绝不重排 → 滚动位置不跳。
         v4.2.0：定时刷新（reset=true）时同样强制排序 —— 否则新拉到的内容
         会被 append 到末尾，用户翻不到，等于"没刷新"。 */
      sortPosts(i === 0 && reset);
      onProgress('已抓 ' + feed.posts.length + ' 条图文（本页 +' + added + '）', feed.posts.slice(), false);
      if (!d.has_more || !d.offset || !items.length) { feed.hasMore = false; feed.lastEndAt = Date.now(); break; }
      feed.offset = d.offset;
      await sleep(CFG.delayMs);
    }
    // 本轮结束不再重排（append 模式下由 sortPosts 内部跳过；time 模式仍会排）
    sortPosts();
    onProgress('', feed.posts.slice(), true, !feed.hasMore);
  }

  /* ===== 按 mid 抓该UP全部历史图文（卡片「图文」新页专用）=====
     v4.5.7 换接口：B站 space.bilibili.com/{mid}/upload/opus 的「全部图文」用的是
     x/polymer/web-dynamic/v1/opus/feed/space（只返回图文，没有转发/别的UP），
     之前用的 feed/space 是「全部动态」，会混进其它作者内容——这就是单UP页串味的根因。 */
  const OPUS_SPACE_API = 'https://api.bilibili.com/x/polymer/web-dynamic/v1/opus/feed/space';
  /* opus_id 是 19 位单调递增发号（B站按创建顺序分配），BigInt 比较才不会丢精度。
     注意：它**不是**标准雪花 ID —— 实测 1276397682639765509 >> 32 = 297184494（1979 年），
     所以「高 32 位当时间戳」是错的，真实时间只能从 opus/detail 的 module_author.pub_ts 拿。
     这里只用它排序（新→旧）。 */
  function byIdDesc(a, b) {
    try {
      const x = BigInt(String(a.id).replace(/\D/g, '') || '0');
      const y = BigInt(String(b.id).replace(/\D/g, '') || '0');
      if (x > y) return -1;
      if (x < y) return 1;
      return 0;
    } catch (e) {
      const sa = String(a.id || ''), sb = String(b.id || '');
      return sa.length !== sb.length ? sb.length - sa.length : (sb > sa ? 1 : sb < sa ? -1 : 0);
    }
  }
  function fmtAgo(ts) {
    const d = Math.floor(Date.now() / 1000 - ts);
    if (d < 0 || d > 86400 * 365) return '';
    if (d < 60) return '刚刚';
    if (d < 3600) return Math.floor(d / 60) + '分钟前';
    if (d < 86400) return Math.floor(d / 3600) + '小时前';
    if (d < 86400 * 30) return Math.floor(d / 86400) + '天前';
    if (d < 86400 * 365) return Math.floor(d / 2592000) + '个月前';
    return Math.floor(d / 31536000) + '年前';
  }
  /* 该接口的 item 结构：content / cover / jump_url / opus_id / stat.like。
     v4.6.1：字段取值要"能取就取、取不到再退化" —— 之前写死 title:'' + 只取一张 cover，
     导致开着「隐藏无标题」时整页 0 条（用户反馈"已抓 84 条却显示 0 条"），
     而且明明是九图动态也只显示一张。 */
  function firstStr(o) {
    if (!o) return '';
    if (typeof o === 'string') return o;
    return String(o.title || o.text || o.content || o.name || o.desc || '');
  }
  /* ===== 列表接口只给「壳」，详情接口才给「肉」（2026-11-30 真实抓包实测）=====
     opus/feed/space 每条 item 的真实字段只有：
       jump_url / opus_id / content(首行摘要) / badge(null) / author(null)
       / cover(单张 {url,width,height}) / stat({view:"",like:"129"} 字符串) / pub_time(空串)
     也就是说：多图、真实标题、发布时间、评论数、评论 oid 全都不在列表里。
     之前写死「取 cover 一张」→ 图文夹三张图只显示一张（用户实测反馈）。
     之前写死「opus_id 高 32 位 = Unix 秒」→ 实测 1276397682639765509>>32=297184494（1979 年），
     被合理性校验判成 0 → 时间空白 + 排序失效。真实时间在 opus/detail 的 module_author.pub_ts。
     所以列表先铺壳（有图有摘要，秒开），再批量补详情。 */
  const OPUS_DETAIL_API = 'https://api.bilibili.com/x/polymer/web-dynamic/v1/opus/detail';
  function parseOpusSpaceItem(it, mid, name) {
    const id = String(it.opus_id || '');
    if (!id) return null;
    const pics = [];
    const pushPic = (u) => { if (u && pics.indexOf(u) < 0) pics.push(u); };
    const walkPics = (arr) => {
      (arr || []).forEach((p) => {
        if (!p) return;
        if (typeof p === 'string') { pushPic(p); return; }
        pushPic(p.url || p.src || p.cover || (p.orig && p.orig.url));
      });
    };
    walkPics(it.pics); walkPics(it.images); walkPics(it.draw);
    if (it.cover) pushPic(it.cover.url || it.cover);
    if (!pics.length && it.cover_url) pushPic(it.cover_url);
    for (let i = 0; i < pics.length; i++) pics[i] = httpsUrl(pics[i]);
    const st = it.stat || {};
    /* 排序键：opus_id 本身单调递增（B站按创建顺序发号），列表返回也是新→旧。
       用 BigInt 比 id 而不是比 pubTs —— pubTs 此刻还是 0。 */
    return {
      id: id, name: name || '该UP', mid: String(mid), face: '',
      pubText: '', pubTs: 0,
      title: firstStr(it.title) || '',
      text: String(it.content || it.summary || ''),
      pics: pics, picCount: pics.length,
      like: parseInt(st.like, 10) || 0, comment: 0, liked: false,
      commentId: id, commentType: 11,
      url: absUrl(it.jump_url) || ('https://www.bilibili.com/opus/' + id),
      enriched: false,
    };
  }
  /* 详情接口 → 真实字段。返回 true 表示补全成功。 */
  function enrichFromDetail(p, j) {
    const it = (j.data && j.data.item) || {};
    const mods = it.modules || [];
    const pick = (k) => { const m = mods.find((x) => x && x[k]); return m ? m[k] : null; };
    const au = pick('module_author') || {};
    const mt = pick('module_title') || {};
    const mc = pick('module_content') || {};
    const ms = pick('module_stat') || {};
    const basic = it.basic || {};
    /* 图片：正文段落里 para_type===2 的 pic.pics[]（多图全在这），带原始宽高。
       给 URL 补上 @{w}w_{h}h_1c 后缀 —— 内层 guessAR 能直接解析出比例做占位，
       同时命中图床缩略规则，比原图省带宽。 */
    const pics = [];
    const addPic = (o) => {
      if (!o || !o.url) return;
      const w = +o.width || 0, h = +o.height || 0;
      pics.push(httpsUrl(w > 0 && h > 0 ? (o.url + '@' + w + 'w_' + h + 'h_1c') : o.url));
    };
    (mc.paragraphs || []).forEach((pa) => {
      if (!pa) return;
      if (pa.pic && pa.pic.pics) pa.pic.pics.forEach(addPic);
      if (pa.pic && pa.pic.url) addPic(pa.pic);
      if (pa.list && pa.list.items) pa.list.items.forEach((li) => { if (li && li.pic && li.pic.pics) li.pic.pics.forEach(addPic); });
    });
    /* 正文：段落文字节点拼起来（列表的 content 只有首行） */
    let body = '';
    (mc.paragraphs || []).forEach((pa) => {
      const t = pa && pa.text; if (!t || !t.nodes) return;
      t.nodes.forEach((n) => {
        if (n.word && n.word.words) body += n.word.words;
        else if (n.rich && n.rich.text) body += n.rich.text;
      });
      body += '\n';
    });
    body = body.replace(/\n+$/, '').trim();
    const ts = +au.pub_ts || 0;
    if (pics.length) { p.pics = pics; p.picCount = pics.length; }
    if (mt.text) p.title = String(mt.text);
    if (body) p.text = body;
    if (ts) { p.pubTs = ts; p.pubText = fmtAgo(ts); }
    if (au.name) p.name = String(au.name);
    if (au.mid) p.mid = String(au.mid);
    if (au.face) p.face = httpsUrl(absUrl(au.face));
    if (ms.comment && typeof ms.comment.count === 'number') p.comment = ms.comment.count;
    if (ms.like && typeof ms.like.count === 'number') p.like = ms.like.count;
    /* 评论区定位：真实 oid 是 basic.comment_id_str / rid_str，type 是 basic.comment_type(=11)。
       之前写死 oid=opus_id、type=12，评论列表一直拉不到东西。 */
    if (basic.comment_id_str || basic.rid_str) p.commentId = String(basic.comment_id_str || basic.rid_str);
    if (basic.comment_type) p.commentType = +basic.comment_type;
    p.enriched = true;
    return true;
  }
  async function enrichOne(p) {
    try {
      const j = await request(OPUS_DETAIL_API + '?id=' + encodeURIComponent(p.id) + '&features=itemOpusStyle');
      if (j.code !== 0) return false;
      return enrichFromDetail(p, j);
    } catch (e) { return false; }
  }
  /* 每个「UP 图文」页各自的抓取参数（由该页设置面板同步，互不影响主聚合页） */
  const SU_CFG = {};   // mid -> {delayMs, maxPages}
  /* 已抓到的 feed 注册表：mid -> {posts,target,push,say,riskUntil}
     内层滚动到某张卡时，按 id 回来要详情（见 biliAggSuEnrich），
     这样请求量只跟「用户真看了多少」成正比，而不是一进来就打满 1600 个。 */
  const SU_FEED = {};
  /* 首屏主动补几条。实测：串行 1 条 86ms + 间隔 300ms，
     补 20 条要 7.7 秒；补 8 条约 3 秒 —— 首屏 4 列正好 4~8 张卡，
     再多就交给滚动懒补。调大要谨慎：并发/高频会被 B站 -352 风控（实测踩过）。 */
  const SU_EAGER = 8;
  /* 详情接口逐条查，实测：串行 8 条 623ms 全成功；
     一口气打 60 条之后整个会话被 -352 风控（连列表都吃 -352）。
     所以并发=1、批间留 delay，并且熔断后定时重试，绝不硬闯。 */
  const SU_CONC = 1;
  async function fetchAuthorAll(mid, target, name) {
    const seen = new Set(), posts = [];
    let offset = '', pages = 0;
    const my = SU_CFG[String(mid)] || {};
    /* v5.4.1：去掉翻页上限——只靠接口 has_more 决定何时停，抓到该UP全部历史图文。
       my.maxPages<=0 表示无限制；保留 10000 纯属防接口异常死循环的兜底，正常触不到。 */
    const _mp = +my.maxPages || 0;
    const MAX_PAGES = _mp > 0 ? _mp : 10000;
    const DELAY = Math.max(0, Math.min(5000, +my.delayMs || 300));
    const say = (text) => { try { target.postMessage({ type: 'biliAggStatus', text }, '*'); } catch (e) {} };
    /* v4.7.0：抓取进度单独广播。之前只有一行 status 文字，
       页面滚到底之后完全无法判断「还在抓 / 抓完了 / 抓失败了」。 */
    const su = (obj) => {
      try { target.postMessage(Object.assign({ type: 'biliAggSu', mid: String(mid) }, obj), '*'); } catch (e) {}
    };
    su({ state: 'loading', page: 0, maxPages: MAX_PAGES, fetched: 0, latestTs: 0 });
    /* v4.6.0：边抓边推。之前只在全部抓完后推一次，UP 主图文多时要等十几秒空白页，
       用户以为"没反应"。现在每页推一次，done 只在最后一页为 true。 */
    let aborted = false;
    /* 发起页被关掉就停手：跨域读 target.closed 可能抛，包一层 */
    const alive = () => { try { return !aborted && target && !target.closed; } catch (e) { return !aborted; } };
    const push = (done, noMore) => {
      if (!alive()) { aborted = true; return; }
      try {
        target.postMessage({
          type: 'biliAggData',
          posts: posts.slice(),
          done: !!done,
          noMore: !!noMore,
          scope: String(mid)      // 标记这是单UP数据，内层据此覆盖而非追加
        }, '*');
      } catch (e) {}
    };
    while (pages < MAX_PAGES) {
      const url = OPUS_SPACE_API + '?host_mid=' + encodeURIComponent(mid) +
        '&page=' + (pages + 1) + '&type=all&web_location=333.1387' +
        (offset ? '&offset=' + encodeURIComponent(offset) : '');
      /* v5.5.4：B站风控(HTTP 412 / code -352/-799)多为临时限流，退避重试2次再放弃。
         之前一遇 412 就中断，往往只是短时间请求过密（反复刷新/开关页）。 */
      let data, lastErr='';
      for (let attempt=0; attempt<3; attempt++) {
        try {
          data = await request(url);
          const riskCode = (data && data.code)!==0 && [-352,-799,412].indexOf(data.code)>=0;
          if (!riskCode) { lastErr=''; break; }
          lastErr='接口返回 ' + data.code + '：' + (data.message||'');
        } catch (e) {
          lastErr=e.message||'请求失败';
          if (lastErr.indexOf('412')<0) break;   // 非风控错误不重试
        }
        if (attempt<2) {
          const wait=(attempt===0?2000:5000);
          say('触发B站限流，'+ (wait/1000) +'秒后重试（'+(attempt+1)+'/2）…');
          await new Promise(r=>setTimeout(r,wait));
        }
      }
      if (lastErr || !data || data.code!==0) {
        const msg=lastErr || ('接口返回 '+(data&&data.code));
        say('抓取中断：'+msg+'（B站临时限流，稍等几分钟再刷新重试）');
        su({ state:'error', page:pages, maxPages:MAX_PAGES, fetched:posts.length, latestTs:latestTsOf(posts), err:msg });
        return;
      }
      const d = data.data || {}, items = d.items || [];
      let added = 0;
      for (const it of items) {
        const p = parseOpusSpaceItem(it, mid, name);
        if (p && !seen.has(p.id)) { seen.add(p.id); posts.push(p); added++; }
      }
      pages++;
      posts.sort(byIdDesc);
      say('已抓 ' + posts.length + ' 条图文（第 ' + pages + ' 页 +' + added + '）');
      const last = !d.has_more || !d.offset || !items.length;
      push(false, false);                 // 每页推一次，用户能边抓边看
      su({ state: last ? 'done' : 'loading', page: pages, maxPages: MAX_PAGES,
           fetched: posts.length, latestTs: latestTsOf(posts) });
      if (last) break;
      offset = d.offset;
      await sleep(DELAY);
    }
    say('共 ' + posts.length + ' 条图文 · 已到底，开始补全图片与时间…');
    /* ===== 第二阶段：只主动补首屏，其余交给滚动懒补 =====
       列表接口只给单张 cover + 空时间，多图/真实标题/发布时间/评论数只能逐条查 detail。
       实测教训：一进来就把 60 条全打满 → 整个会话被 -352 风控，连列表接口都跟着挂。
       所以这里只补 SU_EAGER 条（首屏），剩下的等内层滚到那张卡再要。 */
    const feed = { posts: posts, target: target, name: name, mid: String(mid),
                   riskUntil: 0, pending: 0 };
    SU_FEED[String(mid)] = feed;
    const EDelay = Math.max(150, Math.min(2000, DELAY));
    const eager = posts.slice(0, SU_EAGER);
    let doneCnt = 0, failCnt = 0, streak = 0, riskStop = false;
    for (let i = 0; i < eager.length; i += SU_CONC) {
      if (!alive()) return;
      const batch = eager.slice(i, i + SU_CONC);
      const rs = await Promise.all(batch.map((p) => enrichOne(p).catch(() => false)));
      let batchFail = 0;
      rs.forEach((ok) => { if (ok) doneCnt++; else { failCnt++; batchFail++; } });
      streak = batchFail === rs.length ? streak + 1 : 0;
      if (streak >= 2) { riskStop = true; feed.riskUntil = Date.now() + 60000; break; }
      posts.sort(byIdDesc);
      su({ state: 'enriching', page: pages, maxPages: MAX_PAGES, fetched: posts.length,
           latestTs: latestTsOf(posts), enrichDone: doneCnt + failCnt, enrichTotal: eager.length });
      push(false, true);            // 补一条推一条，首屏图片逐张长出来
      await sleep(EDelay);
    }
    posts.sort(byIdDesc);
    feed.riskStop = riskStop;
    say('共 ' + posts.length + ' 条图文 · 首屏已补全 ' + doneCnt + ' 条' +
        (riskStop ? '（触发风控，已暂停，60 秒后自动重试）' : '，其余随滚动补全'));
    push(true, true);
    su({ state: 'done', page: pages, maxPages: MAX_PAGES, fetched: posts.length,
         latestTs: latestTsOf(posts), enrichDone: doneCnt + failCnt, enrichTotal: eager.length,
         enrichFail: failCnt, riskStop: riskStop,
         /* lazyTotal = 全部图文条数（不是未补数），内层报「详情已补 X/N」才对得上用户的直觉。
            enrichOk 单独传：lazyBase 要的是**成功**条数，不是尝试条数。 */
         lazyTotal: posts.length, enrichOk: doneCnt });
  }
  /* 内层滚到某张卡 → 按 id 补它的详情，补完把整份 posts 推回去（内层按 id 复用节点，不会闪） */
  async function enrichIds(mid, ids) {
    const feed = SU_FEED[String(mid)];
    if (!feed || !feed.target) return;
    if (feed.busy) return;                       // 上一批还在跑（内层泵会自己再来）
    const want = (ids || []).map(String);
    const still = feed.posts.filter((p) => !p.enriched && want.indexOf(p.id) >= 0);
    if (!still.length) return;
    /* 回执必须无条件发。v4.8.0 只在 ok>0 时回话 —— 一旦全部失败（风控期就是这样），
       内层收不到任何反馈，配上内层的 unobserve/__obs/lazyAsked 三重永久封死，
       就变成 tail 数字「停住不动」的死锁。 */
    const reply = (o) => {
      try { feed.target.postMessage(Object.assign({ type: 'biliAggSu', mid: String(mid), state: 'lazy' }, o), '*'); } catch (e) {}
    };
    /* latestTs 每条回执都带上：eager 全失败时 done 里算出的是 0，
       后来 lazy 补出了真实时间不重推就永远显示「待补全」。 */
    if (feed.riskUntil && Date.now() < feed.riskUntil) {
      reply({ lazyOk: 0, lazyFail: 0, risk: true, waitMs: feed.riskUntil - Date.now(),
              remaining: feed.posts.filter((p) => !p.enriched).length,
              latestTs: latestTsOf(feed.posts) });
      return;
    }
    if (feed.riskUntil) feed.riskUntil = 0;      // 冷却结束，恢复补全
    feed.busy = true;
    const my = SU_CFG[String(mid)] || {};
    const EDelay = Math.max(120, Math.min(2000, +my.delayMs || 300));
    let ok = 0, fail = 0, streak = 0;
    for (const p of still) {
      try { if (feed.target.closed) { feed.busy = false; return; } } catch (e) { feed.busy = false; return; }
      const r = await enrichOne(p).catch(() => false);
      if (r) { ok++; streak = 0; } else { fail++; streak++; }
      if (streak >= 2) { feed.riskUntil = Date.now() + 60000; break; }
      await sleep(EDelay);
    }
    feed.busy = false;
    const risk = !!feed.riskUntil && Date.now() < feed.riskUntil;
    if (ok) {
      feed.posts.sort(byIdDesc);
      try {
        feed.target.postMessage({ type: 'biliAggData', posts: feed.posts.slice(),
          done: true, noMore: true, scope: String(mid) }, '*');
      } catch (e) {}
    }
    reply({ lazyOk: ok, lazyFail: fail, risk: risk, waitMs: risk ? (feed.riskUntil - Date.now()) : 0,
            remaining: feed.posts.filter((p) => !p.enriched).length,
            latestTs: latestTsOf(feed.posts) });
  }
    /* 取第一个非 0 pubTs（补详情后才有真实时间；未补全时返回 0，tail 会显示「时间未知」） */
  function latestTsOf(posts) {
    for (const p of posts) { if (p.pubTs) return p.pubTs; }
    return 0;
  }

  /* ============================================================
   * 独立标签页 HTML —— 图片瀑布流
   * 内部 JS 的正则反斜杠需写成 \\ 形式（外层模板会吃反斜杠）
   * ============================================================ */
  const STANDALONE_HTML = `<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>动态图文</title>
<style>
/* ===== 主题 token（v5.2.0）=====
   深色是基准值；浅色只在 html[data-theme="light"] 里整组覆盖。
   命名一律按「用途」而不是「颜色」：on-accent 是品牌色底上的文字，
   hairline 是紧凑模式的发丝线，scrim 是大图遮罩。
   这样换主题时不用记「哪个色对应哪个 rgba」。 */
:root{
  --bg:#0b0c0e;--card:#16181c;--fg:#e8eaed;--mut:#8b929c;--line:#2a2d33;
  --accent:#fb7299;--on-accent:#fff;--gap:4px;
  --accent-soft:rgba(251,114,153,.14);
  --accent-line:rgba(251,114,153,.30);
  --accent-badge:rgba(251,114,153,.13);
  --accent-badge-line:rgba(251,114,153,.30);
  --accent-mark:rgba(251,114,153,.32);
  --info:#4ec7f0;--info-soft:rgba(0,174,232,.14);--info-line:rgba(0,174,232,.40);
  --like:#00aee8;
  --ok:#7ec98a;--warn:#ffb454;--err:#f2a2a2;--danger:#ff7b8a;--danger-bg:#d9455c;
  --imgbg:#0e1013;
  --scrim:rgba(0,0,0,.95);--scrim-soft:rgba(0,0,0,.5);--scrim-mid:rgba(0,0,0,.65);
  --scrim-strong:rgba(0,0,0,.75);--scrim-cap:rgba(0,0,0,.6);
  --grad-info:linear-gradient(transparent,rgba(0,0,0,.85));
  --on-scrim:#fff;--on-scrim-soft:rgba(255,255,255,.82);--cap-fg:#ddd;
  --hairline:rgba(255,255,255,.16);--hairline-faint:rgba(255,255,255,.05);
  --fill-soft:rgba(255,255,255,.06);--divider:rgba(255,255,255,.12);
  --cell-ring:rgba(255,255,255,.06);
  --shadow:rgba(0,0,0,.45);--shadow-lg:rgba(0,0,0,.5);--shadow-drawer:rgba(0,0,0,.4);
  --fab-bg:rgba(22,24,28,.72);
  --nav-soft:rgba(255,255,255,.16);--nav-hover:rgba(255,255,255,.35);--nav-active:rgba(255,255,255,.5);
  --scroll-thumb:rgba(255,255,255,.18);
  --color-scheme:dark
}
/* 浅色主题：品牌粉在白底上只有 2.64 对比度，不能直接沿用。
   这里 accent 换成双向达标的深粉 #d53971（白字在其上 4.51、它作文字于白底 4.51），
   其余状态色同样按 WCAG AA 求解。发丝线/填充色从「白透明」翻成「黑透明」。
   大图遮罩刻意保持深色 —— 看图是暗房场景，浅色遮罩反而看不清图片。 */
::-webkit-scrollbar{width:10px;height:10px}
::-webkit-scrollbar-track{background:transparent}
::-webkit-scrollbar-thumb{background:var(--scroll-thumb);border-radius:5px}
html[data-theme="light"]{
  --bg:#f2f3f5;--card:#ffffff;--fg:#1f2329;--mut:#666d78;--line:#dcdfe4;
  --accent:#d53971;--on-accent:#fff;
  --accent-soft:rgba(213,57,113,.10);
  --accent-line:rgba(213,57,113,.26);
  --accent-badge:rgba(213,57,113,.10);
  --accent-badge-line:rgba(213,57,113,.26);
  --accent-mark:rgba(255,213,79,.62);
  --info:#0a6f96;--info-soft:rgba(10,111,150,.10);--info-line:rgba(10,111,150,.30);
  --like:#0a7fa8;
  --ok:#278652;--warn:#8a6100;--err:#c83b2d;--danger:#d42c46;--danger-bg:#c83b2d;
  --imgbg:#e8eaed;
  --hairline:rgba(0,0,0,.16);--hairline-faint:rgba(0,0,0,.08);
  --fill-soft:rgba(0,0,0,.05);--divider:rgba(0,0,0,.14);
  --cell-ring:rgba(0,0,0,.10);
  --shadow:rgba(0,0,0,.14);--shadow-lg:rgba(0,0,0,.18);--shadow-drawer:rgba(0,0,0,.12);
  --fab-bg:rgba(255,255,255,.82);
  --scroll-thumb:rgba(0,0,0,.20);
  --color-scheme:light
}
*{box-sizing:border-box}
html{color-scheme:var(--color-scheme)}
/* color-scheme 必须设：它决定原生控件（input/range/滚动条/复选框）的配色。
   不设的话浅色主题下 input 的默认底色、浏览器滚动条仍是深色，非常割裂。 */
body{margin:0;background:var(--bg);color:var(--fg);font:13px/1.5 -apple-system,"Microsoft YaHei",sans-serif}
.wrap{padding:12px 14px 60px}
/* ===== 头部（顶栏+筛选栏）：向下滚自动收起，左上角出浮动按钮 =====
   用 sticky 而不是 fixed：宽度天然跟着 .wrap 的内容区走，不用手算左右内边距。
   负 margin 把 .wrap 的 12px 内边距抵消掉，收起时头部贴住窗口边缘更整齐。 */
.hdr{position:sticky;top:0;z-index:900;margin:-12px -14px 0;padding:12px 14px 0;
  background:var(--bg);transition:transform .18s ease,opacity .18s ease}
/* v5.3.2：收起必须让头部真正脱离文档流。
   旧写法只有 transform:translateY(-100%)，sticky 元素视觉上移走了但**占位还在**，
   顶部就留下一大块空白（截图里那片黑色区域）。改成 fixed 脱离文档流，内容自然上移。 */
.hdr.hid{position:fixed;left:0;right:0;top:0;margin:0;
  transform:translateY(calc(-100% - 4px));opacity:0;pointer-events:none}
/* 浮动按钮：半透明，只在上表头收起后出现 */
#fab{position:fixed;right:12px;top:12px;z-index:901;width:34px;height:34px;border-radius:50%;
  border:1px solid var(--line);background:var(--fab-bg);color:var(--fg);
  display:grid;place-items:center;cursor:pointer;padding:0;
  opacity:0;transform:scale(.7);pointer-events:none;
  transition:opacity .16s ease,transform .16s ease,background .16s ease;
  -webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);
  box-shadow:0 2px 10px var(--shadow)}
#fab.on{opacity:.72;transform:none;pointer-events:auto}
#fab.on:hover{opacity:1;background:var(--accent);color:var(--on-accent);border-color:var(--accent)}
/* 「点外面收起」不能用全屏遮罩 —— 遮罩会拦掉卡片点击、大图、右键菜单。
   改成在 document 上监听 click，判断目标是否在头部内，不在就收起（见 bindHeader）。 */
@media (prefers-reduced-motion:reduce){.hdr,#fab{transition:none}}
.top{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px}
.top h1{font-size:17px;margin:0}
.ver{font-size:11px;color:var(--mut)}
.scope{font-size:11px;color:var(--accent);border:1px solid var(--accent);border-radius:4px;padding:1px 6px;white-space:nowrap}
.scope:empty{display:none}
.spacer{flex:1}
button{font:12px;padding:6px 12px;border:1px solid var(--line);border-radius:6px;cursor:pointer;background:var(--card);color:var(--fg)}
button:hover{border-color:var(--accent)}
/* v4.5.2：刷新不再用实心粉底搞特殊，跟其它按钮同底同边框，只留主题色文字 + 图标识别 */
button.primary{background:var(--card);border-color:var(--line);color:var(--accent);font-weight:600}
button:disabled{opacity:.45;cursor:default}
.bar{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:12px;margin-bottom:10px}
.bar input,.bar textarea{font:12px;padding:7px 9px;border:1px solid var(--line);border-radius:6px;background:var(--bg);color:var(--fg);width:100%}
.bar textarea{resize:vertical;min-height:44px;max-height:120px;line-height:1.4;font-family:inherit}
.filters{display:flex;gap:6px 14px;flex-wrap:wrap;font-size:12px;color:var(--mut);margin:8px 0}
.filters label{display:inline-flex;align-items:center;gap:4px;cursor:pointer;user-select:none;white-space:nowrap}
.filters input{margin:0;cursor:pointer;width:auto}
.row{display:flex;gap:10px;align-items:center;margin-top:8px;flex-wrap:wrap}
.row input[type=number]{width:90px;flex:none}
.hintlab{font-size:11px;color:var(--mut);white-space:nowrap}
.count{font-size:12px;color:var(--accent);margin-top:8px}
/* ===== 筛选面板 v3.1 ===== */
.barrow{display:flex;gap:8px;align-items:center}
.barrow #search{flex:1;min-width:0}
button.mini{font:12px;padding:6px 10px;border:1px solid var(--line);border-radius:6px;background:var(--card);color:var(--fg);cursor:pointer;white-space:nowrap;flex:none}
button.mini:hover{border-color:var(--accent)}
button.mini.on{border-color:var(--accent);color:var(--accent)}
button.mini b{color:var(--accent);font-weight:600}
#panel{display:none;margin-top:10px;padding-top:10px;border-top:1px solid var(--line)}
#panel.show{display:block}
.pg{display:flex;gap:6px 14px;flex-wrap:wrap;align-items:center;font-size:12px;color:var(--mut);margin-bottom:8px}
.pg.pgcol{display:block}
.pglab{font-size:11px;color:var(--mut);opacity:.75;min-width:52px;flex:none;letter-spacing:.5px}
.pg label{display:inline-flex;align-items:center;gap:4px;cursor:pointer;user-select:none;white-space:nowrap}
.pg label em{font-style:normal;font-size:10px;opacity:.55;margin-left:2px}
.pg input[type=checkbox],.pg input[type=radio]{margin:0;cursor:pointer;width:auto}
.bar .numin{width:88px!important;flex:none;font:12px;padding:5px 7px}
/* 面板紧凑化：屏蔽/只看作者并排 */
.pg2{display:flex;gap:18px;flex-wrap:wrap;margin-bottom:8px}
.pg2 .pg{flex:1;min-width:220px;margin-bottom:0}
#panel textarea{width:100%;min-height:52px;max-height:120px;font:12px/1.5 inherit;padding:7px 9px;border:1px solid var(--line);border-radius:6px;background:var(--bg);color:var(--fg);resize:vertical;margin-top:4px}
.chips{display:flex;gap:6px;flex-wrap:wrap;margin-top:4px;min-height:22px;align-items:center}
.chip{display:inline-flex;align-items:center;gap:5px;font-size:11px;padding:3px 8px;border-radius:11px;background:var(--accent-soft);color:var(--accent);border:1px solid var(--accent-line);white-space:nowrap}
.chip i{cursor:pointer;font-style:normal;opacity:.65;font-size:13px;line-height:1}
.chip i:hover{opacity:1}
.chip-empty{font-size:11px;opacity:.45}
.kwhint{display:none;font-size:11px;color:var(--warn);margin-top:5px;line-height:1.5;word-break:break-all}
.clsstat{font-size:11px;color:var(--mut);opacity:.7;margin-left:4px}
/* 顶栏的卡片样式分段按钮 */
/* 顶栏：抽象图标控件（v4.5.0）——去掉「选择视图/样式/排序」文字，改用一眼能懂的 SVG */
.seg{display:inline-flex;align-items:center;border:1px solid var(--line);border-radius:6px;overflow:hidden;flex:none}
.seg button{font:12px;padding:5px 9px;border:none;border-radius:0;background:transparent;color:var(--mut);
  cursor:pointer;line-height:1.4;display:inline-flex;align-items:center;gap:5px;position:relative;transition:color .15s}
.seg button:hover{color:var(--fg)}
/* v4.5.1：选中不再整块填粉（和「刷新」主按钮抢视觉），改成图标染主题色 + 底部 2px 指示条 */
.seg button.on{color:var(--accent)}
.seg button.on:hover{color:var(--accent)}
.seg button.on::after{content:'';position:absolute;left:8px;right:8px;bottom:0;height:2px;border-radius:2px;
  background:var(--accent);animation:segbari .16s ease-out}
@keyframes segbari{from{transform:scaleX(.35);opacity:0}to{transform:none;opacity:1}}
/* 斜杠分隔：原来的 border-left 竖线换成真正的字形 /，切换选项时镜像成 \ —— 方向本身就是状态提示 */
.segslash{display:inline-block;padding:0 6px;font:14px/26px monospace;color:var(--mut);background:var(--bg);
  user-select:none;transition:transform .2s ease,color .2s ease}
.seg[data-alt="1"] .segslash{transform:scaleX(-1);color:var(--accent)}
button.uiicon,.seg button.uiicon svg{vertical-align:middle}
button.uiicon{display:inline-flex;align-items:center;justify-content:center;gap:5px;padding:5px 9px;line-height:1}
button.uiicon svg,.seg button svg{width:15px;height:15px;flex:none;display:block}
/* 主题按钮：只显示「点下去会变成什么」的那个图标。
   深色态显示太阳（暗示可切到浅色），浅色态显示月亮。 */
#themebtn .ic-sun,#themebtn .ic-moon{display:none}
html[data-theme="dark"] #themebtn .ic-sun{display:block}
html[data-theme="light"] #themebtn .ic-moon{display:block}
#viewbtn .ic-cards{display:none}
#viewbtn[data-view="cards"] .ic-masonry{display:none}
#viewbtn[data-view="cards"] .ic-cards{display:block}
/* 右键菜单 */
.ctxmenu{position:fixed;z-index:10010;min-width:172px;padding:4px;background:var(--card);border:1px solid var(--line);
  border-radius:8px;box-shadow:0 8px 28px var(--shadow-lg);font-size:12px;animation:ctxin .09s ease-out}
@keyframes ctxin{from{opacity:0;transform:translateY(-3px)}to{opacity:1;transform:none}}
.ctxitem{padding:7px 10px;border-radius:5px;cursor:pointer;color:var(--fg);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:260px}
.ctxitem:hover{background:var(--accent);color:var(--on-accent)}
.ctxitem.danger{color:var(--danger)}
.ctxitem.danger:hover{background:var(--danger-bg);color:var(--on-accent)}
.ctxsep{height:1px;margin:4px 6px;background:var(--line)}
.chip-white{background:var(--info-soft);color:var(--info);border-color:var(--info-line)}
/* ===== 标签页（v4.3.0）===== */
.ptabs{display:flex;gap:2px;border-bottom:1px solid var(--line);margin-bottom:10px}
.ptab{font:12px;padding:6px 12px;border:none;border-bottom:2px solid transparent;border-radius:0;
  background:transparent;color:var(--mut);cursor:pointer;display:inline-flex;align-items:center;gap:4px}
.ptab:hover{color:var(--fg)}
.ptab.on{color:var(--accent);border-bottom-color:var(--accent);font-weight:600}
.ptab b{font-size:10px;background:var(--accent-soft);color:var(--accent);
  padding:0 4px;border-radius:7px;min-width:14px;text-align:center;line-height:15px}
.ptab b:empty,.ptab b[data-z="1"]{display:none}
.ptabpane[hidden]{display:none}
/* ===== 过滤页两栏（v4.4.1）=====
   面板够宽时：左侧四个短分组（内容/推广/图片分类/阈值）占左栏，关键词占右栏，两栏之间一条竖线，
   把原来关键词下方/右侧那片空白吃掉；面板变窄（放不下右栏）时关键词回到下方整行，恢复旧版位置。
   判定用容器查询（容器是过滤页 .ptabpane 本身，看它自己的宽度，不依赖窗口尺寸，缩放/分屏都准）。
   宽屏用 grid 两列而不是 flex 换行 —— flex-wrap 是按各 item 的 basis 之和判定的，左栏 max-content
   一宽就会在 900px 左右误折行；grid 的列宽是硬约束，不会失手。 */
.ptabpane[data-pane="filter"]{container-type:inline-size}
.fgrid{display:flex;flex-wrap:wrap;align-items:flex-start}
.fmain{flex:1 1 100%;min-width:0}
.fkw{flex:1 1 100%;min-width:0;margin-bottom:0}
@container (min-width:820px){
  /* 右栏宽度跟着面板走：最窄 360，常规约 36%（1080 宽时 ≈370），最宽 520 —— 正则长行少折行 */
  .fgrid{display:grid;grid-template-columns:minmax(0,1fr) clamp(360px,36%,520px);
    column-gap:18px;align-items:stretch}
  .fkw{margin-bottom:0;padding-left:18px;border-left:1px solid var(--divider)}
}
/* 关键词框：按内容自动长高（field-sizing:content，Chrome 123+），5 行词表不再挤成滚动条；
   不支持的浏览器退回固定 150px，照样比原来 52px 好读。上限 340px 防词表过长把面板撑爆。 */
#panel textarea#kw{min-height:150px;max-height:340px;field-sizing:content}
.iorow{display:flex;gap:14px;flex-wrap:wrap;align-items:center;margin-top:4px}
.iorow label{display:inline-flex;align-items:center;gap:3px;white-space:nowrap}
.iorow em{font-style:normal;font-size:10px;opacity:.55}
.iohint{font-size:11px;color:var(--mut);opacity:.65;margin-top:8px;line-height:1.6}
/* 配置备份（v5.4.0）：设置标签页下的导出/导入 */
.iobak{margin-top:12px;padding-top:10px;border-top:1px dashed var(--line)}
.iobak .bt{font-size:11px;color:var(--mut);opacity:.75;margin-bottom:6px}
.iobak .br{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.iobak input[type=file]{font:11px;max-width:220px;color:var(--mut)}
.iobak .iobtn{font:11px;padding:5px 10px;border:1px solid var(--line);border-radius:6px;background:var(--card);color:var(--fg);cursor:pointer;white-space:nowrap}
.iobak .iobtn:hover{border-color:var(--accent)}
/* v5.4.8：主按钮改为跟随主题的底色+强调色描边文字，不再用粉底白字（浅色主题下与周围白底按钮格格不入） */
.iobak .iobtn.primary{background:var(--card);border-color:var(--accent);color:var(--accent)}
.iobak .iobtn.primary:hover{background:var(--accent-soft)}
.pstats{display:flex;gap:6px;flex-wrap:wrap;font-size:11px;color:var(--mut);margin-top:2px;padding-top:8px;border-top:1px solid var(--line)}
.pstats .st{padding:2px 7px;border-radius:4px;background:var(--fill-soft)}
.pstats .st b{color:var(--fg);font-weight:600}
.pstats .st.keep{background:var(--info-soft);color:var(--info)}
/* 卡片上的作者操作按钮 */
.card .hd .aact{display:inline-flex;gap:4px;margin-left:6px;opacity:0;transition:opacity .15s}
.card:hover .hd .aact{opacity:1}
.card .hd .aact span{width:18px;height:18px;line-height:18px;text-align:center;border-radius:4px;font-size:11px;cursor:pointer;color:var(--mut);background:var(--fill-soft)}
.card .hd .aact span:hover{background:var(--accent);color:var(--on-accent)}
/* 软推角标 */
.card .softmark{display:inline-block;font-size:10px;padding:1px 6px;border-radius:4px;margin-left:6px;
  background:var(--accent-badge);color:var(--accent);border:1px solid var(--accent-badge-line);vertical-align:1px}
.status{font-size:12px;color:var(--mut);margin:6px 0 10px;min-height:18px}
.tail{display:block;text-align:center;font-size:12px;color:var(--mut);padding:16px 0 8px;margin-top:14px;border-top:1px solid var(--line)}
.tail[hidden]{display:none}
.tail.done{color:var(--ok)}
.tail.error{color:var(--err)}
.tail.loading{color:var(--mut)}
/* ===== 瀑布流：手写 masonry 分列（v3.9.0）=====
   不再用 CSS columns —— 它是"平衡列"布局，任何一张图高度变化都会重新分配所有图片的列，
   表现为"整列换位"（用户说的"以一个包的方式排序"）。
   现在：#grid 下固定 N 个 .mcol，每张图插入时只决定一次属于哪列（选当前最短的），之后永不移动。
   高度用插入时算定的 inline px 钉死，图片加载后不再改 → 绝无重排。 */
#grid.mgrid{display:flex;gap:var(--gap);width:100%;align-items:flex-start}
#grid .mcol{flex:1 1 0;min-width:0;display:flex;flex-direction:column;gap:var(--gap)}
.pic{position:relative;cursor:zoom-in;background:var(--card);border-radius:6px;overflow:hidden;display:block}
/* .ph 高度由 JS 写成 inline px（列宽 / 预估比例），不依赖 aspect-ratio，避免加载后变化 */
.pic .ph{position:relative;width:100%;background:var(--imgbg)}
.pic img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}
/* 比例估错时按 cover 裁掉多余部分，而不是拉伸盒子 —— 保证高度恒定 */
/* pointer-events:none：.info 默认 opacity:0 但**仍然拦截点击**，
   会让图片底部那条区域点不开大图。整层穿透，只让 .auname 可点。 */
/* v5.2.1：文字固定用 --on-scrim（浅白）。遮罩 --grad-info 在两种主题下都刻意保持深色，
   所以名字不能继承 var(--fg)——浅色主题的 --fg 是深灰 #1f2329，深字压深底直接看不见。 */
.pic .info{position:absolute;left:0;right:0;bottom:0;padding:6px 92px 6px 8px;background:var(--grad-info);opacity:0;transition:opacity .15s;font-size:11px;line-height:1.4;pointer-events:none;color:var(--on-scrim)}
/* 右侧要留出三个角标的位置：jump(right:6,24px) → kbadge(right:36,20px) → goop(right:62,20px)，
   最左占到 82px。info 与图标都是 hover 同时出现，不留 padding 的话长名字会被图标压住。 */
.pic:hover .info{opacity:1}
.pic .info .nm{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
/* UP 名可点跳主页：hover 出 info 层时可点，视觉上要像链接 */
.pic .info .auname{cursor:pointer;pointer-events:auto}
/* hover 也不能用 --accent：浅色主题的深粉压在深色遮罩上对比度不够 */
.pic .info .auname:hover{color:var(--on-scrim);text-decoration:underline}
.pic .jump{position:absolute;right:6px;bottom:6px;width:24px;height:24px;border-radius:50%;background:var(--scrim-mid);color:var(--on-scrim);display:grid;place-items:center;text-decoration:none;font-size:14px;opacity:0;transition:opacity .15s;cursor:pointer}
/* 右下角三个角标统一一套显隐规则：默认完全隐藏（opacity:0），hover 图片才出现。
   之前 kbadge 是 opacity:.72 常驻，看起来像"变灰了但没藏起来"，和 jump 不一致。
   从右往左：jump(24px, right:6) → kbadge(20px, right:36) → goop(20px, right:62)。 */
.pic .kbadge,.pic .goop{position:absolute;bottom:6px;width:20px;height:20px;border-radius:50%;
  background:var(--scrim-soft);color:var(--on-scrim-soft);display:grid;place-items:center;
  transition:opacity .15s,background .15s;opacity:0}
.pic .kbadge{right:36px;cursor:default}
.pic .kbadge svg{display:block}
/* 「该UP的图文」：与卡片视图 .goopus 同一语义，新开 UP图文聚合页 */
.pic .goop{right:62px;cursor:pointer}
.pic .goop svg{display:block}
.pic:hover .kbadge{opacity:1;background:var(--scrim-strong)}
.pic:hover .jump{opacity:1}
.pic:hover .goop{opacity:1}
.pic .jump:hover{background:var(--accent)}
.pic .goop:hover{background:var(--accent);color:var(--on-accent)}
/* ===== 卡片列表布局：两种样式在「列表层」就不同 =====
   常规(classic)：CSS Grid 网格，卡片=独立格子，有 12px 间距、各自边框圆角
   紧凑(compact)：columns 瀑布流紧挨排列，卡片贴合无缝
   注意：Grid 会让同一行卡片等高（短卡下方留白），这是「常规=格子」的代价，
   也正是它看起来规整的原因；想紧凑无缝就切到紧凑。 */
.cardgrid{display:grid;grid-template-columns:repeat(var(--cols,4),minmax(0,1fr));gap:12px;align-items:start}
.card{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:14px;overflow:hidden;display:block}
.card .hd{display:flex;align-items:center;gap:8px;margin-bottom:8px}
.card .goauthor{display:inline-flex;align-items:center;gap:8px;cursor:pointer}
.card .goauthor:hover .nm{color:var(--accent)}
.card .face{width:28px;height:28px;border-radius:50%;object-fit:cover}
.card .nm{font-weight:600;font-size:13px}
.card .goopus{font-size:11px;color:var(--accent);border:1px solid var(--accent);border-radius:4px;padding:1px 5px;cursor:pointer;flex:none;margin-left:auto}
.card .goopus:hover{background:var(--accent);color:var(--on-accent)}
.card .tm{font-size:11px;color:var(--mut);margin-left:auto}
.card h3{font-size:14px;margin:0 0 6px;line-height:1.45}
.card h3 a{color:var(--fg);text-decoration:none}
.card h3 a:hover{color:var(--accent)}
.card .body{font-size:12px;color:var(--mut);line-height:1.65;white-space:pre-wrap;word-break:break-word;display:-webkit-box;-webkit-line-clamp:5;-webkit-box-orient:vertical;overflow:hidden}
.card .body.open{display:block}
/* 搜索命中高亮：正文/标题/UP名里命中搜索词的片段 */
mark.hl{background:var(--accent-mark);color:var(--fg);border-radius:2px;padding:0 1px;font-weight:600}
.card .more{font-size:12px;color:var(--accent);cursor:pointer;margin-top:4px;display:inline-block;
  padding:2px 0 3px;user-select:none;position:relative;z-index:1}
.card .more:hover{text-decoration:underline}
/* 图片排版 v3.0.2：比例只做一次占位，之后不再改几何；不做淡入，节点复用，重渲染不闪 */
/* 内部 12 栏网格：按张数分配每格的跨栏数，保证每行都排满、不留洞。
   注意不要再用 --cols（父级 .cardgrid 的卡片列数会继承下来串味），这里全部用显式 span。 */
.card .imgs{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:4px;margin-top:10px;align-items:start}
.card .imgs .cell{grid-column:span 4}          /* 默认一排 3 张 */
.card .imgs.n2 .cell{grid-column:span 6}       /* 2 张：两列 */
.card .imgs.n3 .cell{grid-column:span 4}       /* 3 张：一排 */
.card .imgs.n4 .cell{grid-column:span 6}       /* 4 张：2×2 */
.card .imgs.n5 .cell{grid-column:span 4}       /* 5 张：3 + 2 */
.card .imgs.n5 .cell:nth-child(n+4){grid-column:span 6}
.card .imgs.n6 .cell{grid-column:span 4}       /* 6 张：3×2，紧凑不拉长 */
.card .imgs.n7 .cell{grid-column:span 4}       /* 7 张：3 + 4 */
.card .imgs.n7 .cell:nth-child(n+4){grid-column:span 3}
.card .imgs.n8 .cell{grid-column:span 3}       /* 8 张：4 + 4 */
.card .imgs.n9 .cell{grid-column:span 4}       /* 9 张：3×3 */
/* 卡片作为容器查询主体：布局随卡片自身宽度变化，不依赖 JS 重排 */
.card{container-type:inline-size}
.card .imgs .cell{position:relative;display:block;overflow:hidden;border-radius:5px;background:var(--imgbg);line-height:0;
  aspect-ratio:var(--ar,1)}
.card .imgs .cell img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center;display:block;
  cursor:zoom-in;border-radius:inherit;background:var(--imgbg);transition:transform .35s ease}
.card .imgs .cell:hover img{transform:scale(1.03)}
.card .imgs .cell::after{content:'';position:absolute;inset:0;box-shadow:inset 0 0 0 1px var(--cell-ring);border-radius:inherit;pointer-events:none}
/* 单图：宽占满，高 = 宽 / max(真实比例, 0.78)，即最高不超过 1.28 倍卡宽，再封顶 320px。
   → 长竖图/超宽全景都被框住，永远不会把整列撑开；超出部分中心裁切。 */
.card .imgs.single{display:block}
.card .imgs.single .cell{width:100%;max-height:320px;aspect-ratio:max(var(--ar,1),.78)}
/* 容器查询放在最后，窄卡覆盖上面的默认值（靠 .card 的 container-type）
   窄卡统一两列；张数为奇数的（3/5/7）让首图整行，其余两两并排 —— 保证不留半格空洞 */
@container (max-width:340px){
  .card .imgs .cell{grid-column:span 6}
  .card .imgs.n3 .cell,
  .card .imgs.n5 .cell,
  .card .imgs.n7 .cell{grid-column:span 6}
  /* 跨满整行的首图：宽度翻倍，比例也要×2，否则一个正方形铺满卡宽就是一块巨大的方块 */
  .card .imgs.n3 .cell:first-child,
  .card .imgs.n5 .cell:first-child,
  .card .imgs.n7 .cell:first-child{grid-column:span 12;aspect-ratio:calc(var(--ar) * 2)}
  .card .imgs.n9 .cell{grid-column:span 4}   /* 9 张刚好 3×3，降列反而拉长 */
}
/* ===== 样式名语义（v3.4.0 按「卡片列表布局」重新定义）=====
     classic(常规)  = CSS Grid 网格：卡片是独立格子，12px 间距 + 独立边框圆角。
                      图片按 v2.9 固定尺寸（单图 150px / 多图 84px 缩略 / 限高 180px）。
     compact(紧凑)  = columns 瀑布流紧挨：卡片贴合无缝、无边框，图片按原图比例自适应。
   两套差异同时作用在「列表层」和「图片层」，这才是用户说的"格子 vs 紧挨"。
   早期 v3.2.x 只改了图片尺寸没改布局，导致两者看起来都紧挨 —— 那是 bug。
   切换方式：<html data-card-style="classic|compact">，纯 CSS，不改 DOM。 */

/* ---------- 常规 classic：网格卡片 + 固定尺寸图 ---------- */
/* 列表层已由基础 .cardgrid 承担（Grid + 12px gap + 卡片边框），这里只管图片 */
html[data-card-style="classic"] .card .imgs{
  grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;align-items:stretch}
html[data-card-style="classic"] .card .imgs .cell{
  grid-column:span 1!important;aspect-ratio:auto!important;height:84px}
html[data-card-style="classic"] .card .imgs .cell img{
  position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transform:none}
html[data-card-style="classic"] .card .imgs .cell:hover img{transform:none}
/* 2/4 张也用 2 列：保持 v2.9 的节奏 */
html[data-card-style="classic"] .card .imgs.n2{grid-template-columns:repeat(2,minmax(0,1fr))}
html[data-card-style="classic"] .card .imgs.n4{grid-template-columns:repeat(2,minmax(0,1fr))}
/* 单图：固定 150px 高，铺满卡宽，居中裁切 */
html[data-card-style="classic"] .card .imgs.single{display:block}
html[data-card-style="classic"] .card .imgs.single .cell{
  width:100%;height:150px;max-height:150px;aspect-ratio:auto!important}
/* 多图整体限高，超出部分裁掉 */
html[data-card-style="classic"] .card .imgs:not(.single){min-height:84px;max-height:180px;overflow:hidden}
/* 窄卡不降列：常规的卖点就是"固定 3 列小图"。
   容器查询里的降列规则带 !important 会赢，所以这里必须用同样的优先级反制。 */
@container (max-width:340px){
  html[data-card-style="classic"] .card .imgs .cell,
  html[data-card-style="classic"] .card .imgs.n3 .cell,
  html[data-card-style="classic"] .card .imgs.n5 .cell,
  html[data-card-style="classic"] .card .imgs.n7 .cell{grid-column:span 1!important}
  html[data-card-style="classic"] .card .imgs.n9 .cell{grid-column:span 1!important}
}

/* ---------- 紧凑 compact：瀑布紧挨 + 比例自适应图 ----------
   边界怎么来（v5.0.3）：旧写法是 column-gap:0 + 卡片透明无边框，只靠
   用相邻选择器 .card + .card 的 border-top 画一条 5% 白的线。两个问题：
     ① 5% 白在 #0b0c0e 底上几乎看不见；
     ② **相邻选择器匹配的是 DOM 顺序，不是视觉位置** —— columns 分栏后，
        左右并排的两张卡往往不是 DOM 相邻关系，于是横向完全没有界线。
   改成「发丝线网格」：容器铺一层分隔色，卡片之间留 1px 缝（列间 column-gap、
   行间 margin-bottom），缝里透出的就是分隔线；卡片本身给实色底。
   这样横竖都有清晰 1px 界线，同时保持紧挨、无圆角、无重边框的紧凑观感。 */
/* 分隔色亮度要够：卡片底是 #16181c(22,24,28)，页面底 #0b0c0e(11,12,14)。
   实测 rgba(255,255,255,.10) 叠在页面底上只有 (35,37,41)，与卡片底差 13，肉眼几乎看不出；
   .16 得到约 (50,52,56)，与卡片底差 28，才真的看得见。缝隙也从 1px 放到 2px
   —— 1px 在 1x 屏上会被抗锯齿吃掉一半亮度。 */
html[data-card-style="compact"] .cardgrid{
  display:block;columns:var(--cols,4);column-gap:2px;gap:2px;
  background:var(--hairline)}
html[data-card-style="compact"] .card{
  break-inside:avoid;-webkit-column-break-inside:avoid;
  margin:0 0 2px;border:none;border-radius:0;
  background:var(--card);padding:5px 5px 9px}
html[data-card-style="compact"] .card .hd{margin-bottom:5px}
/* 图片：原比例自适应，cell 之间几乎无缝 */
html[data-card-style="compact"] .card .imgs{gap:2px}
/* 底栏：点赞 / 评论 / 时间。v3.4.0 重写 CSS 时这条主规则被误删，导致三者叠在一起。
   display:flex + gap 是必须的，时间用 margin-left:auto 靠右。 */
.card .ft{font-size:11px;color:var(--mut);display:flex;gap:12px;margin-top:10px;padding-top:10px;
  align-items:center;border-top:1px solid var(--line);flex-wrap:nowrap}
.card .ft .act{flex:none}
.card .ft .tm{flex:none;margin-left:auto;white-space:nowrap}
/* 紧凑模式底栏更紧（必须写在上面的主规则之后才生效） */
html[data-card-style="compact"] .card .ft{margin-top:6px;padding-top:6px;border-top-color:var(--hairline-faint);gap:10px}
.card .gopost{color:var(--accent);font-size:11px;cursor:pointer;white-space:nowrap}
.card .gopost:hover{text-decoration:underline}
.card .ft a{color:var(--accent);text-decoration:none;margin-left:auto;cursor:pointer}
.card .linkbar{margin-top:8px;font-size:11px;display:flex;gap:6px;align-items:center}
.card .linkbar input{flex:1;min-width:0;font:11px monospace;color:var(--accent);background:var(--bg);border:1px solid var(--line);border-radius:4px;padding:4px 6px;cursor:text}
.card .linkbar button{font:11px;padding:4px 8px;border:1px solid var(--line);border-radius:4px;background:var(--card);color:var(--fg);cursor:pointer;flex:none}
.card .linkbar button:hover{border-color:var(--accent)}
.empty{padding:80px 20px;text-align:center;color:var(--mut)}
.spin{display:inline-block;width:12px;height:12px;border:2px solid var(--accent);border-top-color:transparent;border-radius:50%;animation:r .8s linear infinite;vertical-align:-2px}
@keyframes r{to{transform:rotate(360deg)}}
body.locked{overflow:hidden!important}
#cover{position:fixed;inset:0;background:var(--scrim);z-index:9999;display:none}
#cover.show{display:block}
#bigimg{position:absolute;left:0;top:0;user-select:none;cursor:zoom-in;transform-origin:center center}
#cover .nav{position:absolute;top:50%;transform:translateY(-50%);width:52px;height:52px;border-radius:50%;background:var(--nav-soft);color:var(--on-scrim);font-size:30px;line-height:1;display:grid;place-items:center;cursor:pointer;z-index:10001;border:none;user-select:none;padding:0}
#cover .nav:hover{background:var(--nav-hover)}
#cover .nav:active{background:var(--nav-active)}
#prev{left:16px}#next{right:16px}
#cover .close{position:absolute;top:14px;right:20px;font-size:34px;color:var(--on-scrim);cursor:pointer;z-index:10001;line-height:1;user-select:none}
#cover .cap{position:absolute;left:0;right:0;bottom:0;padding:10px 20px;background:var(--scrim-cap);color:var(--cap-fg);font-size:12px;text-align:center;z-index:10001}
#cover .cap span{color:var(--accent);cursor:pointer}
.ft .act{cursor:pointer;user-select:none}
.ft .act{display:inline-flex;align-items:center;gap:3px}
.ft .act svg{display:inline-block;vertical-align:-2px;color:var(--mut)}
.ft .act.like:hover,.ft .act.cmt:hover{color:var(--accent)}
.ft .act:hover svg{color:var(--accent)}
.ft .act.liked,.ft .act.liked svg{color:var(--like)}   /* B站点赞蓝 */
@keyframes likepop{0%{transform:scale(1)}40%{transform:scale(1.35)}100%{transform:scale(1)}}
.ft .act.liked svg{animation:likepop .28s ease}
/* 评论抽屉 */
#cmtbox{position:fixed;top:0;right:0;width:min(420px,100vw);height:100vh;background:var(--card);border-left:1px solid var(--line);z-index:10005;display:none;flex-direction:column;box-shadow:-8px 0 30px var(--shadow-drawer)}
#cmtbox.show{display:flex}
#cmtbox .ch{display:flex;align-items:center;padding:14px 16px;border-bottom:1px solid var(--line)}
#cmtbox .ch b{flex:1;font-size:15px}
#cmtbox .ch span{cursor:pointer;font-size:22px;color:var(--mut);line-height:1}
#cmtlist{flex:1;overflow-y:auto;overscroll-behavior:contain;padding:8px 16px}
#cmtlist .c{display:flex;gap:8px;padding:10px 0;border-bottom:1px solid var(--line)}
#cmtlist .c img{width:32px;height:32px;border-radius:50%;object-fit:cover;flex:none}
#cmtlist .c .cn{font-size:12px;color:var(--mut)}
#cmtlist .c .ct{font-size:13px;color:var(--fg);margin-top:2px;word-break:break-word}
#cmtbox .cf{display:flex;gap:8px;padding:12px 16px;border-top:1px solid var(--line)}
#cmtbox .cf input{flex:1;min-width:0;font:12px;padding:8px 10px;border:1px solid var(--line);border-radius:6px;background:var(--bg);color:var(--fg)}
#cmtbox .cf button{font:12px;padding:8px 14px;border:none;border-radius:6px;background:var(--accent);color:var(--on-accent);cursor:pointer}
/* ===== v5.5.0 收藏集视图 ===== */
#dlcview{display:none;margin-top:10px}
#dlcview.on{display:block}
.dlchd{display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:10px;background:var(--card);border:1px solid var(--line);border-radius:8px;margin-bottom:10px}
.dlchd .nm{font-size:13px;font-weight:600;color:var(--accent)}
.dlchd input{flex:1;min-width:180px;font:11px;padding:6px 8px;border:1px solid var(--line);border-radius:5px;background:var(--bg);color:var(--fg)}
.dlchd button{font:11px;padding:6px 10px;border:1px solid var(--line);border-radius:5px;background:var(--card);color:var(--fg);cursor:pointer;white-space:nowrap}
.dlchd button:hover{border-color:var(--accent)}
.dlcgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:10px}
.dlccard{background:var(--card);border:1px solid var(--line);border-radius:8px;overflow:hidden}
.dlccard .thumb{position:relative;aspect-ratio:2/3;background:var(--bg);overflow:hidden}
.dlccard .thumb img,.dlccard .thumb video{width:100%;height:100%;object-fit:contain;display:block}
.dlccard .thumb .badge{position:absolute;left:6px;top:6px;font:10px;padding:2px 6px;border-radius:4px;background:var(--scrim-mid);color:var(--on-scrim)}
.dlccard .cap{padding:7px 8px;font-size:11px;color:var(--fg);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dlccard .ops{display:flex;gap:6px;padding:0 8px 8px;flex-wrap:wrap}
.dlccard .ops button{font:10px;padding:4px 7px;border:1px solid var(--line);border-radius:4px;background:var(--bg);color:var(--fg);cursor:pointer}
.dlccard .ops button:hover{border-color:var(--accent);color:var(--accent)}
.dlccard .ops select{font:10px;padding:3px 4px;border:1px solid var(--line);border-radius:4px;background:var(--bg);color:var(--fg)}
.godlc{display:inline-block;margin-left:6px;padding:1px 6px;font-size:11px;border:1px solid var(--accent);border-radius:4px;color:var(--accent);cursor:pointer;white-space:nowrap}
.godlc:hover{background:var(--accent);color:var(--on-accent)}
</style>
<script>
/* 主题必须在 <head> 里就定下来：主脚本在 body 末尾才跑，
   那时浏览器已经用默认配色画过一帧，浅色用户会看到「先黑一下再变白」的闪。
   v5.2.1：主题改成全局单一来源 bili_opus_agg_theme，动态图文页与UP图文页共用；
   只有老用户还没这个 key 时才回落到各自 cfg.theme（迁移用）。 */
(function(){
  try{
    var t=localStorage.getItem('bili_opus_agg_theme');
    if(t!=='light'&&t!=='dark'){
      var scoped=/[?#&]only=/.test(location.hash);
      var raw=localStorage.getItem(scoped?'bili_opus_agg_filter_su':'bili_opus_agg_filter');
      var c=raw?JSON.parse(raw):null;
      t=(c&&c.theme==='light')?'light':'dark';
    }
    document.documentElement.setAttribute('data-theme',t);
  }catch(e){document.documentElement.setAttribute('data-theme','dark');}
})();
</script></head><body>
<div class="wrap">
  <div class="hdr" id="hdr">
  <div class="top">
    <h1>B站图文聚合</h1><span class="ver">v5.5.9</span><span class="scope" id="scope"></span>
    <span class="godlc" id="hdrDlc" title="打开该UP动态里出现的收藏集（图片+视频，仅UP图文页）">UP收藏集</span>
    <span class="spacer"></span>
    <label class="hintlab" id="colslab">列数 <input type="range" id="cols" min="1" max="8" value="4"></label>
    <span class="hintlab" id="colval">4</span>
    <button id="themebtn" class="uiicon" title="切换主题：深色 / 浅色" aria-label="切换主题">
      <!-- 太阳（当前是深色，点击切到浅色）与月亮（当前是浅色，点击切回深色），CSS 按 data-theme 只显示一个 -->
      <svg class="ic-sun" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true">
        <circle cx="9" cy="9" r="3.4"/><path d="M9 1.6v1.6M9 14.8v1.6M1.6 9h1.6M14.8 9h1.6M3.8 3.8l1.1 1.1M13.1 13.1l1.1 1.1M14.2 3.8l-1.1 1.1M4.9 13.1l-1.1 1.1"/>
      </svg>
      <svg class="ic-moon" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true">
        <path d="M15 10.8A6.6 6.6 0 1 1 7.2 3a5.4 5.4 0 0 0 7.8 7.8z"/>
      </svg>
    </button>
    <button id="viewbtn" class="uiicon" data-view="masonry" title="切换视图：瀑布流 / 卡片" aria-label="切换视图">
      <!-- 瀑布流：错落的三列；卡片：上下两张带头像的卡 -->
      <svg class="ic-masonry" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true">
        <rect x="1.5" y="2" width="4.3" height="8" rx="1"/><rect x="6.85" y="4.5" width="4.3" height="11.5" rx="1"/><rect x="12.2" y="2" width="4.3" height="6.5" rx="1"/>
      </svg>
      <svg class="ic-cards" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true">
        <rect x="2" y="2.5" width="14" height="5.5" rx="1.2"/><rect x="2" y="10" width="14" height="5.5" rx="1.2"/>
        <circle cx="4.6" cy="5.2" r="1" fill="currentColor" stroke="none"/><path d="M7 5.2h6"/>
      </svg>
    </button>
    <span class="seg" id="styleSeg" title="卡片样式：常规=等大网格 / 紧凑=更密的网格">
      <button class="uiicon on" data-cstyle="classic" title="常规：等大网格" aria-label="常规样式">
        <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true">
          <rect x="2" y="2" width="6" height="6" rx="1"/><rect x="10" y="2" width="6" height="6" rx="1"/>
          <rect x="2" y="10" width="6" height="6" rx="1"/><rect x="10" y="10" width="6" height="6" rx="1"/>
        </svg>
      </button>
      <span class="segslash" aria-hidden="true">/</span>
      <button class="uiicon" data-cstyle="compact" title="紧凑：更密的网格" aria-label="紧凑样式">
        <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true">
          <rect x="2" y="1.8" width="6" height="4" rx=".8"/><rect x="10" y="1.8" width="6" height="4" rx=".8"/>
          <rect x="2" y="7" width="6" height="4" rx=".8"/><rect x="10" y="7" width="6" height="4" rx=".8"/>
          <rect x="2" y="12.2" width="6" height="4" rx=".8"/><rect x="10" y="12.2" width="6" height="4" rx=".8"/>
        </svg>
      </button>
    </span>
    <span class="seg" id="orderSeg" title="排序方式：出现=新批次追加末尾，滚动不跳；时间=按发布时间倒序">
      <button class="uiicon on" data-order="append" title="出现顺序：新内容追加到末尾" aria-label="出现顺序">
        <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M2.5 4h8M2.5 9h8M2.5 14h5"/><path d="M13.5 10.5v6M10.5 13.5h6"/>
        </svg>
      </button>
      <span class="segslash" aria-hidden="true">/</span>
      <button class="uiicon" data-order="time" title="时间排序：严格按发布时间倒序" aria-label="时间排序">
        <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle cx="9" cy="9" r="7"/><path d="M9 4.8V9l3 2"/>
        </svg>
      </button>
    </span>
    <button class="primary uiicon" id="refresh" title="重新抓取最新动态">
      <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M15 8a6 6 0 1 0-1.6 4.6"/><path d="M15 3.5V8h-4.5"/>
      </svg>刷新
    </button>
    <button id="more">加载更多</button>
    <button id="close">关闭</button>
  </div>
  <div class="bar">
    <div class="barrow">
      <input id="search" placeholder="搜索 UP主 / 标题 / 正文">
      <button id="paneltgl" class="mini">筛选 <b id="fcount">0</b> ▾</button>
    </div>
    <div id="panel" class="panel">
      <!-- v4.3.0：三标签页整合，避免 9 个分组平铺 -->
      <div class="ptabs" id="ptabs">
        <button class="ptab on" data-tab="filter">过滤<b id="tabF">0</b></button>
        <button class="ptab" data-tab="author">作者<b id="tabA">0</b></button>
        <button class="ptab" data-tab="io">设置</button>
      </div>

      <!-- ===== 标签页 1：过滤（内容+推广+图片分类+关键词+阈值）===== -->
      <div class="ptabpane" data-pane="filter">
       <!-- v4.4.0：左栏放短分组（内容/推广/图片分类/阈值），右栏放关键词，中间一条竖线；
            容器窄（右栏放不下）时自动折到下方，回到原来的整行位置 -->
       <div class="fgrid">
        <div class="fmain">
        <div class="pg">
          <span class="pglab">内容</span>
          <label><input type="checkbox" data-f="onlyPic"> 只看带图</label>
          <label><input type="checkbox" data-f="hideNoTitle"> 隐藏无标题</label>
          <label><input type="checkbox" data-f="filler"> 隐藏无内容<em>拖更/结束</em></label>
          <label><input type="checkbox" data-f="linkOnly"> 隐藏纯链接</label>
          <label><input type="checkbox" data-f="preview"> 纯预告</label>
        </div>
        <div class="pg">
          <span class="pglab">推广</span>
          <label><input type="checkbox" data-f="ad"> 硬广<em>带货话术</em></label>
          <label><input type="checkbox" data-f="softMark"> 软推打标<em>只标不删</em></label>
          <label><input type="checkbox" data-f="charge"> 充电/付费</label>
        </div>
        <div class="pg">
          <span class="pglab">图片分类</span>
          <label><input type="checkbox" data-k="solid"> 纯色</label>
          <label><input type="checkbox" data-k="text"> 文字截图</label>
          <label><input type="checkbox" data-k="person"> 人像</label>
          <label><input type="checkbox" data-k="illust"> 插画</label>
          <label><input type="checkbox" data-k="other"> 其他</label>
          <span class="clsstat" id="clsstat"></span>
        </div>
        <div class="pg">
          <span class="pglab">阈值</span>
          <label><input type="checkbox" data-f="minLikeOn"> 按点赞筛</label>
          <input id="minlike" type="number" min="0" placeholder="最低赞" class="numin">
        </div>
        </div><!-- /.fmain -->
        <div class="pg pgcol fkw">
          <span class="pglab">关键词</span>
          <label style="margin-bottom:4px"><input type="checkbox" data-f="kwOn"> 启用<em>关掉则忽略词表</em></label>
          <textarea id="kw" placeholder="一行一个，只按换行分隔。&#10;神车&#10;/1[0-9]{2}元?/&#10;-/现货/"></textarea>
          <div id="kwhint" class="kwhint"></div>
        </div>
       </div><!-- /.fgrid -->
      </div>

      <!-- ===== 标签页 2：作者（屏蔽 / 只看 / 免过滤）===== -->
      <div class="ptabpane" data-pane="author" hidden>
        <div class="pg pgcol">
          <span class="pglab">屏蔽</span>
          <div class="chips" id="ablock"><span class="chip-empty">点头像 ✕ 或右键卡片</span></div>
        </div>
        <div class="pg pgcol">
          <span class="pglab">只看</span>
          <div class="chips" id="aonly"><span class="chip-empty">卡片上点 ⊕ 加入</span></div>
        </div>
        <div class="pg pgcol">
          <span class="pglab">免过滤</span>
          <div class="chips" id="awhite"><span class="chip-empty">永远保留，不受任何规则影响</span></div>
        </div>
      </div>

      <!-- ===== 标签页 3：设置（加载策略）===== -->
      <div class="ptabpane" data-pane="io" hidden>
        <div class="pg pgcol">
          <span class="pglab">加载</span>
          <div class="iorow">
            <span data-scope="main">
              <label>一次拉 <input class="numin2" type="number" id="cfgBatch" min="1" max="10" step="1"> 页<em>每页约20条</em></label>
              <label>补到 <input class="numin2" type="number" id="cfgHigh" min="1" max="12" step="0.5"> 屏停</label>
              <label>低于 <input class="numin2" type="number" id="cfgLow" min="0.5" max="12" step="0.5"> 屏补</label>
            </span>
            <span data-scope="su" hidden>
              <label>页间延迟 <input class="numin2" type="number" id="cfgSuDelay" min="0" max="5000" step="100"> ms<em>防风控</em></label>
              <label>最多翻 <input class="numin2" type="number" id="cfgSuMax" min="0" max="10000" step="1"> 页<em>0=不限</em></label>
            </span>
            <label>自动刷新 <input class="numin2" type="number" id="cfgAuto" min="0" max="180" step="1"> 分钟<em>0=关闭</em></label>
          </div>
          <div class="iohint" id="iohint">改动立即生效并记住。「到底」后间隔 1 分钟会自动重探游标。</div>
        </div>
        <!-- v5.4.0 配置备份：导出/导入当前页的过滤配置、作者名单、关键词与主题 -->
        <div class="iobak">
          <div class="bt">配置备份 · 导出后可在其他浏览器/设备导入恢复（过滤规则、作者名单、关键词、加载设置、主题；不含图文数据/浏览历史）</div>
          <div class="br">
            <button class="iobtn primary" id="bakExport">导出配置</button>
            <input type="file" id="bakFile" accept=".json,application/json">
            <button class="iobtn" id="bakImport">导入</button>
            <button class="iobtn" id="bakReset" title="恢复本页默认设置">重置</button>
          </div>
          <div class="iohint" id="bakHint">导出为 .json 文件；导入会覆盖本页设置，需重开聚合页生效。仅含配置，不含登录态/图文数据。</div>
        </div>
      </div>

      <div class="pstats" id="pstats"></div>
    </div>
    <div class="count" id="count"></div>
  </div><!-- /.bar -->
  </div><!-- /.hdr -->
  <div class="status" id="status">正在载入…</div>
  <div id="grid"></div>
  <!-- v5.5.0 收藏集视图：URL hash 带 #dlc=actId,lotteryId 时激活 -->
  <div id="dlcview">
    <div class="dlchd">
      <span class="nm" id="dlcname">收藏集</span>
      <span class="hint" id="dlchint" style="font-size:11px;color:var(--mut)">在动态里点「收藏集」进入，或粘贴收藏集链接 ↓</span>
      <input type="text" id="dlcurl" placeholder="粘贴 blackboard/activity 链接，含 id= 与 lottery_id=">
      <button id="dlcgo">打开收藏集</button>
      <button id="dlcback">返回图文</button>
    </div>
    <div class="dlcgrid" id="dlcgrid"></div>
  </div>
  <div class="tail loading" id="tail" hidden></div>
</div>
<button id="fab" title="展开工具栏" aria-label="展开工具栏" aria-hidden="true">
  <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true">
    <path d="M3 5.5h14M3 10h14M3 14.5h14"/><circle cx="7" cy="5.5" r="1.9" fill="var(--bg)"/><circle cx="13" cy="10" r="1.9" fill="var(--bg)"/><circle cx="6" cy="14.5" r="1.9" fill="var(--bg)"/>
  </svg>
</button>
<div id="cover"><button class="nav" id="prev">‹</button><button class="nav" id="next">›</button><span class="close" id="bigclose">×</span><img id="bigimg"><div class="cap" id="cap"></div></div>
<div id="cmtbox"><div class="ch"><b>评论</b><span id="cmtclose">×</span></div><div id="cmtlist"></div><div class="cf"><input id="cmtinput" placeholder="发一条友善的评论…"><button id="cmtsend">发送</button></div></div>
<script>
(function(){
  'use strict';
  var $=function(s){return document.querySelector(s)};
  var KEY='bili_opus_agg_data_v6';
  /* v4.5.4：卡片「图文」按钮 → 新开一个聚合页，只看该UP。作用域通过 URL hash 传入，
     不写进共享 localStorage 配置，也不读写共享数据缓存，避免污染原来的聚合页。 */
  /* v5.5.1：opener 所在的 B站域。聚合页可能从 t/space/www 任一页面打开，
     opener.origin 就是创建 blob 的页面 origin（blob 页继承同源），读得到就用它。
     v5.4.7 曾把所有 opener.postMessage 写死 t.bilibili.com，导致从 space 打开的单UP页
     抓取请求被浏览器丢弃（目标源不匹配）→ 一直 0 条。这里改回动态源，兼顾安全与可用。 */
  var OPENER_ORIGIN=(function(){
    try{return window.opener?window.opener.location.origin:location.origin;}
    catch(e){return location.origin;}
  })();
  var SCOPED=(function(){var m=location.hash.match(/(?:^#|&)only=([^&]+)/);return m?decodeURIComponent(m[1]):'';})();
  var SCOPED_NAME=(function(){var m=location.hash.match(/(?:^#|&)name=([^&]+)/);return m?decodeURIComponent(m[1]):'';})();
  /* v5.5.0 收藏集视图：hash #dlc=<actId>,<lotteryId>。解析出的参数走外层代理调API。 */
  var DLC=(function(){
    var m=location.hash.match(/(?:^#|&)dlc=(\\d+),(\\d+)/);
    return m?{actId:m[1],lotteryId:m[2]}:null;
  })();
  function parseDlcUrl(u){
    /* v5.5.5：改用纯正则抠参数，不依赖 new URL —— 粘贴的链接常带首尾空白/换行/&amp;转义，
       用 URL 解析偶发失败报"链接无效"。正则对以上全部免疫。 */
    var s=String(u==null?'':u).replace(/&amp;/g,'&').trim();
    // 优先 id=，其次 act_id=
    /* 注意：STANDALONE_HTML 是模板字符串，正则里的 \d 必须写成 \\d，否则反斜杠被吞成 d */
    var a=s.match(/[?&]id=(\\d+)/)||s.match(/[?&]act_id=(\\d+)/);
    var l=s.match(/[?&]lottery_id=(\\d+)/);
    if(a&&l)return {actId:a[1],lotteryId:l[1]};
    // 兜底：new URL 再试一次（应对参数顺序异常等）
    try{
      var x=new URL(s);
      var a2=x.searchParams.get('id')||x.searchParams.get('act_id');
      var l2=x.searchParams.get('lottery_id');
      if(a2&&l2&&/^\\d+$/.test(a2)&&/^\\d+$/.test(l2))return {actId:a2,lotteryId:l2};
    }catch(e){}
    return null;
  }
  /* v4.7.0：「UP 图文」页（单UP页）的过滤/作者/设置独立存一份。
     用户在这个页里调关键词、勾分类、改加载参数，不会回流影响动态图文主页，反之亦然。
     数据缓存本来就不共享（SCOPED 不读写 KEY），现在配置也分开了。 */
  var FKEY=SCOPED?'bili_opus_agg_filter_su':'bili_opus_agg_filter';
  /* v5.2.1：主题从 cfg 里抽出来单独存，两个页面共用同一个 key —— 不再各存一份。
     cfg.theme 仍保留（老配置迁移 + 其它代码读取兼容），但权威来源是 THEME_KEY。 */
  var THEME_KEY='bili_opus_agg_theme';

  var ALL=[],IMG=[],bigIdx=-1,bigScale=1,lastT=0;
  /* UP 图文页的抓取进度状态。必须声明在文件顶部：
     bindPanel()/applyView() 在初始化段就跑（比 tail 相关代码早），
     var 只提升名字不提升值，晚声明会让 renderTail() 读到 undefined 直接抛。 */
  var SU={state:'idle',page:0,maxPages:0,fetched:0,latestTs:0,err:'',enrichDone:0,enrichTotal:0,enrichFail:0,riskStop:false,prevN:null,prevAt:0,lazyTotal:0,lazyOk:0,lazyBase:0,lazyBaseOk:0};
  var SEEN_KEY='bili_opus_agg_su_seen';   // {mid:{n,ts,at}} 上次抓完的快照，用于算「本次新增」
  /* 头部收起状态。必须和 SU 一样声明在顶部：
     bindHeader() 在初始化段（applyView 附近）就调用，而 hdrApply 要读 HDR.hidden。
     var 只提升名字不提升值，晚声明就是 undefined.hidden → 直接抛。 */
  var HDR={hidden:false,manual:false,lastY:0,downAcc:0,holdUntil:0,lastH:0};
  /* holdUntil: 切tab/手动展开后的冻结窗；lastH: 上次文档高度，用于识别"布局变化引发的滚动" */
  var HDR_START=120,   // 滚过这么高才允许收起（首屏没必要收）
      HDR_DOWN=48;     // 连续向下多少像素就收
  /* 注意：**没有**「向上滚自动展开」。上一版有，但用户指出那样按钮就成了摆设 ——
     向上滚就弹出来，既破坏沉浸感，也让按钮失去存在意义。
     现在展开只有一个入口：点右上角浮动按钮。 */
  var expanded={};   // 展开全文状态(按图文id存)，render重建DOM也不丢失
  /* v3.1 过滤配置。新增字段靠 Object.assign(DEF, 旧配置) 自动补默认值，老用户不会爆。 */
  var DEF={
    onlyPic:true, hideNoTitle:false, charge:false, ad:false, preview:false,
    filler:false,          // 无内容(拖更/结束/分享图片)，默认关
    softMark:false,        // 软推只打标不删
    linkOnly:false,        // 纯链接刷屏
    minLikeOn:false, minLike:0,
    keywords:'',           // 关键词表（5类推广正则，一行一个）
    kwOn:false,            // 关键词过滤总开关（默认关，需要时手动开）
    authorBlock:[],        // 拉黑的 UP mid
    authorOnly:[],         // 只看这些 mid
    authorWhite:[],        // 免过滤白名单：这些 UP 的动态永远保留（优先级最高）
    panelOpen:false,       // 筛选面板展开状态
    theme:'dark',          // 主题：dark=深色(默认) / light=浅色。权威值存 THEME_KEY（两页共享），cfg 里留一份兼容
    cardStyle:'classic',   // 卡片样式：classic=常规(v2.9 固定尺寸) / compact=紧凑(v3.x 比例自适应)
    orderMode:'append',    // 排序：append=出现顺序(不重排,滚动稳定) / time=按发布时间倒序
    hideKinds:[],          // 按图片内容分类隐藏（solid/text/person/illust/other）
    imgClassOn:true,       // 图片分类总开关（关掉则不做扫描，全部视为 other）
    /* ---- 加载策略（v4.2.0 可配置）----
       之前这些问题写死在内层，导致「到底了」之后永久不再抓，看起来像"不会自动刷新"。 */
    batchPages:5,          // 一次拉几页（接口每页约20条）
    waterHigh:5.5,         // 目标水位：缓冲补到几屏停手
    waterLow:4.5,          // 低水位：低于它才开始补（与 HIGH 留 0.5 屏回滞防抖）
    maxBuffer:7.0,         // 硬上限：超几屏绝不主动抓
    autoRefreshMin:0,      // 多少分钟自动刷新一次拉新（0=关闭）
    suDelay:300,           // UP图文页：抓下一页前的间隔 ms
    suMaxPages:0,          // UP图文页：0=无限制，抓到该UP全部历史图文（靠has_more停）
    panelTab:'filter',     // 面板当前标签页：filter/author/io
    styleVer:2,            // 卡片样式命名版本（v3.2.0=1 用 normal/compact，v3.2.1=2 用 classic/compact）
    cols:4, view:'cards'
  };
  var cfg=loadCfg();
  function loadCfg(){
    try{
      var r=localStorage.getItem(FKEY);
      if(!r)return Object.assign({},DEF);
      var o=JSON.parse(r);
      /* v3.2.0 → v3.2.1 迁移：两个样式的名字对调过。
         v3.2.0 只有 normal / compact 两个值（normal=自适应、compact=固定）；
         v3.2.1 起是 classic / compact（classic=固定、compact=自适应）。
         判别依据必须有：光看 'compact' 分不清是哪一版 —— 所以用 cfg.styleVer 记版本，
         只有 styleVer 缺失或小于 2 时才做映射，映射完写死 styleVer=2。 */
      if((o.styleVer||0)<2&&o.cardStyle){
        if(o.cardStyle==='normal')o.cardStyle='compact';        // 旧 normal(自适应) → 新 compact(自适应)
        else if(o.cardStyle==='compact')o.cardStyle='classic';  // 旧 compact(固定) → 新 classic(固定)
        else if(o.cardStyle==='classic')o.cardStyle='classic';  // 已经是新值，保持
        o.styleVer=2;
        try{localStorage.setItem(FKEY,JSON.stringify(Object.assign({},DEF,o)));}catch(e){}
      }
      if(!o.styleVer)o.styleVer=2;
      return Object.assign({},DEF,o);
    }catch(e){}
    return Object.assign({},DEF);
  }
  function saveCfg(){try{localStorage.setItem(FKEY,JSON.stringify(cfg));}catch(e){}}
  function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]});}
  /* ===== v5.4.0 配置备份：导出/导入 localStorage 配置快照 =====
     v5.4.7 安全收紧：只备份「配置类」键，不备份数据缓存(KEY/data_v6/SEEN/图片分类缓存)。
     数据缓存能从B站重新抓、体积大且含你的浏览历史，导出它既无用又是隐私泄露面。 */
  var BACKUP_KEYS=[FKEY,'bili_opus_agg_filter','bili_opus_agg_filter_su',THEME_KEY];
  function bakHint(msg){var h=$('#bakHint');if(h)h.textContent=msg;}
  function doBackupExport(){
    try{
      var data={};
      BACKUP_KEYS.forEach(function(k){try{var v=localStorage.getItem(k);if(v!=null)data[k]=v;}catch(e){}});
      var payload={app:'bili-opus-agg',ver:'5.4.3',scope:SCOPED||'main',at:new Date().toISOString(),data:data};
      var text=JSON.stringify(payload,null,2);
      var stamp=new Date().toISOString().slice(0,19).replace(/[:T]/g,'-');
      var fname='bili-opus-agg-backup-'+stamp+'.json';
      var blob=new Blob([text],{type:'application/json'});
      var url=URL.createObjectURL(blob);
      var a=document.createElement('a');
      a.href=url;a.download=fname;a.style.display='none';
      document.body.appendChild(a);a.click();
      setTimeout(function(){URL.revokeObjectURL(url);a.remove();},1500);
      bakHint('已导出 '+Object.keys(data).length+' 项 → '+fname+'（若浏览器拦下载，请允许本站下载）');
    }catch(e){bakHint('导出失败：'+(e.message||e));}
  }
  function doBackupImport(){
    var f=$('#bakFile')&&$('#bakFile').files&&$('#bakFile').files[0];
    if(!f){bakHint('请先选择一个 .json 备份文件（点「选择文件」）');return;}
    var rd=new FileReader();
    rd.onload=function(){
      try{
        var o=JSON.parse(rd.result);
        if(!o||o.app!=='bili-opus-agg'||!o.data||typeof o.data!=='object')throw new Error('不是有效的聚合器备份文件');
        var n=0;
        Object.keys(o.data).forEach(function(k){try{localStorage.setItem(k,o.data[k]);n++;}catch(e){}});
        /* v5.4.3：本页是 blob:，location.reload 会让 blob URL 失效变白屏 —— 不刷新，提示重开 */
        bakHint('已导入 '+n+' 项 ✓ 请关闭本页，从B站重新打开聚合页即生效');
      }catch(e){bakHint('导入失败：'+(e.message||e));}
    };
    rd.onerror=function(){bakHint('读取文件失败');};
    rd.readAsText(f);
  }
  function doBackupReset(){
    if(!confirm('确定重置本页设置？过滤规则、作者名单、关键词、加载设置将恢复默认；图文数据不受影响。'))return;
    try{localStorage.removeItem(FKEY);}catch(e){}
    /* v5.4.3：blob 页不能 reload，提示重开 */
    bakHint('已重置本页设置 ✓ 请关闭本页，从B站重新打开聚合页即生效');
  }
  /* v4.5.3：搜索词高亮。按字面匹配（正则元字符不特殊处理），逐段 esc 后再包 <mark>，
     不会把正文里的 HTML 转义实体当成命中；q 为空时退化成普通 esc。 */
  function hi(s){
    var t=String(s==null?'':s),q=($('#search')?$('#search').value:'').trim();
    if(!q)return esc(t);
    var lt=t.toLowerCase(),lq=q.toLowerCase(),out='',i=0,p;
    while((p=lt.indexOf(lq,i))>=0){
      out+=esc(t.slice(i,p))+'<mark class="hl">'+esc(t.slice(p,p+q.length))+'</mark>';
      i=p+q.length;
    }
    return out+esc(t.slice(i));
  }
  /* ===== 分层过滤（v3.1）=====
     一条图文不再只有「留/丢」两种命运，判定会返回原因码，方便面板统计与卡角标。
     规则分三层：结构化信号(最硬) → 文本模式 → 作者/关键词。任何一层命中即按该层策略处理。 */

  /* 硬广：明显的带货/交易话术。默认开。 */
  var RE_HARD=[/Copy这条信息/i,/¥[^¥]{1,20}¥/,/复制.*(?:打开|搜索).{0,6}(?:淘宝|桃宝|京东|拼多多|某宝)/i,
    /神车|捡漏|奥特莱斯清仓|现货速发|包赔|下单|补贴|优惠券|秒杀|特价[0-9]|仅[0-9]+元|到手价/i,
    /橱窗|小黄车|点击.*链接下单|立即抢购|限时购/i,/(?:加|看).{0,3}(?:微信|VX|v信|QQ群|公众号)/i];

  /* 软推：UP 自我推广、求三连、卖货口播。默认【不删，只打标】。 */
  var RE_SOFT=[/一键三连|多多三连|三连支持|求三连|给个三连|点赞关注|关注一下|点个赞|素质三连/i,
    /感谢(?:各位|大家|粉丝)?(?:的)?(?:抬爱|支持|陪伴|关注)/i,
    /珍藏馆|粉丝群|粉丝团|充电计划|爱发电|周边|上新|店铺|橱窗|小店|购买链接/i,
    /(?:本期|这期|本期视频).{0,6}(?:赞助|由.{1,12}赞助|合作)/i];

  /* 无内容：拖更/结束/纯预告/寒暄。默认关，开了能清掉大量噪音。 */
  var RE_FILLER=[/^(?:最晚|大概|可能)?\\s*\\d{1,2}\\s*号(?:更新|再来)/,/(?:拖更|鸽了|断更|停更)/,
    /^(?:结束啦|结束啦！！|今天就到这|下次再来|下周见|下期见)[!！~～。\\s]*$/,/^(?:视频更新预告|更新预告)$/];

  /* 充电/付费 */
  var RE_CHG=[/充电专属|充电观看|充电解锁|仅限充电|充电可见|付费专属|大会员专属|需充电/i];

  /* 结构化信号：B 站自己就标了这是推广/商品/直播 */
  var AD_TAGS=[/^推广$/,/^广告$/,/^商单$/,/^品牌合作$/,/带货/,/好物推荐/];
  var AD_ADD_TYPES=[/GOODS/,/LIVE_RCMD/,/UPOWER_EXCLUSIVE/,/COMMON_SQUARE/,/OGV/,/MUSIC/];

  function linkRatio(text){
    var s=String(text||'');
    var links=s.match(/https?:\\/\\/[^\\s)）"'<>]+/g)||[];
    if(!links.length)return {ratio:0,domains:[]};
    var stripped=s.replace(/https?:\\/\\/[^\\s)）"'<>]+/g,'').replace(/\\s+/g,'');
    var domains=[];
    links.forEach(function(u){
      var m=u.match(/^https?:\\/\\/([^\\/]+)/);
      if(m&&domains.indexOf(m[1])<0)domains.push(m[1]);
    });
    var total=s.replace(/\\s+/g,'').length;
    var linkChars=links.join('').length;
    return {ratio:linkChars/Math.max(1,total),domains:domains,count:links.length,strippedLen:stripped.length};
  }

  /* 一条图文里，未被分类隐藏的图片数。
     total=有图且已有分类结果的数量；kept=其中不隐藏的。
     —— 还没扫到分类结果的图，一律视为保留（宁可先显示，不能凭空吞掉）。 */
  function keptPicsOf(p){
    var pics=p.pics||[];
    var total=0,kept=0;
    for(var i=0;i<pics.length;i++){
      var c=clsOf(pics[i]);
      if(!c)continue;                 // 未分类 → 不算入 total（保守）
      total++;
      if((cfg.hideKinds||[]).indexOf(c.kind)<0)kept++;
    }
    return {total:total,kept:kept};
  }

  /* 判定：返回 null 表示保留，否则返回原因码字符串 */
  function judge(p){
    var t=(p.title||'')+'\\n'+(p.text||'');
    /* ===== v4.8.1：UP图文页过滤分「立即生效」与「补全后生效」两档 =====
       v4.6.1 的降级太粗暴（整段只留 4 条规则），导致面板上一半开关按了没反应
       —— 用户反馈「过滤功能下的一些开关有些不工作」。
       A 档 · 列表接口就有数据 → 立即生效：充电 / 硬广 / 关键词 / 点赞阈值 / 图片分类
          （正文来自 content 首行、点赞来自 stat.like、图片来自 cover）
       B 档 · 字段只有 detail 里才有 → 只对已补全的条目生效：
          隐藏无标题 / 隐藏无内容 / 隐藏纯链接 / 纯预告
          未补全时 title 恒为空串，照常判定会把整页判成「无标题」→ 0 条
          （就是「已抓84条显示0条」那次翻车）。所以未补全一律放行。 */
    if(SCOPED){
      if(cfg.charge&&RE_CHG.some(function(r){return r.test(t)}))return 'charge';
      if(cfg.ad&&RE_HARD.some(function(r){return r.test(t)}))return 'ad';
      if(cfg.kwOn&&kwHit(t))return 'kw';
      if(cfg.minLikeOn&&cfg.minLike>0&&(p.like||0)<cfg.minLike)return 'minLike';
      if(cfg.hideKinds&&cfg.hideKinds.length){
        var w2=keptPicsOf(p);
        if(w2.total>0&&w2.kept===0)return 'imgClass';
      }
      if(p.enriched){
        if(cfg.hideNoTitle&&!p.title)return 'noTitle';
        if(cfg.filler&&RE_FILLER.some(function(r){return r.test((p.title||'').trim())||r.test((p.text||'').trim())}))return 'filler';
        if(cfg.linkOnly){
          var lr2=linkRatio(p.text);
          if(lr2.count>0&&lr2.ratio>0.45&&lr2.strippedLen<12)return 'linkOnly';
        }
        if(cfg.preview&&(/^视频更新预告$/.test((p.title||'').trim())||/^视频更新预告$/.test((p.text||'').trim())))return 'preview';
      }
      return null;
    }
        /* 【借鉴 bilibili-cleaner】白名单是「免过滤」而非「只看这些」：
       命中白名单的条目直接放行，绕过后面所有规则（连作者黑名单也不管）。
       用户可以把某个 UP 钉死，不受硬广/无内容等规则误伤。 */
    /* v4.5.6：不再按 p.mid 二次筛「图文」新页。数据源已经是 feed/space?host_mid=<该UP>，
       返回条目里的 module_author 可能是原作者/转发来源，拿它当"非当前UP"是误判——
       实测会把 143 条里的 142 条丢掉，面板上关掉所有过滤也没用（这是硬编码判断，不在开关里）。 */
    if(cfg.authorWhite&&cfg.authorWhite.length&&cfg.authorWhite.indexOf(String(p.mid))>=0)return null;
    // --- Layer 1：结构化 ---
    /* v4.6.0：单UP页（SCOPED）跳过作者身份类过滤。
       这一整页就是这个UP的内容，作者黑名单/只看作者对它没有意义 ——
       反而会因为「他正好在我的黑名单里」导致整页空白，看起来像"没实现"。 */
    if(!SCOPED){
      if(cfg.authorBlock&&cfg.authorBlock.length&&cfg.authorBlock.indexOf(String(p.mid))>=0)return 'author';
      if(cfg.authorOnly&&cfg.authorOnly.length&&cfg.authorOnly.indexOf(String(p.mid))<0)return 'authorOnly';
    }
    if(cfg.charge&&RE_CHG.some(function(r){return r.test(t)}))return 'charge';
    if(cfg.ad&&p.tags&&p.tags.length&&p.tags.some(function(tag){return AD_TAGS.some(function(r){return r.test(tag)});}))return 'adTag';
    if(cfg.ad&&p.addTypes&&p.addTypes.length&&p.addTypes.some(function(x){return AD_ADD_TYPES.some(function(r){return r.test(x)});}))return 'adCard';
    // --- Layer 2：文本 ---
    if(cfg.ad&&RE_HARD.some(function(r){return r.test(t)}))return 'ad';
    if(cfg.filler&&RE_FILLER.some(function(r){return r.test((p.title||'').trim())||r.test((p.text||'').trim())}))return 'filler';
    if(cfg.linkOnly){
      var lr=linkRatio(p.text);
      if(lr.count>0&&lr.ratio>0.45&&lr.strippedLen<12)return 'linkOnly';
    }
    // --- Layer 3：作者/阈值/关键词 ---
    if(cfg.onlyPic&&!(p.picCount>0||(p.pics&&p.pics.length)))return 'noPic';
    if(cfg.hideNoTitle&&!p.title)return 'noTitle';
    if(cfg.preview&&(/^视频更新预告$/.test((p.title||'').trim())||/^视频更新预告$/.test((p.text||'').trim())))return 'preview';
    if(cfg.minLikeOn&&cfg.minLike>0&&(p.like||0)<cfg.minLike)return 'minLike';
    if(cfg.kwOn&&kwHit(t))return 'kw';
    // 图片内容分类：整条的所有图都被判为要隐藏的类，才丢这条
    if(cfg.hideKinds&&cfg.hideKinds.length){
      var w=keptPicsOf(p);
      if(w.total>0&&w.kept===0)return 'imgClass';
    }
    return null;
  }

  /* 软推：只打标不删。单独查一次，供卡片角标用。 */
  function softHit(p){
    if(!cfg.softMark)return false;
    var t=(p.title||'')+'\\n'+(p.text||'');
    return RE_SOFT.some(function(r){return r.test(t)});
  }
  /* 命中原因码 → 中文，用于统计面板 */
  var REASON_TXT={author:'拉黑作者',authorOnly:'非白名单作者',imgClass:'图片分类',charge:'充电/付费',adTag:'官方推广话题',
    adCard:'商品/直播卡',ad:'硬广话术',filler:'无内容',linkOnly:'纯链接刷屏',noPic:'无图',noTitle:'无标题',
    preview:'纯预告',minLike:'低于赞数',kw:'命中屏蔽词'};

  /* 关键词：支持 -排除 前缀；以 /.../ 包裹按正则；其余按子串 */
  var kwCache={raw:null,inc:[],exc:[],bad:[]};
  var BS=String.fromCharCode(92);   // 反斜杠，规避模板字符串吞转义
  /* 切分关键词：**只按换行**，一行一个。行内的逗号、顿号、空格都属于这个词本身
     （例如想屏蔽「神车,补贴」这串连写就照写，不会被拆成两个词）。
     这与 bilibili-cleaner 的行为一致，也避免「屏蔽词」和「分隔符」概念混淆。
     每行开头 - 或 ! 表示排除；以 / 开头表示按正则。 */
  function kwSplit(raw){
    var out=[],buf='',i=0,n=raw.length;
    var flush=function(){var t=buf.trim();if(t)out.push(t);buf='';};
    // 只有换行是分隔符（CR、LF、CRLF 都算）。不按逗号空格切 —— 一行就是一个完整条目。
    var isSep=function(ch){
      var c=ch.charCodeAt(0);
      return c===10 || c===13;
    };
    while(i<n){
      var ch=raw.charAt(i);
      /* 排除前缀：- 或 ! 后面紧跟 / 时，把前缀一起吸收进 token，变成 -/xxx/ */
      if((ch==='-'||ch==='!')&&raw.charAt(i+1)==='/'){
        var j2=i+2,body2='',closed2=-1;
        while(j2<n){
          var c2=raw.charAt(j2);
          if(c2===BS){body2+=c2;if(j2+1<n){body2+=raw.charAt(j2+1);j2+=2;continue;}}
          if(c2==='/'){closed2=j2;break;}
          body2+=c2;j2++;
        }
        if(closed2>0){
          var k2=closed2+1,fl2='';
          while(k2<n&&/[a-z]/.test(raw.charAt(k2))){fl2+=raw.charAt(k2);k2++;}
          flush();
          out.push(ch+'/'+body2+'/'+fl2);
          i=k2;continue;
        }
        buf+=ch;i++;continue;
      }
      if(ch==='/'){
        var j=i+1,body='',closed=-1;
        while(j<n){
          var c=raw.charAt(j);
          if(c===BS){body+=c;if(j+1<n){body+=raw.charAt(j+1);j+=2;continue;}}
          if(c==='/'){closed=j;break;}
          body+=c;j++;
        }
        if(closed>0){
          var k=closed+1,fl='';
          while(k<n&&/[a-z]/.test(raw.charAt(k))){fl+=raw.charAt(k);k++;}
          flush();out.push('/'+body+'/'+fl);i=k;continue;
        }
        buf+=ch;i++;continue;
      }
      if(isSep(ch)){flush();i++;continue;}
      buf+=ch;i++;
    }
    flush();
    return out;
  }
  /* 借鉴 bilibili-cleaner 的做法：把整批关键词合并成一条正则，只编译一次。
     好处：① 每条图文只跑 1~2 次 test，而不是 N 次；
          ② 普通词按字面转义（不把 1[0-9] 当成正则），正则写法保留；
          ③ flags 统一 ius（忽略大小写、Unicode、点匹配换行），比 /i 更符合"屏蔽词"直觉。
     带反向引用（如 反向引用编号、命名分组）的不能合并，单独编译。 */
  function escRe(s){
    // 转义正则元字符；反斜杠本身要保留（允许用户写 \d 这类）
    var META='.+?^$' + String.fromCharCode(123,125) + '()|[]' + String.fromCharCode(92) + String.fromCharCode(92) + '/"'+String.fromCharCode(39)+'*';
    var out='';
    for(var i2=0;i2<s.length;i2++){
      var ch=s.charAt(i2);
      out += (META.indexOf(ch)>=0 && ch!==String.fromCharCode(92)) ? String.fromCharCode(92)+ch : ch;
    }
    return out;
  }
  function buildMerged(list){
    // list: [{txt}|{re,src}] → {merged:[RegExp], invalid:[]}
    var parts=[],backref=[],invalid=[];
    list.forEach(function(x){
      if(x.re){                      // 用户写了 /正则/flags
        try{backref.push(new RegExp(x.re.source,x.re.flags||'i'));}catch(e){invalid.push(x.src);}
        return;
      }
      parts.push(escRe(x.txt));
    });
    var merged=[];
    if(parts.length){
      try{merged.push(new RegExp(parts.join('|'),'ius'));}
      catch(e){invalid=invalid.concat(parts);}
    }
    return {merged:merged.concat(backref),invalid:invalid};
  }
  function kwParse(){
    var raw=cfg.keywords||'';
    if(kwCache.raw===raw)return kwCache;
    var inc=[],exc=[],bad=[];
    kwSplit(raw).forEach(function(tok){
      var t=String(tok).trim();
      if(!t)return;
      var isExc=false;
      if(t.charAt(0)==='-'||t.charAt(0)==='!'){isExc=true;t=t.slice(1).trim();}
      if(!t)return;
      if(t.charAt(0)==='/'){
        var last=t.lastIndexOf('/');
        if(last>0){
          var bodyStr=t.slice(1,last),flags=t.slice(last+1);
          try{(isExc?exc:inc).push({re:new RegExp(bodyStr,flags||'ius'),src:tok});}
          catch(e){bad.push(tok);}
          return;
        }
      }
      (isExc?exc:inc).push({txt:t.toLowerCase(),src:tok});
    });
    var mi=buildMerged(inc),me=buildMerged(exc);
    bad=bad.concat(mi.invalid).concat(me.invalid);
    kwCache={raw:raw,inc:inc,exc:exc,bad:bad,
      incRe:mi.merged,excRe:me.merged,
      incCount:inc.length,excCount:exc.length};
    return kwCache;
  }
  function kwTestMerged(res,text,low){
    for(var i=0;i<res.length;i++){try{if(res[i].test(text))return true;}catch(e){}}
    return false;
  }
  function kwHit(text){
    var k=kwParse(),low=String(text||'').toLowerCase();
    if(k.excRe.length&&kwTestMerged(k.excRe,text,low))return false;   // 命中排除词 → 放过
    return kwTestMerged(k.incRe,text,low);
  }
  /* 关键词配置健康检查：给面板显示"有 N 条正则写错"用 */
  function kwStatus(){
    var k=kwParse();
    return {inc:k.incCount,exc:k.excCount,bad:(k.bad||[]).slice(),total:k.incCount+k.excCount};
  }
  function drop(p){return !!judge(p);}
  function buildImages(){
    var q=$('#search').value.trim().toLowerCase();
    IMG=[];
    var toScan=[];
    ALL.forEach(function(p){
      if(drop(p))return;
      if(q&&((p.name||'')+' '+(p.title||'')+' '+(p.text||'')).toLowerCase().indexOf(q)<0)return;
      (p.pics||[]).forEach(function(u,i){
        IMG.push({u:u,id:p.id,mid:p.mid,name:p.name,title:p.title,url:p.url,idx:i,total:p.pics.length,like:p.like,pub:p.pubText});
        toScan.push(u);
      });
    });
    if(cfg.imgClassOn)enqueueClassify(toScan);   // 异步扫，不阻塞
    return toScan;
  }
  /* 过滤统计：每条被丢弃的图文记下原因，面板上就能看到"到底谁在吃你的内容" */
  var FILT={total:0, kept:0, byReason:{}, byAuthor:{}};
  function visiblePosts(){
    var q=$('#search').value.trim().toLowerCase();
    FILT={total:ALL.length, kept:0, byReason:{}, byAuthor:{}};
    var out=[];
    ALL.forEach(function(p){
      var r=judge(p);
      var hay=(p.name||'')+' '+(p.title||'')+' '+(p.text||'');
      var missQ=!!q&&hay.toLowerCase().indexOf(q)<0;
      if(!r&&!missQ){FILT.kept++;out.push(p);return;}
      var code=r||'search';
      FILT.byReason[code]=(FILT.byReason[code]||0)+1;
      if(r){
        var k=(p.name||'?')+'|'+(p.mid||'');
        FILT.byAuthor[k]=(FILT.byAuthor[k]||0)+1;
      }
    });
    /* v5.5.2：单UP页「时间」排序就地按发布时间倒序（外层恒按opus id抓，这里按pubTs重排）
       时间未知(pubTs=0)的排末尾；「出现」模式保持原抓取顺序不动。 */
    if(SCOPED&&cfg.orderMode==='time'&&out.length>1){
      out.sort(function(a,b){return (b.pubTs||0)-(a.pubTs||0);});
    }
    return out;
  }
  /* 瀑布流的布局状态挂在 #grid 上，跨 render 保持（列高累积、列归属） */
  /* 「该UP的图文」图标：与卡片视图 .goopus 同一语义。
     用文档/书页造型，和 jump 的 ↗ 区分开。 */
  var ICON_OPUS='<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h9a3 3 0 0 1 3 3v12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 1-1.7z"/><path d="M9 8h6M9 12h6M9 16h3"/></svg>';
  /* 旧节点补齐：本次改动前创建的 .pic 没有 .goop，.nm 里也没有 .auname/.pubsep。
     节点复用原则是「已存在的不动结构」，但**新增子节点**不影响盒子尺寸与列归属，安全。 */
  function upgradePicNode(el){
    var nm=el.querySelector('.nm');
    if(nm&&!nm.querySelector('.auname')){
      nm.innerHTML='<span class="auname" title="打开UP主主页"></span><span class="pubsep"></span>';
    }
    if(!el.querySelector('.goop')){
      var g=document.createElement('span');
      g.className='goop';g.title='该UP的图文（新开聚合页）';g.innerHTML=ICON_OPUS;
      var kb=el.querySelector('.kbadge');
      if(kb)el.insertBefore(g,kb);else el.appendChild(g);
    }
  }
  function graphQL(grid){
    return grid.__q || {cols:0,heights:[],colEls:[]};
  }
  function setGraphQL(grid,q){ grid.__q=q; return q; }

  function render(){
    var grid=$('#grid');
    var posts=visiblePosts();
    // 统一在这里入队扫描（卡片/瀑布流都覆盖），异步分批不阻塞
    if(cfg.imgClassOn){
      var scan=[];
      posts.forEach(function(p){ (p.pics||[]).forEach(function(u){ scan.push(u); }); });
      enqueueClassify(scan);
    }
    renderStats();
    if(SCOPED)renderTail(posts.length);   // 过滤条件一变，底部「共 N / 显示 M」要跟着变
    if(cfg.view==='cards'){renderCards(grid,posts);observeLazy();return;}
    buildImages();
    /* ===== 手写 masonry（v3.9.0）=====
       核心约定：每张图只在**首次插入**时决定属于哪一列（当前最矮的列），
       之后无论数据怎么追加、图片怎么加载，它的列归属和高度都不再改变。
       这样「谁先出现谁在前」在每列内部自然成立，也不会出现"整列换位"。 */
    var cols=Math.max(1,cfg.cols||4);
    var Q=graphQL(grid);
    // 列数变化才重建容器骨架；否则复用现有 .mcol
    if(Q.cols!==cols){
      grid.innerHTML='';
      grid.className='mgrid';
      for(var c=0;c<cols;c++){
        var col=document.createElement('div');
        col.className='mcol';
        col.setAttribute('data-c',c);
        grid.appendChild(col);
      }
      Q={cols:cols,heights:new Array(cols).fill(0),byKey:{},colEls:[].slice.call(grid.children)};
      setGraphQL(grid,Q);
    }
    var colEls=Q.colEls;
    // 列宽 => 用于把"比例"换算成固定像素高度
    var colW=colEls[0]?colEls[0].getBoundingClientRect().width:240;
    if(!colW||colW<40)colW=240;

    /* ===== 增量插入（v3.9.1 定稿）=====
       核心：**已存在的节点一律不碰**（不摘、不移动、不重排），只有新 key 才做列分配并 append。
       这样无论数据怎么追加，老图片的列归属、列内位置、高度都永久固定。
       删除靠末尾统一清理，不靠"先全摘再全插"。 */
    var live={};
    Array.prototype.forEach.call(grid.querySelectorAll('.pic'),function(el){
      var k=el.getAttribute('data-k');
      if(k)live[k]=el;
    });

    var keep={},added=0,lastKey=null;
    /* 节点键只用图片 URL，不带 IMG 下标。
       原因：滚动懒补会让某条图文从 1 张图变 9 张，后面所有图片的下标整体位移；
       键里带下标的话它们的键就全变了 → 老节点被删、在别的列重建 →
       正是 v3.9.0 修掉的「整列换位」重新出现。只用 URL 才做到「老节点永不移动」。
       同 URL 重复出现时加 #n 兜底，保证键唯一。 */
    IMG.forEach(function(o,i){
      var key=o.u;
      if(keep[key]){var n=2;while(keep[key+'#'+n])n++;key=key+'#'+n;}
      keep[key]=1;
      var el=live[key];
      if(!el){
        el=document.createElement('div');
        el.className='pic';
        el.setAttribute('data-k',key);
        el.setAttribute('data-u',o.u);   // 分类标签要用真实 URL 查缓存（key 可能带 #n 去重后缀）
        var ar=Math.min(3,Math.max(0.34,rawAR(o.u)));
        var h=Math.max(60,Math.round(colW/ar));     // 高度一次性钉死，永不改
        el.innerHTML='<div class="ph" style="height:'+h+'px">'+
          '<img src="'+esc(o.u)+'" loading="lazy" decoding="async" alt=""></div>'+
          '<div class="info"><span class="nm"><span class="auname" title="打开UP主主页"></span><span class="pubsep"></span></span><span class="idx"></span></div>'+
          '<span class="goop" title="该UP的图文（新开聚合页）">'+ICON_OPUS+'</span>'+
          '<span class="kbadge" title=""></span>'+
          '<span class="jump" title="打开原图文">↗</span>';
        // 首次分配：选当前最矮的列。之后不再改。
        var best=0,bh=1e9;
        for(var ci=0;ci<colEls.length;ci++){
          var H=Q.heights[ci]||0;
          if(H<bh){bh=H;best=ci;}
        }
        el.setAttribute('data-col',best);
        colEls[best].appendChild(el);
        var gap=parseInt(getComputedStyle(colEls[best]).gap)||0;
        Q.heights[best]=bh+h+gap;
        added++;
      }
      el.setAttribute('data-i',i);
      upgradePicNode(el);
      /* 名字写进 .auname（可点跳UP主页），「· 时间」写进 .pubsep ——
         拆成两个节点才不会让整行 info 都可点。 */
      var au=el.querySelector('.auname');
      if(au)au.innerHTML=hi(o.name||'');
      var ps=el.querySelector('.pubsep');
      if(ps)ps.textContent=o.pub?(' · '+o.pub):'';
      var ix=el.querySelector('.idx');
      if(ix)ix.textContent=(o.total>1?('第 '+(o.idx+1)+'/'+o.total+' 张'):'');
      paintKindBadge(el,o.u);
    });

    // 清掉已不在 IMG 里的节点（只在此处删除，避免无谓移动）
    Object.keys(live).forEach(function(k){ if(!keep[k]) live[k].remove(); });
    Array.prototype.forEach.call(grid.querySelectorAll('.ph img'),function(img){
      if(img.getAttribute('data-arw'))return;
      img.setAttribute('data-arw','1');
      var put=function(){
        var w=img.naturalWidth,h=img.naturalHeight;
        if(!w||!h)return;
        var ar=w/h,k2=arKey(img.getAttribute('src')),old=ARC[k2];
        if(!old||Math.abs(old-ar)/ar>0.05){ARC[k2]=ar;saveARC();}
      };
      if(img.complete&&img.naturalWidth)put();
      else img.addEventListener('load',put);
    });

    /* 事件委托：v3.9.0 重写时时被我误删，导致瀑布流点图完全没反应。
       挂在 #grid 上只绑一次，节点增删都不用重绑。
       注意顺序：先判 .jump（跳原图文），再判 .pic（开大图）。
       必须 stopPropagation，否则会冒泡到 document 上的右键菜单关闭逻辑。 */
    if(!grid.getAttribute('data-picbound')){
      grid.setAttribute('data-picbound','1');
      grid.addEventListener('click',function(e){
        /* 判定顺序：goop → auname → jump → pic。
           三个小图标都在 .pic 内部，若先判 .pic 会被「开大图」吞掉。 */
        var gp=upTo(e.target,'goop');
        if(gp){
          e.stopPropagation();
          var pg=upTo(gp,'pic');
          var og=pg?IMG[parseInt(pg.getAttribute('data-i'),10)]:null;
          if(og)openAuthorAgg(og.mid,og.name);
          return;
        }
        var an=e.target&&e.target.classList&&e.target.classList.contains('auname')?e.target:upTo(e.target,'auname');
        if(an){
          e.stopPropagation();
          var pa=upTo(an,'pic');
          var oa=pa?IMG[parseInt(pa.getAttribute('data-i'),10)]:null;
          if(oa)goAuthor(oa.mid);
          return;
        }
        var jp=upTo(e.target,'jump');
        if(jp){
          e.stopPropagation();
          var pj=upTo(jp,'pic');
          var oj=pj?IMG[parseInt(pj.getAttribute('data-i'),10)]:null;
          if(oj)goPost(oj.url,oj.id);
          return;
        }
        var pic=upTo(e.target,'pic');
        if(pic){
          e.stopPropagation();
          var i=parseInt(pic.getAttribute('data-i'),10);
          if(!isNaN(i)&&IMG[i])openBig(i);
        }
      });
    }
    observeLazy();   // 瀑布流也要滚动懒补（漏挂过一次：卡片视图有、瀑布流没有）
  }
  /* ---- 渲染签名 + 节点复用：内容没变的卡片整张不重建（这是"不闪"的根本） ---- */
  /* 只把「会改变 DOM 结构」的字段放进签名。
     点赞数/评论数/是否已赞 都有原地文字更新，不进签名 —— 否则点个赞就整卡重建，屏幕闪一下。 */
  function postSig(p){
    var blk=(cfg.authorBlock||[]).indexOf(String(p.mid))>=0?1:0;
    var onl=(cfg.authorOnly||[]).indexOf(String(p.mid))>=0?1:0;
    var wht=(cfg.authorWhite||[]).indexOf(String(p.mid))>=0?1:0;
    var sf=softHit(p)?1:0;
    return [p.id,(p.title||'').length,(p.text||'').length,(p.pics||[]).length,(p.pubText||''),(p.name||''),blk,onl,wht,sf].join('|');
  }
  var lastSig='';
  /* v5.5.0：从动态正文的网页链接里找收藏集传送门 → 返回 {actId,lotteryId} */
  function dlcLinkOf(p){
    var links=p.webLinks||[];
    for(var i=0;i<links.length;i++){
      var u=links[i];if(!u)continue;
      // 同时有 id/act_id 与 lottery_id 即视为收藏集传送门（不强制 type=dlc，动态里常是短链/ mall 链接）
      var m1=u.match(/[?&](?:id|act_id)=(\\d+)/),m2=u.match(/[?&]lottery_id=(\\d+)/);
      if(m1&&m2)return {actId:m1[1],lotteryId:m2[1]};
    }
    return null;
  }
  function applyPost(el,p,pi){
    var body=p.text||'';
    var imgs=(p.pics||[]).slice(0,9);
    var single=imgs.length===1;
    var ar=single?cardAR(imgs,true):cardAR(imgs,false);
    var isOpen=!!expanded[p.id];
    var gcls=single?'single':('n'+imgs.length);
    var imgsHtml=imgs.length?('<div class="imgs '+gcls+'" style="--ar:'+ar.toFixed(4)+'">'+
      imgs.map(function(u,ii){
        return '<span class="cell"><img src="'+esc(u)+'" loading="lazy" decoding="async" alt="" data-post="'+pi+'" data-pi="'+ii+'"></span>';
      }).join('')+'</div>'):'';
    var blocked=(cfg.authorBlock||[]).indexOf(String(p.mid))>=0;
    var onlyed=(cfg.authorOnly||[]).indexOf(String(p.mid))>=0;
    var soft=softHit(p)?'<span class="softmark" title="检测到软性推广/求三连，未删除">含推广语</span>':'';
    el.innerHTML='<div class="hd">'+
        '<span class="goauthor" data-mid="'+esc(p.mid)+'" title="打开UP主主页">'+(p.face?'<img class="face" src="'+esc(p.face)+'" loading="lazy">':'')+'<span class="nm">'+hi(p.name)+'</span>'+soft+'</span>'+
        (p.mid?'<span class="aact">'+
          '<span data-block="'+esc(p.mid)+'" data-aname="'+esc(p.name)+'" title="'+(blocked?'取消拉黑':'拉黑此UP')+'">'+(blocked?'✓':'✕')+'</span>'+
          '<span data-only="'+esc(p.mid)+'" data-aname="'+esc(p.name)+'" title="'+(onlyed?'取消只看':'只看此UP')+'">'+(onlyed?'✓':'⊕')+'</span>'+
        '</span>':'')+
        (p.mid?'<span class="goopus" data-mid="'+esc(p.mid)+'" data-aname="'+esc(p.name)+'" title="新开聚合页，只看该UP的图文">图文</span>':'')+
        (function(){var d=dlcLinkOf(p);return d?'<span class="godlc" data-act="'+d.actId+'" data-lot="'+d.lotteryId+'" title="打开该动态的收藏集（图片+视频）">收藏集</span>':'';})()+
        '</div>'+
      '<h3><a href="'+esc(p.url)+'" target="_blank" rel="noopener">'+hi(p.title||'（无标题图文）')+'</a></h3>'+
      '<div class="body'+(isOpen?' open':'')+'">'+hi(body||'（无正文）')+'</div>'+
      (body.length>90?('<span class="more" data-pid="'+esc(p.id)+'">'+(isOpen?'收起':'展开全文')+'</span>'):'')+
      imgsHtml+
      '<div class="ft"><span class="act like'+(p.liked?' liked':'')+'" data-pi="'+pi+'">'+(p.liked?ICON_LIKED:ICON_LIKE)+' <i class="lk">'+(p.like||0)+'</i></span>'+
      '<span class="act cmt" data-pi="'+pi+'">'+ICON_CMT+' <i class="ck">'+(p.comment||0)+'</i></span>'+
      '<span class="tm">'+esc(p.pubText||'')+'</span></div>';
    el.setAttribute('data-sig',postSig(p));
  }

  function renderCards(grid,posts){
    grid.style.columnCount='';
    /* v4.0.1 修复：从瀑布流切回卡片时必须清掉 masonry 的目录结构，
       否则 #grid.mgrid{display:flex} 会把 .cardgrid 当成 flex item 压成一条线。
       要清三样：mgrid 类、遗留的 .mcol 子节点、JS 里缓存的 __q 布局状态。 */
    if(grid.classList.contains('mgrid')){
      grid.classList.remove('mgrid');
      grid.innerHTML='';
      grid.__q=null;
    }
    $('#count').textContent='显示 '+posts.length+' 条图文（卡片视图）';
    var cg=grid.querySelector('.cardgrid');
    if(!posts.length){
      lastSig='';
      if(!grid.querySelector('.empty'))grid.innerHTML='<div class="empty">没有匹配的图文<br>试试关掉过滤或刷新</div>';
      return;
    }
    var cols=cfg.cols||4;
    if(!cg){
      grid.innerHTML='<div class="cardgrid"></div>';
      cg=grid.querySelector('.cardgrid');
    }
    // 列数变化不改 DOM 结构，只改这一条 CSS 变量
    cg.style.setProperty('--cols',cols);
    // 按 data-id 复用已有卡片节点：只更新变化的，其余原样留着（滚动位置、已解码图片都保住）
    var byId={};
    Array.prototype.forEach.call(cg.children,function(el){var id=el.getAttribute('data-id');if(id)byId[id]=el;});
    var pick=[];
    posts.forEach(function(p,pi){
      var el=byId[p.id];
      if(!el){el=document.createElement('div');el.className='card';el.setAttribute('data-id',p.id);el.setAttribute('data-sig','');}
      if(el.getAttribute('data-sig')!==postSig(p))applyPost(el,p,pi);
      else{
        // 内容没变：只更新下标与点赞态，绝不重建图片节点
        el.setAttribute('data-sig',postSig(p));
        Array.prototype.forEach.call(el.querySelectorAll('.act[data-pi]'),function(a){a.setAttribute('data-pi',pi);});
        // 卡片下标也会因为过滤变化，同步给图片（点图进大图靠它定位到哪条图文）
        Array.prototype.forEach.call(el.querySelectorAll('.imgs img[data-post]'),function(im){im.setAttribute('data-post',pi);});
        var lk=el.querySelector('.lk');if(lk)lk.textContent=p.like||0;
        var ck=el.querySelector('.ck');if(ck)ck.textContent=p.comment||0;
        var like=el.querySelector('.act.like');
        if(like)like.classList.toggle('liked',!!p.liked);
        var a3=el.querySelector('h3 a');if(a3)a3.setAttribute('href',p.url);
      }
      pick.push(el);
    });
    // 顺序完全一致 → 一个节点都不碰（真正的零抖动）
    var cur=Array.prototype.map.call(cg.children,function(el){return el.getAttribute('data-id')||'';});
    var same=cur.length===pick.length;
    if(same){for(var z=0;z<cur.length;z++){if(cur[z]!==posts[z].id){same=false;break;}}}
    if(!same){
      // 多余的旧卡片先摘掉
      var want={};posts.forEach(function(p){want[p.id]=1;});
      Array.prototype.slice.call(cg.children).forEach(function(el){
        var id=el.getAttribute('data-id');
        if(!id||!want[id])el.remove();
      });
      // 逐个就位：只有位置不对时才 insertBefore（移动已有节点，不会重新解码图片）
      for(var i=0;i<pick.length;i++){
        var at=cg.children[i]||null;
        if(at!==pick[i])cg.insertBefore(pick[i],at);
      }
    }
    bindImgClicks(grid);
    bindMore(grid);
    bindCtxMenu(grid);
    bindActs(grid,posts);
    learnImgs(grid);
    syncMore(grid,posts);
    syncHi(grid,posts);
  }
  /* 搜索词变化时只改三处文字节点，不重建卡片、不碰图片（postSig 不含搜索词，按节点复用不会重绘）。
     用 lastHiQ 去重：轮询/点赞触发的 render 不会反复改 innerHTML。 */
  var lastHiQ='__init__';
  function syncHi(grid,posts){
    var se=$('#search'),q=se?se.value.trim():'';
    if(q===lastHiQ)return;
    lastHiQ=q;
    var cards=[].slice.call(grid.querySelectorAll('.cardgrid .card'));
    cards.forEach(function(card,i){
      var p=posts[i];if(!p)return;
      var nm=card.querySelector('.goauthor .nm');if(nm)nm.innerHTML=hi(p.name);
      var a3=card.querySelector('h3 a');if(a3)a3.innerHTML=hi(p.title||'（无标题图文）');
      var b=card.querySelector('.body');if(b)b.innerHTML=hi(p.text||'（无正文）');
    });
  }
  /* CSS 用 -webkit-line-clamp:5 截断，按字数猜不准（短句大字也会溢出、长句小字不溢出）。
     这里在渲染后实测一次 scrollHeight，缺按钮补上、多了删掉。只增删一个 span，不动其它节点。 */
  /* -webkit-line-clamp 生效时 scrollHeight 恒等于 clientHeight，直接比较测不出溢出。
     办法：临时解除钳制、用原高度当 max-height 卡住，量一次 scrollHeight，再原样还原。
     全程同步执行，浏览器不会绘制中间态，不会闪。 */
  /* ===== 溢出测量：缓存 + 分趟读写（v5.1.0）=====
     旧写法每卡「读 clientHeight → 写临时样式 → 读 scrollHeight → 还原」，
     读写交替会强制同步布局：400 卡 = 800+ 次 layout thrashing。
     归因实验实测 syncMore 独占 315ms（占重渲染 86%）。
     现在两条改进：
       ① 缓存 moreCache[id] = 卡宽|正文长度 → 是否溢出。数据没变（复用路径）直接命中，零测量。
       ② 未命中的批量测：所有读集中在一趟、所有写集中在另一趟，
          强制布局次数从 2N 降到 2。 */
  var moreCache={};
  function measureOverflow(list){
    // 趟1：只读原高度（一次布局）
    var hs=list.map(function(it){return it.b.clientHeight});
    var saved=[];
    // 趟2：只写临时测量样式（不读，不触发强制布局）
    list.forEach(function(it,idx){
      if(hs[idx]<=0){saved.push(null);return;}
      saved.push(it.b.getAttribute('style'));
      it.b.style.webkitLineClamp='unset';
      it.b.style.display='block';
      it.b.style.maxHeight=hs[idx]+'px';
      it.b.style.overflow='hidden';
    });
    // 趟3：只读 scrollHeight（再一次布局）
    var res=list.map(function(it,idx){
      if(hs[idx]<=0)return false;
      return it.b.scrollHeight>hs[idx]+2;
    });
    // 趟4：还原样式
    list.forEach(function(it,idx){
      if(hs[idx]<=0)return;
      if(saved[idx]===null)it.b.removeAttribute('style');
      else it.b.setAttribute('style',saved[idx]);
    });
    return res;
  }
  function syncMore(grid,posts){
    if(cfg.view!=='cards')return;
    var cards=[].slice.call(grid.querySelectorAll('.cardgrid .card'));
    var todo=[],meta=[];
    cards.forEach(function(card,i){
      var p=posts[i];if(!p)return;
      var b=card.querySelector('.body');if(!b)return;
      if(b.classList.contains('open'))return;     // 已展开：按钮文案由点击处维护
      var more=card.querySelector('.more');
      // 卡宽用 offsetWidth（列数/窗口变化会失效），正文长度变化也失效
      var key=b.parentNode.offsetWidth+'|'+(p.text||'').length;
      var cached=moreCache[p.id+key];
      if(cached!==undefined){
        if(cached&&!more){
          var sp=document.createElement('span');
          sp.className='more';sp.setAttribute('data-pid',String(p.id));sp.textContent='展开全文';
          b.insertAdjacentElement('afterend',sp);
        }else if(!cached&&more)more.remove();
        return;
      }
      todo.push({b:b});
      meta.push({p:p,b:b,more:more,key:key});
    });
    if(!todo.length)return;
    var res=measureOverflow(todo);
    res.forEach(function(over,idx){
      var m=meta[idx];
      moreCache[m.p.id+m.key]=over;
      if(over&&!m.more){
        var sp=document.createElement('span');
        sp.className='more';sp.setAttribute('data-pid',String(m.p.id));sp.textContent='展开全文';
        m.b.insertAdjacentElement('afterend',sp);
      }else if(!over&&m.more){
        m.more.remove();
      }
    });
  }
  /* 列数/窗口宽度变化会让「是否溢出」整体失效 —— 缓存 key 里带了卡宽，
     旧条目自然不再命中，但为避免无限增长，宽度变化时直接清空。 */
  function invalidateMoreCache(){moreCache={};}
  /* 展开全文：v3 重写 renderCards 时漏了这个绑定，按钮点了没反应。
     这里用事件委托挂在 .cardgrid 上，一次绑定永久有效 —— 节点复用/重建都不用再重绑。 */
  /* closest 的兜底：从节点往上找到带指定 class 的祖先（含自身） */
  function upTo(node,cls){
    while(node&&node.nodeType===1){
      if((' '+node.className+' ').indexOf(' '+cls+' ')>=0)return node;
      node=node.parentNode;
    }
    return null;
  }
  function bindMore(root){
    var cg=root.querySelector('.cardgrid');
    if(!cg||cg.getAttribute('data-more'))return;   // 节点级标记：换视图重建 .cardgrid 后会重新绑
    cg.setAttribute('data-more','1');
    cg.addEventListener('click',function(e){
      // 「图文」：新开一个聚合页，只看该UP的图文（由B站主页代理开窗，blob 页自己开会被拦）
      var gu=upTo(e.target,'goopus');
      if(gu){
        e.preventDefault();e.stopPropagation();
        openAuthorAgg(gu.getAttribute('data-mid'),gu.getAttribute('data-aname')||'');
        return;
      }
      /* v5.5.0「收藏集」：打开该动态的收藏集视图 */
      var gd=upTo(e.target,'godlc');
      if(gd){
        e.preventDefault();e.stopPropagation();
        openDlcView(gd.getAttribute('data-act'),gd.getAttribute('data-lot'));
        return;
      }
      // UP 名/头像 → UP 主页。此前 .goauthor 只有 cursor:pointer 和 hover 变色，
      // 没有任何处理器 —— 第四次踩「有样式没绑定」，已写进交互核对清单。
      var ga=upTo(e.target,'goauthor');
      if(ga){
        e.preventDefault();e.stopPropagation();
        goAuthor(ga.getAttribute('data-mid'));
        return;
      }
      // 作者操作（拉黑 / 只看）
      var ab=upTo(e.target,'aact');
      if(ab){
        var tgt=e.target;
        var midB=tgt.getAttribute&&tgt.getAttribute('data-block');
        var midO=tgt.getAttribute&&tgt.getAttribute('data-only');
        var an=tgt.getAttribute&&tgt.getAttribute('data-aname');
        if(midB){e.preventDefault();e.stopPropagation();
          toggleBlock(midB,an,(cfg.authorBlock||[]).indexOf(String(midB))<0);return;}
        if(midO){e.preventDefault();e.stopPropagation();
          toggleOnly(midO,an,(cfg.authorOnly||[]).indexOf(String(midO))<0);return;}
      }
      var el=upTo(e.target,'more');
      if(!el)return;
      e.preventDefault();e.stopPropagation();
      var pid=el.getAttribute('data-pid');
      if(pid==null)return;
      expanded[pid]=!expanded[pid];                 // 状态存 JS，重渲染不丢
      var card=upTo(el,'card');
      var b=card?card.querySelector('.body'):null;
      if(b)b.classList.toggle('open',!!expanded[pid]);
      el.textContent=expanded[pid]?'收起':'展开全文';
    },true);   // 捕获阶段：卡片内层若有别的处理器也不会吞掉
  }
  function bindImgClicks(root){
    Array.prototype.forEach.call(root.querySelectorAll('.imgs img'),function(img){
      if(img.getAttribute('data-click'))return;
      img.setAttribute('data-click','1');
      img.onclick=function(){
        // 用该卡片的所有图装填 IMG，记住当前第几张 —— 左右切换才有效
        var pi=parseInt(img.getAttribute('data-post'),10), ii=parseInt(img.getAttribute('data-pi'),10);
        var p=visiblePosts()[pi];if(!p)return;
        IMG=(p.pics||[]).map(function(u,idx){
          return {u:u,name:p.name,pub:p.pubText,url:p.url,id:p.id,idx:idx,total:p.pics.length};
        });
        openBig(ii);
      };
    });
  }

  /* ===== 图片内容分类（v4.0.0，纯像素统计 + 规则，无 ML 依赖）=====
     设计要点（详见 调研-图片内容分类方案.md）：
     1. 只读 48×48 缩略图的像素，成本 0.2~1ms/张；
     2. **高度不能变**：分类结果只存缓存，绝不改任何 DOM 尺寸（否则瀑布流重排）；
     3. 异步分批，用 requestIdleCallback 让路给滚动；
     4. 结果写 localStorage，按 URL 去后缀做 key，带算法版本号。
     类别：solid(纯色) / text(文字截图) / person(可能是人像) / illust(二次元插画) / other(其他) */
  var CLS_KEY='bili_opus_img_class_v2';
  var CLS_VER=2;
  var CLS=(function(){try{return JSON.parse(localStorage.getItem(CLS_KEY)||'{}')||{};}catch(e){return {};}})();
  var clsT=0;
  function saveCLS(){
    clearTimeout(clsT);
    clsT=setTimeout(function(){try{localStorage.setItem(CLS_KEY,JSON.stringify(CLS));}catch(e){}},800);
  }
  function clsOf(u){
    var v=CLS[arKey(u)];
    return (v&&v.v===CLS_VER)?v:null;
  }
  function setCls(u,rec){
    rec.v=CLS_VER;
    CLS[arKey(u)]=rec;
    saveCLS();
  }
  /* ===== 分类标签（v4.1.0）=====
     瀑布流：图片右下角、jump 图标左侧；小字号浅色底，悬停显示完整类名。
     用内联 SVG 图标而不是文字 —— 不遮挡画面，风格与现有圆形按钮一致。 */
  var KIND_META={
    solid :{name:'纯色/极简', icon:'M4 4h16v16H4z', fill:1},
    text  :{name:'文字截图', icon:'M4 6h16M4 10h16M4 14h10M4 18h7', fill:0},
    person:{name:'疑似人像', icon:'M12 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM5 20c0-3.6 3.1-6 7-6s7 2.4 7 6', fill:0},
    illust:{name:'二次元插画', icon:'M12 3l2.6 5.6L21 9.3l-4.6 4.3 1.2 6.2L12 16.8 6.4 19.8l1.2-6.2L3 9.3l6.4-.7z', fill:0},
    other :{name:'其他', icon:'M12 8v9M12 5.2v.1M4 12a8 8 0 1 1 16 0 8 8 0 0 1-16 0z', fill:0}
  };
  function kindSvg(kind){
    var m=KIND_META[kind]||KIND_META.other;
    var fill=m.fill?'currentColor':'none';
    return '<svg viewBox="0 0 24 24" width="11" height="11" fill="'+fill+'" stroke="currentColor" '+
      'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+m.icon+'"/></svg>';
  }
  /* 就地补画所有可见标签。只用 data-k 取 URL，不碰布局。 */
  function repaintBadges(){
    var grid=$('#grid');
    if(!grid)return;
    Array.prototype.forEach.call(grid.querySelectorAll('.pic'),function(el){
      var u=el.getAttribute('data-u')||el.getAttribute('data-k');
      if(!u)return;
      paintKindBadge(el,u.split('#')[0]);   // data-u 就是图片 URL
    });
  }
  /* 给一个节点画分类标签。没有分类结果就隐藏（未扫描/扫描中）。 */
  function paintKindBadge(el,u){
    var b=el.querySelector('.kbadge');
    if(!b)return;
    var c=clsOf(u);
    if(!c||!KIND_META[c.kind]){
      b.style.display='none';
      return;
    }
    var sig=c.kind;                       // 相同分类不重复写 DOM
    if(b.getAttribute('data-k2')===sig){b.style.display='';return;}
    b.setAttribute('data-k2',sig);
    b.title=KIND_META[c.kind].name;
    b.innerHTML=kindSvg(c.kind);
    b.style.display='';
  }
  /* 缩略图 URL：B站图床支持 @Ww_Hh_1c 后缀，把 2000×3000 降到 128×128，
     解码成本从 3.8ms 降到 0.2ms（实测 19 倍差距）。 */
  function thumbUrl(u,size){
    var s=String(u||'');
    if(s.indexOf('hdslb.com')<0)return s;          // 非图床不加后缀（本地/其他域会 404）
    var base=s.split('@')[0];
    return base+'@'+size+'w_'+size+'h_1c';
  }
  /* 核心：从 ImageData 算 7 项特征，再走规则决策树 */
  function featuresOf(data,S){
    var N=S*S;
    var hist={},maxCnt=0;
    var lum=new Float32Array(N);
    var sumL=0,sumS=0;
    for(var i=0;i<N;i++){
      var r=data[i*4],g=data[i*4+1],b=data[i*4+2];
      var key=((r>>3)<<10)|((g>>3)<<5)|(b>>3);      // 5bit/通道量化
      var n=(hist[key]||0)+1;hist[key]=n;if(n>maxCnt)maxCnt=n;
      var mx=r>g?r:g;if(b>mx)mx=b;
      var mn=r<g?r:g;if(b<mn)mn=b;
      var L=(0.299*r+0.587*g+0.114*b)/255;
      var Sa=mx===0?0:(mx-mn)/mx;
      lum[i]=L;sumL+=L;sumS+=Sa;
    }
    var meanL=sumL/N,meanS=sumS/N;
    var varL=0;
    for(var i2=0;i2<N;i2++){var d=lum[i2]-meanL;varL+=d*d;}
    var stdL=Math.sqrt(varL/N);
    // 边缘密度（Sobel 简化：横向+纵向梯度）
    var edge=0;
    for(var y=1;y<S-1;y++){
      for(var x=1;x<S-1;x++){
        var idx=y*S+x;
        var gx=Math.abs(lum[idx+1]-lum[idx-1]);
        var gy=Math.abs(lum[idx+S]-lum[idx-S]);
        if(gx+gy>0.25)edge++;
      }
    }
    var edgeDensity=edge/((S-2)*(S-2));
    // 行投影翻转次数：文字行的最强特征（行间有固定空白带 → 规律峰谷）
    var rowMean=new Float32Array(S);
    for(var y2=0;y2<S;y2++){var s2=0;for(var x2=0;x2<S;x2++)s2+=lum[y2*S+x2];rowMean[y2]=s2/S;}
    var flips=0,prev=0;
    for(var y3=0;y3<S;y3++){
      var cur=rowMean[y3]-meanL;
      var dir=cur>0.005?1:(cur<-0.005?-1:0);
      if(dir!==0&&prev!==0&&dir!==prev)flips++;
      if(dir!==0)prev=dir;
    }
    // 二值块占比：文字截图大量黑白分明的 8×8 块
    var blocks=0,bi=0;
    for(var by=0;by<S;by+=8){
      for(var bx=0;bx<S;bx+=8){
        var lo=0,hi=0;
        for(var yy=by;yy<by+8&&yy<S;yy++)for(var xa=bx;xa<bx+8&&xa<S;xa++){
          var l=lum[yy*S+xa];if(l<0.3)lo++;else if(l>0.7)hi++;
        }
        if((lo+hi)/64>0.5)blocks++;
        bi++;
      }
    }
    // 肤色占比：YCbCr 阈值，人像粗筛
    var skin=0;
    for(var i4=0;i4<N;i4++){
      var R=data[i4*4],G=data[i4*4+1],B=data[i4*4+2];
      var Y=0.299*R+0.587*G+0.114*B;
      var Cb=128-0.168736*R-0.331264*G+0.5*B;
      var Cr=128+0.5*R-0.418688*G-0.081312*B;
      if(Y>60&&Cb>=77&&Cb<=127&&Cr>=133&&Cr<=173)skin++;
    }
    return {
      unique:Object.keys(hist).length,
      domRatio:maxCnt/N,
      stdL:stdL,
      meanS:meanS,
      edge:edgeDensity,
      flips:flips,
      biRatio:blocks/Math.max(1,bi),
      skinRatio:skin/N
    };
  }
  /* 规则决策树。阈值是初值，需按真实 feed 标定（见调研文档第五节） */
  function classify(f){
    // 1) 纯色 / 极简：色数极少 + 主导色压倒性 + 亮度平整
    if(f.unique<12 && f.domRatio>0.55 && f.stdL<0.08){
      return {kind:'solid',conf:0.9};
    }
    // 2) 文字截图：行投影规律 + 边缘适中 + 低饱和 或 高二值度
    var textScore=0;
    if(f.flips>=6)textScore++;
    if(f.edge>0.06&&f.edge<0.38)textScore++;
    if(f.meanS<0.25)textScore++;
    if(f.biRatio>0.40)textScore++;
    if(f.flips>=6&&textScore>=3)return {kind:'text',conf:0.6+0.1*textScore};
    // 3) 人像：肤色占比中等且非极简
    if(f.skinRatio>0.10&&f.skinRatio<0.55&&f.edge>0.04&&f.stdL>0.08){
      return {kind:'person',conf:0.55};
    }
    // 4) 二次元插画：色数少（大面积平涂）+ 边缘锐 + 饱和度高
    var illScore=0;
    if(f.unique<300)illScore++;
    if(f.edge>0.30)illScore++;
    if(f.meanS>0.35)illScore++;
    if(f.stdL>0.12)illScore++;
    if(illScore>=3)return {kind:'illust',conf:0.6};
    // 5) 其他（识别不出的都归这里）
    return {kind:'other',conf:0.3};
  }
  /* 异步扫描队列：分批跑，不阻塞滚动 */
  var clsQueue=[],clsBusy=false;
  var CLS_IMG_CLASS=['solid','text','person','illust','other'];
  function enqueueClassify(urls){
    urls.forEach(function(u){
      if(!u||clsOf(u))return;                      // 已有结果就跳过
      if(clsQueue.indexOf(u)>=0)return;
      clsQueue.push(u);
    });
    pumpClassify();
  }
  var clsDirty=false,clsRerenderT=0;
  function markClassDirty(){
    clsDirty=true;
    clearTimeout(clsRerenderT);
    clsRerenderT=setTimeout(function(){
      if(!clsDirty)return;
      clsDirty=false;
      // 只有「隐藏分类」开启时才需要重渲染（否则分类结果不影响显示）
      if((cfg.hideKinds||[]).length){render();}
      else{
        /* 没开隐藏时**绝不能 render** —— 那会重排瀑布流。
           只就地补画分类标签（纯视觉，不动任何尺寸）。 */
        repaintBadges();
      }
      syncPanel();
    },600);
  }
  function pumpClassify(){
    if(clsBusy||!clsQueue.length)return;
    clsBusy=true;
    var batch=clsQueue.splice(0,4);                // 每批 4 张，约 4ms
    var left=batch.length;
    function next(){
      if(left--<=0){
        clsBusy=false;
        // 还有剩余就让出主线程再来一轮
        if(clsQueue.length) setIdle(pumpClassify,120);
        return;
      }
      var u=batch.shift();
      if(!u){next();return;}
      classifyOne(u,next);
    }
    next();
  }
  function setIdle(fn,timeout){
    if(typeof requestIdleCallback==='function')requestIdleCallback(fn,{timeout:timeout||500});
    else setTimeout(fn,16);
  }
  function classifyOne(u,done){
    var img=new Image();
    // 关键：必须 crossOrigin，否则 canvas 被污染，getImageData 抛 SecurityError
    img.crossOrigin='anonymous';
    var fin=false;
    var guard=setTimeout(function(){if(!fin){fin=true;done();}},5000);   // 5s 超时不卡队列
    img.onload=function(){
      if(fin)return;fin=true;clearTimeout(guard);
      try{
        var S=48;
        var c=document.createElement('canvas');c.width=S;c.height=S;
        var x=c.getContext('2d',{willReadFrequently:true});
        x.drawImage(img,0,0,S,S);
        var data=x.getImageData(0,0,S,S).data;
        var f=featuresOf(data,S);
        var r=classify(f);
        markClassDirty();
        setCls(u,{kind:r.kind,conf:+r.conf.toFixed(2),
          f:{u:f.unique,d:+f.domRatio.toFixed(2),s:+f.meanS.toFixed(2),
             e:+f.edge.toFixed(3),fl:f.flips,b:+f.biRatio.toFixed(2),sk:+f.skinRatio.toFixed(2)}});
      }catch(e){ /* CORS 失败等：静默跳过，不阻断 */ }
      done();
    };
    img.onerror=function(){if(!fin){fin=true;clearTimeout(guard);done();}};
    img.src=thumbUrl(u,128);
  }
  /* ===== 图片自适应 v3.0.2 =====
     核心：几何只算一次，之后绝不重排。
     渲染时就按「会话缓存 > URL 后缀 > 默认」给整卡定一个统一比例，写一次 inline --ar；
     图片 onload 只回填比例缓存（下次渲染更准），不碰任何盒模型 —— 加载过程中不闪、不跳。
     单图：限高 340px + 中心裁切，长竖图不会再把整列撑开。 */
  var ARC=(function(){try{return JSON.parse(localStorage.getItem('bili_opus_ar_v1')||'{}')||{};}catch(e){return {};}})();
  var arcT=0;
  function saveARC(){
    clearTimeout(arcT);
    arcT=setTimeout(function(){try{localStorage.setItem('bili_opus_ar_v1',JSON.stringify(ARC));}catch(e){}},600);
  }
  function arKey(u){return String(u||'').split('@')[0];}
  // 单图：真实比例直出，夹到 [0.78,4]（CSS 里再用 max() 兜一层，两处保持一致）
  // 多图：夹到 [0.62,2.0]，单格最高 1.6 个列宽，极竖图不会把整张卡拉长
  function clampAr(a,single){
    return single?Math.min(4,Math.max(0.78,a||1.28)):Math.min(2,Math.max(0.62,a||1));
  }
  /* 取图片真实宽高比（不夹紧）。
     瀑布流用它做占位：占位必须尽量接近真实比例，否则加载完还要再撑一次 → 位置跳。
     卡片那边另有 clampAr() 限制区间，两者不要混用。 */
  function rawAR(u){
    var c=ARC[arKey(u)];
    if(c>0)return c;
    var s=String(u||'');
    var m=s.match(/@(\\d+)w_(\\d+)h/)||s.match(/@(\\d+)_(\\d+)/);
    if(m){var w=parseInt(m[1],10),h=parseInt(m[2],10);if(w>0&&h>0)return w/h;}
    return 1;   // 完全未知时按 1:1 占位
  }
  function guessAR(u,single){
    var v=rawAR(u);
    if(v!==1||ARC[arKey(u)]>0)return v;
    return single?1.28:1;   // 兜底：单图偏横向照片，多图按 B 站九宫格正方形
  }
  function cardAR(list,single){
    if(single)return clampAr(guessAR(list[0],true),true);
    // 多图取几何平均：整卡一个比例 → 每行等高；等比平均避免一张超长图把整张卡拉偏
    var s=0,c=0;
    for(var i=0;i<list.length;i++){
      var a=clampAr(guessAR(list[i],false),false);
      s+=Math.log(a);c++;
    }
    return c?clampAr(Math.exp(s/c),false):1;
  }
  function learnImgs(root){
    Array.prototype.forEach.call(root.querySelectorAll('.imgs img'),function(img){
      if(img.getAttribute('data-lr'))return;
      img.setAttribute('data-lr','1');
      var put=function(){
        var w=img.naturalWidth,h=img.naturalHeight;
        if(!w||!h)return;
        var k=arKey(img.getAttribute('src')), v=w/h, old=ARC[k];
        if(old&&Math.abs(old-v)/v<0.08)return;   // 已经在误差内，不写缓存(也就不会在下次渲染时抖)
        ARC[k]=v;saveARC();
      };
      if(img.complete&&img.naturalWidth)put();
      else img.addEventListener('load',put);
    });
  }
  // B站风格图标（内联SVG，不依赖外部资源）
  var ICON_LIKE='<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 10v11H4a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1h3zm0 0 4.5-7a2 2 0 0 1 3.7 1.3L14 9h5.5a2 2 0 0 1 2 2.4l-1.4 7A2 2 0 0 1 18.1 20H7"/></svg>';
  var ICON_LIKED='<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" stroke="currentColor" stroke-width="1" stroke-linejoin="round"><path d="M7 10v11H4a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1h3zm0 0 4.5-7a2 2 0 0 1 3.7 1.3L14 9h5.5a2 2 0 0 1 2 2.4l-1.4 7A2 2 0 0 1 18.1 20H7"/></svg>';
  var ICON_CMT='<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 9 9 0 0 1-4-.9L3 20l1-4a8.4 8.4 0 0 1-.9-4 8.4 8.4 0 0 1 8.4-8.4h.5a8.4 8.4 0 0 1 8.4 8.3z"/></svg>';
  function goUrl(u){
    if(!u)return;
    if(u.indexOf('//')===0)u='https:'+u;
    var a=document.createElement('a');a.href=u;a.target='_blank';a.rel='noopener noreferrer';
    a.style.display='none';document.body.appendChild(a);a.click();setTimeout(function(){a.remove();},1000);
  }
  /* 新开「UP 图文」聚合页：只看该UP的全部图文。
     必须由真实点击手势触发 —— 先开一个具名空白窗（用户手势内），
     再让主页按窗口名导航过去；直接在 message 回调里 window.open 会被弹窗拦截。
     卡片视图的 .goopus 和瀑布流的 .goop 都调这个，别再各写一份（漏绑过四次）。 */
  function openAuthorAgg(mid,an){
    if(!mid){setStatus('这条内容没有UP信息');return;}
    if(!window.opener){setStatus('需在B站页面打开本页才能新开聚合页');return;}
    var wn='biliAggAuthor_'+mid,pre=null;
    try{pre=window.open('',wn);}catch(e){}
    try{
      window.opener.postMessage({type:'biliAggOpenAuthor',mid:mid,name:an||'',winName:pre?wn:''},OPENER_ORIGIN);
      setStatus('正在新标签页打开 '+(an||'该UP')+' 的全部历史图文…');
    }catch(err){setStatus('打开失败：'+err.message);}
  }
  /* v5.5.0：新开收藏集视图页（由B站主页代理开窗，blob 页自己开会被拦） */
  function openDlcView(actId,lotteryId){
    if(!window.opener){setStatus('需在B站页面打开本页');return;}
    var wn='biliAggDlc_'+actId+'_'+lotteryId,pre=null;
    try{pre=window.open('',wn);}catch(e){}
    try{
      window.opener.postMessage({type:'biliAggOpenDlc',actId:actId,lotteryId:lotteryId,winName:pre?wn:''},OPENER_ORIGIN);
      setStatus('正在打开收藏集（图片+视频）…');
    }catch(err){setStatus('打开失败：'+err.message);}
  }
  /* 打开UP主主页。blob 页里 <a target=_blank> 最可靠（location.href 会污染本页历史） */
  function goAuthor(mid){
    if(!mid){setStatus('这条内容没有UP信息');return;}
    goUrl('https://space.bilibili.com/'+encodeURIComponent(mid)+'/');
  }
  function goPost(url,id){
    var u=url||(id?('https://t.bilibili.com/'+id):'');
    if(u&&u.indexOf('//')===0)u='https:'+u;   // 补协议头，否则blob页里是无效地址
    if(!u){setStatus('这条图文没有可用链接');return;}
    // 用真实 <a target=_blank> 点击：blob 页里最可靠的新标签打开方式
    var a=document.createElement('a');
    a.href=u;a.target='_blank';a.rel='noopener noreferrer';
    a.style.display='none';document.body.appendChild(a);
    a.click();
    setTimeout(function(){a.remove();},1000);
  }

  /* ===== 点赞 / 评论（经 B站主页代理调 API）===== */
  function say(msg){setStatus(msg);}
  function bindActs(root,posts){
    Array.prototype.forEach.call(root.querySelectorAll('.act.like'),function(el){
      el.onclick=function(e){
        e.stopPropagation();
        var p=posts[parseInt(el.getAttribute('data-pi'),10)];if(!p)return;
        var newUp=p.liked?2:1;
        p.liked=!p.liked;p.like=(p.like||0)+(newUp===1?1:-1);   // 本地即时反馈
        el.classList.toggle('liked',p.liked);
        var svg=el.querySelector('svg');
        if(svg)svg.outerHTML=(p.liked?ICON_LIKED:ICON_LIKE);   // 只换图标，不重建整个 span（避免退回 '(长度0)' 那种鬼影）
        var lk=el.querySelector('.lk');if(lk)lk.textContent=p.like||0;
        if(window.opener)window.opener.postMessage({type:'biliAggLike',id:p.id,up:newUp},OPENER_ORIGIN);
      };
    });
    Array.prototype.forEach.call(root.querySelectorAll('.act.cmt'),function(el){
      el.onclick=function(e){
        e.stopPropagation();
        var p=posts[parseInt(el.getAttribute('data-pi'),10)];if(!p)return;
        openComments(p);
      };
    });
  }
  var cmtPost=null;
  function openComments(p){
    cmtPost=p;
    $('#cmtbox').classList.add('show');
    document.body.classList.add('locked');   // 锁住背景图文，滚轮只作用于评论列表
    $('#cmtlist').innerHTML='<div style="padding:20px;text-align:center;color:var(--mut)">加载评论中…</div>';
    $('#cmtinput').value='';
    if(window.opener)window.opener.postMessage({type:'biliAggComments',oid:p.commentId,ctype:p.commentType},OPENER_ORIGIN);
    else $('#cmtlist').innerHTML='<div style="padding:20px;text-align:center;color:var(--mut)">需在B站页面打开本页才能加载评论</div>';
  }
  function closeComments(){
    $('#cmtbox').classList.remove('show');cmtPost=null;
    if(!$('#cover').classList.contains('show'))document.body.classList.remove('locked');
  }
  $('#cmtclose').onclick=closeComments;
  // 评论列表滚轮不冒泡，避免带动底层图文滚动
  $('#cmtbox').addEventListener('wheel',function(e){e.stopPropagation();},{passive:true});
  $('#cmtsend').onclick=function(){
    if(!cmtPost||!window.opener)return;
    var msg=$('#cmtinput').value.trim();if(!msg)return;
    this.disabled=true;
    window.opener.postMessage({type:'biliAggReply',oid:cmtPost.commentId,ctype:cmtPost.commentType,message:msg},OPENER_ORIGIN);
  };
  $('#cmtinput').addEventListener('keydown',function(e){
    if(e.key==='Enter')$('#cmtsend').click();
  });
  function renderComments(list){
    var box=$('#cmtlist');
    if(!list||!list.length){box.innerHTML='<div style="padding:20px;text-align:center;color:var(--mut)">还没有评论，来抢沙发</div>';return;}
    box.innerHTML=list.map(function(c){
      return '<div class="c">'+(c.face?'<img src="'+esc(c.face)+'" loading="lazy">':'')+
        '<div><div class="cn">'+esc(c.name)+'</div><div class="ct">'+esc(c.text)+'</div></div></div>';
    }).join('');
  }
  // B站风格：缩略图→适应视口；点图片→放大到原图尺寸；再点→还原；点遮罩→关闭
  var zoomed=false, panX=0, panY=0, drag=null;
  function baseFit(){
    var img=$('#bigimg');
    if(!img.naturalWidth)return;
    var pad=48, topPad=48, botPad=64;
    var availW=window.innerWidth-pad*2, availH=window.innerHeight-topPad-botPad;
    var r=Math.min(availW/img.naturalWidth, availH/img.naturalHeight, 1);
    img.style.width=Math.round(img.naturalWidth*r)+'px';
    img.style.height=Math.round(img.naturalHeight*r)+'px';
  }
  function applyTransform(){
    var img=$('#bigimg');
    img.style.transform='translate('+panX+'px,'+panY+'px) scale('+bigScale+')';
  }
  function placeImage(){
    var img=$('#bigimg'), cw=window.innerWidth, ch=window.innerHeight;
    img.style.left=Math.round((cw-img.offsetWidth)/2)+'px';
    img.style.top=Math.round((ch-img.offsetHeight)/2)+'px';
    applyTransform();
  }
  function resetZoom(){zoomed=false;bigScale=1;panX=0;panY=0;baseFit();placeImage();}
  // 点图片：适应 <-> 放大(1:1原图，放不下就以视口为上限)
  function toggleZoom(e){
    var img=$('#bigimg');
    if(!img.naturalWidth)return;
    if(!zoomed){
      var availW=window.innerWidth-32, availH=window.innerHeight-32;
      bigScale=Math.min(img.naturalWidth/availW, img.naturalHeight/availH)<=1
        ? Math.min(img.naturalWidth/img.offsetWidth, 6)
        : Math.min(availW/img.offsetWidth, availH/img.offsetHeight, 6);
      bigScale=Math.max(1,bigScale);
      zoomed=true;panX=0;panY=0;
      img.style.cursor='grab';
    }else{
      resetZoom();img.style.cursor='zoom-in';
    }
    applyTransform();
  }
  var bigToken=0;   // 大图加载序号：用于丢弃过期的 onload 回调
  function openBig(i){
    bigIdx=i;zoomed=false;bigScale=1;panX=0;panY=0;
    var o=IMG[i];if(!o){return;}
    var bi=$('#bigimg');
    if(!bi)return;
    /* v4.1.0 修「点下一张闪一下回到原图」：
       旧代码直接把 onload 挂到同一个 <img> 上。切换张数时，
       若新 src 命中缓存会同步触发 load，而上一张的 load 回调可能还在队列里，
       两次 baseFit() 用不同的 naturalWidth 互相覆盖 → 视觉上"闪回原图"。
       现在每次 openBig 都先摘掉旧回调，并用一个序号 token 丢弃过期回调。 */
    bi.onload=null;
    bi.onerror=null;
    var token=++bigToken;
    bi.style.transform='';bi.style.width='';bi.style.height='';bi.style.cursor='zoom-in';
    $('#cap').innerHTML=esc(o.name)+' · '+esc(o.pub||'')+' · '+(o.total>1?('第 '+(o.idx+1)+'/'+o.total+' 张'):'')+
      ' <span id="caplink">打开原图文 ↗</span>';
    var cl=$('#caplink');if(cl)cl.onclick=function(e){e.stopPropagation();goPost(o.url,o.id);};
    var apply=function(){
      if(token!==bigToken)return;      // 过期回调，丢弃
      if(!bi.naturalWidth)return;
      baseFit();placeImage();
    };
    bi.onload=apply;
    bi.src=o.u;
    $('#cover').classList.add('show');
    document.body.classList.add('locked');
    if(bi.complete&&bi.naturalWidth)apply();
  }
  function closeBig(){
    $('#cover').classList.remove('show');bigIdx=-1;zoomed=false;bigScale=1;panX=0;panY=0;
    document.body.classList.remove('locked');
  }
  function stepBig(d){
    if(bigIdx<0)return;
    var n=bigIdx+d;if(n<0)n=IMG.length-1;if(n>=IMG.length)n=0;
    openBig(n);
  }
  $('#bigclose').onclick=function(e){e.stopPropagation();closeBig();};
  $('#prev').onclick=function(e){e.stopPropagation();stepBig(-1);};
  $('#next').onclick=function(e){e.stopPropagation();stepBig(1);};
  // 点图片本身：放大/还原；点遮罩空白：关闭；点说明栏：不关闭
  // 关键：拖动过就不算"点击"，否则拖完松手触发 click 会把放大状态还原
  var dragMoved=false;
  $('#bigimg').onclick=function(e){
    e.stopPropagation();
    if(dragMoved){dragMoved=false;return;}   // 刚才是拖动，忽略这次 click
    toggleZoom(e);
  };
  $('#cap').onclick=function(e){e.stopPropagation();};
  $('#cover').onclick=function(e){if(e.target.id==='cover')closeBig();};
  // 放大后拖动平移（支持上下左右）
  $('#bigimg').addEventListener('mousedown',function(e){
    if(!zoomed)return;
    drag={x:e.clientX,y:e.clientY,px:panX,py:panY};dragMoved=false;
    this.style.cursor='grabbing';e.preventDefault();
  });
  document.addEventListener('mousemove',function(e){
    if(!drag)return;
    var dx=e.clientX-drag.x, dy=e.clientY-drag.y;
    if(Math.abs(dx)>3||Math.abs(dy)>3)dragMoved=true;
    panX=drag.px+dx;panY=drag.py+dy;applyTransform();
  });
  document.addEventListener('mouseup',function(){
    if(drag){drag=null;$('#bigimg').style.cursor=zoomed?'grab':'zoom-in';}
  });
  // 滚轮缩放
  $('#cover').addEventListener('wheel',function(e){
    if(bigIdx<0)return;e.preventDefault();
    bigScale=Math.max(.2,Math.min(8,bigScale*(e.deltaY<0?1.15:1/1.15)));
    zoomed=bigScale>1.02;applyTransform();
  },{passive:false});
  window.addEventListener('resize',function(){if(bigIdx>=0){baseFit();placeImage();}});
  document.addEventListener('keydown',function(e){
    if(bigIdx<0)return;
    if(e.key==='Escape')closeBig();
    if(e.key==='ArrowLeft')stepBig(-1);
    if(e.key==='ArrowRight')stepBig(1);
  });
  /* ===== 筛选面板绑定 v3.1 ===== */
  function panelActiveCount(){
    var n=0;
    ['onlyPic','hideNoTitle','filler','linkOnly','ad','softMark','charge','preview','minLikeOn'].forEach(function(k){
      if(cfg[k])n++;
    });
    if(cfg.kwOn&&(cfg.keywords||'').trim())n++;
    if((cfg.authorBlock||[]).length)n++;
    if((cfg.authorOnly||[]).length)n++;
    if((cfg.authorWhite||[]).length)n++;
    return n;
  }
  function renderChips(){
    var nameOf={};
    ALL.forEach(function(p){if(p.mid!=null&&nameOf[p.mid]==null)nameOf[p.mid]=p.name;});
    var box=$('#ablock');
    if(box){
      var list=cfg.authorBlock||[];
      if(!list.length)box.innerHTML='<span class="chip-empty">点头像上的 ✕ 即可拉黑</span>';
      else box.innerHTML=list.map(function(mid){
        return '<span class="chip">'+(window.__esc?esc(nameOf[mid]||mid):(nameOf[mid]||mid))+
          '<i data-del="'+mid+'" title="取消拉黑">×</i></span>';
      }).join('');
    }
    var box2=$('#aonly');
    if(box2){
      var l2=cfg.authorOnly||[];
      if(!l2.length)box2.innerHTML='<span class="chip-empty">在卡片上点 ⊕ 加入</span>';
      else box2.innerHTML=l2.map(function(mid){
        return '<span class="chip">'+(nameOf[mid]||mid)+'<i data-del2="'+mid+'" title="移出只看">×</i></span>';
      }).join('');
    }
    var box3=$('#awhite');
    if(box3){
      var l3=cfg.authorWhite||[];
      if(!l3.length)box3.innerHTML='<span class="chip-empty">这些 UP 永远保留，不受任何过滤影响（右键卡片可加入）</span>';
      else box3.innerHTML=l3.map(function(mid){
        return '<span class="chip chip-white">'+(nameOf[mid]||mid)+'<i data-del3="'+mid+'" title="移出免过滤">×</i></span>';
      }).join('');
    }
  }
  function renderStats(){
    var box=$('#pstats');if(!box)return;
    var parts=[];
    var kept=FILT.kept||0, total=FILT.total||0;
    parts.push('<span class="st keep">保留 <b>'+kept+'</b> / '+total+'</span>');
    var rs=FILT.byReason||{};
    Object.keys(rs).sort(function(a,b){return rs[b]-rs[a];}).forEach(function(k){
      var txt=REASON_TXT[k]||(k==='search'?'搜索不匹配':k);
      parts.push('<span class="st">'+txt+' <b>'+rs[k]+'</b></span>');
    });
    box.innerHTML=parts.join('');
  }
  /* 卡片样式：只改 <html> 上的一个属性，纯 CSS 生效，不碰任何卡片节点。
     这样切换是瞬时的，也不会打断节点复用（否则会闪一次）。 */
  function normStyle(v){
    // 只认两个值：classic(常规/固定) 与 compact(紧凑/自适应)，其余一律回落到经典
    return v==='compact'?'compact':'classic';
  }
  /* 排序模式：内层改了要通知主页（排序发生在外层 fetchBatch 里） */
  function applyOrderMode(){
    var m=cfg.orderMode==='time'?'time':'append';
    document.documentElement.setAttribute('data-order-mode',m);
    /* UP图文页不往主页发排序模式：
       ① 那是「一次性抓完 + 按 id 倒序」的完整列表，出现/时间两种策略对它没有区别；
       ② 主页的 ORDER_MODE 是动态图文页共用的，发过去会把主页的排序一起改掉（跨页泄漏）。
       排序模式发生在外层 fetchBatch 的 sortPosts() 里，只有动态图文页该影响它。 */
    if(SCOPED)return;
    if(window.opener){
      try{window.opener.postMessage({type:'biliAggOrderMode',mode:m},OPENER_ORIGIN);}catch(e){}
    }
  }
  function applyCardStyle(){
    document.documentElement.setAttribute('data-card-style',normStyle(cfg.cardStyle));
  }
  /* 主题：normTheme 之外的值一律回落 dark。
     必须写 <html data-theme>，因为 token 覆盖规则挂在 html[data-theme="light"] 上；
     同时同步 #themebtn 的 title（图标本身由 CSS 按 data-theme 切换）。 */
  function normTheme(v){return v==='light'?'light':'dark'}
  function readTheme(){
    try{var t=localStorage.getItem(THEME_KEY);if(t)return normTheme(t);}catch(e){}
    return normTheme(cfg.theme);   // 老用户：还没有全局 key 时从本页 cfg 迁移
  }
  function applyTheme(){
    var t=readTheme();
    cfg.theme=t;                    // 让 cfg 与全局一致，老代码读 cfg.theme 也不会错
    try{localStorage.setItem(THEME_KEY,t);}catch(e){}   // 首次打开即固化，两个页面从此同步
    document.documentElement.setAttribute('data-theme',t);
    var b=document.getElementById('themebtn');
    if(b)b.title=t==='light'?'切换到深色主题':'切换到浅色主题';
  }
  function syncPanel(){
    Array.prototype.forEach.call(document.querySelectorAll('#filters input[data-f], #panel input[data-f]'),function(el){
      el.checked=!!cfg[el.getAttribute('data-f')];
    });
    var kw=$('#kw');if(kw&&kw.value!==(cfg.keywords||''))kw.value=cfg.keywords||'';
    var ml=$('#minlike');if(ml&&String(ml.value)!==String(cfg.minLike||''))ml.value=cfg.minLike||'';
    var pc=$('#fcount');if(pc)pc.textContent=panelActiveCount();
    /* 标签页徽标：过滤页=生效的过滤规则数，作者页=三个名单总条数 */
    var tF=$('#tabF'),tA=$('#tabA');
    if(tF){var nf=panelActiveCount();tF.textContent=nf||'';tF.setAttribute('data-z',nf?'0':'1');}
    if(tA){
      var na=(cfg.authorBlock||[]).length+(cfg.authorOnly||[]).length+(cfg.authorWhite||[]).length;
      tA.textContent=na||'';tA.setAttribute('data-z',na?'0':'1');
    }
    /* 当前标签页状态同步（面板可能被重渲染） */
    Array.prototype.forEach.call(document.querySelectorAll('#ptabs .ptab'),function(b){
      b.classList.toggle('on',b.getAttribute('data-tab')===(cfg.panelTab||'filter'));
    });
    Array.prototype.forEach.call(document.querySelectorAll('#panel .ptabpane'),function(pn){
      pn.hidden=(pn.getAttribute('data-pane')!==(cfg.panelTab||'filter'));
    });
    // 关键词健康检查：正则写错要立刻告诉用户，否则他以为生效了其实没生效
    var kh=$('#kwhint');
    if(kh){
      var ks=kwStatus();
      if(ks.bad.length){
        kh.style.display='block';
        kh.style.color='var(--warn)';
        kh.textContent='⚠ ' + ks.bad.length + ' 条正则写法有误，已忽略：' + ks.bad.join('  ');
      }else if(ks.total>0){
        kh.style.display='block';
        kh.style.color=cfg.kwOn?'var(--mut)':'var(--warn)';
        var base='共 ' + ks.total + ' 行（过滤 ' + ks.inc + (ks.exc?' · 放过 '+ks.exc:'') + '）';
        kh.textContent=cfg.kwOn?base:(base+' — 当前已关闭，不生效');
      }else{
        kh.style.display='none';
      }
    }
    var pt=$('#paneltgl');if(pt)pt.classList.toggle('on',panelActiveCount()>0);
    var panel=$('#panel');if(panel)panel.classList.toggle('show',!!cfg.panelOpen);
    Array.prototype.forEach.call(document.querySelectorAll('#styleSeg button[data-cstyle]'),function(b){
      b.classList.toggle('on',b.getAttribute('data-cstyle')===normStyle(cfg.cardStyle));
    });
    Array.prototype.forEach.call(document.querySelectorAll('#orderSeg button[data-order]'),function(b){
      b.classList.toggle('on',b.getAttribute('data-order')===(cfg.orderMode||'append'));
    });
    /* 斜杠方向跟着选项走：默认 /，切到第二项（紧凑/时间）翻成 \ —— CSS 用 scaleX(-1) 镜像 */
    var sg=$('#styleSeg');if(sg)sg.setAttribute('data-alt',normStyle(cfg.cardStyle)==='compact'?'1':'0');
    var og=$('#orderSeg');if(og)og.setAttribute('data-alt',cfg.orderMode==='time'?'1':'0');
    Array.prototype.forEach.call(document.querySelectorAll('#panel input[data-k]'),function(el){
      el.checked=(cfg.hideKinds||[]).indexOf(el.getAttribute('data-k'))>=0;
    });
    var bn=$('#cfgBatch'),hi=$('#cfgHigh'),lo=$('#cfgLow'),au=$('#cfgAuto'),
        sd=$('#cfgSuDelay'),sm=$('#cfgSuMax');
    if(bn&&document.activeElement!==bn)bn.value=cfg.batchPages!=null?cfg.batchPages:3;
    if(hi&&document.activeElement!==hi)hi.value=cfg.waterHigh!=null?cfg.waterHigh:5;
    if(lo&&document.activeElement!==lo)lo.value=cfg.waterLow!=null?cfg.waterLow:4.5;
    if(au&&document.activeElement!==au)au.value=cfg.autoRefreshMin!=null?cfg.autoRefreshMin:0;
    /* v5.4.3：补上页间延迟/最多翻的填充——之前 syncPanel 漏了这两个，输入框一直空 */
    if(sd&&document.activeElement!==sd)sd.value=cfg.suDelay!=null?cfg.suDelay:300;
    if(sm&&document.activeElement!==sm)sm.value=cfg.suMaxPages!=null?cfg.suMaxPages:0;
    var cs=$('#clsstat');
    if(cs){
      var n=Object.keys(CLS).length;
      cs.textContent=n?('已识别 '+n+' 张'):(cfg.imgClassOn?'扫描中…':'已关闭');
    }
    renderChips();renderStats();
  }
  function bindPanel(){
    /* 标签页切换 */
    function showTab(t){
      var valid=['filter','author','io'];
      if(valid.indexOf(t)<0)t='filter';
      cfg.panelTab=t;
      Array.prototype.forEach.call(document.querySelectorAll('#ptabs .ptab'),function(b){
        b.classList.toggle('on',b.getAttribute('data-tab')===t);
      });
      Array.prototype.forEach.call(document.querySelectorAll('#panel .ptabpane'),function(pn){
        pn.hidden=(pn.getAttribute('data-pane')!==t);
      });
      /* v5.4.5：切tab会改变面板高度→浏览器自动滚动一下，冻结800ms防止工具栏被误收起 */
      HDR.holdUntil=Date.now()+800; HDR.downAcc=0;
      /* 切到设置页时同步一次输入框值（页间延迟/最多翻等），避免显示空 */
      if(t==='io'&&typeof syncPanel==='function')syncPanel();
    }
    Array.prototype.forEach.call(document.querySelectorAll('#ptabs .ptab'),function(b){
      b.onclick=function(){showTab(b.getAttribute('data-tab'));saveCfg();};
    });
    showTab(cfg.panelTab||'filter');

    var tgl=$('#paneltgl');
    if(tgl)tgl.onclick=function(){cfg.panelOpen=!cfg.panelOpen;saveCfg();syncPanel();};
    /* v5.4.0 配置备份按钮 */
    var be=$('#bakExport');if(be)be.onclick=doBackupExport;
    var bi=$('#bakImport');if(bi)bi.onclick=doBackupImport;
    var br=$('#bakReset');if(br)br.onclick=doBackupReset;
    Array.prototype.forEach.call(document.querySelectorAll('#panel input[data-f]'),function(el){
      el.onchange=function(){cfg[el.getAttribute('data-f')]=el.checked;saveCfg();render();syncPanel();};
    });
    Array.prototype.forEach.call(document.querySelectorAll('#panel input[data-k]'),function(el){
      el.onchange=function(){
        var k=el.getAttribute('data-k');
        cfg.hideKinds=cfg.hideKinds||[];
        var i=cfg.hideKinds.indexOf(k);
        if(el.checked&&i<0)cfg.hideKinds.push(k);
        if(!el.checked&&i>=0)cfg.hideKinds.splice(i,1);
        saveCfg();render();syncPanel();
      };
    });
    Array.prototype.forEach.call(document.querySelectorAll('#styleSeg button[data-cstyle]'),function(b){
      b.onclick=function(){
        var v=normStyle(b.getAttribute('data-cstyle'));
        if(v===normStyle(cfg.cardStyle))return;
        cfg.cardStyle=v;
        saveCfg();applyCardStyle();     // 只切样式，不重渲染 —— 零延迟、不闪
        syncPanel();
      };
    });
    Array.prototype.forEach.call(document.querySelectorAll('#orderSeg button[data-order]'),function(b){
      b.onclick=function(){
        var v=b.getAttribute('data-order')==='time'?'time':'append';
        if(v===(cfg.orderMode||'append'))return;
        cfg.orderMode=v;
        saveCfg();applyOrderMode();syncPanel();
        setStatus(v==='time'
          ?'已切到时间排序：之后抓到的旧动态会插到中间，位置可能变化'
          :'已切到出现顺序：新批次只追加到末尾，滚动位置稳定');
      };
    });
    /* 加载设置：改完立即生效 */
    function bindNum(sel,key,after){
      var el=$(sel);if(!el)return;
      el.onchange=function(){
        var v=parseFloat(el.value);
        if(isNaN(v))return;
        cfg[key]=v;saveCfg();
        if(after)after();
        syncPanel();
      };
    }
    bindNum('#cfgBatch','batchPages',function(){ if(cfg.batchPages<1)cfg.batchPages=1; syncLoadCfg(); });
    bindNum('#cfgHigh','waterHigh',function(){ maybePreload(); });
    bindNum('#cfgLow','waterLow',function(){ maybePreload(); });
    bindNum('#cfgAuto','autoRefreshMin',function(){ scheduleAutoRefresh(); });
    bindNum('#cfgSuDelay','suDelay',function(){ syncLoadCfg(); });
    bindNum('#cfgSuMax','suMaxPages',function(){ syncLoadCfg(); });
    var kw=$('#kw');
    if(kw)kw.oninput=function(){cfg.keywords=kw.value;saveCfg();render();syncPanel();};
    // kwOn 走通用的 data-f 绑定（onchange 里已 render + syncPanel），无需额外处理
    var ml=$('#minlike');
    if(ml)ml.oninput=function(){cfg.minLike=parseInt(ml.value,10)||0;saveCfg();render();};
    var ab=$('#ablock');
    if(ab)ab.onclick=function(e){
      var t=e.target;if(!t||!t.getAttribute||!t.getAttribute('data-del'))return;
      var mid=t.getAttribute('data-del');
      cfg.authorBlock=(cfg.authorBlock||[]).filter(function(x){return x!==mid;});
      saveCfg();render();syncPanel();
    };
    var ao=$('#aonly');
    if(ao)ao.onclick=function(e){
      var t=e.target;if(!t||!t.getAttribute||!t.getAttribute('data-del2'))return;
      var mid=t.getAttribute('data-del2');
      cfg.authorOnly=(cfg.authorOnly||[]).filter(function(x){return x!==mid;});
      saveCfg();render();syncPanel();
    };
    var aw=$('#awhite');
    if(aw)aw.onclick=function(e){
      var t=e.target;if(!t||!t.getAttribute||!t.getAttribute('data-del3'))return;
      var mid=t.getAttribute('data-del3');
      cfg.authorWhite=(cfg.authorWhite||[]).filter(function(x){return x!==mid;});
      saveCfg();render();syncPanel();
    };
    var se=$('#search');
    if(se)se.oninput=function(){render();renderStats();};
  }
  /* 【借鉴 bilibili-cleaner】右键卡片弹出快捷操作：屏蔽该 UP / 免过滤 / 只看 / 复制链接。
     用自绘菜单而不是原生 contextmenu，因为 blob 页里原生菜单没法加自定义项。 */
  var ctxEl=null;
  function closeCtx(){
    if(ctxEl&&ctxEl.parentNode)ctxEl.parentNode.removeChild(ctxEl);
    ctxEl=null;
  }
  function openCtx(x,y,items){
    closeCtx();
    var m=document.createElement('div');
    m.className='ctxmenu';
    items.forEach(function(it){
      if(it.sep){var s=document.createElement('div');s.className='ctxsep';m.appendChild(s);return;}
      var d=document.createElement('div');
      d.className='ctxitem'+(it.danger?' danger':'');
      d.textContent=it.label;
      d.onclick=function(ev){ev.stopPropagation();closeCtx();try{it.fn();}catch(e){}};
      m.appendChild(d);
    });
    document.body.appendChild(m);
    // 贴边翻转，避免超出视口
    var r=m.getBoundingClientRect();
    if(x+r.width>innerWidth-8)x=innerWidth-r.width-8;
    if(y+r.height>innerHeight-8)y=innerHeight-r.height-8;
    m.style.left=Math.max(4,x)+'px';
    m.style.top=Math.max(4,y)+'px';
    ctxEl=m;
  }
  function addWhite(mid,name){
    if(!mid)return;
    cfg.authorWhite=cfg.authorWhite||[];
    if(cfg.authorWhite.indexOf(String(mid))<0)cfg.authorWhite.push(String(mid));
    // 加白名单时顺手从黑名单移除，两个列表互斥更符合直觉
    cfg.authorBlock=(cfg.authorBlock||[]).filter(function(x){return x!==String(mid);});
    saveCfg();render();syncPanel();
    setStatus('已加入免过滤：'+(name||mid));
  }
  function addBlack(mid,name){
    if(!mid)return;
    cfg.authorBlock=cfg.authorBlock||[];
    if(cfg.authorBlock.indexOf(String(mid))<0)cfg.authorBlock.push(String(mid));
    cfg.authorWhite=(cfg.authorWhite||[]).filter(function(x){return x!==String(mid);});
    saveCfg();render();syncPanel();
    setStatus('已屏蔽：'+(name||mid));
  }
  function bindCtxMenu(grid){
    if(grid.getAttribute('data-ctx'))return;
    grid.setAttribute('data-ctx','1');
    grid.addEventListener('contextmenu',function(e){
      var card=upTo(e.target,'card');
      if(!card)return;
      var id=card.getAttribute('data-id');
      var p=null;
      var list=visiblePosts();
      for(var i=0;i<list.length;i++){if(String(list[i].id)===String(id)){p=list[i];break;}}
      if(!p)return;
      e.preventDefault();
      var mid=String(p.mid||''), nm=p.name||mid;
      var inWhite=(cfg.authorWhite||[]).indexOf(mid)>=0;
      var inBlack=(cfg.authorBlock||[]).indexOf(mid)>=0;
      openCtx(e.clientX,e.clientY,[
        {label:inBlack?('取消屏蔽 '+nm):('屏蔽 '+nm),danger:!inBlack,fn:function(){inBlack?toggleBlock(mid,nm,false):addBlack(mid,nm);}},
        {label:inWhite?('取消免过滤 '+nm):('免过滤 '+nm),fn:function(){inWhite?toggleWhite(mid,nm,false):addWhite(mid,nm);}},
        {label:'只看 '+nm,fn:function(){toggleOnly(mid,nm,true);}},
        {sep:true},
        {label:'复制原图文链接',fn:function(){
          try{navigator.clipboard.writeText(p.url||'');setStatus('已复制链接');}catch(err){setStatus('复制失败');}
        }},
        {label:'打开原图文',fn:function(){goPost(p.url,p.id);}}
      ]);
    });
    document.addEventListener('click',function(e){
      if(ctxEl&&!ctxEl.contains(e.target))closeCtx();
    },true);
    document.addEventListener('keydown',function(e){if(e.key==='Escape')closeCtx();});
    window.addEventListener('scroll',closeCtx,{passive:true});
  }
  function toggleWhite(mid,name,on){
    if(!mid)return;
    cfg.authorWhite=cfg.authorWhite||[];
    var i=cfg.authorWhite.indexOf(String(mid));
    if(on&&i<0)cfg.authorWhite.push(String(mid));
    if(!on&&i>=0)cfg.authorWhite.splice(i,1);
    saveCfg();render();syncPanel();
    setStatus(on?('已加入免过滤 '+(name||mid)):('已取消免过滤 '+(name||mid)));
  }
  /* 卡片头部的作者操作：✕ 拉黑 / ⊕ 只看 */
  function toggleBlock(mid,name,on){
    if(!mid)return;
    cfg.authorBlock=cfg.authorBlock||[];
    var i=cfg.authorBlock.indexOf(String(mid));
    if(on&&i<0)cfg.authorBlock.push(String(mid));
    if(!on&&i>=0)cfg.authorBlock.splice(i,1);
    saveCfg();render();syncPanel();
    setStatus(on?('已拉黑 '+(name||mid)):('已取消拉黑 '+(name||mid)));
  }
  function toggleOnly(mid,name,on){
    if(!mid)return;
    cfg.authorOnly=cfg.authorOnly||[];
    var i=cfg.authorOnly.indexOf(String(mid));
    if(on&&i<0)cfg.authorOnly.push(String(mid));
    if(!on&&i>=0)cfg.authorOnly.splice(i,1);
    saveCfg();render();syncPanel();
    setStatus(on?('只看 '+(name||mid)):('已取消只看 '+(name||mid)));
  }

  $('#cols').value=cfg.cols||4;$('#colval').textContent=cfg.cols||4;
  $('#cols').oninput=function(e){cfg.cols=parseInt(e.target.value,10);$('#colval').textContent=cfg.cols;saveCfg();invalidateMoreCache();render();};
  function applyView(){
    var masonry=cfg.view!=='cards';
    // v4.5.0：文字改成两个抽象图标，靠 data-view 切换显示哪个；提示文字仍说明当前状态
    var vb=$('#viewbtn');
    if(vb){
      vb.setAttribute('data-view',masonry?'masonry':'cards');
      vb.title='切换视图：瀑布流 / 卡片（当前'+(masonry?'瀑布流':'卡片')+'）';
    }
    // 列数滑块两个视图都用，不再隐藏
    render();
  }
  $('#viewbtn').onclick=function(){cfg.view=cfg.view==='cards'?'masonry':'cards';saveCfg();applyView();syncPanel();};
  $('#themebtn').onclick=function(){
    var t=readTheme()==='dark'?'light':'dark';
    cfg.theme=t;
    try{localStorage.setItem(THEME_KEY,t);}catch(e){}
    saveCfg();applyTheme();
    setStatus(cfg.theme==='light'?'已切换到浅色主题':'已切换到深色主题');
  };
  applyTheme();     // 首帧就定好主题，避免浅色用户先看到一帧深色再跳
  applyCardStyle(); // 首帧就定好样式，避免先按常规渲染再跳成紧凑
  applyOrderMode(); // 把排序模式同步给主页（排序在外层做）
  syncLoadCfg();    // 把 batchPages / autoRefreshMin 同步给外层
  scheduleAutoRefresh();
  bindPanel();      // 必须先绑，再渲染：面板控件状态要能反映到 cfg
  syncPanel();
  bindHeader();     // 浮动按钮与头部收起（HDR 已在顶部声明）

  /* ===== v5.5.0 收藏集视图：图片/视频展示与下载 ===== */
  var DLC_ITEMS=[], DLC_ACTIVE=false;
  function dlcsay(t){var e=$('#dlcname');if(e)e.textContent=t;}
  function actDlcView(on){
    DLC_ACTIVE=!!on;
    var dv=$('#dlcview'),grid=$('#grid'),tail=$('#tail'),bar=$('.bar');
    if(dv)dv.classList.toggle('on',!!on);
    if(grid)grid.style.display=on?'none':'';
    if(tail)tail.style.display=on?'none':'';
    /* 隐藏原工具栏的多余部分：保留顶部 title，隐藏筛选栏 */
    if(bar)bar.style.display=on?'none':'';
  }
  function fetchDlc(actId,lotteryId){
    if(!window.opener){dlcsay('需从B站页面打开');return;}
    dlcsay('收藏集 · 载入中…');
    var g=$('#dlcgrid');if(g)g.innerHTML='<div style="padding:20px;color:var(--mut)">正在拉取收藏集卡片…</div>';
    try{window.opener.postMessage({type:'biliAggDlcFetch',actId:actId,lotteryId:lotteryId},OPENER_ORIGIN);}
    catch(e){dlcsay('请求失败：'+(e.message||e));}
  }
  function renderDlc(name,items){
    dlcsay(name||'收藏集');
    var g=$('#dlcgrid');if(!g)return;
    if(!items||!items.length){g.innerHTML='<div style="padding:20px;color:var(--mut)">该收藏集没有卡片</div>';return;}
    g.innerHTML=items.map(function(it,i){
      var img=it.img||it.imgDl||'';
      var vids=(it.videos&&it.videos.length)?it.videos:(it.videosDl||[]);
      var isVid=!!(vids.length&&it.type===2);
      var thumb=isVid
        ? '<video controls preload="metadata" playsinline src="'+esc(vids[0])+'" poster="'+esc(img)+'"></video>'
        : (img?'<img src="'+esc(img)+'" loading="lazy" alt="">':'');
      var badge=isVid?'<span class="badge">动态 · '+vids.length+'档</span>':'<span class="badge">静态</span>';
      var opts=vids.map(function(u,k){return '<option value="'+k+'">画质 '+k+'</option>';}).join('');
      var ops='';
      if(img)ops+='<button data-dl="img" data-i="'+i+'" title="下载图片">图片</button>';
      if(img&&it.imgDl&&it.imgDl!==img)ops+='<button data-dlimg="1" data-i="'+i+'" title="下载带水印图片">水印图</button>';
      if(vids.length){
        ops+='<select data-vsel="'+i+'">'+opts+'</select>';
        ops+='<button data-play="'+i+'" title="播放选中画质">播放</button>';
        ops+='<button data-dl="vid" data-i="'+i+'" title="下载选中画质视频">视频↓</button>';
      }
      return '<div class="dlccard"><div class="thumb">'+thumb+badge+'</div>'+
        '<div class="cap" title="'+esc(it.name)+'">'+(esc(it.name)||'卡片 '+i)+'</div>'+
        '<div class="ops">'+ops+'</div></div>';
    }).join('');
  }
  function dlcDownload(url,name){
    /* blob 页无法可靠 <a download> 跨域资源：交给外层用 fetch→blob→下载 */
    if(!window.opener){setStatus('需从B站页面打开');return;}
    try{window.opener.postMessage({type:'biliAggDlcDownload',url:url,name:name},OPENER_ORIGIN);}
    catch(e){setStatus('下载请求失败');}
  }
  /* v5.5.3：header「UP收藏集」按钮在单UP页始终显示（不再依赖链接提取成功与否）；
     主动态页不需要，隐藏。之前依赖提取导致用户根本看不到按钮。 */
  function showHdrDlc(){
    var hd=$('#hdrDlc');if(!hd)return;
    hd.style.display=SCOPED?'':'none';
  }
  function initDlcView(){
    var dv=$('#dlcview');if(!dv)return;
    var go=$('#dlcgo'),back=$('#dlcback'),inp=$('#dlcurl');
    if(go)go.onclick=function(){
      var raw=inp&&inp.value?String(inp.value):'';
      var p=parseDlcUrl(raw);
      if(!p){
        /* v5.5.5：报错误带上"实际读到的内容"，便于判断是没读到链接还是解析失败 */
        dlcsay('链接无效（读到：'+(raw?raw.slice(0,40):'空')+'…）需含 id= 与 lottery_id=');
        return;
      }
      dlcsay('收藏集 · 正在打开…');
      actDlcView(true);fetchDlc(p.actId,p.lotteryId);
    };
    /* v5.5.7：抽出「返回图文」逻辑，供返回按钮 + 顶部 scope 标签共用 */
    function backToPosts(){
      if(!DLC_ACTIVE)return;              // 不在收藏集视图就不用切
      actDlcView(false);
      var g=$('#dlcgrid');if(g)g.innerHTML='';
      DLC_ITEMS=[];
      try{
        if(location.hash.indexOf('dlc=')>=0){
          var clean=location.href.split('#')[0]+(SCOPED?'#only='+encodeURIComponent(SCOPED)+(SCOPED_NAME?'&name='+encodeURIComponent(SCOPED_NAME):''):'');
          history.replaceState(null,'',clean);
        }
      }catch(e){}
      setStatus(SCOPED?'已返回该UP的图文动态':'已返回动态图文');
    }
    if(back)back.onclick=backToPosts;
    /* 顶部「UP图文 · xxx」标签也可点击切回图文（收藏集视图时） */
    var scopeEl=$('#scope');
    if(scopeEl){
      scopeEl.style.cursor='pointer';
      scopeEl.title='点击返回图文动态';
      scopeEl.onclick=backToPosts;
    }
    var grid=$('#dlcgrid');
    if(grid)grid.addEventListener('click',function(e){
      var b=e.target.closest?e.target.closest('button'):null;if(!b)return;
      var i=parseInt(b.getAttribute('data-i'),10),it=DLC_ITEMS[i];if(!it)return;
      if(b.getAttribute('data-dl')==='img'){dlcDownload(it.img||it.imgDl,(it.name||'card')+'.png');return;}
      if(b.getAttribute('data-dlimg')){dlcDownload(it.imgDl,(it.name||'card')+'-watermark.png');return;}
      var vids=(it.videos&&it.videos.length)?it.videos:(it.videosDl||[]);
      var sel=grid.querySelector('[data-vsel="'+i+'"]');
      var k=sel?parseInt(sel.value||'0',10):0;var u=vids[k]||'';
      if(b.getAttribute('data-play')){
        var v=grid.querySelectorAll('video')[i];if(v){v.src=u;v.play().catch(function(){});}
      }
      if(b.getAttribute('data-dl')==='vid'&&u){dlcDownload(u,(it.name||'card')+'-q'+k+'.mp4');}
    });
    /* v5.5.2：header「UP收藏集」按钮——从本页已抓到的动态里找收藏集传送门，直接进收藏集视图 */
    var hd=$('#hdrDlc');
    if(hd){
      hd.onclick=function(){
        /* v5.5.8：收藏集URL只在浏览器渲染后的DOM里(API正文只有"网页链接"文字)，
           请 opener(B站space页)扫描DOM找链接，找到后回传actId，当前页内切到收藏集标签。 */
        dlcsay('正在从动态里查找收藏集…');
        if(window.opener){
          try{window.opener.postMessage({type:'biliAggDlcDiscover'},OPENER_ORIGIN);}catch(e){}
          /* 1.5秒没回应则退回输入框 */
          setTimeout(function(){
            if(DLC_ACTIVE)return;   // 已收到结果切过去了
            actDlcView(true);
            var g=$('#dlcgrid');if(g)g.innerHTML='<div style="padding:18px;color:var(--mut);line-height:1.7">'+
              '没能从动态里自动找到收藏集链接。<br>请在上方输入框粘贴收藏集网页链接（形如 …/digital-card/home?…act_id=数字&lottery_id=数字），点「打开收藏集」。</div>';
            var ip=$('#dlcurl');if(ip)ip.focus();
          },1500);
        }else{
          actDlcView(true);
          dlcsay('需在B站页面打开本页才能自动查找');
        }
      };
      showHdrDlc();   // 数据可能已到（缓存），立即检查一次
    }
    if(DLC){actDlcView(true);fetchDlc(DLC.actId,DLC.lotteryId);}
  }

  applyView();
  initDlcView();
  $('#close').onclick=function(){window.close();};
  $('#refresh').onclick=doRefresh;
  var busy=false, noMore=false;
  var isRefreshRound=false;   // 本轮是否为「刷新」（用于刷新后回到顶部）

  /* 统一的刷新入口：置标记 + 走一遍 reset 抓取 */
  function doRefresh(){
    if(!window.opener){setStatus('请关闭此页，从B站重新打开');return;}
    busy=true;noMore=false;autoFilled=0;isRefreshRound=true;
    $('#refresh').disabled=true;$('#more').disabled=true;
    setStatusHtml('<span class="spin"></span> 正在抓取…');
    // 单UP页刷新只重抓该UP全部历史，不走主 feed
    if(SCOPED){
      beginSuRound();
      SU.state='loading';SU.err='';renderTail();
      setStatusHtml('<span class="spin"></span> 正在重新抓取该UP的全部历史图文…');
      window.opener.postMessage({type:'biliAggAuthorFetch',mid:SCOPED,name:SCOPED_NAME},OPENER_ORIGIN);return;
    }
    window.opener.postMessage({type:'biliAggRefresh'},OPENER_ORIGIN);
  }
  function requestMore(){
    if(busy||noMore)return;
    /* v4.6.0：单UP页是一次性抓完该UP全部历史的，没有"加载更多"。
       之前这里仍会向主页发 biliAggMore，导致主页去抓**主 feed**，
       把全站内容灌进单UP页 —— 这是"没完全实现目标"的直接原因之一。 */
    if(SCOPED){setStatus('该页已抓取全部历史图文');return;}
    if(!window.opener){setStatus('请关闭此页，从B站重新打开');return;}
    busy=true;$('#more').disabled=true;setStatusHtml('<span class="spin"></span> 加载更多中…');
    window.opener.postMessage({type:'biliAggMore'},OPENER_ORIGIN);
  }
  $('#more').onclick=requestMore;

  /* ===== 预加载：水位模型（v3.7.0）=====
     旧模型是「触发阈值」：剩不到 X 屏就抓一次。问题在于 X 和「一批能出几屏」没有数值关系
     —— 过滤严、卡片高的时候，一批可能不够一屏，抓完照样见底，用户看到"加载中"连转。

     新模型是「目标水位 + 刹车」：
       HIGH_WATER  = 补到几屏才停（目标水位）
       LOW_WATER   = 低于几屏才开始补（避免每滚一点就抓）
       MAX_BUFFER  = 已有多大缓冲时绝不主动抓（省流量的硬上限）
     每次判定只看「当前缓冲还差多少屏」，不关心「上批抓了多少条」，
     所以过滤规则、列数、卡片样式怎么变都自适应。 */
  /* v4.2.0：这几个值改为读 cfg，面板可调 */
  function WATER_HIGH(){ return +(cfg.waterHigh||5.0); }
  function WATER_LOW(){ return +(cfg.waterLow||4.5); }
  function MAX_BUFFER(){ return +(cfg.maxBuffer||6.0); }
  var MAX_CHAIN  = 16;     // 单次链式补取的最大批数，兜底防死循环

  function remainScreens(){
    var d=document.documentElement;
    var remain=d.scrollHeight-(d.scrollTop+d.clientHeight);
    return remain/Math.max(1,d.clientHeight);
  }
  /* 是否该补：低于低水位才补，且没超过硬上限 */
  function shouldFill(){
    if(SCOPED)return false;      // 单UP页一次性抓完，不做水位补取
    var r=remainScreens();
    return r<WATER_LOW() && r<MAX_BUFFER();
  }
  function maybePreload(){
    if(busy||noMore||!window.opener)return;
    if(shouldFill())requestMore();
  }
  var scrollTick=0;
  window.addEventListener('scroll',function(){
    if(SCOPED)return;            // 单UP页不随滚动加载
    if(busy||noMore||!window.opener)return;
    var now=Date.now();if(now-scrollTick<250)return;scrollTick=now;
    if(shouldFill())requestMore();
  },{passive:true});
  // 视口变化（拉大窗口/切视图/改列数）也可能瞬间不够内容
  window.addEventListener('resize',function(){
    // 卡宽随视口变，「是否溢出」的缓存整体作废（key 里也带卡宽，这里是防止条目无限堆积）
    invalidateMoreCache();
    setTimeout(function(){maybePreload();if(cfg.view==='cards')render();},200);
  },{passive:true});

  /* ===== 定时刷新拉新（v4.2.0）=====
     之前"到底了"之后就永久不再抓，用户感知就是"不会自动刷新"。
     现在按 cfg.autoRefreshMin 定时触发一次完整刷新（reset），能拿到新发布的动态。
     0 = 关闭。刷新时会保留当前数据直到新数据回来，不会白屏。 */
  var refreshTimer=0;
  function scheduleAutoRefresh(){
    clearInterval(refreshTimer);
    var m=+(cfg.autoRefreshMin||0);
    if(!m||m<=0)return;
    refreshTimer=setInterval(function(){
      if(busy||!window.opener)return;
      if(document.hidden)return;             // 页面在后台时跳过，省流量
      setStatusHtml('<span class="spin"></span> 自动刷新中…');
      doRefresh();
    },Math.max(60000,m*60000));
  }

  /* 把加载参数同步给外层（外层的 CFG 决定了实际抓几页） */
  function syncLoadCfg(){
    if(!window.opener)return;
    try{
      /* UP图文页不发 batchPages —— 它走 fetchAuthorAll（按 suMaxPages 翻到底），
         跟主页的「一次拉几页」无关；发过去会把动态图文页的设置改掉（跨页泄漏）。 */
      window.opener.postMessage({type:'biliAggLoadCfg',
        batchPages:SCOPED?undefined:Math.max(1,Math.min(10,+(cfg.batchPages||3))),
        autoRefreshMin:+(cfg.autoRefreshMin||0),
        /* UP 图文页：这两个参数只作用于本 mid 的抓取，不影响主聚合页 */
        scope:SCOPED?String(SCOPED):'',
        suDelay:Math.max(0,Math.min(5000,+(cfg.suDelay||300))),
        suMaxPages:+(cfg.suMaxPages||0)},OPENER_ORIGIN);   // 0=无限制，抓到该UP全部历史图文
    }catch(e){}
  }
  function setStatus(s){$('#status').textContent=s;}
  /* v5.5.1：设状态并允许内嵌 spinner HTML；调用方必须自行 esc 用户输入部分 */
  function setStatusHtml(s){var e=$('#status');if(e)e.innerHTML=s;}

  /* ===== v4.7.0：列表尾部状态条（UP 图文页专用）=====
     单UP页抓完就有限了，滚动到底既不知道「还在抓」也不知道「抓完了没」，
     刷新后有没有新东西也看不出来。tail 把这三件事写死在列表最底下。 */
  function loadSeen(){try{return JSON.parse(localStorage.getItem(SEEN_KEY)||'{}')||{};}catch(e){return{};}}
  function saveSeen(o){try{localStorage.setItem(SEEN_KEY,JSON.stringify(o));}catch(e){}}
  function fmtDT(ts){
    if(!ts)return '';
    var d=new Date(ts*1000);
    var p=function(n){return (n<10?'0':'')+n;};
    return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+' '+p(d.getHours())+':'+p(d.getMinutes());
  }
  function fmtAgoIn(ts){
    if(!ts)return '时间未知';
    var s=Math.floor(Date.now()/1000-ts);
    if(s<0)return '刚刚';
    if(s<60)return '刚刚';
    if(s<3600)return Math.floor(s/60)+'分钟前';
    if(s<86400)return Math.floor(s/3600)+'小时前';
    if(s<86400*30)return Math.floor(s/86400)+'天前';
    if(s<86400*365)return Math.floor(s/2592000)+'个月前';
    return Math.floor(s/31536000)+'年前';
  }
  function renderTail(shownArg){
    var el=$('#tail');if(!el)return;
    if(!SCOPED){el.hidden=true;el.textContent='';return;}
    var shown=(typeof shownArg==='number')?shownArg:visiblePosts().length;
    var txt='',cls='tail ';
    if(SU.state==='enriching'){
      cls+='loading';
      txt='⟳ 列表已抓完，正在补全图片与发布时间 · '+(SU.enrichDone||0)+'/'+(SU.enrichTotal||'?')+' 条（共 '+(SU.fetched||0)+' 条，当前显示 '+shown+' 条）';
    }else if(SU.state==='loading'){
      cls+='loading';
      txt='⟳ 正在抓取该UP的全部历史图文 · 第 '+(SU.page||0)+'/'+(SU.maxPages||'?')+' 页 · 已抓 '+(SU.fetched||0)+' 条（当前显示 '+shown+' 条）';
    }else if(SU.state==='error'){
      cls+='error';
      txt='⚠ 抓取中断：'+(SU.err||'未知错误')+' · 已抓 '+(SU.fetched||0)+' 条（第 '+(SU.page||0)+'/'+(SU.maxPages||'?')+' 页）· 点顶栏「刷新」可重试';
    }else if(SU.state==='done'){
      cls+='done';
      /* 与「上一次抓完」比较。必须用 SU.prevN（本轮开始前读到的旧快照）：
         onSuMsg 会先把新快照写进 localStorage，tail 再现读就变成自己跟自己比，永远「持平」。 */
      var diff='';
      if(typeof SU.prevN==='number'){
        var dn=(SU.fetched||0)-SU.prevN;
        if(dn>0)diff=' · 较上次刷新 +'+dn+' 条';
        else if(dn<0)diff=' · 较上次刷新 '+(dn)+' 条';
        else diff=' · 与上次刷新持平（无新增）';
      }
      /* 「加载完」分两层，必须分开说，否则用户以为多图/时间缺失是还没加载完：
         ① 列表层：该UP全部图文都抓到了（有限、已结束）
         ② 详情层：多图/时间/评论数逐条补，只补看过的，所以永远可能没补满 */
      txt='✓ 该UP全部图文已加载完 · 共 '+(SU.fetched||0)+' 条'+(shown!==SU.fetched?('（过滤后显示 '+shown+' 条）'):'')+diff;
      var dDone=SU.lazyBase+((SU.lazyOk||0)-(SU.lazyBaseOk||0));
      if(SU.riskStop)txt+=' · 详情补全已暂停（风控），随滚动自动重试';
      else if(SU.lazyTotal&&dDone>=SU.lazyTotal)txt+=' · 详情已全部补全';
      else if(SU.lazyTotal)txt+=' · 详情已补 '+dDone+'/'+SU.lazyTotal+'（多图与时间随滚动继续补全）';
      else if(SU.enrichFail)txt+=' · '+SU.enrichFail+' 条详情未取到（多图/时间可能不全）';
      txt+=' · 最后更新 '+(SU.latestTs?fmtAgoIn(SU.latestTs)+'（'+fmtDT(SU.latestTs)+'）':'待补全');
      if(SU.prevAt)txt+=' · 上次抓完 '+fmtDT(SU.prevAt/1000);
    }else{
      cls+='loading';
      txt='⟳ 等待主页传输数据…';
    }
    el.className=cls;el.textContent=txt;el.hidden=false;
  }
  /* 顶栏那行只报进度；「到底/中断」的完整信息由底部 tail 负责。
     su 消息比最后一批数据晚到一步，所以 apply() 与 onSuMsg() 都要调它。 */
  function syncScopedStatus(){
    if(!SCOPED)return;
    var shown=visiblePosts().length;
    setStatus(SU.state==='done'
      ?('该UP全部历史图文已抓取完毕 · 共 '+SU.fetched+' 条 · 显示 '+shown+' 条')
      :(SU.state==='enriching'
        ?('<span class="spin"></span> 正在补全图片与发布时间 · '+SU.enrichDone+'/'+SU.enrichTotal+' 条')
        :(SU.state==='error'
          ?('抓取中断：'+(SU.err||'未知错误')+' · 已抓 '+SU.fetched+' 条')
          :('<span class="spin"></span> 正在抓取该UP的全部历史图文… · 已抓 '+SU.fetched+' 条 · 显示 '+shown+' 条'))));
  }
  /* 一轮抓取开始：读回上一轮抓完的快照，供 done 算「新增几条」 */
  /* ===== 滚动懒补：单一泵调度（v4.8.1 重写）=====
     v4.8.0 有两套互相抵消的计时器：per-id 退避（5~60s）+ 风控兜底定时器（3.5s）。
     兜底定时器把 id 塞回队列，lazyFlush 又按「未到期」把它们全过滤掉 → 永远发不出去，
     表现就是 tail 数字停住不动。外层已经有 riskUntil（全局冷却）和 busy（并发闸），
     内层不需要再自己退避 —— 只做一个泵：在途回执回来就发下一批，风控就按回执给的
     waitMs 等，等完继续。没有任何 per-id 永久状态，也就没有永久封死。 */
  var lazyIO=null,lazyVis={},lazyPending=false,lazyPumpT=0,lazyWatchT=0;
  var LAZY_BATCH=6,LAZY_GAP=350,LAZY_WATCHDOG=15000;
  function isEnriched(id){
    for(var i=0;i<ALL.length;i++){ if(ALL[i].id===id)return !!ALL[i].enriched; }
    return true;   // 数据里找不到就不打扰
  }
  function lazyTargets(){
    /* 优先补「正在看的」，其次补还没补的（用户不滚动也能推进到底） */
    var out=[],seen={};
    Object.keys(lazyVis).forEach(function(id){ if(!isEnriched(id)){out.push(id);seen[id]=1;} });
    for(var i=0;i<ALL.length&&out.length<LAZY_BATCH;i++){
      var p=ALL[i];
      if(p.enriched||seen[p.id])continue;
      out.push(p.id);
    }
    return out;
  }
  function lazyPump(){
    clearTimeout(lazyPumpT);
    if(!SCOPED||!window.opener)return;
    if(lazyPending)return;                 // 在途，等回执
    var ids=lazyTargets();
    if(!ids.length){
      clearTimeout(lazyWatchT);
      renderTail();                        // 全补完，tail 显示「详情已全部补全」
      return;
    }
    lazyPending=true;
    try{window.opener.postMessage({type:'biliAggSuEnrich',mid:String(SCOPED),ids:ids.slice(0,LAZY_BATCH)},OPENER_ORIGIN);}catch(e){}
    /* 看门狗：外层万一没回执（消息丢了/页面被挂起），15s 后自己放开闸门重发。
       否则一次丢包就永久卡住 —— 这是这次死锁的另一半原因。 */
    clearTimeout(lazyWatchT);
    lazyWatchT=setTimeout(function(){
      if(!lazyPending)return;
      lazyPending=false;
      SU.watchdog=(SU.watchdog||0)+1;
      lazyPump();
    },LAZY_WATCHDOG);
  }
  function lazySchedule(wait){
    clearTimeout(lazyPumpT);
    lazyPumpT=setTimeout(lazyPump,Math.max(60,wait|0));
  }
  function onLazyReply(d){
    lazyPending=false;
    clearTimeout(lazyWatchT);
    SU.lazyOk=(SU.lazyOk||0)+(d.lazyOk||0);
    SU.lazyFail=(SU.lazyFail||0)+(d.lazyFail||0);
    /* 赋值而非累积 OR：风控解除时 d.risk=false，累积写法会让 tail 永远停在「已暂停」 */
    SU.riskStop=!!d.risk;
    SU.riskWaitMs=d.risk?(Math.max(0,+d.waitMs||0)):0;
    if(typeof d.remaining==='number')SU.remaining=d.remaining;
    renderTail();
    if(d.risk)lazySchedule(SU.riskWaitMs+600);        // 按外层给的冷却时间等，到点继续
    else lazySchedule(LAZY_GAP);                      // 正常节奏接着抽下一批
  }
  function observeLazy(){
    if(!SCOPED)return;
    if(!('IntersectionObserver' in window)){lazyPump();return;}
    if(!lazyIO){
      /* 永不 unobserve：进视口就把 id 记进集合（幂等），补没补由 lazyTargets 现算。
         旧实现「回调即 unobserve + __obs 永久标记」= 失败一次就再也不问。 */
      lazyIO=new IntersectionObserver(function(es){
        var hit=false;
        es.forEach(function(en){
          if(!en.isIntersecting)return;
          var id=en.target.getAttribute('data-id');
          if(id){lazyVis[id]=1;hit=true;}
        });
        if(hit)lazySchedule(260);
      },{rootMargin:'400px 0px'});
    }
    /* 两种视图都要盯。卡片节点带 data-id；瀑布流节点只有 data-i（IMG 下标），
       所以瀑布流要把 data-id 现补上再观察 —— 详情是按图文 id 取的。 */
    if(cfg.view==='cards'){
      Array.prototype.forEach.call(document.querySelectorAll('.card[data-id]'),function(el){
        if(el.__obs)return;el.__obs=1;lazyIO.observe(el);
      });
    }else{
      Array.prototype.forEach.call(document.querySelectorAll('.pic[data-i]'),function(el){
        var o=IMG[parseInt(el.getAttribute('data-i'),10)];
        if(!o||!o.id)return;
        el.setAttribute('data-id',o.id);
        if(el.__obs)return;el.__obs=1;lazyIO.observe(el);
      });
    }
    lazySchedule(400);
  }
    function beginSuRound(){
    var old=loadSeen()[String(SCOPED)];
    SU.prevN=old&&typeof old.n==='number'?old.n:null;
    SU.prevAt=old&&old.at?old.at:0;
    lazyPending=false;clearTimeout(lazyWatchT);clearTimeout(lazyPumpT);
  }
  function onSuMsg(d){
    if(String(d.mid||'')!==String(SCOPED))return;
    /* 'lazy' 是滚动补全的回执：**必须在这里 return**。
       主状态（loading/enriching/done/error）由抓取流程管，lazy 只带计数回来；
       若让它继续往下走，SU.state 会被写成 'lazy'，tail 直接退回「等待主页传输数据」。
       （v4.8.1 打补丁时就漏了这行 return，症状一模一样。） */
    if(d.state==='lazy'){
      if(d.latestTs)SU.latestTs=d.latestTs;   // 补出真实时间后要能把「待补全」刷成实际时间
      onLazyReply(d);   // 泵/看门狗/风控等待都在里面（riskStop 必须赋值不能累积 OR）
      return;
    }
    SU.state=d.state||SU.state;
    if(typeof d.page==='number')SU.page=d.page;
    if(typeof d.maxPages==='number')SU.maxPages=d.maxPages;
    if(typeof d.fetched==='number')SU.fetched=d.fetched;
    if(d.latestTs)SU.latestTs=d.latestTs;
    if(typeof d.enrichDone==='number')SU.enrichDone=d.enrichDone;
    if(typeof d.enrichTotal==='number')SU.enrichTotal=d.enrichTotal;
    if(typeof d.enrichFail==='number')SU.enrichFail=d.enrichFail;
    if(typeof d.riskStop==='boolean')SU.riskStop=d.riskStop;
    if(typeof d.lazyTotal==='number'){SU.lazyTotal=d.lazyTotal;SU.lazyBase=d.enrichOk||0;SU.lazyBaseOk=SU.lazyOk||0;}
    SU.err=d.err||'';
    /* 快照读写语义（简单才不会错）：
       - 每收到一次 loading 就重读上一轮快照。快照只在 done 时写，
         所以同一轮里重复读也拿到同一个旧值，天然幂等（别加去重键，
         加了反而会漏读下一轮 —— 实测踩过）。
       - done 只写新快照，绝不回头改 prevN。
       于是 done 里的 diff 恒等于「本轮 vs 上一轮」。 */
    if(d.state==='loading')beginSuRound();
    if(SU.state==='done'){
      var o=loadSeen();o[String(SCOPED)]={n:SU.fetched,ts:SU.latestTs,at:Date.now()};saveSeen(o);
      lazySchedule(600);   // 列表抓完即启动懒补泵（用户不滚动也能推进到底）
    }
    syncScopedStatus();
    renderTail();
  }
  var autoFilled=0;                 // 本轮已自动补了几批
  /* ===== 头部（顶栏+筛选栏）自动收起 + 左上角浮动按钮（v5.0.0）=====
     顶栏和筛选栏在页面顶部，往下滚就看不见了，想改列数/切视图/调筛选得先滚回顶部。
     规则：
       向下滚过阈值 → 头部收起（sticky + translateY，不脱离文档流，内容不会跳动）
       向上滚        → 立刻展开（符合"想看了"的直觉）
       点左上角按钮  → 手动展开并**锁住**，直到用户再次向下滚才恢复自动收起
     "锁住"这步不能省：没有它，展开动作本身带来的位置变化会被滚动判定立刻收回去。
     （HDR / HDR_* 常量声明在文件顶部，见 SU 旁边那段。） */
  function hdrEls(){
    return {hdr:document.getElementById('hdr'),fab:document.getElementById('fab')};
  }
  function hdrApply(){
    var e=hdrEls();
    if(!e.hdr||!e.fab)return;
    e.hdr.classList.toggle('hid',HDR.hidden);
    e.fab.classList.toggle('on',HDR.hidden);
    e.fab.setAttribute('aria-hidden',HDR.hidden?'false':'true');
  }
  function hdrHide(){ if(HDR.hidden)return; HDR.hidden=true; HDR.manual=false; hdrApply(); }
  function hdrShow(manual){
    if(!HDR.hidden&&!manual)return;
    HDR.hidden=false; HDR.manual=!!manual; hdrApply();
  }
  function onHdrScroll(){
    var y=window.pageYOffset||document.documentElement.scrollTop||0;
    var dy=y-HDR.lastY;
    HDR.lastY=y;
    /* v5.4.6 源头修复：任何改变页面高度的操作（展开筛选面板/切tab/render/展开全文/改列数…）
       都会让浏览器自动调整滚动位置，那不是用户想收工具栏。检测到文档高度刚变化就忽略本次滚动。
       一次只忽略变化那一下（lastH随即更新），真实连续滚动（高度不变）照常累加，不影响正常使用。 */
    var h=document.documentElement.scrollHeight||document.body.scrollHeight||0;
    if(HDR.lastH&&Math.abs(h-HDR.lastH)>24){HDR.lastH=h;HDR.downAcc=0;return;}
    HDR.lastH=h;
    /* v5.4.5：冻结窗内只跟踪位置、不累计向下滚动（切tab/手动展开/点筛选后的短暂保护） */
    if(Date.now()<HDR.holdUntil){HDR.downAcc=0;return;}
    if(y<HDR_START){                       // 回到顶部附近：头部必须可见
      HDR.downAcc=0;
      if(HDR.hidden){HDR.hidden=false;HDR.manual=false;hdrApply();}
      return;
    }
    // 只累计向下；向上滚什么都不做（沉浸感优先，展开交给按钮）
    if(dy>0)HDR.downAcc+=dy;
    else if(dy<0)HDR.downAcc=0;
    if(!HDR.hidden){
      // 用户主动展开的，要向下滚更多才肯收，避免点完立刻又缩回去
      var need=HDR.manual?HDR_DOWN*2:HDR_DOWN;
      if(HDR.downAcc>=need){ hdrHide(); HDR.downAcc=0; }
    }
  }
  var hdrTick=0;
  window.addEventListener('scroll',function(){
    var now=Date.now(); if(now-hdrTick<100)return; hdrTick=now; onHdrScroll();
  },{passive:true});
  function bindHeader(){
    var e=hdrEls();
    if(!e.hdr||!e.fab)return;
    e.fab.onclick=function(ev){
      ev.stopPropagation();
      hdrShow(true);                        // 手动展开并锁住
      HDR.downAcc=0;HDR.lastY=window.pageYOffset||0;
      HDR.holdUntil=Date.now()+800;         // v5.4.5：展开后短暂冻结，防展开位移被当成向下滚
    };
    /* v5.4.6：工具栏(#hdr)内的任何操作都刷新冻结窗——筛选/切tab/列数/视图/搜索等
       都会改布局，统一在这里兜底，避免逐个操作点补冻结窗漏掉。 */
    if(e.hdr)e.hdr.addEventListener('click',function(){
      HDR.holdUntil=Date.now()+800; HDR.downAcc=0;
    },true);
    /* 手动展开后，点到头部和浮动按钮以外就收起。
       用监听而不是全屏遮罩：遮罩会把卡片点击/大图/右键菜单一起吞掉。 */
    document.addEventListener('click',function(ev){
      if(!(HDR.manual&&!HDR.hidden))return;
      var e2=hdrEls();
      if(e2.hdr&&e2.hdr.contains(ev.target))return;
      if(e2.fab&&e2.fab.contains(ev.target))return;
      hdrHide();
    },true);
    hdrApply();
  }
  function setStatus(s){$('#status').textContent=s;}
  /* v5.5.1：设状态并允许内嵌 spinner HTML；调用方必须自行 esc 用户输入部分 */
  function setStatusHtml(s){var e=$('#status');if(e)e.innerHTML=s;}
  /* 这里曾有第二份 needFill()/autoFilled/MAX_CHAIN=12 的重复定义。
     var 声明后者生效，于是把上面唯一的 MAX_CHAIN=16 悄悄改回了 12（v3.7.0 起一直是错的）。
     needFill 本身早已无人调用（水位模型用 remainScreens/shouldFill），一并删除。
     MAX_CHAIN 现在只在一处定义，要改就改那一处。 */
  /* 记录当前视口锚点：第一个完全可见的卡片 + 它相对视口顶部的偏移。
     数据增量更新后按锚点还原滚动位置，用户正在看的内容不会被新卡片顶下去。 */
  /* 视口锚点：两种视图都要保持，否则新数据插到顶部时用户正在看的内容会被推走。
     卡片按 data-id 认，瀑布流按 data-k（图片 URL）认。 */
  function captureAnchor(){
    var cards=cfg.view==='cards';
    var sel=cards?'.cardgrid .card':'.pic';
    var els=document.querySelectorAll(sel);
    if(!els.length)return null;
    for(var i=0;i<els.length;i++){
      var r=els[i].getBoundingClientRect();
      if(r.bottom>4){                    // 第一个还露出一点点的元素
        var key=cards?els[i].getAttribute('data-id'):els[i].getAttribute('data-k');
        if(!key)return null;
        return {key:key,offset:r.top,kind:cards?'card':'pic'};
      }
    }
    return null;
  }
  function restoreAnchor(a){
    if(!a)return;
    var sel=a.kind==='card'
      ?'.cardgrid .card[data-id="'+String(a.key).replace(/"/g,'')+'"]'
      :'.pic[data-k="'+String(a.key).replace(/"/g,'')+'"]';
    var el=document.querySelector(sel);
    if(!el)return;
    var dy=el.getBoundingClientRect().top-a.offset;
    if(Math.abs(dy)>2)window.scrollBy(0,dy);
  }

  /* v4.6.0：第 5 个参数 replace —— 单UP页每页推送都是「这份就是全部已抓到的」，
     直接整体替换，不做追加（避免同一批数据被重复合并）。 */
  function apply(posts,done,fromCache,more,replace){
    var anchor=fromCache?null:captureAnchor();
    ALL=posts||[];
    /* v5.5.2：数据到达后检查是否有收藏集传送门，有则显示 header「UP收藏集」按钮 */
    if(SCOPED&&typeof showHdrDlc==='function')showHdrDlc();
    // 「只看该UP」页不写共享缓存，否则会把原聚合页的数据覆盖成单个UP的
    if(!fromCache){if(!SCOPED){try{localStorage.setItem(KEY,JSON.stringify({t:Date.now(),posts:ALL}));}catch(err){}}lastT=Date.now();}
    render();
    if(anchor)restoreAnchor(anchor);   // 增量更新后把视口钉回原来那张卡
    if(done){
      busy=false;noMore=!!more;$('#refresh').disabled=false;$('#more').disabled=noMore;
      // 单UP页按过滤后的条数报数，否则显示「共4条」但只有2张卡，看着像丢了内容
      var shown=SCOPED?visiblePosts().length:ALL.length;
      /* 单UP页：顶部一行只报进度，「到底/加载中/中断」由列表底部 tail 负责 ——
         两处分工，不要都写完整句子（用户反馈过顶栏那行滚到底就看不见了）。 */
      if(SCOPED){syncScopedStatus();renderTail();}
      else setStatus(noMore?('共 '+shown+' 条图文 · 已到底'):('共 '+shown+' 条图文 · 继续下滑将自动加载更多'));
      /* 链式补水位：一批回来立刻量缓冲，还没到 HIGH_WATER 就接着抓，
         直到够了或到底或超上限。这是自适应模型的执行端 ——
         不关心"这批抓了多少条"，只关心"现在够不够几屏"。 */
      /* 刷新后把视口带回顶部，让用户看到新拉到的内容。
         只在本轮是"刷新"（而不是"加载更多"）时做，避免打断阅读。 */
      if(isRefreshRound){
        isRefreshRound=false;
        try{window.scrollTo(0,0);}catch(e){}
      }
      if(!noMore){
        autoFilled++;
        var water=remainScreens();
        if(autoFilled<MAX_CHAIN&&water<WATER_HIGH()&&water<MAX_BUFFER()){
          // 越接近见底越急：缓冲不到半屏时不等，否则给点喘息让渲染落定
          var delay=water<0.5?0:120;
          setTimeout(function(){if(!busy&&!noMore)requestMore();},delay);
        }else{
          autoFilled=0;                 // 水位够了，重置计数，下次下滑重新计
        }
      }
    }
  }
  window.addEventListener('message',function(e){
    var d=e.data;if(!d||typeof d!=='object')return;
    /* v5.4.7 安全：只接受 opener（我们所在的 B 站页面）发来的消息，
       其它窗口注入的假状态/假数据一律忽略。 */
    if(!window.opener||e.source!==window.opener)return;
    /* v5.5.8：外层从B站页面DOM扫到的收藏集链接 → 当前页内切收藏集标签并抓取 */
    if(d.type==='biliAggDlcDiscoverResult'){
      if(d.ok&&d.actId&&d.lotteryId){actDlcView(true);fetchDlc(d.actId,d.lotteryId);}
      return;
    }
    /* v5.5.0 收藏集数据回传 */
    if(d.type==='biliAggDlcResult'){
      if(!d.ok){dlcsay('加载失败：'+(d.err||'未知错误'));return;}
      DLC_ITEMS=(d.items||[]).slice(0);
      renderDlc(d.name||'收藏集',DLC_ITEMS);
      return;
    }
    if(d.type==='biliAggStatus')setStatus(esc(d.text));
    if(d.type==='biliAggSu')onSuMsg(d);
    if(d.type==='biliAggData'){
      /* v4.6.0：单UP页只吃 scope 匹配的数据。
         否则主页任何一次主 feed 推送都会灌进单UP页（之前就是这个症状：
         单UP页里冒出别人的内容 / 数量对不上）。 */
      if(SCOPED && String(d.scope||'')!==SCOPED) return;
      apply(d.posts,d.done,false,d.noMore,true);
    }
    if(d.type==='biliAggLikeResult'){
      if(!d.ok){say('点赞失败：'+(d.err||''));render();}   // 失败则回滚
    }
    if(d.type==='biliAggCommentsResult'){
      if(d.ok)renderComments(d.replies);
      else $('#cmtlist').innerHTML='<div style="padding:20px;text-align:center;color:var(--mut)">评论加载失败：'+esc(d.err||'')+'</div>';
    }
    if(d.type==='biliAggReplyResult'){
      $('#cmtsend').disabled=false;
      if(d.ok){$('#cmtinput').value='';say('评论发送成功');
        if(window.opener&&cmtPost)window.opener.postMessage({type:'biliAggComments',oid:cmtPost.commentId,ctype:cmtPost.commentType},OPENER_ORIGIN);
      }else say('评论发送失败：'+(d.err||''));
    }
  });
  /* v4.7.0：设置页按页面类型分区。UP 图文页没有「水位/一次拉几页」的概念
     （它一次性翻到底），改成「页间延迟/最多翻几页」；主聚合页反之。 */
  function syncScopePane(){
    Array.prototype.forEach.call(document.querySelectorAll('[data-scope]'),function(el){
      var want=el.getAttribute('data-scope');
      el.hidden=SCOPED?(want!=='su'):(want!=='main');
    });
    var ih=$('#iohint');
    if(ih)ih.textContent=SCOPED
      ?'本页（UP 图文）的过滤、作者、设置各自单独保存，不影响动态图文页。改动立即生效并记住；下次抓取用新参数。'
      :'改动立即生效并记住。「到底」后间隔 1 分钟会自动重探游标。';
  }
  if(SCOPED){
    // 单UP页只吃主页推来的数据：不读也不轮询共享缓存，避免把全量数据灌进来
    $('#scope').textContent='UP图文 · '+(SCOPED_NAME||SCOPED);
    /* 标签页标题要短：浏览器标签宽度有限，长UP名会把标题截没。
       统一「UP图文 · <名字>」，名字超过 8 字就截断加省略号。 */
    (function(){
      var nm=SCOPED_NAME||'只看该UP';
      var short=nm.length>8?nm.slice(0,8)+'…':nm;
      document.title='UP图文 · '+short;
    })();
    $('#more').disabled=true;   // 一次性抓完全部历史，不需要分页加载
    /* v5.5.2：单UP页恢复显示排序条——「出现」=按抓取顺序(opus id)，「时间」=按发布时间倒序。
       时间排序在 visiblePosts() 里对单UP页就地重排，不动外层共享排序。 */
    setStatusHtml('<span class="spin"></span> 正在抓取 '+(esc(SCOPED_NAME||'该UP')+' 的全部历史图文…'));
    beginSuRound();                        // 本轮 done 时要算「新增几条」
    SU.state='loading';renderTail();       // 首帧就在底部给出 loading 态，不要空着
    syncScopePane();
    if(window.opener){try{window.opener.postMessage({type:'biliAggAuthorFetch',mid:SCOPED,name:SCOPED_NAME},OPENER_ORIGIN);}catch(e){}}
  }else{
    setInterval(function(){try{var r=localStorage.getItem(KEY);if(!r)return;var o=JSON.parse(r);
      if(o.t>lastT){lastT=o.t;apply(o.posts,true,true);}}catch(err){}},2000);
    try{var r=localStorage.getItem(KEY);if(r){var o=JSON.parse(r);lastT=o.t;apply(o.posts,true,true);}
      else setStatus('等待B站页面传输数据…');}catch(e){setStatus('等待B站页面传输数据…');}
  }
})();
</script></body></html>`;

  let aggWin = null;          // 主聚合页（右下角按钮开的那一个）
  let aggWins = [];           // 所有聚合页，含卡片「图文」新开的单UP页
  function eachWin(cb) {
    aggWins = aggWins.filter((w) => w && !w.closed);
    aggWins.forEach((w) => { try { cb(w); } catch (e) {} });
  }
  function saveData(posts) {
    try { localStorage.setItem(CFG.DATA_KEY, JSON.stringify({ t: Date.now(), posts })); }
    catch (e) {}
  }
  function notify(text, posts, done, noMore) {
    if (!aggWins.some((w) => w && !w.closed)) return;
    if (posts) saveData(posts);                       // 缓存始终是全量，单UP页不写不读
    eachWin((w) => {
      if (text) w.postMessage({ type: 'biliAggStatus', text }, '*');
      if (posts) w.postMessage({ type: 'biliAggData', posts, done: !!done, noMore: !!noMore }, '*');
    });
  }
  function doFetch(reset) {
    fetchBatch((msg, found, done, noMore) => notify(msg, found, done, noMore), reset !== false);
  }
  /* hash 传作用域：blob 页 URL 也能带 #，内层初始化时读一次，比 postMessage 更不会丢消息 */
  function openAggPage(hash) {
    const blob = new Blob([STANDALONE_HTML], { type: 'text/html;charset=utf-8' });
    const w = window.open(URL.createObjectURL(blob) + (hash || ''), '_blank');
    if (!w) { alert('请允许弹出窗口后重试'); return null; }
    aggWins.push(w);
    return w;
  }
  function openAggregator() {
    if (aggWin && !aggWin.closed) { aggWin.focus(); return; }
    aggWin = openAggPage('');
    if (!aggWin) return;
    // 打开前先读用户上次选择的排序模式，避免首屏用错策略
    try {
      const raw = localStorage.getItem('bili_opus_agg_filter');
      if (raw) {
        const c = JSON.parse(raw);
        setOrderMode(c.orderMode === 'time' ? 'time' : 'append');
      }
    } catch (e) {}
    setTimeout(doFetch, 400);
  }
  /* v5.4.7 安全：只接受「本脚本打开的聚合页」发来的消息。
     e.source 必须是 aggWins 里的窗口引用——恶意网页即使拿到 window 引用也进不来。
     blob 页 origin 继承 bilibili.com，但单靠 origin 不够（同源恶意页可伪造），故用窗口引用白名单。 */
  function isOurAgg(source){
    if(!source)return false;
    try{return aggWins.some((w)=>w&&!w.closed&&w===source);}catch(e){return false;}
  }
  window.addEventListener('message', (e) => {
    if (!e.data || typeof e.data!=='object') return;
    if(!isOurAgg(e.source))return;   // 来源不是我们开的聚合页 → 一律忽略
    /* 卡片「图文」按钮：新开一个聚合页，只看该UP。blob 页自己开窗会被拦，必须由这个 https 主页代理。 */
    if (e.data.type === 'biliAggOpenAuthor' && e.data.mid) {
      const mid = String(e.data.mid), name = String(e.data.name || '');
      const wn = e.data.winName ? String(e.data.winName) : '';
      const blob = new Blob([STANDALONE_HTML], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob) +
        '#only=' + encodeURIComponent(mid) + '&name=' + encodeURIComponent(name);
      // 内层点击时已用用户手势开好同名空白窗；这里按名字导航，避开「消息处理器里开窗被弹窗拦截」
      const w = wn ? window.open(url, wn) : window.open(url, '_blank');
      if (w && aggWins.indexOf(w) < 0) aggWins.push(w);
      return;
    }
    /* v5.5.8：聚合页请求「从本页DOM发现收藏集链接」。
       收藏集URL只存在于浏览器渲染后的<a href>里(API正文只有"网页链接"文字)，
       所以必须由这个B站主页(有完整DOM)扫描，再把actId/lotteryId回传并新开标签页。 */
    if (e.data.type === 'biliAggDlcDiscover') {
      let found = null;
      /* v5.5.9：优先读 localStorage 缓存(链接滚出视口后DOM里就没了)，再扫当前DOM */
      try{
        const cache=JSON.parse(localStorage.getItem('bili_opus_agg_dlc_links')||'{}');
        const keys=Object.keys(cache);
        if(keys.length){const p=String(cache[keys[0]]).split(',');if(p.length===2)found={actId:p[0],lotteryId:p[1]};}
      }catch(err){}
      if(!found){
        const anchors = document.querySelectorAll('a[href]');
        for (let i = 0; i < anchors.length; i++) {
          const h = anchors[i].href || '';
          if (h.indexOf('act_id=') < 0 || h.indexOf('lottery_id=') < 0) continue;
          const a = h.match(/[?&](?:id|act_id)=(\d+)/), l = h.match(/[?&]lottery_id=(\d+)/);
          if (a && l) { found = { actId: a[1], lotteryId: l[1] }; break; }
        }
      }
      /* 不新开浏览器标签页——把找到的actId回传给当前聚合页，由它切到内部的「收藏集」标签视图 */
      try {
        e.source.postMessage(Object.assign({ type: 'biliAggDlcDiscoverResult', ok: !!found }, found || {}), OPENER_ORIGIN);
      } catch (err) {}
      return;
    }
    /* v5.5.0 收藏集视图：开一个带 #dlc=actId,lotteryId 的聚合页 */
    if (e.data.type === 'biliAggOpenDlc' && e.data.actId && e.data.lotteryId) {
      const aid = String(e.data.actId), lid = String(e.data.lotteryId);
      if (!/^\d+$/.test(aid) || !/^\d+$/.test(lid)) return;
      const wn = e.data.winName ? String(e.data.winName) : '';
      const blob = new Blob([STANDALONE_HTML], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob) + '#dlc=' + aid + ',' + lid;
      const w = wn ? window.open(url, wn) : window.open(url, '_blank');
      if (w && aggWins.indexOf(w) < 0) aggWins.push(w);
      return;
    }
    /* 单UP页请求抓该UP全部历史图文：只回给发起的窗口 */
    if (e.data.type === 'biliAggAuthorFetch' && e.data.mid && e.source) {
      const mid = String(e.data.mid);
      /* 同一 UP 重复请求（刷新/重开）时把 target 换到新窗口，
         否则懒补会把数据推回已经关掉的老窗口。 */
      if (SU_FEED[mid]) SU_FEED[mid].target = e.source;
      fetchAuthorAll(mid, e.source, String(e.data.name || ''));
      return;
    }
    /* UP 图文页滚动懒补：只补用户真正看到的这几张卡 */
    if (e.data.type === 'biliAggSuEnrich' && e.data.mid) {
      enrichIds(String(e.data.mid), e.data.ids || []);
      return;
    }
    /* 内层切换排序模式时同步过来 —— 排序发生在外层 fetchBatch 的 sortPosts() 里。
       append 模式下后续批次直接追加末尾，永不重排，滚动位置才绝对稳定。 */
    if (e.data.type === 'biliAggOrderMode') { setOrderMode(e.data.mode); return; }
    /* 内层改了「一次拉几页」，同步到外层 CFG —— 实际发请求的是外层 */
    if (e.data.type === 'biliAggLoadCfg') {
      /* UP图文页不发 batchPages；这里再兜一层，undefined/非法值一律不动主页配置 */
      var bp = parseInt(e.data.batchPages, 10);
      if (bp >= 1 && bp <= 10) CFG.batchPages = bp;
      /* UP 图文页同步过来的抓取参数：按 mid 存，互不干扰 */
      if (e.data.scope) {
        SU_CFG[String(e.data.scope)] = {
          delayMs: +e.data.suDelay || 300,
          maxPages: +(e.data.suMaxPages||0),   // 0=无限制
        };
      }
      return;
    }
    if (e.data.type === 'biliAggRefresh') doFetch(true);
    if (e.data.type === 'biliAggMore') doFetch(false);
    // 独立页请求打开原图文：由正常 https 页面打开，避免 blob 页被拦成 about:blank
    if (e.data.type === 'biliAggOpen' && e.data.url) {
      /* v5.4.7 安全：只开 bilibili.com 的链接，杜绝被诱导打开钓鱼站 */
      try{
        var ou=new URL(String(e.data.url),location.href);
        if(ou.protocol==='https:'&&/(^|\.)bilibili\.com$/.test(ou.hostname)){
          window.open(ou.href,'_blank','noopener,noreferrer');
        }
      }catch(err){}
    }
    // ===== 点赞 / 评论代理（独立页 blob 无 cookie，由主页带登录态调 API）=====
    var d = e.data;
    /* v5.5.0 收藏集详情代理：blob 页请求收藏集卡片(图片+视频)，由主页调 API。
       act_id/lottery_id 必须是纯数字，杜绝被拼接进 URL 做注入。 */
    if (d.type === 'biliAggDlcFetch') {
      var aid = String(d.actId || ''), lid = String(d.lotteryId || '');
      if (!/^\d+$/.test(aid) || !/^\d+$/.test(lid)) {
        notify2('biliAggDlcResult', { ok: false, err: '收藏集参数无效' }); return;
      }
      var durl = 'https://api.bilibili.com/x/vas/dlc_act/lottery_home_detail?act_id=' +
        encodeURIComponent(aid) + '&lottery_id=' + encodeURIComponent(lid);
      request(durl)
        .then((r) => {
          var items = (((r.data || {}).item_list) || []).map(function(it){
            var c = it.card_info || {};
            return {
              name: c.card_name || '', type: c.card_type || 0,
              img: c.card_img || '', imgDl: c.card_img_download || '',
              videos: (c.video_list || []).slice(0), videosDl: (c.video_list_download || []).slice(0),
            };
          });
          notify2('biliAggDlcResult', { ok: r.code === 0, name: (r.data||{}).name || '', items: items, err: r.code === 0 ? '' : (r.message || '失败') });
        })
        .catch((err) => notify2('biliAggDlcResult', { ok: false, err: err.message }));
      return;
    }
    /* v5.5.0 收藏集图片/视频下载代理：fetch 成 blob 再下载，绕开跨域 <a download> 失效。
       URL 白名单：仅 https + bilibili.com 及其 CDN，杜绝被诱导下载任意资源。 */
    if (d.type === 'biliAggDlcDownload') {
      try{
        var du=new URL(String(d.url||''),location.href);
        if(du.protocol!=='https:'||!(/(^|\.)bilibili\.com$/.test(du.hostname)||/(^|\.)hdslb\.com$/.test(du.hostname)||/(^|\.)bilivideo\.com$/.test(du.hostname)||/(^|\.)akamaized\.net$/.test(du.hostname))){
          notify2('biliAggStatus',{text:'下载链接不合法'});return;
        }
        fetch(du.href,{credentials:'omit',headers:{Referer:'https://www.bilibili.com/'}})
          .then(function(r){if(!r.ok)throw new Error('HTTP '+r.status);return r.blob();})
          .then(function(bl){
            var url=URL.createObjectURL(bl),a=document.createElement('a');
            a.href=url;a.download=String(d.name||'download');
            document.body.appendChild(a);a.click();
            setTimeout(function(){URL.revokeObjectURL(url);a.remove();},2000);
          })
          .catch(function(err){notify2('biliAggStatus',{text:'下载失败：'+err.message});});
      }catch(err){notify2('biliAggStatus',{text:'下载链接无效'});}
      return;
    }
    if (d.type === 'biliAggLike') {
      var csrf = getCsrf();
      if (!csrf) { notify2('biliAggLikeResult', { ok: false, err: '未登录或读不到 csrf' }); return; }
      postReq('https://api.bilibili.com/x/dynamic/feed/dyn/thumb?csrf=' + csrf,
        { dyn_id_str: String(d.id), up: d.up || 1, spmid: '333.1369.0.0', from_spmid: '333.999.0.0' }, true)
        .then((r) => notify2('biliAggLikeResult', { ok: r.code === 0, code: r.code, err: r.code === 0 ? '' : (r.message || '失败'), id: d.id, up: d.up }))
        .catch((err) => notify2('biliAggLikeResult', { ok: false, err: err.message }));
    }
    if (d.type === 'biliAggComments') {
      // 读取评论：type=11(动态), oid=comment_id
      var url = 'https://api.bilibili.com/x/v2/reply/main?type=' + (d.ctype || 11) +
        '&oid=' + encodeURIComponent(d.oid) + '&mode=3&next=0&ps=20';
      request(url)
        .then((r) => {
          var replies = ((r.data || {}).replies || []).map((rp) => ({
            rpid: rp.rpid, name: (rp.member || {}).uname || '用户',
            face: (rp.member || {}).avatar || '', text: (rp.content || {}).message || '',
            time: rp.ctime || 0, like: rp.like || 0,
          }));
          notify2('biliAggCommentsResult', { ok: r.code === 0, replies: replies, err: r.code === 0 ? '' : (r.message || '') });
        })
        .catch((err) => notify2('biliAggCommentsResult', { ok: false, replies: [], err: err.message }));
    }
    if (d.type === 'biliAggReply') {
      var csrf2 = getCsrf();
      if (!csrf2) { notify2('biliAggReplyResult', { ok: false, err: '未登录或读不到 csrf' }); return; }
      postReq('https://api.bilibili.com/x/v2/reply/add', {
        type: d.ctype || 11, oid: d.oid, message: d.message, plat: 1, csrf: csrf2,
      }, false)
        .then((r) => notify2('biliAggReplyResult', { ok: r.code === 0, err: r.code === 0 ? '' : (r.message || '发送失败') }))
        .catch((err) => notify2('biliAggReplyResult', { ok: false, err: err.message }));
    }
  });
  function notify2(type, payload) {
    eachWin((w) => { try { w.postMessage(Object.assign({ type: type }, payload), '*'); } catch (e) {} });
  }
  /* ===== v5.3.1：页内 tab 入口（克隆真实 tab，不再硬塞按钮）=====
     v5.3.0 的教训：自己造的 <button> 没 B 站的图标/结构/激活态，而且插在「投稿」文字节点后面，
     把「投稿 999+」劈成「投稿 | 图文聚合 | 999+」，看着像外挂。
     现在改成：找到完整 tab 项 → 整块 cloneNode → 只换图标和文字 → 插在它后面。
     这样 class/结构/样式/间距全继承，徽标数字也跟着原 tab 不分离。 */
  /* 找「完整 tab 项」：先找文字匹配元素，再向上走到父节点有多个 tab 兄弟的那一层 */
  function findTabItem(label) {
    const all = document.querySelectorAll('a,button,span,div,li');
    const cands = [];
    for (const el of all) {
      const t = (el.textContent || '').trim();
      if (!(t === label || (t.indexOf(label) === 0 && /^[\s\d.+万]+$/.test(t.slice(label.length))))) continue;
      const r = el.getBoundingClientRect();
      if (r.top < 0 || r.top > 420 || r.width <= 0 || r.width > 300 || r.height <= 0 || r.height > 90) continue;
      cands.push(el);
    }
    const depth = (e) => { let d = 0, p = e; while (p && p !== document.body) { d++; p = p.parentElement; } return d; };
    cands.sort((a, b) => depth(b) - depth(a));   // 最深的（最内层文字节点）优先
    if (!cands.length) return null;
    /* 向上找「完整 tab 项」外壳：必须自身含 svg 图标 / 带 tab 类 / 是 a 或 button，
       且其父节点有多个 tab 兄弟。只匹配文字的 span 不算外壳 —— 克隆它才会丢图标和徽标。 */
    let item = cands[0];
    for (let i = 0; i < 5 && item.parentElement; i++) {
      const isShell = !!item.querySelector('svg') || /tab/i.test(String(item.className || '')) ||
        item.tagName === 'A' || item.tagName === 'BUTTON';
      const parN = item.parentElement.children.length;
      if (isShell && parN >= 3 && parN <= 20) return item;
      item = item.parentElement;
    }
    return cands[0];
  }
  /* v5.3.2：真实页面里数字徽标（如「23」）往往是 tab 的**后续兄弟节点**而不是内部子元素。
     直接插在 tab 后面会把「投稿 23」拆成「投稿 | 图文 | 23」。
     这里往后跳过连续的徽标兄弟，返回真正的插入锚点。 */
  function afterBadges(tab) {
    let at = tab.nextSibling;
    while (at) {
      if (at.nodeType === 1) {
        const t = (at.textContent || '').trim();
        const isBadge = /^\d/.test(t) || /badge|count|num/i.test(String(at.className || ''));
        if (isBadge && (at.getBoundingClientRect().width || 0) < 90) { at = at.nextSibling; continue; }
      }
      break;
    }
    return at;
  }
  /* 把克隆的 tab 项改造成「图文」入口：保留外壳与样式，替换图标、文字，去掉数字徽标 */
  function makeTabClone(id, template, title, onClick) {
    const b = template.cloneNode(true);
    b.id = id; b.title = title;
    b.removeAttribute('href'); b.removeAttribute('target');
    /* v5.3.3：模板是「投稿」这个激活 tab，cloneNode 会把它所有激活态一起复制过来——
       文字/图标变蓝、连底下的下划线也跟着长出来，看起来像「投稿」的一部分。
       图文是独立入口，必须剥掉激活 class、aria-selected、下划线节点，
       并显式设成未选中色（继承普通 tab 色），只在 hover 时才给反馈。 */
    const ACTIVE = /(^|\s)(on|active|active-item|is-active|selected|is-selected|current|is-current|checked)(\s|$)/i;
    b.className = String(b.className || '').split(/\s+/).filter((c) => c && !ACTIVE.test(' ' + c + ' ')).join(' ');
    b.removeAttribute('aria-selected'); b.removeAttribute('aria-current');
    b.setAttribute('aria-selected', 'false');
    b.style.color = ''; b.style.background = ''; b.style.borderBottomColor = '';
    // 下划线激活条：B 站可能用 class 含 line/underline/bar/cursor 的 span/i，也可能 ::after（剥 class 后自动消失）
    Array.prototype.slice.call(b.querySelectorAll('span,i,em,b,div')).forEach((n) => {
      if (/line|underline|bar|cursor|active|indicator/i.test(String(n.className || ''))) n.remove();
    });
    // 不继承任何内联激活色：清掉子节点上的 inline color/border
    Array.prototype.slice.call(b.querySelectorAll('*')).forEach((n) => {
      if (n.style) { n.style.color = ''; n.style.borderBottomColor = ''; }
    });
    b.style.cursor = 'pointer';
    // 文本节点：数字徽标清空，其余最后一个（tab 文字）改成「图文」
    const walker = document.createTreeWalker(b, NodeFilter.SHOW_TEXT);
    const texts = [];
    while (walker.nextNode()) texts.push(walker.currentNode);
    texts.forEach((n) => { if (/^\s*\d/.test(n.nodeValue)) n.nodeValue = ''; });
    const labelNode = texts.filter((n) => n.parentNode && n.nodeValue.trim()).pop();
    if (labelNode) labelNode.nodeValue = '图文';
    else b.textContent = '图文';
    // 图标：保留原 svg 的尺寸/颜色/class，只换 path 成图片图标（按 viewBox 等比，适配 24/18 等各种尺寸）
    const svg = b.querySelector('svg');
    if (svg) {
      const vb = (svg.getAttribute('viewBox') || '0 0 24 24').trim().split(/[\s,]+/);
      const W = +vb[2] || 24, H = +vb[3] || 24, p = W * 0.16, s = W * 0.075;
      svg.innerHTML = '<rect x="' + p + '" y="' + p + '" width="' + (W - 2 * p) + '" height="' + (H - 2 * p) +
        '" rx="' + (W * 0.1) + '" fill="none" stroke="currentColor" stroke-width="' + s + '"/>' +
        '<circle cx="' + (W * 0.36) + '" cy="' + (H * 0.36) + '" r="' + (W * 0.07) + '" fill="currentColor"/>' +
        '<path d="M' + p + ' ' + (H - p) + 'l' + (W * 0.28) + ' -' + (H * 0.3) + 'l' + (W * 0.18) + ' ' + (H * 0.18) +
        'l' + (W * 0.2) + ' -' + (H * 0.22) + 'l' + (W * 0.2) + ' ' + (H * 0.34) +
        '" fill="none" stroke="currentColor" stroke-width="' + s + '" stroke-linejoin="round"/>';
    }
    b.onclick = onClick;
    // hover 只轻微提亮，不用主题蓝，免得看着像被选中
    b.addEventListener('mouseenter', () => { b.style.opacity = '.75'; });
    b.addEventListener('mouseleave', () => { b.style.opacity = ''; });
    return b;
  }
  function openSpaceAuthorFromTab(mid, nameArg) {
    let name = nameArg || '';
    if (!name) {
      const nm = document.querySelector('.space-name,.up-name,h1,.bili-space-name');
      if (nm) name = (nm.textContent || '').trim().slice(0, 40);
    }
    if (!name) name = (document.title || '').split(/[-_|]/)[0].trim().slice(0, 40);
    // https 主页里的真实用户点击，直接开窗即可
    const blob = new Blob([STANDALONE_HTML], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob) + '#only=' + encodeURIComponent(mid) + '&name=' + encodeURIComponent(name);
    const w = window.open(url, '_blank');
    if (w && aggWins.indexOf(w) < 0) aggWins.push(w);
  }
  /* v5.3.4：测相邻原生 tab 的间距，用作克隆项的前间距。
     徽标（如 277）后面通常没有 gap，「图文」直接插在它后面就会贴在一起；
     用真实 tab 间距补 margin-left，才能和其它 tab 看起来一样松紧。 */
  function tabGap(tab) {
    if (!tab || !tab.parentElement) return 16;
    const sibs = Array.prototype.slice.call(tab.parentElement.children)
      .filter((n) => n !== tab && n.getBoundingClientRect().width > 20 &&
        !/badge|count|num/i.test(String(n.className || '')));
    // 找与 tab 相邻的同级 tab，量它们之间的距离
    for (const n of sibs) {
      const a = tab.getBoundingClientRect(), b = n.getBoundingClientRect();
      if (Math.abs(a.top - b.top) > 12) continue;
      const gap = b.left > a.right ? b.left - a.right : a.left - b.right;
      if (gap > 2 && gap < 80) return Math.round(gap);
    }
    return 16;
  }
  /* 插入后校正前间距：量出前面元素（徽标或 tab）到克隆项的实际距离，
     补/减 margin-left 让它等于其它 tab 的间距。flex 容器自带 gap，不能直接设 margin=tabGap。 */
  function alignTabGap(clone, prev, want) {
    if (!clone) return;
    /* v5.5.7：之前用 prev(徽标999+)量距离→算出≈0→「投稿999+图文」挤一起(复发)。
       B站 tab 间距是固定设计值，直接给克隆项固定左间距，不再动态测量。 */
    const MIN = 20;
    clone.style.marginLeft = MIN + 'px';
    if (!prev) return;
    /* 兜底：若测量出的距离比固定值还大很多(说明确实有更大间距)，取较大者 */
    const a = prev.getBoundingClientRect(), b = clone.getBoundingClientRect();
    const cur = Math.round(b.left - a.right);
    if (cur > MIN + 8 && cur < 80) clone.style.marginLeft = cur + 'px';
  }
  function injectAggTabs() {
    if (location.hostname === 't.bilibili.com') {
      if (document.getElementById('agg-tab-dyn')) return;
      const tab = findTabItem('专栏');
      if (tab && tab.parentNode) {
        const b = makeTabClone('agg-tab-dyn', tab, '打开关注的图文聚合页', openAggregator);
        tab.parentNode.insertBefore(b, afterBadges(tab));
        alignTabGap(b, b.previousElementSibling, tabGap(tab));
      }
    } else if (location.hostname === 'space.bilibili.com') {
      if (document.getElementById('agg-tab-space')) return;
      const m = location.pathname.match(/^\/(\d+)/);
      if (!m) return;
      const mid = m[1];
      const tab = findTabItem('投稿');
      if (tab && tab.parentNode) {
        const b = makeTabClone('agg-tab-space', tab, '打开该UP的全部历史图文', () => openSpaceAuthorFromTab(mid));
        tab.parentNode.insertBefore(b, afterBadges(tab));
        alignTabGap(b, b.previousElementSibling, tabGap(tab));
      }
    }
  }
  injectAggTabs();
  setInterval(injectAggTabs, 900);
  /* v5.5.9：持续扫描本页DOM里的收藏集链接并缓存到 localStorage。
     B站动态会虚拟滚动，滚出视口的<a>会被移除；缓存下来后即使链接滚走也能拿到。
     收藏集URL只存在于渲染后的<a href="…digital-card/home?…act_id=X&lottery_id=Y">，API正文只有文字。 */
  function cacheDlcLinks(){
    try{
      const found=[];
      const as=document.querySelectorAll('a[href]');
      for(let i=0;i<as.length;i++){
        const h=as[i].href||'';
        if(h.indexOf('act_id=')<0||h.indexOf('lottery_id=')<0)continue;
        const m=h.match(/[?&](?:id|act_id)=(\d+)/),l=h.match(/[?&]lottery_id=(\d+)/);
        if(m&&l){const pair=m[1]+','+l[1];if(found.indexOf(pair)<0)found.push(pair);}
      }
      if(!found.length)return;   // 不覆盖已有缓存（动态滚走时found为空）
      const key='bili_opus_agg_dlc_links';
      let old={};try{old=JSON.parse(localStorage.getItem(key)||'{}');}catch(e){}
      let changed=false;
      found.forEach(function(pair){
        const a=pair.split(',')[0];
        if(old[a]!==pair){old[a]=pair;changed=true;}
      });
      if(changed)localStorage.setItem(key,JSON.stringify(old));
    }catch(e){}
  }
  cacheDlcLinks();
  setInterval(cacheDlcLinks,1500);

  /* ===== v5.4.3：动态卡片UP名旁注入「图文」小按钮，直达该UP的单UP图文聚合页 =====
     真实 DOM（2026-12 实测）：卡片是普通 div.bili-dyn-item（不是 web component）；
     UP名是 <span class="bili-dyn-title__text" biliscope-userid="mid">名字</span>，
     mid 直接在该 span 的 biliscope-userid 属性上。data 标记防重复，只在 t.bilibili.com 跑。 */
  function injectDynAuthorOpusBtn() {
    if (location.hostname !== 't.bilibili.com') return;
    const names = document.querySelectorAll('.bili-dyn-title__text[biliscope-userid]');
    names.forEach((nameEl) => {
      if (nameEl.getAttribute('data-opus-done')) return;
      const mid = (nameEl.getAttribute('biliscope-userid') || '').trim();
      if (!/^\d+$/.test(mid)) return;
      nameEl.setAttribute('data-opus-done', '1');
      const uname = (nameEl.textContent || '').trim().slice(0, 40);
      const b = document.createElement('span');
      b.textContent = '图文';
      b.title = '打开 ' + (uname || '该UP') + ' 的图文聚合页';
      Object.assign(b.style, {
        display: 'inline-block', marginLeft: '12px', padding: '0 7px',
        fontSize: '11px', lineHeight: '18px', borderRadius: '4px',
        border: '1px solid #fb7299', color: '#fb7299', background: 'transparent',
        cursor: 'pointer', verticalAlign: 'middle', whiteSpace: 'nowrap',
      });
      b.onmouseenter = () => { b.style.background = '#fb7299'; b.style.color = '#fff'; };
      b.onmouseleave = () => { b.style.background = 'transparent'; b.style.color = '#fb7299'; };
      b.onclick = (e) => { e.preventDefault(); e.stopPropagation(); openSpaceAuthorFromTab(mid, uname); };
      nameEl.parentNode.insertBefore(b, nameEl.nextSibling);
    });
  }
  injectDynAuthorOpusBtn();
  setInterval(injectDynAuthorOpusBtn, 900);

  const btn = document.createElement('button');
  btn.textContent = '图文';
  btn.title = '在独立标签页打开图文瀑布流';
  Object.assign(btn.style, {
    position: 'fixed', right: '20px', top: '16px', zIndex: '99998',
    width: '52px', height: '52px', borderRadius: '50%', border: 'none',
    background: '#fb7299', color: '#fff', fontSize: '13px', fontWeight: '600',
    lineHeight: '1.2', cursor: 'pointer', whiteSpace: 'pre-line',
    boxShadow: '0 4px 16px rgba(251,114,153,.45)',
  });
  btn.onmouseenter = () => { btn.style.transform = 'scale(1.08)'; };
  btn.onmouseleave = () => { btn.style.transform = ''; };
  btn.onclick = openAggregator;
  /* v5.4.1：粉色圆按钮只在 www.bilibili.com 首页出现；其它页面一律不注入。
     - t.bilibili.com 顶部 tab 栏已有「图文」入口，重复；
     - space.bilibili.com 有页内 tab 入口；
     - www 的子页面（视频页/分区页等）也不需要。 */
  const SHOW_FAB = location.hostname === 'www.bilibili.com' &&
    (location.pathname === '/' || location.pathname === '' || location.pathname === '/index.html');
  if (SHOW_FAB) document.body.appendChild(btn);
  /* v5.3.11：把圆按钮垂直上移到「社区中心」那一行——只动纵向位置，水平仍靠右。
     测社区中心 tab 的中心 Y，让圆按钮中心与它对齐；找不到就退回 top:16px。
     页面是 SPA/异步渲染，首次 + 延迟各校正一次。 */
  function placeFabUp() {
    if (!SHOW_FAB) return;
    const sc = findTabItem('社区中心');
    if (!sc) return;
    const r = sc.getBoundingClientRect();
    if (!(r.height > 0) || r.top < 0 || r.top > 420) return;
    const cy = r.top + r.height / 2;
    btn.style.top = Math.max(4, Math.round(cy - 26)) + 'px'; // 按钮 52px 高，中心对齐
  }
  placeFabUp();
  setTimeout(placeFabUp, 600);
  setInterval(placeFabUp, 2000);
  console.log('[B站图文聚合器 v5.5.9] 已加载。');
})();
