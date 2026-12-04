// ==UserScript==
// @name         B站图文聚合器 - 图片瀑布流版
// @namespace    https://github.com/ZhiShuide77/bilibili-opus-aggregator
// @version      5.13.34
// @description  聚合关注UP主的图文动态，在独立标签页以卡片墙/瀑布流展示。支持可调列数、大图查看、评论、点赞，以及分层过滤；新增收藏集图片/视频视图（动态里点「收藏集」进入）。
// @author       zhishui (GitHub: ZhiShuide77)
// @license      MIT (https://github.com/ZhiShuide77/bilibili-opus-aggregator/blob/main/LICENSE)
// @homepageURL  https://github.com/ZhiShuide77/bilibili-opus-aggregator
// @homepage     https://github.com/ZhiShuide77/bilibili-opus-aggregator
// @source       https://github.com/ZhiShuide77/bilibili-opus-aggregator
// @supportURL   https://github.com/ZhiShuide77/bilibili-opus-aggregator/issues
// @updateURL    https://github.com/ZhiShuide77/bilibili-opus-aggregator/raw/main/bilibili-opus-aggregator.user.js
// @downloadURL  https://github.com/ZhiShuide77/bilibili-opus-aggregator/raw/main/bilibili-opus-aggregator.user.js
// @repository   GitHub: https://github.com/ZhiShuide77/bilibili-opus-aggregator
// @repository   Gitea:  https://gitea.com/zhishui/scripts-collection
// @feedback     QQ群: 1130509805
// @changelog    v5.13.34 【光标描边问题收尾】①去掉 grabbing 光标——它是实心拳头几乎无描边，拖动时看着像"描边丢了"；
//              全程只用 grab(张开手，黑描边清晰)，视觉一致；②补 blur/mouseleave 兜底 abortDrag()：
//              按住拖动时把鼠标甩出窗口外再松手，mouseup 不触发会导致 .grabbing 残留+遮罩卡半透明，
//              现在窗口失焦/指针离开文档时统一收尾。
// @changelog    v5.13.33 【修遮罩「稍微一拖就全透明」的真根因】旧 baseScrimA 从 CSS 变量 --viewer-scrim 正则解析，
//              解析失败恒返回兜底 0.2——用户把遮罩调深(如90%)后一拖动就被内联 rgba(0,0,0,0.2) 覆盖，
//              视觉上稍微一拖就全亮。改为直接取 cfg.imgScrim(与 applyScrim 同源)。同时确认光标已是系统默认
//              grab/grabbing（v5.13.32 已删自造 SVG，无残留、无内联覆盖）。
// @changelog    v5.13.32 【修 v5.13.31 三处体验】①光标回归系统默认 grab/grabbing（自造 SVG 太大太黑，反而难用）；
//              ②修「遮罩断崖式全透明」——超阈值原本直接 closeBig()瞬间 display:none，改为 200ms 淡出动画后再关闭；
//              渐变加 smoothstep 缓动+图片同步淡出，到 2 倍阈值才全透明，全程平滑；③纵向关闭阈值 18%→25%。
// @changelog    v5.13.31 【看图三处体验修复】①光标改自定义 SVG 白填充黑描边手型（系统纯白小手在浅色图上几乎看不见）；
//              ②修「拖动松手在图片外会误关看图」——mouseup 后浏览器补发 click 命中 #cover 触发关闭，用 lastDragEnd 拦住 300ms；
//              ③新增上下拖动退出：纵向拖动图片跟手移动、遮罩随距离渐隐(对齐 B 站)，过阈值(视口18%或180px)松手关闭，否则回弹恢复。
// @changelog    v5.13.30 【滑动切图改为「甩动速度」判定，对齐 B 站】旧版看位移(视口18%或60px)——慢慢拖到边缘
//              甚至拖到最边都会切；B 站看的是松手瞬间的速度：快速一甩才切，慢拖到哪都不切。改为记录最近120ms
//              轨迹算甩动速度(阈值0.45px/ms)+最小位移24px，按速度方向切换；跟手位移加软边界(超视口30%后递减)更接近原生手感。
// @changelog    v5.13.29 【属性面板两处修复】①视频「新标签打开」直链会被浏览器当下载（且 B站 CDN 带防盗链），
//              改为「复制直链」，点击复制视频 URL；②文件大小一直卡「查询中」——旧 queryImgSize 在 fetch 失败/
//              无 content-length 时 catch 为空、永不回调；改为加 6s 超时且成败必回调，跨域读不到显示「未知（跨域无法读取）」。
// @changelog    v5.13.28 【属性面板：图片移到左上角+加关闭按钮；视频也支持 Tab 属性】①图片属性面板位置
//              从左侧垂直居中改为左上角(20,20)、长内容可滚动，标题栏加 × 关闭按钮；②视频查看层同样按 Tab
//              弹出属性（分辨率/时长/格式/文件大小/序号/卡片名/视频链接），标题栏也有 × 关闭；③.imginfo 样式
//              改为通用类，图片层 #cover 与视频层 #dlv 共用；④切图/切视频时面板开着自动刷新；关闭对应层自动收起。
// @changelog    v5.13.27 【看图按 Tab 切换图片属性面板】看图时按 Tab 弹出左侧属性浮层（尺寸/格式/文件大小/
//              张数/UP主/标题/发布时间/点赞/原图与原图文链接），再按 Tab 收起；面板开着切图自动刷新内容；
//              HEAD 请求异步取文件大小（跨域失败静默）；评论输入框内 Tab 放行以正常切焦点。
// @changelog    v5.13.26 【修正点击放大=原图1:1；撤销 5.13.25 错误基准】用户澄清：默认看图两边都是整图，
//              差别在「点击放大之后」——B站点一下放大到原图1:1像素(大图只见局部)，我们却只放大到整图铺满视口。
//              ①撤销 v5.13.25 全部错误改动(默认基准改cover铺满/遮罩92%/1-N计数/底部圆点/平移模型重构)，默认恢复 contain 整图；
//              ②toggleZoom 放大目标改为 naturalWidth/offsetWidth(原图1:1)，删掉「填满视口」分支——大图放大后显示局部细节，对齐 B 站。
//              CDP 实测：默认882x588整图contain、点击放大2.177倍=原图1920/882、放大后1920>视口1174为局部大图、再点还原。
// @changelog    v5.13.24 【缩放手感对齐 B 站：鼠标为锚 + 线性增量】用户指出放大"舒服"的关键是
//              ①缩放以鼠标指针为锚（指哪放哪）、②放大因素不同。查 B 站看图技术文章确认：主流用
//              scale += delta*k 线性增量（按滚动距离），非固定倍率相乘。改动：setScale(s,ax,ay) 增加
//              鼠标锚点补偿 pan_new=d-(d-pan_old)*(s_new/s_old)，保证鼠标指的图像内容缩放后仍在鼠标处；
//              Ctrl+滚轮从 scale*1.12 改为 scale+=(-deltaY/120)*0.35（deltaMode=1 时×16归一），触控板高频
//              小步自然累积。保留下限=适应视口/到下限无效/边界余量/橡皮筋/滑动切图全部约束。
// @changelog    v5.13.23 【未放大左右滑动切图，对齐 B 站手势】用户反馈橡皮筋生硬：B 站图文未放大时可
//              拖动图片，拖够距离就朝方向切上一/下一张，图从边缘快速滑出。新增：未放大拖动跟手(阻尼0.7)，
//              松手超阈值(视口18%)→180ms 滑出切图，未过→柔和回弹；放大拖动仍是平移+橡皮筋，但松手回弹加了
//              transform 过渡不再瞬跳。放大/未放大两条路径由 mousedown 时 zoomed 状态分流。
// @changelog    v5.13.22 【看图三处修正】①去掉看图时底部整行图注（昵称/第几张/打开原图文），
//              #cover .cap display:none + 不再生成内容/绑定跳转。②单纯滚轮方向调反：向下滚图片内容上移看下方。
//              ③拖动边界留 24px 余量不贴死；拖动中橡皮筋(抓着可拖出边界、阻尼0.35)，松手 clampPan 回弹到合法位置。
//              顺带修 openBig/closeBig 漏重置 panNX/panNY（切图后残留致下次缩放错位）。
// @changelog    v5.13.21 【看图交互对齐 B 站原生】用户逐条列了 B 站看图、我们看图的差异，要求以 B 站为准：
//              ①缩放触发：改为「Ctrl+滚轮」才缩放；单纯滚轮只上下滚动/平移图片，不再缩放。
//              ②缩放下限：不能缩到比「打开时的适应视口尺寸」更小——bigScale 下限从 0.2 改成 1，
//              到下限后滚轮无效（图不会再往小走）。
//              ③缩放锚点：以图片中心为锚（transform-origin:center），缩小时图逐渐向视口中心靠拢；
//              平移量归一化 pan=panN*(scale-1)，scale=1 时 pan 必为 0，天然回中。
//              ④拖动边界：clampPan 保证图片边缘不缩进视口内，修「缩小后图偏离特别严重」——
//              旧代码 pan 与 scale 无关，缩到 0.2 后 pan 原值不变=>图偏到天边。
// @changelog    v5.13.20 【画面上方的 ×/⛶/序号改为只在全屏显示，去掉重复】
//              用户反馈「按键重复」：正常观看视频时，画面上方浮着「视频 N/M」
//              序号、全屏 ⛶、退出 × 这一组，而画面下方的说明栏（#dlvcap：
//              标题 + 视频 N/M）与视频自带控制条里的全屏键都已经有这些信息，
//              浮在画面上就是重复。
//              改法：这组（.vchrome.in / .vpos.in）在正常模式整组 display:none，
//              仅在全屏（.dlvvidwrap:fullscreen）时显示 —— 全屏时画面铺满整屏，
//              下方说明栏不在全屏子树里、用户看不见，这组是全屏里唯一的
//              退出 / 全屏 / 序号入口，必须留着。
//              元素与绑定一律不动（仍挂在 .dlvvidbox 内、随容器进全屏），
//              只改 CSS 显示条件，因此全屏几何、切换、禁用态均无变化。
//              实测（headless Chrome + CDP，视口 1254x700）：
//                正常模式 .vchrome.in / .vpos.in 计算样式 display=none，
//                画面上方不再有任何浮层；#dlvcap 内「视频 N/M」仍在，
//                画面几何（wrap/video/prev/next）与 v5.13.19 完全一致；
//                全屏模拟（:fullscreen 规则改写为等价 .__simfs 后注入）：
//                ×=[1204,12]、⛶=[1158,12]、序号=[16,18] 正常显示，
//                几何与 v5.13.19 全屏态一致，无回归。
// @changelog    v5.13.19 【切换按钮挪到画面左右外侧，删掉贴窗口边缘的那一组】
//              用户要求：把「上一个/下一个」从画面里面挪到画面左右**外侧**，
//              并把贴在浏览器窗口最左/最右边缘的那一组删掉。
//              结构改法：
//                · 删除挂在 #dlv 层、绝对定位贴窗口边缘的 .vnav.out
//                  （#dlvprev / #dlvnext）——CSS、HTML、事件绑定、死引用一并清掉
//                · 画面内那两颗改为 wrap 的兄弟节点，走 flex 行布局：
//                  wrap = [prevIn] [.dlvvidbox(视频 + × / ⛶ / 计数)] [nextIn]，
//                  左右次序用 order:-1 / order:1 锁死，不再用绝对定位
//                · #dlv .vnav 由 position:absolute 改回 position:relative + flex:0 0 auto
//                · 全屏（wrap:fullscreen）时按钮才回到画面内浮层：
//                  position:absolute + left/right:14px + top:50% translateY(-50%)，
//                  保证全屏下仍能切换；禁用态保留居中不跑偏
//                · dlcVideoFit 左右各让出 46px 按钮 + 10px 间距（pad 72 → 128），
//                  画面不再被按钮压住
//              实测（headless Chrome + CDP，视口 1254x700）：
//                窗口态 wrap=[72,69.5,1110,561]、video=[128,69.5,998,561]、
//                prev=[72,327,46,46]、next=[1136,327,46,46]，两侧间隙均 10px，
//                画面在 stage 内居中偏移 0；「点画面外退出」左右各留 128px 空白区；
//                页面内 .vnav.out 残留 0 个；CDP 合成点击 #dlvprevIn → 步进 -1 生效
//                全屏态（把样式表 :fullscreen 规则改写为等价 .__simfs 后实测）：
//                wrap=box=video=1254x700，prev=[14,327]、next=[1194,327] 垂直居中，
//                禁用态 opacity .22 且 transform 仍为 translateY(-50%)
// @changelog    v5.13.18 【修「标签栏出现动态里根本没有的收藏集」——归属必须有证据】
//              用户反馈：收藏集标签页里有一批在该UP动态中根本不存在的收藏集，
//              点进去却能正常展示。确实是缓存问题，而且三条来源都坐实了：
//              ① midFromCardOf 越出卡片：页面级链接（侧栏推荐/热门活动/官方入口）
//                不在任何动态卡片里，旧实现向上爬 12 层找 biliscope-userid，
//                会一路爬到 feed 容器，于是抓到「第一张卡片的 UP」并记到它名下。
//                真机实测：loose 链接期望归属为空，实际返回 111111（第一张卡的UP）；
//                creatorNameFromCardOf 同样误抓成「UP甲」。
//              ② space/{mid} 页无条件采用 pageMid：页面上任何收藏集链接都被记给当前
//                UP，包括侧栏推荐与被转发的别人收藏集。
//              ③ dlcListAll 的 others 把近 7 天缓存里所有UP的条目无差别倒进每个UP的
//                标签栏 —— 跨UP污染的主要放大器。
//              修法：引入归属证据等级 ev（feed > vmid/card > page），全程贯穿登记、
//                缓存、合并（只升级不降级）与读取：
//                · 新增 cardOf/inDynList/ownerInScope：只在卡片内部找归属，
//                  子树里出现 ≥2 个作者名即判定已越出卡片，一律不认
//                · 卡片定位失败退化为逐层上爬，但作者不唯一立刻停（防 B站改版丢能力）
//                · 无 mid 证据不入库；pageMid 只在「卡片查不到作者 且 链接确在动态列表」时用
//                · 卡片明确是别人的 → 以卡片为准，不因正好在该UP空间页就记给他
//                · 读取端：无 ev 的旧污染记录不再列出；跨UP展示只认 feed/vmid/card
//                · DOM 扫描发现收藏集后也顺手登记，避免「发现成功但下次标签栏没有」
//              缓存不删（里面还有原始 url/创作者信息），7 天过期自然清理；
//              真正属于该UP的会在浏览动态、查详情时以 feed 证据自动登记回来。
//              用户手动粘贴添加的不受影响（那条路径直接进内层 DLC_LIST，不经外层缓存）。
//              实测（真机 headless Chrome + CDP）：
//                正常结构页 10 项：loose 归属由 111111 → 空；ownerName 由 UP甲 → 空；
//                  页面级链接不入库（只剩 9001/9002）；入库记录带 ev=card；
//                  无 ev 旧污染记录不再列出；别人的 page 推断不跨UP列出
//                B站改版（类名全变）：仍以 ev=card 正确归属，能力未丢
//                dlcPageMid 路径解析 5 例全对；ev=page 自己标签栏仍列出（能力保留）
//                回归：闪烁 0 帧塌缩、原生全屏键可用、tooltip 四态 8/8 无回归
// @changelog    v5.13.17 【撤回「禁用原生全屏键」+ 修小屏切换闪烁】
//              ① 用户质问「为什么要禁止全屏键？」—— 说得对，那是我修法不完备
//                时的过度处理。v5.13.16 用 controlslist="nofullscreen" 拿掉了用户
//                习惯的入口，但真正的问题已被原型级重定向解决（原生键请求 video
//                全屏时**同步**转交容器，仍在同一次手势内，所以能成功且按钮可见）。
//                现在撤回禁用：原生全屏键与我们的 ⛶ 行为一致，两个都能用。
//                实测 video.requestFullscreen() → fullscreenElement=dlvvidwrap、
//                promise=ok、按钮在全屏子树内=true、全屏里切换后仍全屏。
//              ② 【小屏切换闪烁】逐帧实测出确切机制：
//                  帧0-2: 1110x624   ← 视频A 正常
//                  帧3-11:  300x150   ← 塌成浏览器默认尺寸（连续 9 帧）
//                  最后:    401x712   ← 新元数据到达才跳回来
//                原因是我自己写的 v.style.width='' —— 清空内联尺寸后，新元数据
//                还没到，video 就退回默认 300x150，等元数据来了再撑回真实尺寸，
//                这一塌一跳就是「瞬间变大再切走」的不丝滑感。
//                修法：切换时不再清空尺寸；dlcVideoFit(estW,estH) 改为先用卡片
//                接口已知的 w/h 顶上定尺寸，元数据到达后再用真实值精确校正；
//                连已知比例都没有时保持当前尺寸不动（保持比塌掉好看）。
//                dlcVideoList 顺带带上 w/h。
//                实测（换源时把 videoWidth 归 0 的真实桩）：
//                  帧序列变为 1110x624 → 401x712（一帧到位，且 401x712 就是最终尺寸）
//                  塌成 300x150 的帧数 0/12
// @changelog 更早版本的完整更新记录见同目录 CHANGELOG.md（含每版根因、实测数据与审计记录）。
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
    /* v5.9.9：v6 → v7。v6 里存的 post 没有 src 标记，
       升级后不重抓会导致新旧数据混用、判定不一致。升 key 强制重抓一次。 */
    DATA_KEY: 'bili_opus_agg_data_v7',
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
  /* v5.6.0：正文里的「网页链接」在 B站 API 里只给节点文字（"网页链接"），
     真实 URL 挂在 rich.jump_url / orig_text 上。nodeText 只取文字、把 URL 丢了，
     所以另写一个递归抽取器：正文保持原样（B站本来也只显示"网页链接"四字），URL 单独进 webLinks。
     收藏集传送门（act_id + lottery_id）就藏在这里，v5.5.x 一直没抽到 —— 这是「按钮不出现」的根因之一。 */
  /* v5.13.13：判「收藏集地址」的 id 参数必须锚定在 ? 或 & 之后 ——
     'lottery_id=' 里含子串 'id='，裸 indexOf('id=') 恒真，守卫会形同虚设。
     这里不用正则，避开模板字符串吞反斜杠的老坑。 */
  function hasActIdParam(s) {
    const t = String(s || '');
    if (t.indexOf('act_id=') >= 0) return true;
    for (let i = 0; i + 3 <= t.length; i++) {
      if ((t[i] === '?' || t[i] === '&') && t[i+1] === 'i' && t[i+2] === 'd' && t[i+3] === '=') return true;
    }
    return false;
  }
  function collectLinkUrls(node, out, depth) {
    if (!node || (depth || 0) > 20) return;
    if (typeof node === 'string') {
      /* v5.13.13：blackboard 形态（?type=dlc&id=111370&lottery_id=111371）用的是 id=，
       而下方正则 [?&](?:id|act_id)= 本来就认 id= —— 守卫却只认 act_id=，
       于是官方分发的那条地址整批被跳过。守卫与正则统一。 */
    if (hasActIdParam(node) && node.indexOf('lottery_id=') >= 0) {
        const h = node.match(/https?:\/\/[^\s"'<>）)】\]]+/g) || [];
        h.forEach((u) => out(u));
      }
      return;
    }
    if (Array.isArray(node)) { node.forEach((n) => collectLinkUrls(n, out, (depth || 0) + 1)); return; }
    if (typeof node !== 'object') return;
    const u = node.jump_url || node.web_url || '';
    if (typeof u === 'string' && /^https?:\/\//.test(u)) out(u);
    const o = node.orig_text || '';
    if (typeof o === 'string' && /^https?:\/\//.test(o)) out(o);
    ['rich_text_nodes', 'nodes', 'paragraphs', 'rich', 'content', 'summary', 'desc'].forEach((k) => {
      if (node[k]) collectLinkUrls(node[k], out, (depth || 0) + 1);
    });
  }

  function parseOpusItem(item) {
    /* ===== v5.10.1 修最底层的数据结构错误 ===== */
    /* item.modules 在两种接口里格式不同：
         · feed/all（主 feed）      → 对象 { module_author:{...}, module_dynamic:{...} }
         · opus/detail（详情）      → 数组 [ {module_type, module_author}, {module_type, module_title}, ... ]
       旧代码直接 item.modules.module_author —— 遇到数组时恒为 undefined，
       于是 author/dynamic/major 全是空对象 → **标题、正文、图片、UP名全部丢失**。
       这就是「有标题却显示无标题」的最底层根因（从 v2.x 起就有，只是 feed/all 恰好是对象所以没暴露）。
       统一用一个取值器抹平两种格式。 */
    /* v5.13.2 健壮性：item 可能为 null/非对象（实测 item=null 会抛
       "Cannot read properties of null (reading 'modules')"，整批解析中断）。 */
    if (!item || typeof item !== 'object') return null;
    const rawMods = item.modules;
    const pickMod = (k) => {
      if (!rawMods) return undefined;
      if (Array.isArray(rawMods)) {
        for (const m of rawMods) { if (m && typeof m === 'object' && m[k] !== undefined && m[k] !== null) return m[k]; }
        return undefined;
      }
      return rawMods[k];
    };
    const mods = {
      get module_author() { return pickMod('module_author'); },
      get module_dynamic() { return pickMod('module_dynamic'); },
      get module_title() { return pickMod('module_title'); },
      get module_content() { return pickMod('module_content'); },
      get module_stat() { return pickMod('module_stat'); },
      get module_tag() { return pickMod('module_tag'); },
    };
    const author = pickMod('module_author') || {};
    const dynamic = pickMod('module_dynamic') || {};
    const major = dynamic.major || {};
    const opus = major.opus || {};
    const draw = major.draw || {};
    const article = major.article || {};
    /* ===== v5.10.0 修「主 feed 永远显示（无标题图文）」的真根因 =====
       B站的标题在**独立的顶层 module** module_title 里，不在 major.opus 下：
         详情接口实测 modules[0].module_title.text = '晚安(￣o￣) . z Z'
         而 major.opus.title 往往是空的，甚至 major 整个为 {}
       旧代码只读 major.opus.title / major.article.title，
       所以**所有带标题的动态一律取不到 title** → 全显示「（无标题图文）」，
       「隐藏无标题」也就必然失效。这是从 v2.x 起就存在、一路没被发现的结构性错误。 */
    const mt = mods.module_title || {};
    const moduleTitle = (mt && typeof mt === 'object' && mt.text) ? String(mt.text).trim() : '';
    const rich = dynamic.desc || {};
    const stat = mods.module_stat || {};
    const basic = item.basic || {};   // 评论 oid/type 在这里
    /* v5.10.0：还有第三种结构 —— 顶层 module_content（实测 opus/detail 就是这种）：
         item.type = 0（数字），没有 module_dynamic，
         正文在 modules[].module_content.paragraphs，标题在 modules[].module_title。
       旧代码只认 module_dynamic.major.*，这类帖直接被判 null 丢掉或标题为空。 */
    const mc = mods.module_content || {};
    const paraNodes = [];
    /* v5.13.2：paragraphs 不一定是数组（实测给字符串会抛
       "(mc.paragraphs || []).forEach is not a function"）。先判 Array。 */
    const paras = Array.isArray(mc.paragraphs) ? mc.paragraphs : [];
    paras.forEach((pa) => {
      if (!pa || typeof pa !== 'object') return;
      if (pa.text && Array.isArray(pa.text.nodes)) paraNodes.push.apply(paraNodes, pa.text.nodes);
    });
    const isOpus = !!major.opus || !!major.draw || !!major.article ||
      item.type === 'DYNAMIC_TYPE_DRAW' || item.type === 'DYNAMIC_TYPE_ARTICLE' ||
      (item.type === 'DYNAMIC_TYPE_WORD' && !!rich.text) ||
      (!!moduleTitle) ||                       /* 有顶层标题 ⇒ 是图文 */
      (paraNodes.length > 0) ||                /* 有顶层正文段落 ⇒ 是图文 */
      (Array.isArray(mc.paragraphs) && mc.paragraphs.length > 0);
    if (!isOpus) return null;

    let text = nodeText(opus.summary) || nodeText(rich.rich_text_nodes) ||
      rich.text || article.desc || '';
    /* v5.10.0：顶层 module_content.paragraphs 结构的正文 */
    if (!text && paraNodes.length) text = nodeText({ nodes: paraNodes });
    if (Array.isArray(text)) text = text.join(String.fromCharCode(10));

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
    /* v5.10.0：顶层 module_content 结构里，图片在 paragraph.pic.pics */
    (mc.paragraphs || []).forEach((pa) => {
      if (!pa) return;
      if (pa.pic) {
        if (pa.pic.pics) addPics(pa.pic.pics.map((x) => (typeof x === 'string' ? x : (x && (x.url || x.src)))));
        if (pa.pic.url) addPics([pa.pic.url]);
      }
      if (pa.list && pa.list.items) {
        pa.list.items.forEach((li) => {
          if (li && li.pic && li.pic.pics) addPics(li.pic.pics.map((x) => (typeof x === 'string' ? x : (x && (x.url || x.src)))));
        });
      }
    });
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
    /* v5.6.0：用递归抽取器把 rich.jump_url / orig_text 里的真实 URL 全捞出来 —— nodeText 只取文字，
       没有这一步就永远只有「网页链接」四个字，收藏集传送门识别不到。 */
    collectLinkUrls(opus, pushWeb, 0);
    collectLinkUrls(rich, pushWeb, 0);
    collectLinkUrls(dynamic.desc, pushWeb, 0);
    collectLinkUrls(dynamic.additional, pushWeb, 0);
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
      /* v5.9.8：标记来源 —— 主 feed 的 title 字段本身可信（缺失即真空），
         单UP页的列表接口没有 title，必须补全详情才可信。 */
      src: 'main',
      /* v5.10.0：优先级 module_title（顶层，最准）> major.opus.title > major.article.title */
      title: moduleTitle || opus.title || article.title || '',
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

  /* ===== v5.11.6 统一静默日志（用户要求：出错只进控制台，绝不弹窗 / 不跳转 / 不切视图）=====
     · 失败一律 console.error，带 scope + 诊断对象，控制台里可展开原始数据
     · 进度一律 console.debug（浏览器默认「Verbose」级隐藏，要看时打开即可）
     · 这里刻意不出现 alert / location 跳转 / DOM 弹层 —— 出错误不能打断阅读 */
  function lgErr(scope, msg, extra) {
    try { if (extra === undefined) console.error('[B站图文聚合器][' + scope + '] ' + msg);
          else console.error('[B站图文聚合器][' + scope + '] ' + msg, extra); } catch (e) {}
  }
  function lgDbg(scope, msg, extra) {
    try { if (extra === undefined) console.debug('[B站图文聚合器][' + scope + '] ' + msg);
          else console.debug('[B站图文聚合器][' + scope + '] ' + msg, extra); } catch (e) {}
  }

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
        lgDbg('feed', '没有更多动态了（距上次结束 ' + Math.round(since / 1000) + 's，未到重探间隔）');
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
      catch (e) {
        /* v5.11.6：失败只进控制台，不塞顶部状态栏、不弹窗 */
        lgErr('feed', '第 ' + (i + 1) + ' 页请求失败', { url: url, err: String((e && e.message) || e) });
        onProgress('', feed.posts.slice(), false); break;
      }
      if (data.code !== 0) {
        lgErr('feed', '第 ' + (i + 1) + ' 页接口返回失败', { url: url, code: data.code, message: data.message || '' });
        onProgress('', feed.posts.slice(), false);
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
      /* ===== v5.13.10 【修「加载一部分就不加载了」】=====
         旧判据是「!has_more || !offset || !items.length」—— 只要任意一项成立就判定到底。
         问题是 B 站 feed 会偶尔返回「items 为空但 has_more 仍为 true」的中间页
         （风控缓冲 / 过滤页 / 游标过渡页），此时旧代码直接停机，
         表现为「加载了一小部分卡片，后面再也不加载」—— 正是用户报的现象。

         新判据分三级：
           · has_more 明确为 false → 真的到底，停。
           · has_more 仍为 true 但 offset 缺失 → 无法翻页，记日志后停。
           · has_more 仍为 true 且 items 为空 → **不断言到底**，继续翻；
             连续 3 页空才放弃（防死循环）。 */
      var emptyStreak = (feed._emptyStreak || 0);
      if (d.has_more === false) {
        feed.hasMore = false; feed.lastEndAt = Date.now(); feed._emptyStreak = 0;
        break;
      }
      if (!d.offset) {
        lgErr('feed', '第 ' + (i + 1) + ' 页 has_more=true 但无 offset，无法继续翻页', { page: i + 1 });
        feed.hasMore = false; feed.lastEndAt = Date.now(); feed._emptyStreak = 0;
        break;
      }
      if (!items.length) {
        emptyStreak++;
        feed._emptyStreak = emptyStreak;
        if (emptyStreak >= 3) {
          lgErr('feed', '连续 3 页空结果，停止翻页', { page: i + 1, total: feed.posts.length });
          feed.hasMore = false; feed.lastEndAt = Date.now(); feed._emptyStreak = 0;
          break;
        }
        lgDbg('feed', '第 ' + (i + 1) + ' 页为空但 has_more 仍为 true，继续翻', { emptyStreak: emptyStreak });
      } else {
        feed._emptyStreak = 0;
      }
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
  /* ===== v5.10.4 兜底接口 =====
     用户报「从动态页进UP个人图文，已抓 0 条」。
     根因之一：opus/feed/space 对**部分 UP 返回 code:0 但 items:[]**（实测 mid 348970383 如此，
     而 671538942 正常 20 条）。它只覆盖"被B站判定为图文"的动态，
     有的 UP 全是纯图片/转发/视频，这个接口就是空的。
     这时必须回落到「全部动态」接口 feed/space，它返回所有类型（含 DYNAMIC_TYPE_DRAW 等）。 */
  const FEED_SPACE_API = 'https://api.bilibili.com/x/polymer/web-dynamic/v1/feed/space';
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
      src: 'su',        // v5.9.8：单UP页 —— title 必须补全详情才可信
      title: firstStr(it.title) || '',
      /* v5.9.4 说明：曾尝试用 content 首行当「标题替代」来预判 hideNoTitle，
         实测不可行 —— 列表 60 条 content 全部非空，而详情里真无标题的有 7 条，
         二者无对应关系。结论：列表层无法判断有无标题，必须补详情。 */
      titleHint: '',
      text: String(it.content || it.summary || ''),
      pics: pics, picCount: pics.length,
      like: parseInt(st.like, 10) || 0, comment: 0, liked: false,
      commentId: id, commentType: 11,
      url: absUrl(it.jump_url) || ('https://www.bilibili.com/opus/' + id),
      enriched: false,
    };
  }
  /* v5.6.0：从 opus/detail 的响应里抠收藏集传送门（act_id + lottery_id）。
     实测路径：data.item.modules[].module_content.paragraphs[].text.nodes[].rich.jump_url
     （RICH_TEXT_NODE_TYPE_WEB），以及 emoji.webp_url 里的 mall 链接。 */
  function dlcPairFromDetail(j) {
    let hit = null;
    const check = (s) => {
      if (hit || typeof s !== 'string') return;
      /* v5.13.13：下方正则带 ?/& 锚定并同时认 id= 与 act_id=，
         所以这里只要求链接含 lottery_id= 即可（不能用裸 indexOf('id=')，
         因为 'lottery_id=' 本身含子串 'id='，会恒真）。 */
      if (s.indexOf('lottery_id=') < 0) return;
      const a = s.match(/[?&](?:id|act_id)=(\d+)/), l = s.match(/[?&]lottery_id=(\d+)/);
      if (!a || !l) return;
      /* v5.10.5：真实收藏集的 act_id / lottery_id 都 > 0。
         用户环境里存在 lottery_id=0 的脏链接（如 act_id=100002&lottery_id=0），
         不校验就会一路传到诊断面板，误报成「收藏集存在但没有卡片」。 */
      if (!(+l[1] > 0) || !(+a[1] > 0)) return;
      /* v5.13.13：命中的那条字符串就是原始跳转地址，必须一起带出去。
         此前 hit 只有 actId/lotteryId 两个数字，saveDlcCache 里 hit.url 恒为 undefined，
         于是「从 opus/detail 的 jump_url 发现收藏集」这条路径从来没存下原始地址 ——
         用户看到的「复制出来的不是最初那条 blackboard 链接」就是这里断的。
         只在整串确实是个 URL 时才记（正文里拼的半截文本不算）。 */
      const isUrl = s.indexOf('http') === 0 || s.indexOf('//') === 0;
      hit = { actId: a[1], lotteryId: l[1], url: isUrl ? absUrl(s) : '' };
    };
    const walk = (o, d) => {
      if (!o || hit || d > 20) return;   // 真实路径 depth≈12（data.item.modules[].module_content.paragraphs[].text.nodes[].rich.jump_url）
      if (typeof o === 'string') { check(o); return; }
      if (Array.isArray(o)) { o.forEach((v) => walk(v, d + 1)); return; }
      if (typeof o !== 'object') return;
      Object.keys(o).forEach((k) => { if (k !== 'pics' && k !== 'pic') walk(o[k], d + 1); });
    };
    walk(j, 0);
    return hit;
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
    /* ===== v5.9.7 修「投稿视频类动态永远被判无标题」=====
       用户的卡片头显示「黎歌Neeko投稿视频」，那是 DYNAMIC_TYPE_AV（视频投稿），
       它的标题**不在 module_title 里**，而在：
         module_dynamic.major.archive.title（视频稿件）
       同族还有：major.opus.title / major.article.title / major.draw 等。
       旧代码只读 module_title，所以这类帖 title 恒为空 → 被「隐藏无标题」全删/全放行。
       （用户实测：动态页上明明看得到标题「黎歌NeekoPersonal…」） */
    const mdyn = pick('module_dynamic') || {};
    const major = mdyn.major || {};
    const titleOfMajor = (() => {
      const cands = [
        major.archive && major.archive.title,
        major.opus && major.opus.title,
        major.article && major.article.title,
        major.pgc && major.pgc.title,
        major.live_rcmd && major.live_rcmd.title,
      ];
      for (const v of cands) { if (v && String(v).trim()) return String(v).trim(); }
      return '';
    })();
    /* 视频投稿的封面/统计也在这里，顺手取出来供后续使用 */
    const arch = major.archive || {};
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
    /* v5.6.0 根因修复：从详情接口的正文段落里提取「网页链接」的真实 URL。
       v5.5.x 一直以为详情接口拿不到收藏集链接（只看了 desc，那字段确实是 null），
       实测真正的 URL 在 module_content.paragraphs[].text.nodes[].rich.jump_url
       （RICH_TEXT_NODE_TYPE_WEB 节点），emoji 节点里也带 act_id/lottery_id。
       这就是单UP页「收藏集」按钮永远不出现的根因：dlcLinkOf() 依赖 post.webLinks，
       而单UP页的帖只走 parseOpusSpaceItem + enrichFromDetail，两处都没填过 webLinks。 */
    const webLinks = (p.webLinks || []).slice(0);
    const pushLink = (s) => {
      if (typeof s !== 'string') return;
      const t = s.replace(/&amp;/g, '&').trim();
      if (!/^https?:\/\//.test(t)) return;
      const isDlc = hasActIdParam(t) && t.indexOf('lottery_id=') >= 0;
      if (!isDlc && webLinks.length >= 40) return;
      if (webLinks.indexOf(t) < 0) webLinks.push(t);
    };
    const walkLinks = (o, depth) => {
      if (!o || depth > 20) return;
      if (typeof o === 'string') { if (o.indexOf('act_id=') >= 0 || o.indexOf('lottery_id=') >= 0) pushLink(o); return; }
      if (Array.isArray(o)) { o.forEach((v) => walkLinks(v, depth + 1)); return; }
      if (typeof o !== 'object') return;
      Object.keys(o).forEach((k) => {
        if (k === 'pics' || k === 'pic') return;     // 图片 URL 不是网页链接，跳过省开销
        walkLinks(o[k], depth + 1);
      });
    };
    walkLinks(mc.paragraphs, 0);
    if (webLinks.length) p.webLinks = webLinks;
    const ts = +au.pub_ts || 0;
    /* v5.9.7：视频投稿没有正文图片，但 major.archive.cover 是它的封面。
       不补进来会被「只看带图」当成无图帖删掉（用户会以为视频消失了）。
       注意：这里只是让「有没有图」判定通过，卡片仍按视频卡渲染。 */
    if (arch.cover && String(arch.cover).trim()) {
      const cov = httpsUrl(String(arch.cover));
      if (pics.indexOf(cov) < 0) pics.push(cov);
    }
    if (pics.length) { p.pics = pics; p.picCount = pics.length; }
    /* v5.9.7：module_title 为空时，回落到 major.archive/opus/article 的标题。
       两者都不存在才算真·无标题。 */
    if (mt.text) p.title = String(mt.text);
    else if (titleOfMajor) p.title = titleOfMajor;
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
    /* v5.7.0：把「已补字段」也记进缓存，下次同 id 直接跳过请求 */
    try { detailCachePut(p.id, undefined); } catch (e) {}
    return true;
  }
  /* v5.7.0：一次详情请求干两件事 —— 补全字段 + 抽收藏集链接。
     结果写进 DETAIL_CACHE，同一 opus 在「单UP页懒补」和「收藏集核实」两条路径上只请求一次。
     ⚠️ 缓存只存「收藏集线索」，正文/图片等帖子字段每次仍要解析最新响应 ——
        所以缓存命中只省掉重复的「找链接」，不省字段补全（字段补全靠 p.enriched 标记跳过）。 */
  function applyDlcFromCache(p) {
    try {
      const c = detailCacheGet(p.id);
      if (c && c.dlc && !dlcLinkOf(p)) {
        p.webLinks = (p.webLinks || []).concat([
          'https://www.bilibili.com/h5/mall/digital-card/home?act_id=' + c.dlc.actId + '&lottery_id=' + c.dlc.lotteryId,
        ]);
        /* 让卡片签名变化 → 重建节点 → 「收藏集」小按钮出现 */
        p.__dlcSeen = 1;
      }
    } catch (e) {}
  }
  async function enrichOne(p) {
    try {
      /* v5.7.0：已经补全过就立刻返回，绝不再发一次请求。
         原来"缓存只存收藏集线索、字段仍要看响应"→ 同一 opus 会被 eager/懒补/线索核实各打一次。 */
      if (p.enriched) return true;
      applyDlcFromCache(p);
      const j = await request(OPUS_DETAIL_API + '?id=' + encodeURIComponent(p.id) + '&features=itemOpusStyle');
      if (j.code !== 0) return false;
      const hit = dlcPairFromDetail(j);
      detailCachePut(p.id, hit ? { actId: hit.actId, lotteryId: hit.lotteryId } : null);
      /* v5.13.18：这条是从该UP自己动态的详情接口里挖出来的 → 直接证据 */
      if (hit) onDlcFound(hit, String(p.mid || ''), p.name || '', 'feed');
      return enrichFromDetail(p, j);
    } catch (e) { return false; }
  }
  /* ===== v5.7.0 收藏集登记表 + 详情统一调度 =====
     用户诉求：「一个在抓历史图文，一个在抓动态图文链接，就不能一起吗？列表只翻一遍。」
     做法：
       ① 列表只由 fetchAuthorAll 翻一遍（唯一入口），翻的过程中顺手抽收藏集线索
       ② 详情请求走同一个调度器 DetailPump：单UP页懒补 + 收藏集核实 共享队列/缓存/并发上限
       ③ 收藏集按 mid 登记，多个收藏集全部保留，内层可切换 */
  const DLC_BY_MID = {};     // mid -> [{actId,lotteryId,fromName,fromId,at}, ...]（去重、最近优先）
  const DLC_SEQ = new Map(); // actId -> 登记次序（排序用）
  var dlcSeqNo = 0;
  /* v5.13.18：ev = 归属证据等级。
     "feed"  从该UP动态的详情接口挖到 jump_url —— 最硬（直接证据）
     "vmid"  链接自带 vmid 指定归属
     "card"  卡片 DOM 反查到作者
     "page"  仅因当前在 space/{mid} 页且链接在动态列表里 —— 只是推断
     没有 ev 的旧记录视为最弱，读取端据此决定是否列进标签栏。 */
  function onDlcFound(hit, mid, fromName, ev) {
    if (!hit || !hit.actId || !hit.lotteryId) return;
    const m = String(mid || '');
    /* ===== v5.10.6 mid 为空时不登记 =====
       原来 mid='' 也会建一个空 key 的桶，之后任何「按 mid 找不到」的查询都可能撞上它，
       导致跨 UP 串味。收藏集归属UP是硬约束，没有 mid 就没有归属，不该进登记表。 */
    if (!m) return;
    /* v5.13.3：DLC_BY_MID 按 mid 累积，长时间浏览几十个 UP 后无上限。
       超过 DLC_MID_MAX 个 UP 时，淘汰最早登记的那个（它的收藏集清单最不可能还被用到）。
       注意：只淘汰**内存**表，localStorage 的 dlc_links 另有 7 天过期策略，不受影响。 */
    (function(){
      try{
        var keys=Object.keys(DLC_BY_MID);
        if(keys.length>=DLC_MID_MAX && !DLC_BY_MID[m]){
          var oldest=null, oldestAt=Infinity;
          for(var i=0;i<keys.length;i++){
            var arr=DLC_BY_MID[keys[i]]||[];
            var last=0;
            for(var j=0;j<arr.length;j++){ if((arr[j].at||0)>last)last=arr[j].at||0; }
            if(last<oldestAt){ oldestAt=last; oldest=keys[i]; }
          }
          if(oldest)delete DLC_BY_MID[oldest];
        }
      }catch(e){}
    })();
    const list = DLC_BY_MID[m] || (DLC_BY_MID[m] = []);
    let one = null;
    for (const it of list) { if (it.actId === hit.actId) { one = it; break; } }
    if (one) {
      one.at = Date.now();
      if (fromName) one.fromName = fromName;
      if (hit.url) one.url = hit.url;      // v5.12.5：保留原始跳转地址
      /* v5.13.18：证据只升级不降级（feed/vmid/card 强于 page） */
      if (ev && ev !== 'page') one.ev = ev;
    } else {
      list.push({ actId: String(hit.actId), lotteryId: String(hit.lotteryId),
                  url: hit.url || '',
                  fromName: fromName || '', at: Date.now(), ev: ev || '' });
      DLC_SEQ.set(String(hit.actId), ++dlcSeqNo);
    }
    /* 存 localStorage，跨页面/刷新可用；key 仍用老名字，值升级成数组（读的时候兼容老对象） */
    hit.ev = ev || hit.ev || '';   /* v5.13.18：随 hit 一起进缓存 */
    saveDlcCache(hit, m);
    pushDlcList(m);
  }
  /* 多个收藏集：按登记次序去重后推给内层选 */
  /* v5.13.18：可信的归属证据等级。空串/undefined（旧记录）不在其中。 */
  var DLC_TRUST_EV = { feed:1, vmid:1, card:1, page:1 };
  function dlcListOf(mid) {
    const m = String(mid || '');
    const list = (DLC_BY_MID[m] || []).map((x) => Object.assign({}, x, { mid: m }));
    /* localStorage 里可能还有本会话没见到的（比如上次打开时抓到的） */
    try {
      const raw = JSON.parse(localStorage.getItem('bili_opus_agg_dlc_links') || '{}');
      Object.keys(raw).forEach((k) => {
        const v = raw[k];
        const one = v && typeof v === 'object' ? v : null;
        if (!one || String(one.mid || '') !== m) return;
        if (list.some((x) => x.actId === String(one.actId))) return;
        if (Date.now() - (one.at || 0) > 7 * 24 * 3600 * 1000) return;
        /* ===== v5.13.18 只列「有归属证据」的收藏集 =====
           用户反馈：标签栏里出现一批「他动态里根本没有」的收藏集。三条污染来源：
             · 旧 midFromCardOf 会越出卡片爬到 feed 容器，把页面级链接
               （侧栏推荐 / 热门活动 / 官方入口）记到第一张卡片的 UP 名下
             · 旧版在 space/{mid} 页把页面上**任何**收藏集链接都记给当前 UP
             · 旧缓存记录根本没有 ev 字段 —— 出处不明，无法信任
           因此没有 ev 的旧记录不再自动列出；真正属于该UP的会在浏览动态、
           查详情时以 feed 证据重新登记回来。用户手动粘贴添加的不受影响
           （那条路径直接进内层 DLC_LIST，不经这里）。
           缓存记录本身保留不动：里面还有原始 url / 创作者信息，靠 7 天
           过期自然淘汰。注意 purgeDlcCacheOnce 是一次性的且只清
           「mid 为空 / lottery_id=0 / 超 7 天」三类，并不会清无 ev 的记录
           —— 真正拦住它们的是上面这行读取端过滤，每次读取都生效。 */
        if (!DLC_TRUST_EV[String(one.ev || '')]) return;
        list.push({ actId: String(one.actId), lotteryId: String(one.lotteryId),
                    url: one.url || '',
                    creatorName: String(one.creatorName || ''),
                    creatorMid: String(one.creatorMid || ''), ownerName: String(one.ownerName || ''),
                    fromName: '', at: one.at || 0, fromCache: 1, mid: m });
      });
    } catch (e) {}
    /* 按登记时间倒序（最近发现的在前）。「当前选中的排第一」是内层 chips 的事，
       外层拿不到内层的 DLC_CUR —— v5.7.0 一度在这里引用它直接抛 ReferenceError，
       整个 onDlcFound 挂掉、清单推不出去。跨层变量名必须逐个核对（同 v5.6.0 的 OPENER_ORIGIN 教训）。 */
    list.sort((a, b) => (DLC_SEQ.get(String(b.actId)) || 0) - (DLC_SEQ.get(String(a.actId)) || 0));
    return list;
  }
  /* ===== v5.11.2 全量清单：本UP的在前，其他UP的在后（都带上归属） =====
     用户明确要求：「可以拿别人的，但是要标注出来」。
     所以不再按 mid 过滤掉别人的，而是全部返回并标注 owner。 */
  function dlcListAll(mid) {
    const m = String(mid || '');
    /* v5.13.11：给创作者显示准备数据 —— ownerMid（跳主页用）、ownerName（昵称）。
       注意：B站收藏集接口**不返回创作者**，昵称来自抓取时从卡片 DOM 取的文案
       （see creatorNameFromCardOf）或 feed.name。用户明确要求只要文字昵称，不要头像。 */
    const mine = dlcListOf(m).map((x) => Object.assign({}, x, { isOwn: true, ownerMid: m, ownerName: x.fromName || x.ownerName || '' }));
    const seen = {};
    mine.forEach((x) => { seen[String(x.actId)] = 1; });
    const others = [];
    try {
      const raw = JSON.parse(localStorage.getItem('bili_opus_agg_dlc_links') || '{}');
      Object.keys(raw).forEach((k) => {
        const v = raw[k];
        const one = v && typeof v === 'object' ? v : null;
        if (!one) return;
        const om = String(one.mid || '').trim();
        if (!om || om === m) return;                 // 自己的已在 mine 里
        if (seen[String(one.actId)]) return;
        if (Date.now() - (one.at || 0) > 7 * 24 * 3600 * 1000) return;
        if (!(String(one.lotteryId) > 0)) return;    // 脏数据不要
        /* v5.13.18：别人的收藏集也要有归属证据，且必须是强证据
           （feed/vmid/card）。page 是「当时正好在那个UP的空间页」推断，
           跨UP展示时不足以采信，否则就是把别人的污染倒进我的标签栏。 */
        var _ev = String(one.ev || '');
        if(_ev !== 'feed' && _ev !== 'vmid' && _ev !== 'card') return;
        seen[String(one.actId)] = 1;
        others.push({ actId: String(one.actId), lotteryId: String(one.lotteryId),
                      url: one.url || '',
                      fromName: one.name || '', at: one.at || 0, fromCache: 1,
                      isOwn: false, ownerMid: om, ownerName: one.ownerName || one.name || '',
                      creatorMid: String(one.creatorMid || '') });
      });
    } catch (e) {}
    others.sort((a, b) => (b.at || 0) - (a.at || 0));
    return mine.concat(others);
  }
  function pushDlcList(mid) {
    const m = String(mid || '');
    /* ===== v5.11.2 用户要求：别人的收藏集也可以列出，但要标注出来 =====
       原来 dlcListOf(m) 只返回属于该 UP 的，导致动态页上「点 A 的图文页看不到 B 的收藏集」。
       现在额外带上 owner 信息（该收藏集实际属于哪个 UP + 名字），
       由内层决定如何标注 —— 本UP的照常显示，别人的加「来自 xxx」标识。 */
    const list = dlcListAll(m).map((x) => ({
      actId: x.actId,
      lotteryId: x.lotteryId,
      name: x.fromName || '',
      /* v5.12.5：原始链接一并下发，内层 chip 直接用它做"复制链接" */
      url: x.url || '',
      ownerMid: String(x.ownerMid || x.mid || ''),
      /* v5.13.11：创作者昵称；v5.13.13：创作者 uid（跳主页用，来自 module/list） */
      ownerName: x.ownerName || x.fromName || '',
      /* v5.13.14：creatorName 只认权威值，绝不兜底 ownerName（来源≠创作者） */
      creatorName: String(x.creatorName || ''),
      creatorMid: String(x.creatorMid || ''),
      isOwn: !!x.isOwn,
    }));
    if (!list.length) return;
    eachWin((w) => {
      try { w.postMessage({ type: 'biliAggDlcList', mid: m, list }, '*'); } catch (e) {}
    });
  }
  /* ---- 详情统一调度器：并发 2、间隔 200ms、每条走缓存 ---- */
  const DET_Q = [];           // [{id, post, mid, resolve}]
  const DET_SEEN = new Set(); // 正在排/已排过的 id，防重复入队
  let detBusy = 0, detRiskUntil = 0, detLastStart = 0, detDone = 0;
  function detPump() {
    if (!DET_Q.length) return;
    if (extPaused()) return;               // v5.8.1：暂停期间不取任务（队列留着，恢复后接着跑）
    if (detBusy >= SU_DETAIL_CONC) return;
    if (detRiskUntil && Date.now() < detRiskUntil) {
      /* 熔断中：清空队列，别把任务堆在那里假装在跑 */
      DET_Q.length = 0; DET_SEEN.clear();
      return;
    }
    if (detRiskUntil) { detRiskUntil = 0; }
    const gap = Date.now() - detLastStart;
    if (gap < SU_DETAIL_GAP) { setTimeout(detPump, SU_DETAIL_GAP - gap); return; }
    const job = DET_Q.shift();
    if (!job) return;
    detLastStart = Date.now();
    detBusy++;
    (async () => {
      let ok = false;
      try {
        if (job.post) {
          ok = await enrichOne(job.post).catch(() => false);
        } else {
          const j = await request(OPUS_DETAIL_API + '?id=' + encodeURIComponent(job.id) + '&features=itemOpusStyle');
          if (j && j.code === 0) {
            const hit = dlcPairFromDetail(j);
            detailCachePut(job.id, hit ? { actId: hit.actId, lotteryId: hit.lotteryId } : null);
            if (hit) onDlcFound(hit, job.mid, job.fromName, 'feed');
            ok = true;
          }
        }
      } catch (e) { ok = false; }
      detBusy--;
      detDone++;
      if (!ok) { detFailStreak++; } else { detFailStreak = 0; }
      if (detFailStreak >= 4) { detRiskUntil = Date.now() + 60000; detFailStreak = 0; }
      try { if (job.resolve) job.resolve(ok); } catch (e) {}
      detPump();
    })();
    detPump();
  }
  var detFailStreak = 0;
  function detEnqueue(job) {
    const id = String(job.id || (job.post && job.post.id) || '');
    if (!id) return Promise.resolve(false);
    /* v5.7.0：多路径（首屏/懒补/线索核实）都会入队，这里再拦一道：
       已补全过的 post、或详情缓存里已标记 fields 的，直接当成功返回，不发请求。 */
    if (job.post && job.post.enriched) return Promise.resolve(true);
    if (!job.post) {
      const c = detailCacheGet(id);
      if (c && c.fields) return Promise.resolve(true);
    }
    if (DET_SEEN.has(id)) return Promise.resolve(false);
    /* v5.9.5：原先 DET_Q.length >= 40 就拒绝入队 → 60 条帖子超过 40 的部分永远补不到详情，
       于是 title 恒为空、judge() 跳过它们，「隐藏无标题」对这批帖彻底失效（用户报的现象）。
       改为：队列只做「积压保护」而不是「总量拒绝」——上限放宽到能覆盖一个UP的常见历史量，
       真正的速率控制交给 detPump 的并发闸(SU_DETAIL_CONC)与间隔(SU_DETAIL_GAP)。 */
    if (DET_Q.length >= SU_DETAIL_MAX) return Promise.resolve(false);
    DET_SEEN.add(id);
    return new Promise((resolve) => {
      DET_Q.push(Object.assign({ id }, job, { resolve: (ok) => { DET_SEEN.delete(id); resolve(ok); } }));
      detPump();
    });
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
  /* v5.7.0 详情统一调度（替换原来的 SU_CONC 串行批）：
     · 消费者共享一个队列：单UP页滚动懒补 + 收藏集线索核实，同一个 mid 绝不各打一遍
     · 并发上限 SU_DETAIL_CONC=3，启动间隔 SU_DETAIL_GAP=40ms，一次最多 SU_DETAIL_MAX=40 条
     · 结果进 DETAIL_CACHE（内存 Map + localStorage），跨刷新复用，不再重复请求
     · 连续失败熔断 60 秒（B站 -352 是会话级的，硬闯会连列表一起挂）
     ⚠️ gap 必须远小于单请求耗时，否则并发永远上不去：实测 B站详情 ~86ms，
        旧值 gap=200 会让「启动间隔 > 请求耗时」→ 永远只有 1 个在飞，CONC 白设。 */
  const SU_DETAIL_CONC = 3;
  const SU_DETAIL_GAP = 40;
  /* v5.9.5：这是「队列积压上限」，不是「总请求上限」。
     原来 40 太小：单UP页一次要补全 60+ 条时，超出部分被直接拒绝，
     表现为「那批帖永远没 title → 过滤规则失效」。
     现在放宽到 600（够覆盖常见UP的全部历史），速率仍由 CONC/GAP 控制。 */
  const SU_DETAIL_MAX = 600;
  const SU_DETAIL_MAX_AGE = 6 * 60 * 60 * 1000;   // 详情缓存 6 小时
  const DETAIL_CACHE_KEY = 'bili_opus_detail_cache_v1';
  const DETAIL_CACHE = (function () {
    var m = new Map();
    try {
      var raw = localStorage.getItem(DETAIL_CACHE_KEY);
      if (raw) {
        var o = JSON.parse(raw);
        Object.keys(o).forEach(function (k) { m.set(k, o[k]); });
      }
    } catch (e) {}
    return m;
  })();
  var detailCacheDirty = 0;
  function detailCacheSave() {
    try {
      /* 只留最近 400 条，防条目无限堆积把 localStorage 撑爆 */
      if (DETAIL_CACHE.size > 400) {
        var keys = Array.from(DETAIL_CACHE.keys()).slice(0, DETAIL_CACHE.size - 400);
        keys.forEach(function (k) { DETAIL_CACHE.delete(k); });
      }
      var o = {};
      DETAIL_CACHE.forEach(function (v, k) { o[k] = v; });
      localStorage.setItem(DETAIL_CACHE_KEY, JSON.stringify(o));
      detailCacheDirty = 0;
    } catch (e) {}
  }
  function detailCacheGet(id) {
    var v = DETAIL_CACHE.get(String(id));
    if (!v) return null;
    if (Date.now() - (v.at || 0) > SU_DETAIL_MAX_AGE) { DETAIL_CACHE.delete(String(id)); return null; }
    return v;
  }
  function detailCachePut(id, dlc) {
    const prev = DETAIL_CACHE.get(String(id)) || {};
    /* v5.7.0：fields=1 表示「这条 opus 的详情已经取过、字段已补进 post」。
       有它就能整条跳过，不必为了"再找一次收藏集"而重发请求 —— 这是去重的关键。 */
    DETAIL_CACHE.set(String(id), { dlc: dlc === undefined ? (prev.dlc || null) : dlc, fields: 1, at: Date.now() });
    detailCacheDirty++;
    if (detailCacheDirty >= 8) detailCacheSave();
  }
  /* v5.7.0：列表 content 里的链接线索关键词（实测目标含「收藏集/典藏卡/网页链接」） */
  const DLC_KW = ['收藏集', '典藏卡', '网页链接', '传送门', 'digital-card', 'digital_card', 'mall'];
  async function fetchAuthorAll(mid, target, name) {
    const seen = new Set(), posts = [];
    const candidates = [];   // 带链接线索的帖，翻完列表后统一核实（走同一个详情调度器）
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
    /* v5.10.4：先走 opus/feed/space（只含图文，最干净）；
       若第一页就是空的，自动回落到 feed/space（全部动态）再抓一遍。
       见上方 FEED_SPACE_API 注释里的实测数据。 */
    let useFallback = false;
    let fallbackTried = false;
    while (pages < MAX_PAGES) {
      /* v5.8.1：暂停时停在这里等，不 break —— 恢复后从同一 offset 接着翻，不丢进度。
         等的同时保持 alive 检查，页面关了要能退出。 */
      while (extPaused() && alive()) { await sleep(500); }
      if (!alive()) return;
      const url = useFallback
        ? (FEED_SPACE_API + '?host_mid=' + encodeURIComponent(mid) +
           '&offset=' + encodeURIComponent(offset || '') +
           '&timezone_offset=-480&features=' + encodeURIComponent(FEATURES))
        : (OPUS_SPACE_API + '?host_mid=' + encodeURIComponent(mid) +
           '&page=' + (pages + 1) + '&type=all&web_location=333.1387' +
           (offset ? '&offset=' + encodeURIComponent(offset) : ''));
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
          lgDbg('su', '触发B站限流，' + (wait/1000) + '秒后重试（' + (attempt+1) + '/2）', { mid: mid, url: url, lastErr: lastErr });
          say('触发B站限流，'+ (wait/1000) +'秒后重试（'+(attempt+1)+'/2）…');
          await new Promise(r=>setTimeout(r,wait));
        }
      }
      if (lastErr || !data || data.code!==0) {
        const msg=lastErr || ('接口返回 '+(data&&data.code));
        /* v5.11.6：中断只打控制台 + 写底部 tail 的终态标记，不再往顶部状态栏塞错误句子 */
        lgErr('su', '抓取中断', { mid: mid, url: url, page: pages, err: msg,
          code: (data && data.code), message: (data && data.message) });
        su({ state:'error', page:pages, maxPages:MAX_PAGES, fetched:posts.length, latestTs:latestTsOf(posts), err:msg });
        return;
      }
      const d = data.data || {}, items = d.items || [];
      /* ===== v5.10.4 空结果自动回落 =====
         opus/feed/space 对某些 UP 返回 code:0 + items:[]（实测存在），
         表现就是「已抓 0 条 · 已到底」。此时切到 feed/space 再试一次。
         只在第一页、还没抓到任何东西、且没试过兜底时触发，避免来回切换。 */
      if (!useFallback && !fallbackTried && !items.length && !posts.length && pages === 0) {
        fallbackTried = true;
        useFallback = true;
        offset = '';
        lgDbg('su', '图文接口返回空，改用「全部动态」接口重试', { mid: mid });
        say('图文接口返回空，改用「全部动态」接口重试…');
        continue;   // 不增加 pages，直接下一轮用新接口
      }
      let added = 0;
      /* v5.7.0：列表只翻这一遍。翻的同时顺手抽收藏集线索 ——
         ① 列表响应本身若带链接（某些接口版本），直接命中
         ② 列表项 content 里的关键词 → 记进「待核实」队列，交给同一个详情调度器
         这样「抓历史图文」和「找收藏集链接」共用一次列表遍历，不再各翻一遍。 */
      const quick = dlcPairFromDetail(data);
      if (quick) onDlcFound(quick, mid, name, 'feed');
      for (const it of items) {
        /* ===== v5.10.4 兜底接口的结构不同，必须用另一个解析器 =====
           · opus/feed/space → 扁平壳 {opus_id, content, cover, stat}  → parseOpusSpaceItem
           · feed/space      → 完整 item {id_str, type, modules:{...}}  → parseOpusItem
           用错解析器会得到 id=''（parseOpusSpaceItem 找不到 opus_id），全部被丢弃 → 又是 0 条。 */
        let p = null;
        if (useFallback) {
          p = parseOpusItem(it);
          if (p) {
            /* parseOpusItem 不认 name，这里补上当前UP名，并标记来源 */
            if (!p.name || p.name === '未知UP') p.name = name || '该UP';
            if (!p.mid) p.mid = String(mid);
            p.src = 'su';   // 仍属单UP页语境
          }
        } else {
          p = parseOpusSpaceItem(it, mid, name);
        }
        if (p && !seen.has(p.id)) {
          seen.add(p.id); posts.push(p); added++;
          const c = String(it.content || '') + ' ' + String(it.summary || '');
          /* ===== v5.11.3 候选判定放宽 =====
             原来只认「content 首行含收藏集关键词」。但列表接口的 content 只是正文**首行摘要**，
             收藏集链接常在正文中段 → 首行没关键词 → 该帖永不进候选 → 收藏集漏掉。
             这是「个人空间能找到几十个、动态页只找到1个」的另一半原因。
             现在：① 关键词命中 → 优先候选
                   ② 正文**足够长**（>60字，可能是多段长文，链接常在中段）→ 也进候选
                   ③ 有图且正文非空 → 兜底候选（收藏集常配图）
             三重都进，由 MAX_LINK_SCAN 预算兜住总量，不会打爆风控。 */
          const kwHit = DLC_KW.some((k) => c.indexOf(k) >= 0);
          const longText = c.length > 60;
          const hasPic = (p.picCount || 0) > 0;
          if (kwHit || longText || (hasPic && c.length > 0)) {
            if (kwHit) candidates.unshift(p);   // 关键词命中的排最前
            else candidates.push(p);
          }
          /* 详情缓存里已有线索的直接贴上，省一次请求 */
          applyDlcFromCache(p);
        }
      }
      pages++;
      posts.sort(byIdDesc);
      say('已抓 ' + posts.length + ' 条图文（第 ' + pages + ' 页 +' + added + '）' +
          (candidates.length ? '（发现 ' + candidates.length + ' 条带链接线索，稍后核实）' : ''));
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
                   riskUntil: 0, pending: 0, at: Date.now() };
    /* ===== v5.12.9 防止 SU_FEED 无限增长 =====
       每个 feed 持有完整 posts 数组（可能上千条、每条带多张图 URL）。
       旧代码只写不删，依次看过十几个 UP 后这些数组全部常驻内存。
       策略：登记时间，超过 8 条就淘汰最旧的一条（正在被用户看着的那个不会是最旧）。 */
    SU_FEED[String(mid)] = feed;
    (function trimSuFeed(){
      try{
        var keys=Object.keys(SU_FEED);
        if(keys.length<=8)return;
        var oldest=null,oldestT=Infinity;
        for(var i=0;i<keys.length;i++){
          var f=SU_FEED[keys[i]];
          if(!f)continue;
          var alive=false;
          try{ alive=!!(f.target&&!f.target.closed); }catch(e){ alive=false; }
          if(alive)continue;                     // 窗口还开着的不淘汰
          var t=f.at||0;
          if(t<oldestT){ oldestT=t; oldest=keys[i]; }
        }
        if(oldest)delete SU_FEED[oldest];
      }catch(e){}
    })();
    const EDelay = Math.max(150, Math.min(2000, DELAY));
    /* ===== v5.11.3 补全顺序：候选帖优先，再补首屏，最后（全量模式）补其余 =====
       为什么不能无脑 posts.slice(0, posts.length)：
       用户这个UP有 1051 条，全补 = 1051 次详情请求，必然 -352 风控，
       而且大部分请求对「找收藏集」毫无贡献。
       正确顺序：
         ① 首屏必补（用户第一眼要看图和时间）
         ② 「带链接线索」的帖（candidates）—— 收藏集就藏在这些里
         ③ 全量模式（单UP页）下再补其余，但有预算上限
       这样两个入口行为一致，同时不会把请求量打爆。 */
    const eagerList = [];
    const seenEager = {};
    const pushEager = (x) => { if (x && !seenEager[x.id]) { seenEager[x.id] = 1; eagerList.push(x); } };
    /* ① 首屏 */
    posts.slice(0, SU_EAGER).forEach(pushEager);
    /* ② 候选帖（含关键词线索），最多再补 MAX_LINK_SCAN 条 */
    const MAX_LINK_SCAN = 60;
    let linkScanned = 0;
    for (const cp of candidates) {
      if (linkScanned >= MAX_LINK_SCAN) break;
      if (seenEager[cp.id]) continue;
      pushEager(cp); linkScanned++;
    }
    /* ③ 全量模式下补齐其余（受同一预算约束，避免 1051 条打爆风控） */
    if (my.fullEnrich) {
      for (const p2 of posts) {
        if (eagerList.length >= SU_EAGER + MAX_LINK_SCAN) break;
        pushEager(p2);
      }
    }
    const eager = eagerList;
    let doneCnt = 0, failCnt = 0, streak = 0, riskStop = false;
    /* v5.7.0：首屏补全改走统一调度器 DetailPump（并发 2 / 间隔 200ms / 每条走缓存）。
       原来是 SU_CONC=1 的死串行 + 自己一套 streak 熔断，现在熔断只有调度器一处。 */
    for (let i = 0; i < eager.length; i++) {
      if (!alive()) return;
      while (extPaused() && alive()) { await sleep(500); }
      if (!alive()) return;
      if (detRiskUntil && Date.now() < detRiskUntil) { riskStop = true; feed.riskUntil = detRiskUntil; break; }
      const p = eager[i];
      const ok = await detEnqueue({ post: p, mid: String(mid), fromName: name });
      if (ok) { doneCnt++; streak = 0; } else { failCnt++; streak++; }
      if (streak >= 3) { riskStop = true; feed.riskUntil = Date.now() + 60000; break; }
      posts.sort(byIdDesc);
      su({ state: 'enriching', page: pages, maxPages: MAX_PAGES, fetched: posts.length,
           latestTs: latestTsOf(posts), enrichDone: doneCnt + failCnt, enrichTotal: eager.length });
      push(false, true);            // 补一条推一条，首屏图片逐张长出来
      await sleep(EDelay);
    }
    /* v5.7.0：翻完列表后，把「带链接线索」的帖也交给同一个调度器核实。
       只查线索条（实测 600 条里只有个位数），不查全量 —— 这正是用户要的"别各翻一遍"。 */
    if (candidates.length) {
      say('共 ' + posts.length + ' 条图文 · 正在核实 ' + candidates.length + ' 条带链接线索的动态…');
      let ci = 0;
      for (const cp of candidates) {
        if (!alive()) return;
        while (extPaused() && alive()) { await sleep(500); }
        if (!alive()) return;
        if (detRiskUntil && Date.now() < detRiskUntil) break;
        /* 已补全过的（含刚在首屏补的）跳过，避免重复请求 */
        if (!cp.enriched) await detEnqueue({ post: cp, mid: String(mid), fromName: name });
        ci++;
        if (ci % 3 === 0) push(true, true);
      }
      posts.sort(byIdDesc);
      push(true, true);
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
    /* v5.7.0：改走统一调度器 —— 与「收藏集线索核实」「首屏补全」共享同一个队列/缓存/并发上限。
       原来这里自己一套串行 + streak 熔断，和首屏那套各打一遍，同一 opus 可能被请求两次。 */
    let ok = 0, fail = 0, streak = 0;
    for (const p of still) {
      try { if (feed.target.closed) { feed.busy = false; return; } } catch (e) { feed.busy = false; return; }
      if (detRiskUntil && Date.now() < detRiskUntil) { feed.riskUntil = detRiskUntil; break; }
      const r = await detEnqueue({ post: p, mid: String(mid), fromName: feed.name || '' });
      if (r) { ok++; streak = 0; } else { fail++; streak++; }
      if (streak >= 3) { feed.riskUntil = Date.now() + 60000; break; }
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
  /* ===== v5.13.1 脚本版本号（唯一来源）=====
     外层从 UserScript 头的 @version 读一次；生成聚合页 HTML 时把占位符替换掉，
     这样内层（备份导出的 ver 字段）也能拿到真实版本，而不是写死的 '5.4.3'。
     ⚠️ 取版本号一律用字符串查找，不用正则 —— 本文件里有模板字符串，
        正则会吞反斜杠（这个坑已经踩过两次）。 */
  const SCRIPT_VERSION = (function(){
    try{
      if(typeof GM_info!=='undefined'&&GM_info.script&&GM_info.script.version)return String(GM_info.script.version);
    }catch(e){}
    /* 内测/本地：从脚本第一段注释里扫 */
    var src='';
    try{ src=String(document.currentScript&&document.currentScript.textContent||''); }catch(e){}
    if(!src){
      try{
        var ss=document.scripts;
        for(var i=0;i<ss.length;i++){
          var t=ss[i].textContent||'';
          if(t.indexOf('==UserScript==')>=0){ src=t; break; }
        }
      }catch(e){}
    }
    var at=src.indexOf('@version');
    if(at<0)return 'unknown';
    var rest=src.slice(at+8, at+40), out='', started=false;
    for(var k=0;k<rest.length;k++){
      var ch=rest.charAt(k), isDigit=(ch>='0'&&ch<='9');
      if(isDigit){ started=true; out+=ch; }
      else if(ch==='.'&&started && out.charAt(out.length-1)!=='.'){ out+=ch; }
      else if(started){ break; }
    }
    while(out.length&&out.charAt(out.length-1)==='.')out=out.slice(0,-1);
    return out||'unknown';
  })();
  /* 把版本号注入模板 */
  function withScriptVer(html){
    return String(html).split('__AGG_VERSION__').join(SCRIPT_VERSION);
  }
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
  /* v5.8.5：看图/看视频的遮罩单独走这两个变量，由设置里的滑杆实时改写（默认 20%）
     其余 --scrim-* 是卡片角标/说明栏用的，不受影响 */
  --viewer-scrim:rgba(0,0,0,.2);
  --video-scrim:rgba(0,0,0,.2);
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
.scope{font-size:11px;color:var(--accent);border:1px solid var(--accent);border-radius:4px;padding:1px 6px;white-space:nowrap;display:inline-block;transition:background .15s ease,color .15s ease}
/* v5.8.7：scope 标签（「UP图文 · xxx」）可点（切回图文），但之前只有 cursor:pointer 没有 hover 反馈，
   和旁边的「UP收藏集」(.godlc) 不一致。用户要求补上同样的背景高亮效果。 */
.scope:hover{background:var(--accent);color:var(--on-accent)}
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
/* v5.8.5 遮罩滑杆 */
.scrimlab{display:inline-flex;align-items:center;gap:8px;white-space:nowrap}
.scrimval{font-variant-numeric:tabular-nums;min-width:38px;text-align:right;font-size:11px;color:var(--accent)}
.scrimsl{width:180px;accent-color:var(--accent);cursor:pointer}
.iorowchk{display:inline-flex;align-items:center;gap:5px;cursor:pointer;white-space:nowrap}
.iorowchk input{accent-color:var(--accent);cursor:pointer}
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
.status{font-size:12px;color:var(--mut);margin:6px 0 10px;min-height:18px;
  display:flex;align-items:center;gap:10px;flex-wrap:wrap}
/* v5.8.1 抓取暂停键：贴在状态文字末尾，随抓取状态显示/隐藏 */
#pausefetch{flex:none;font-size:11px;line-height:1;padding:4px 9px;border-radius:999px;cursor:pointer;
  border:1px solid var(--line);background:var(--card);color:var(--mut);white-space:nowrap}
#pausefetch:hover{border-color:var(--accent);color:var(--accent)}
#pausefetch.on{border-color:var(--accent);background:var(--accent-soft);color:var(--accent);font-weight:600}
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
/* ===== 卡片墙：行优先 Grid（严格「从左到右 → 从上到下」）=====
   v5.11.7 结论：这里的排布方式本身没错，**晃的根因不在这**（见 visiblePosts 里的
   STICKY_ORDER / SHOWN_IDS）。所以保持 Grid 行优先：
     · 第 1..N 张卡 = 第一排，从左到右；
     · 第 N+1..2N 张 = 第二排，以此类推；
     · 一行的高度由该行最高的卡决定（这是 Grid 的固有语义，也是它看起来规整的原因）。
   不要为了"防抖"把它换成 columns / masonry —— 那会让阅读顺序变成列优先，与直觉不符。 */
.cardgrid{display:grid;grid-template-columns:repeat(var(--cols,4),minmax(0,1fr));gap:12px;align-items:start}
.card{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:14px;overflow:hidden;display:block}
/* v5.12.1：被过滤/搜索排除的卡不 remove，改成"占位隐身"。
   高度照样占着，所以同列后面的卡一动不动（这是"不再位移"的关键一步）。
   其它视觉一律不变 —— 正常卡片完全没有这条样式。 */
.card.gone{visibility:hidden;pointer-events:none}
.card .hd{display:flex;align-items:center;gap:8px;margin-bottom:8px}
.card .goauthor{display:inline-flex;align-items:center;gap:8px;cursor:pointer}
.card .goauthor:hover .nm{color:var(--accent)}
.card .face{width:28px;height:28px;border-radius:50%;object-fit:cover}
.card .nm{font-weight:600;font-size:13px}
.card .goopus{font-size:11px;color:var(--accent);border:1px solid var(--accent);border-radius:4px;padding:1px 5px;cursor:pointer;flex:none;margin-left:auto}
.card .goopus:hover{background:var(--accent);color:var(--on-accent)}
/* v5.13.9：聚合页里「再开聚合页」的入口直接置灰 —— 用户要一眼看出点不动，
   而不是点了才知道。（只在 blob: 页生效，B站主页不受影响） */
.card .goopus.nested-blocked,
.card .godlc.nested-blocked{opacity:.35;cursor:not-allowed;border-color:var(--line);color:var(--mut);background:transparent}
.card .goopus.nested-blocked:hover,
.card .godlc.nested-blocked:hover{background:transparent;color:var(--mut)}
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
/* ===== v5.12.2 紧凑模式也改成固定列（原来用 CSS columns，会整列重排）=====
   实测（真机）：紧凑模式下 display:block + column-count:4，
   只要**一张卡**的高度变化（补全把 1 图变 9 图），同列后面 3~27 张卡片就会整体位移。
   因为 CSS columns 是「平衡列」布局：浏览器为了让各列高度接近，会在内容变化时
   把卡片在列之间重新分配 —— 这就是紧凑模式下"一直在动"的原因。

   修法：与常规模式共用同一个 .ccol 固定列骨架（renderCards 已经在建），
   只是把外观调回紧凑的样子：无边框、无圆角、2px 缝隙、贴紧排列。
   视觉与原来一致，但卡片一旦放好就永不移动。 */
html[data-card-style="compact"] .cardgrid{
  display:flex;gap:2px;align-items:flex-start;
  background:var(--hairline)}
html[data-card-style="compact"] .cardgrid .ccol{
  flex:1 1 0;min-width:0;display:flex;flex-direction:column;gap:2px}
html[data-card-style="compact"] .card{
  margin:0;border:none;border-radius:0;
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
#cover{position:fixed;inset:0;background:var(--viewer-scrim);z-index:9999;display:none}
#cover.show{display:block}
/* v5.13.34：只用系统 grab（张开手，有清晰黑色描边）。
   不再切到 grabbing——它是实心拳头、几乎没描边，拖动时看着像"描边丢了"。
   保持同一个光标，视觉全程一致。 */
#bigimg{position:absolute;left:0;top:0;user-select:none;transform-origin:center center;cursor:grab}
#cover .nav{position:absolute;top:50%;transform:translateY(-50%);width:52px;height:52px;border-radius:50%;background:var(--nav-soft);color:var(--on-scrim);font-size:30px;line-height:1;display:grid;place-items:center;cursor:pointer;z-index:10001;border:none;user-select:none;padding:0}
#cover .nav:hover{background:var(--nav-hover)}
#cover .nav:active{background:var(--nav-active)}
#prev{left:16px}#next{right:16px}
#cover .close{position:absolute;top:14px;right:20px;font-size:34px;color:var(--on-scrim);cursor:pointer;z-index:10001;line-height:1;user-select:none}
#cover .cap{position:absolute;left:0;right:0;bottom:0;padding:10px 20px;background:var(--scrim-cap);color:var(--cap-fg);font-size:12px;text-align:center;z-index:10001;display:none}
#cover .cap span{color:var(--accent);cursor:pointer}
/* v5.13.27：看图/看视频按 Tab 切换「属性信息」浮层。默认隐藏，.show 时从左侧滑入。
   v5.13.28：选择器改为通用 .imginfo（不再限定 #cover），图片层 #cover 与视频层 #dlv 共用一套样式。 */
.imginfo{position:absolute;left:20px;top:20px;transform:translateX(-16px);z-index:10002;
  min-width:230px;max-width:min(340px,42vw);max-height:calc(100vh - 40px);overflow:auto;padding:14px 16px;border-radius:12px;
  background:var(--scrim-strong);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);
  border:1px solid var(--hairline);color:var(--on-scrim);font-size:12px;line-height:1.75;
  opacity:0;pointer-events:none;transition:opacity .18s ease,transform .18s ease}
.imginfo.show{opacity:1;pointer-events:auto;transform:translateX(0)}
.imginfo h4{margin:0 0 10px;font-size:12px;font-weight:600;letter-spacing:.03em;color:var(--on-scrim);
  display:flex;align-items:center;gap:6px}
.imginfo h4::before{content:'';width:3px;height:12px;border-radius:2px;background:var(--accent)}
.imginfo .ix{margin-left:auto;flex:none;width:20px;height:20px;display:grid;place-items:center;
  border-radius:6px;color:var(--on-scrim-soft);font-size:16px;line-height:1;cursor:pointer;user-select:none;
  transition:background .15s ease,color .15s ease}
.imginfo .ix:hover{background:var(--fill-soft);color:var(--on-scrim)}
.imginfo .ir{display:flex;gap:10px;align-items:baseline}
.imginfo .ik{flex:none;width:52px;color:var(--on-scrim-soft);font-size:11px}
.imginfo .iv{flex:1;color:var(--on-scrim);word-break:break-all;font-size:11.5px}
.imginfo .iv a{color:var(--accent);text-decoration:none}
.imginfo .iv a:hover{text-decoration:underline}
.imginfo .ihint{margin-top:10px;padding-top:8px;border-top:1px solid var(--hairline-faint);
  font-size:10.5px;color:var(--on-scrim-soft);text-align:center}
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
/* ===== v5.13.11 收藏集头部两行布局（用户要求：给创作者腾位置）=====
   第1行：作品名 + 创作者（头像+昵称，可点跳主页）
   第2行：提示 + 链接输入框 + 打开按钮
   这样创作者信息整行可用，不再和输入框抢宽度。 */
.dlchd{display:flex;flex-direction:column;gap:8px;padding:10px;background:var(--card);
  border:1px solid var(--line);border-radius:8px;margin-bottom:10px}
.dlchd .dlcrow1{display:flex;align-items:center;gap:10px;flex-wrap:wrap;min-width:0}
.dlchd .dlcrow2{display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0}
/* 创作者（纯文字昵称，可点跳主页；用户明确要求不要头像） */
.dlchd .dlccreator{display:inline-flex;align-items:center;min-width:0;
  padding:2px 9px;border-radius:999px;border:1px solid var(--line);
  background:var(--bg);cursor:pointer;transition:border-color .15s,background .15s}
.dlchd .dlccreator:hover{border-color:var(--accent);background:var(--accent-soft)}
.dlchd .dlccreator .uname{font-size:11px;color:var(--fg);white-space:nowrap;overflow:hidden;
  text-overflow:ellipsis;max-width:220px}
.dlchd .dlccreator:hover .uname{color:var(--accent)}
.dlchd .dlccreator[hidden]{display:none}
/* 状态行里的「返回图文」与暂停键排一起 */
.status #dlcback{flex:none;font-size:11px;line-height:1;padding:4px 9px;border-radius:999px;
  cursor:pointer;border:1px solid var(--line);background:transparent;color:var(--accent)}
.status #dlcback:hover{background:var(--accent);color:var(--on-accent)}
.status #dlcback[hidden]{display:none}
.dlchd .nm{font-size:13px;font-weight:600;color:var(--accent)}
.dlchd input{flex:1;min-width:180px;font:11px;padding:6px 8px;border:1px solid var(--line);border-radius:5px;background:var(--bg);color:var(--fg)}
.dlchd button{font:11px;padding:6px 10px;border:1px solid var(--line);border-radius:5px;background:var(--card);color:var(--fg);cursor:pointer;white-space:nowrap}
.dlchd button:hover{border-color:var(--accent)}
/* v5.7.0：多个收藏集的切换条（横向 chip，当前项高亮） */
/* v5.12.3：收藏集标签的右键菜单（复制链接等）。样式与卡片右键菜单保持同一套观感。 */
.dlchipmenu{position:fixed;z-index:9999;min-width:170px;padding:4px;border-radius:8px;
  border:1px solid var(--line);background:var(--card);box-shadow:0 8px 28px var(--shadow-lg);
  font-size:12px;animation:ctxin .09s ease-out}
.dlchipmenu .it{padding:7px 10px;border-radius:5px;cursor:pointer;color:var(--fg);white-space:nowrap}
.dlchipmenu .it:hover{background:var(--accent-soft);color:var(--accent)}
/* v5.12.6：复制结果气泡（用户要求：复制成功要有明确反馈） */
.aggtst{position:fixed;z-index:10050;left:50%;bottom:40px;transform:translateX(-50%) translateY(0);
  padding:9px 16px;border-radius:999px;font-size:12px;line-height:1.4;white-space:nowrap;
  border:1px solid var(--line);background:var(--card);color:var(--fg);
  box-shadow:0 8px 26px var(--shadow-lg);
  opacity:1;transition:opacity .24s ease,transform .24s ease}
.aggtst.ok{border-color:var(--ok,#7ec98a);color:var(--ok,#7ec98a)}
.aggtst.bad{border-color:var(--danger,#ff7b8a);color:var(--danger,#ff7b8a)}
.aggtst.out{opacity:0;transform:translateX(-50%) translateY(6px)}
@media (prefers-reduced-motion:reduce){.aggtst{transition:none}}
/* v5.12.3：复制受限时的兜底小框（blob 页 execCommand 常返回 false） */
.dlcopybox{position:fixed;z-index:10000;left:50%;top:22%;transform:translateX(-50%);
  width:min(560px,92vw);padding:14px;border-radius:10px;border:1px solid var(--line);
  background:var(--card);box-shadow:0 12px 40px var(--shadow-lg);font-size:12px}
.dlcopybox .t{color:var(--fg);margin-bottom:8px}
.dlcopybox .t b{color:var(--accent)}
.dlcopybox textarea{width:100%;height:64px;resize:vertical;font:11px monospace;
  background:var(--bg);color:var(--accent);border:1px solid var(--line);border-radius:6px;padding:8px}
.dlcopybox .ft{margin-top:8px;text-align:right}
.dlclist{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 10px}
.dlclist[hidden]{display:none}
.dlclist .chip{display:inline-flex;align-items:center;gap:6px;padding:5px 10px;font-size:11px;border:1px solid var(--line);border-radius:999px;background:var(--card);color:var(--fg);cursor:pointer;white-space:nowrap;transition:background .15s ease,border-color .15s ease,color .15s ease,box-shadow .15s ease}
.dlclist .chip:hover{border-color:var(--accent);color:var(--accent)}
/* v5.9.6 选中态：只做视觉高亮（底色+描边+外发光），不改变顺序、不撑高行 */
.dlclist .chip.on{background:var(--accent-soft);border-color:var(--accent-line);color:var(--accent);font-weight:600;box-shadow:0 0 0 2px var(--accent-soft) inset,0 0 0 1px var(--accent-line)}
.dlclist .chip .cnt{font-size:10px;color:var(--mut)}
.dlclist .chip.on .cnt{color:var(--accent)}
/* v5.9.6 出错红点：名字末尾一个小圆点，绝对定位不参与换行，不影响 chip 尺寸与顺序。
   出错时 chip 本身也淡化描边，一眼能看出"这个有问题"。 */
/* v5.11.2：非当前UP的收藏集 —— 虚线描边 + 降低不透明度，一眼区分 */
.dlclist .chip.other{border-style:dashed;border-color:var(--line);color:var(--mut);background:transparent}
.dlclist .chip.other.on{border-style:dashed;border-color:var(--accent-line);color:var(--accent);background:var(--accent-soft);box-shadow:none}
.dlclist .chip.other:hover{border-color:var(--accent);color:var(--accent)}
.dlclist .chip.bad{border-color:var(--danger,#ff7b8a);color:var(--danger,#ff7b8a);position:relative}
.dlclist .chip.bad:hover{border-color:var(--danger,#ff7b8a)}
.dlclist .chip.bad.on{background:rgba(255,123,138,.12);border-color:var(--danger,#ff7b8a);color:var(--danger,#ff7b8a)}
.dlclist .chip .chipdot{display:inline-block;width:6px;height:6px;border-radius:50%;
  background:var(--danger,#ff7b8a);margin-left:2px;flex:none;
  box-shadow:0 0 0 2px rgba(255,123,138,.22)}
/* ===== v5.8.0 全屏查看层（图片/视频共用）=====
   v5.8.2 三处调整（按用户要求）：
     ① 遮罩不再是全不透明，改成 50% —— 还能隐约看到下面的页面，不闷
     ② 视频不再 width/height:100% 铺满（那样 stage 被吃满，没有"视频外"可点，
        所以只能靠右上角 × 退出，进度条也被拉得跟屏幕一样长）
        改成按画面大小自适应、居中，四周留出点击区
     ③ 点空白区（#dlvstage 的 padding 部分 / 遮罩本身）都退出 */
#dlv{position:fixed;inset:0;z-index:10020;display:none;
  background:var(--video-scrim);             /* v5.8.5：由设置里的「视频遮罩」滑杆控制，默认 20% */
  -webkit-backdrop-filter:blur(2px);backdrop-filter:blur(2px);
  flex-direction:column;align-items:center;justify-content:center}
#dlv.show{display:flex}
/* stage 是「可点退出的空白区」：视频/图片居中，剩余区域全归 stage */
#dlv .dlvstage{position:relative;flex:1;width:100%;display:flex;align-items:center;justify-content:center;
  min-height:0;padding:24px 72px;box-sizing:border-box}
#dlv .dlvstage img{max-width:100%;max-height:100%;object-fit:contain;
  border-radius:6px;box-shadow:0 10px 40px var(--shadow-lg);cursor:zoom-in}
/* 视频：按可用空间自适应，保持宽高比，四周留白给「点外面退出」
   v5.8.8：加 aspect-ratio:auto 与 display:block，确保元数据未到时也不会被撑成方形；
   max-height 用 100% 配合父级 flex 的 min-height:0，才能真正压住高度。 */
#dlv .dlvstage video{max-width:100%;max-height:100%;width:auto;height:auto;
  object-fit:contain;display:block;
  border-radius:6px;background:#000;box-shadow:0 10px 40px var(--shadow-lg);cursor:default}
/* ===== v5.13.19 视频「上一个 / 下一个」切换按钮：移到画面左右**外侧** =====
   v5.13.15 曾做两套：.vnav.out 贴浏览器窗口最边缘、.vnav.in 浮在画面里面。
   用户要求：只留一套，且从「画面里面」挪到「画面左右边缘外侧」，
   贴在浏览器窗口最左/最右边缘的那套删掉。
   做法：按钮是 #dlvvidwrap 内的正常流 flex 项，视频居中，
   两侧各让出「46px 按钮 + 10px 间距」的槽位 ——
   所以窗口模式下按钮必然落在画面之外，既不压画面，
   也不会被画面底部的原生控制条挡住。
   全屏时画面铺满整屏、没有「外侧」可言，才退回绝对定位浮在画面左右；
   按钮是 wrap 的子节点，仍在全屏子树里，所以全屏可见。
   按钮一律 pointer-events:auto，避免被 .dlvcap 的 pointer-events:none 连带。 */
#dlv .vnav{position:relative;flex:0 0 auto;width:46px;height:46px;border-radius:50%;border:none;
  background:var(--nav-soft);color:var(--on-scrim);cursor:pointer;padding:0;
  display:flex;align-items:center;justify-content:center;z-index:4;
  pointer-events:auto;transition:background .12s,opacity .12s}
#dlv .vnav:hover{background:var(--nav-hover)}
#dlv .vnav:active{transform:scale(.93)}
#dlv .vnav svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2.4;
  stroke-linecap:round;stroke-linejoin:round;display:block}
/* 窗口模式：在流内，用 order 把画面夹在中间（DOM 顺序已是 上一个→画面→下一个） */
#dlv .vnav.in{opacity:.85}
#dlv .vnav.in#dlvprevIn{order:-1}
#dlv .vnav.in#dlvnextIn{order:1}
#dlv .vnav.in:hover{opacity:1}
/* 视频容器：全屏时由它代表「整个画面」，按钮是它的子节点才不会被全屏丢掉 */
#dlv .dlvvidwrap{position:relative;display:flex;align-items:center;justify-content:center;
  gap:10px;max-width:100%;min-width:0;
  /* min-height 不是装饰：视频元数据未到（或源失效）时 wrap 高度会塌成 0，
     留一点高度让按钮不至于挤在一条线上。 */
  min-height:260px}
/* 画面本体：×/⛶/序号的定位基准（v5.13.20 起这组只在全屏显示） */
#dlv .dlvvidbox{position:relative;display:flex;align-items:center;justify-content:center;
  flex:0 1 auto;min-width:0;max-width:100%;max-height:100%}
/* ===== 全屏：画面铺满，按钮退回浮层 ===== */
#dlv .dlvvidwrap:fullscreen{width:100vw;height:100vh;gap:0;min-height:0;background:#000}
#dlv .dlvvidwrap:fullscreen video{width:100%;height:100%;max-width:100%;max-height:100%;
  object-fit:contain;border-radius:0;box-shadow:none}
#dlv .dlvvidwrap:fullscreen .dlvvidbox{width:100%;height:100%;max-width:none;max-height:none}
#dlv .dlvvidwrap:fullscreen .vnav.in{position:absolute;top:50%;transform:translateY(-50%)}
#dlv .dlvvidwrap:fullscreen .vnav.in:active{transform:translateY(-50%) scale(.93)}
#dlv .dlvvidwrap:fullscreen .vnav.in#dlvprevIn{left:14px}
#dlv .dlvvidwrap:fullscreen .vnav.in#dlvnextIn{right:14px}
/* 只有一部视频时，切换按钮不该假装能按 */
#dlv .vnav[disabled]{opacity:.22;cursor:default}
#dlv .vnav[disabled]:hover{background:var(--nav-soft)}
#dlv .vnav[disabled]:active{transform:none}
#dlv .dlvvidwrap:fullscreen .vnav[disabled]:active{transform:translateY(-50%)}
/* 容器内的 ×、⛶、序号：**只在全屏**出现（v5.13.20）。
   用户反馈「按键重复」：正常观看时，画面上方浮的这一套，与画面下方的说明栏
   （#dlvcap：标题 + 视频 N/M）以及视频自带控制条里的全屏键重复了，不需要。
   所以正常模式整组隐藏；全屏时画面铺满、下方说明栏不在全屏子树里看不见，
   这组才浮出来，作为全屏里唯一的退出 / 全屏 / 序号入口。 */
#dlv .vchrome{position:absolute;width:38px;height:38px;border-radius:50%;border:none;
  background:var(--nav-soft);color:var(--on-scrim);cursor:pointer;padding:0;z-index:5;
  display:flex;align-items:center;justify-content:center;pointer-events:auto}
#dlv .vchrome:hover{background:var(--nav-hover)}
#dlv .vchrome svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2.2;
  stroke-linecap:round;stroke-linejoin:round;display:block}
#dlv .vclose.in{top:12px;right:12px}
#dlv .vfs.in{top:12px;right:58px}
#dlv .vpos.in{position:absolute;top:18px;left:16px;font-size:12px;color:var(--on-scrim);
  background:var(--nav-soft);padding:4px 10px;border-radius:999px;z-index:5;pointer-events:none}
/* v5.13.20：正常模式整组隐藏 —— 这些信息画面下方已有，浮在画面上属重复 */
#dlv .vchrome.in,#dlv .vpos.in{display:none}
/* 全屏时才显示：画面铺满整屏，下方说明栏不在全屏子树内，这组是唯一入口 */
#dlv .dlvvidwrap:fullscreen .vchrome.in{display:flex}
#dlv .dlvvidwrap:fullscreen .vpos.in{display:block}
#dlv .dlvvidwrap:fullscreen .vchrome.in,#dlv .dlvvidwrap:fullscreen .vpos.in{opacity:.55}
#dlv .dlvvidwrap:fullscreen:hover .vchrome.in{opacity:1}
#dlv .dlvclose{position:absolute;top:14px;right:20px;font-size:34px;color:var(--on-scrim);cursor:pointer;
  z-index:3;line-height:1;user-select:none}
#dlv .dlvclose:hover{color:var(--accent)}
#dlv .dlvcap{position:absolute;left:0;right:0;bottom:0;padding:14px 20px;text-align:center;
  background:var(--grad-info);color:var(--cap-fg);font-size:12px;display:flex;gap:12px;
  align-items:center;justify-content:center;flex-wrap:wrap;pointer-events:none}
#dlv .dlvcap b{color:#fff;font-weight:600;font-size:13px}
#dlv .dlvpos{color:var(--accent)}
#dlv .dlvhint{opacity:.62;font-size:11px}

/* ===== v5.8.0 下载方式菜单 ===== */
#dlmenu{position:fixed;z-index:10030;display:none;background:var(--card);border:1px solid var(--line);
  border-radius:10px;box-shadow:0 12px 40px var(--shadow-lg);padding:6px;max-height:70vh;overflow:auto}
#dlmenu.show{display:block}
#dlmenu .dlmtitle{font-size:11px;color:var(--mut);padding:8px 10px 9px;border-bottom:1px solid var(--line);
  margin-bottom:6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#dlmenu .dlmrow{display:flex;align-items:center;gap:10px;width:100%;text-align:left;padding:9px 10px;
  border:none;border-radius:7px;background:transparent;color:var(--fg);cursor:pointer}
#dlmenu .dlmrow:hover{background:var(--accent-soft)}
#dlmenu .dlmtag{flex:none;font-size:10px;padding:2px 6px;border-radius:4px;border:1px solid var(--accent-line);
  color:var(--accent);white-space:nowrap}
#dlmenu .dlmmain{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
#dlmenu .dlmmain b{font-size:12px;font-weight:600;color:var(--fg)}
#dlmenu .dlmmain em{font-size:10.5px;font-style:normal;color:var(--mut);line-height:1.4}
#dlmenu .dlmgo{flex:none;font-size:11px;color:var(--accent);white-space:nowrap}
#dlmenu .dlmfoot{font-size:10px;color:var(--mut);text-align:center;padding:8px 0 4px;border-top:1px solid var(--line);margin-top:6px}
#dlmenu .dlmempty{padding:16px;font-size:12px;color:var(--mut);text-align:center}

/* ===== v5.9.0 收藏集诊断面板 ===== */
/* v5.9.1：#dlcgrid 是 grid(auto-fill,minmax(180px,1fr))，诊断面板塞进去会被压成 180px 宽，
   里面的 flex 行随之被挤到 1 个字宽 → 每个字符竖排。
   修法：① 面板 grid-column:1/-1 横跨所有列；② 行内用 grid 两列（固定标签列 + 自适应值列），
   不给 .v 设 flex:1 + min-width:0（那组合在窄容器里会退化到 0）。 */
.dlcdiag{grid-column:1/-1;width:100%;max-width:900px;margin:8px 0;background:var(--card);
  border:1px solid var(--line);border-radius:10px;padding:14px 16px;font-size:12px;line-height:1.7;
  box-sizing:border-box}
.dlcdiagtop{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding-bottom:10px;
  margin-bottom:10px;border-bottom:2px solid var(--line)}
.dlcdiagtop b{font-size:13px}
.dlcdiagtop .nm2{font-size:11px;color:var(--mut)}
.dlcdiagwhy{color:var(--fg);margin-bottom:8px}
.dlcdiaghint{background:var(--accent-soft);border-left:3px solid var(--accent);
  padding:7px 10px;border-radius:4px;color:var(--fg);margin-bottom:10px;font-size:11.5px}
.dlcdiagrows{display:flex;flex-direction:column;gap:4px;margin-bottom:10px}
.dlcdiagrow{display:grid;grid-template-columns:130px minmax(0,1fr);gap:10px;align-items:baseline}
.dlcdiagrow .k{color:var(--mut);font-size:11px;text-align:right;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dlcdiagrow .v{color:var(--fg);font-size:11.5px;word-break:break-all;overflow-wrap:anywhere;min-width:0}
.dlcdiagrow .v.mono{font-family:ui-monospace,Consolas,monospace;font-size:10.5px;color:var(--mut)}
.dlcdiagurl{display:grid;grid-template-columns:130px minmax(0,1fr);gap:10px;
  align-items:baseline;margin:0 0 10px;padding:8px 10px;border-radius:6px;
  background:var(--accent-soft);border-left:3px solid var(--accent)}
.dlcdiagurl .k{color:var(--mut);font-size:11px;text-align:right;white-space:nowrap}
.dlcdiagurl a{color:var(--accent);font-size:11px;word-break:break-all;text-decoration:none;
  font-family:ui-monospace,Consolas,monospace}
.dlcdiagurl a:hover{text-decoration:underline}
.dlcdiagraw{margin-bottom:10px}
.dlcdiagraw summary{cursor:pointer;color:var(--mut);font-size:11px;padding:4px 0}
.dlcdiagraw summary:hover{color:var(--accent)}
.dlcdiagraw pre{margin:6px 0 0;padding:10px;background:var(--bg);border:1px solid var(--line);
  border-radius:6px;font-size:10.5px;line-height:1.6;overflow:auto;max-height:260px;
  font-family:ui-monospace,Consolas,monospace;white-space:pre-wrap;word-break:break-all}
.dlcdiagfoot{display:flex;gap:8px;padding-top:10px;border-top:1px solid var(--line)}
.dlcdiagfoot button{font-size:11px;padding:6px 12px;border-radius:6px;cursor:pointer;
  border:1px solid var(--line);background:var(--card);color:var(--fg)}
.dlcdiagfoot button:hover{border-color:var(--accent);color:var(--accent)}

.dlcgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:10px}
.dlccard{background:var(--card);border:1px solid var(--line);border-radius:8px;overflow:hidden}
/* v5.6.0：卡面比例跟真实卡才对（B站收藏集卡基本是 2:3，但别写死——按 --ar 走，缺省 2/3） */
.dlccard .thumb{position:relative;aspect-ratio:var(--ar,2/3);background:var(--bg);overflow:hidden}
.dlccard .thumb img,.dlccard .thumb video{width:100%;height:100%;object-fit:contain;display:block}
/* v5.6.0：动态卡先只显示缩略图 + 播放键，点了才进全屏（13 个 video 一次性进 DOM 会拉爆加载） */
/* v5.6.0：播放键放右下角 —— 卡面是角色立绘，放正中会挡住脸 */
/* v5.8.9 修「播放键图标歪」：
   旧写法用 '▶' 字符 + display:flex 居中，但浏览器给按钮自动补的是
   padding: 1px 6px，而代码又写了 padding-left:2px —— 左右内边距不对称(2 vs 12)，
   文字整体被推向左约 5px。而 '▶' 字形本身在 Arial 里左右留白也不均匀。
   现在改用内联 SVG 三角形：不受字体影响，几何完全可控；
   并显式把 padding 归零，靠 flex 居中。底色改成品牌粉（用户截图里的样子）。 */
.dlccard .thumb .playbig{position:absolute;right:8px;bottom:8px;width:38px;height:38px;
  border-radius:50%;border:none;padding:0;margin:0;
  background:var(--accent);color:var(--on-accent);
  cursor:pointer;display:flex;align-items:center;justify-content:center;
  box-shadow:0 2px 8px rgba(0,0,0,.35);
  transition:transform .15s ease,background .15s ease}
.dlccard .thumb .playbig svg{display:block;width:15px;height:15px;
  /* v5.8.9：实测边界盒中心比圆心右偏 1.94px（因 path 尖端在右、底边在左）。
     三角形视觉重心 = 三顶点均值 = (8+8+19)/3 = 11.667，比 viewBox 中心 12 偏左 0.333；
     换算到 15px 显示尺寸约 0.21px。综合取 margin-left:0 —— 让边界盒居中，
     这样左右留白对称，肉眼最平衡（实测 dx 从 +1.94 收敛到 0 附近）。 */
  margin-left:0;
  fill:currentColor}
.dlccard .thumb .playbig:hover{background:var(--accent);filter:brightness(1.08);transform:scale(1.06)}
.dlccard .thumb .playbig:active{transform:scale(.96)}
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
    <h1>B站图文聚合</h1><span class="ver">v5.13.34</span><span class="scope" id="scope"></span>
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
          <!-- v5.9.2：与「按点赞筛」完全对称的一条 -->
          <label style="margin-left:10px"><input type="checkbox" data-f="minCmtOn"> 按评论筛</label>
          <input id="mincmt" type="number" min="0" placeholder="最低评论" class="numin">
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
        <!-- v5.8.5 看图遮罩：视频与图片分开，拖动即时生效，不需要刷新 -->
        <div class="pg pgcol">
          <span class="pglab">看图遮罩</span>
          <div class="iorow">
            <label class="scrimlab">图片
              <input type="range" class="scrimsl" id="cfgImgScrim" min="0" max="100" step="1">
              <span class="scrimval" id="imgScrimVal">50%</span>
              <em>0=全透明 100=纯黑</em>
            </label>
          </div>
          <div class="iorow">
            <label class="scrimlab">视频
              <input type="range" class="scrimsl" id="cfgVidScrim" min="0" max="100" step="1">
              <span class="scrimval" id="vidScrimVal">50%</span>
              <em>0=全透明 100=纯黑</em>
            </label>
          </div>
          <div class="iohint">只影响「点开大图 / 播放视频」时的背景暗度，不影响卡片和列表。拖动立即生效。</div>
        </div>
        <!-- v5.8.6 视频声音：与播放器内拖动音量条双向同步，退出重进保持 -->
        <div class="pg pgcol">
          <span class="pglab">视频声音</span>
          <div class="iorow">
            <label class="scrimlab">音量
              <input type="range" class="scrimsl" id="cfgVidVolume" min="0" max="100" step="1">
              <span class="scrimval" id="vidVolumeVal">60%</span>
            </label>
            <label class="iorowchk">
              <input type="checkbox" id="cfgVidMuted">
              <span>静音</span>
            </label>
          </div>
          <div class="iohint">在播放器里拖音量条或点静音也会记下来，下次播放沿用。静音时音量值仍保留，取消静音即恢复。</div>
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
  <!-- ===== v5.13.11 头部重排（用户要求：腾出空间显示创作者）=====
       原来：状态行只有文字+暂停键；收藏集头部一行塞了「名称 + 提示 + 链接输入框 + 打开 + 返回」，
             宽度不够，创作者信息完全没地方放。
       现在：
         · 状态行：抓取文字 + 暂停键 + 「返回图文」按钮（跟随状态行一起走）
         · 收藏集头部第 1 行：作品名 + 创作者头像 + 昵称（可点跳主页）
         · 收藏集头部第 2 行：提示 + 链接输入框 + 打开按钮
       这样第 1 行整行都是创作者的位置。 -->
  <div class="status"><span id="status">正在载入…</span><button id="dlcback" hidden title="返回图文列表">返回图文</button><button id="pausefetch" hidden title="暂停 / 继续抓取">暂停</button></div>
  <div id="grid"></div>
  <!-- v5.5.0 收藏集视图：URL hash 带 #dlc=actId,lotteryId 时激活 -->
  <div id="dlcview">
    <div class="dlchd">
      <!-- 第 1 行：作品名 + 创作者 -->
      <div class="dlcrow1">
        <span class="nm" id="dlcname">收藏集</span>
        <span class="dlccreator" id="dlccreator" hidden>
          <span class="uname" id="dlcuname" title="打开创作者主页"></span>
        </span>
      </div>
      <!-- 第 2 行：提示 + 链接输入框 + 打开 -->
      <div class="dlcrow2">
        <span class="hint" id="dlchint">在动态里点「收藏集」进入，或粘贴收藏集链接 ↓</span>
        <input type="text" id="dlcurl" placeholder="粘贴 blackboard/activity 链接，含 id= 与 lottery_id=">
        <button id="dlcgo">打开收藏集</button>
      </div>
    </div>
    <!-- v5.7.0：一个 UP 可能有多个收藏集。这里列出来，点一下切换；只有一个时自动隐藏 -->
    <div class="dlclist" id="dlclist" hidden></div>
    <div class="dlcgrid" id="dlcgrid"></div>
  </div>
  <!-- v5.8.0 全屏查看层（v5.13.15 起只放视频）。点画面外退出，Esc 退出。
       v5.13.19：切换按钮只剩一套，挂在 #dlvvidwrap 内、画面的左右**外侧**
       （贴浏览器窗口最左/最右边缘的 .vnav.out 这套已按用户要求删除）。
       全屏时画面铺满整屏，按钮退回绝对定位浮在画面左右，随容器一起进全屏。
       v5.13.20：画面上方的 ×/⛶/序号改为**只在全屏**显示 —— 正常观看时这些
       信息画面下方的说明栏与视频控制条里已有，浮在画面上属重复。 -->
  <div id="dlv">
    <span class="dlvclose" id="dlvclose" title="关闭（Esc）">×</span>
    <div class="dlvstage" id="dlvstage"></div>
    <div class="dlvcap" id="dlvcap"></div>
    <div class="imginfo" id="vidinfo"></div>
  </div>
  <!-- v5.8.0 下载方式菜单 -->
  <div id="dlmenu"></div>
  <div class="tail loading" id="tail" hidden></div>
</div>
<button id="fab" title="展开工具栏" aria-label="展开工具栏" aria-hidden="true">
  <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true">
    <path d="M3 5.5h14M3 10h14M3 14.5h14"/><circle cx="7" cy="5.5" r="1.9" fill="var(--bg)"/><circle cx="13" cy="10" r="1.9" fill="var(--bg)"/><circle cx="6" cy="14.5" r="1.9" fill="var(--bg)"/>
  </svg>
</button>
<div id="cover"><button class="nav" id="prev">‹</button><button class="nav" id="next">›</button><span class="close" id="bigclose">×</span><img id="bigimg"><div class="cap" id="cap"></div><div class="imginfo" id="imginfo"></div></div>
<div id="cmtbox"><div class="ch"><b>评论</b><span id="cmtclose">×</span></div><div id="cmtlist"></div><div class="cf"><input id="cmtinput" placeholder="发一条友善的评论…"><button id="cmtsend">发送</button></div></div>
<script>
(function(){
  'use strict';
  var $=function(s){return document.querySelector(s)};
  /* v5.13.1：脚本版本号。这里是占位，外层在生成 HTML 时会替换成真实版本
     （见 withScriptVer()）。内层拿不到 GM_info，也读不到 UserScript 头注释，
     所以只能由外层注入。 */
  var SCRIPT_VERSION='__AGG_VERSION__';
  /* ===== v5.13.7 层级自检标记 =====
     子窗口要判断「我的 opener 是 B站主页 还是 另一个聚合页」。
     聚合页给自己打一个标记，子窗口读 opener.__AGG_IS_AGG 即可识别套娃。
     这个标记只用于层级判断，不承载任何权限。 */
  try{ Object.defineProperty(window,'__AGG_IS_AGG',{value:true,enumerable:false,configurable:false}); }catch(e){ window.__AGG_IS_AGG=true; }
  /* ===== v5.11.6 内层（聚合页）统一静默日志 =====
     用户要求：收藏集 / UP 图文出错时不要弹窗、不要跳转页面，只在控制台打印。
     这个模板页是独立文档，拿不到外层作用域，所以同款 lgErr/lgDbg 在这里再定义一份。
     约定：失败 console.error，进度 console.debug；这里绝不允许出现 alert / location 跳转。 */
  function lgErr(scope,msg,extra){
    try{
      if(extra===undefined)console.error('[B站图文聚合器]['+scope+'] '+msg);
      else console.error('[B站图文聚合器]['+scope+'] '+msg,extra);
    }catch(e){}
  }
  function lgDbg(scope,msg,extra){
    try{
      if(extra===undefined)console.debug('[B站图文聚合器]['+scope+'] '+msg);
      else console.debug('[B站图文聚合器]['+scope+'] '+msg,extra);
    }catch(e){}
  }
  var KEY='bili_opus_agg_data_v7';   // v5.9.9：与 CFG.DATA_KEY 同步升级，强制重抓带 src 标记的数据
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
  /* ===== v5.11.9 【单UP页「已抓 0 条」的真正根因修复】=====
     用户操作：在**卡片**上点「图文」进入单UP页 → 一直「正在抓取… 已抓 0 条」。
     根因（结构性，不是偶发）：
       卡片上的「图文」按钮跑在**内层聚合页**（blob: 页）里，它的流程是
         window.open('', wn) 先开一个具名空白窗 → 再让 B站主页按窗口名导航过去。
       于是新开的「UP图文」页的 opener 指向的是**父聚合页**，不是 B站主页。
       而旧代码处处假设 opener == B站主页：
         · 发 biliAggAuthorFetch → 发给了父聚合页（它没有这个处理器）→ 永远没人回应 → 0 条；
         · B站主页即使把数据推过来，也会被「e.source !== window.opener」这条校验丢掉。
       从主页 tab 直接打开的单UP页没有这个问题（opener 就是 B站主页），
       所以现象只在「卡片里点图文」这条路径上出现 —— 与用户描述完全一致。

     修法：不再假设 opener 是谁，而是把 **opener 链上的所有祖先窗口**都当成可用通道。
       · UP 图文页：opener=父聚合页，父聚合页的 opener=B站主页 → 链上两级都发；
       · B站主页收到后照常 fetchAuthorAll，并把数据推给「发起请求的那个窗口」；
       · 内层接收侧的身份校验从「必须等于 opener」放宽为「必须在这条链上」。
     这样两条入口（主页 tab / 卡片）走同一套代码，不需要额外的转交协议。 */
  /* ===== v5.12.6 关键修复：opener 链必须**每次现取**，不能开机算一次 =====
     现象：从外面点「图文」进来，页面一直「正在抓取… 已抓 0 条」，必须手动刷新才出内容。
     根因：v5.11.9 把 opener 链算成一次性的 HOST_CHAIN 常量，在脚本**执行的第一刻**求值。
     而这一刻 window.opener 常常还没就绪（新开的标签页、按窗口名导航的空白窗），
     于是 HOST_CHAIN 永久是空数组：
       · sendHost()      → 没有任何可发目标 → 抓取请求根本发不出去 → 永远 0 条；
       · isAncestor(src) → 恒为 false     → B站主页推来的数据也全被拒收。
     刷新之所以"能好"，是因为那时 opener 已经就绪。
     现在改成：链**按需实时计算**，并且 isAncestor 在链为空时退化为"接受 opener"，
     保证任何时序下都不会自我锁死。 */
  var HOST=null;                       // 兼容旧名字：懒取（见 hostChain()）
  var HOST_ORIGIN=OPENER_ORIGIN;
  /* v5.13.8：链不可读时的放行计数（原为单次布尔，实测会被无关消息一次用光） */
  var HOST_WARMUP_TRIES=0;

  /* 实时求 opener 链：opener → opener.opener → …（最多 5 级，防环/防异常） */
  function hostChain(){
    var out=[],w=null,n=0;
    try{ w=window.opener; }catch(e){ w=null; }
    while(w&&n<5){
      out.push(w);
      n++;
      try{ w=w.opener; }catch(e){ break; }
    }
    return out;
  }
  /* 兼容：老代码把它当变量用，这里用 getter 语义的取值函数替代 */
  try{
    Object.defineProperty(window,'__HOST_CHAIN_GETTER__',{value:hostChain,configurable:true});
  }catch(e){}

  /* ===== v5.13.8 【关键修复】只发给**直接 opener**，不沿链广播 =====
     实测三层套娃（B→A→H）失败的真根因：
       旧实现把请求沿整条链广播（A 和 H 都收到），H 直接用 e.source 回复 B，
       完全绕过了 A。结果：
         · A 的 __RELAY_SUBS 永远是空的（它从没收到过 B 的请求）；
         · H 的回推若走「A 转发给子窗口」这条路，A 无子窗口记录 → 断链；
         · B 只收到 H 的直推，而 H 的 e.source 是 B 本身，看起来能用，
           但一旦 H 那边因为 isOurAgg 认不出 B（多层窗口引用拿不到）就彻底断。
     新实现：**只发给 opener**，由 opener 逐层向上转发（内层的 RELAY_TYPES 正是为此设计）。
       这样每一层都能在 __RELAY_SUBS 里记下"谁向我要过"，回执就能原路逐层传回。
     安全性不变：仍然只发给我们自己的 opener 链（不广播到任意窗口）。 */
  function sendHost(msg){
    var op=null;
    try{ op=window.opener; }catch(e){ op=null; }
    if(!op){
      lgErr('host','向 B站页面发送消息失败（opener 不可用）',{type:String(msg&&msg.type||'')});
      return false;
    }
    try{
      op.postMessage(msg,'*');
      return true;
    }catch(e){
      /* 万一 opener 不可达，再退化为沿链试一遍（老浏览器兼容） */
      var chain=hostChain(), sent=false;
      for(var i=0;i<chain.length;i++){
        try{ chain[i].postMessage(msg,'*'); sent=true; }catch(e2){}
      }
      if(!sent) lgErr('host','向 B站页面发送消息失败（opener 链不可达）',{type:String(msg&&msg.type||'')});
      return sent;
    }
  }
  /* 这个窗口是不是「我的祖先链上的一员」—— 接收侧用它放宽校验。
     v5.12.6：链为空时退化为「接受 opener 本身」，避免开机瞬间把真数据全拒掉；
     若连 opener 都取不到，则接受同源消息（来源已被浏览器限定在本页的打开者链上）。 */
  /* v5.13.8：本页开出去的子窗口（relay 需要认出它们） */
  var _MY_CHILDREN=[];
  function rememberChild(w){
    if(!w)return;
    for(var i=0;i<_MY_CHILDREN.length;i++){ if(_MY_CHILDREN[i]===w)return; }
    _MY_CHILDREN.push(w);
    if(_MY_CHILDREN.length>20)_MY_CHILDREN.shift();
  }
  function isMyChild(src){
    if(!src)return false;
    /* ① 先查显式登记表（openAuthorAgg/openDlcView 里 rememberChild 记的） */
    for(var i=0;i<_MY_CHILDREN.length;i++){
      var w=_MY_CHILDREN[i];
      var alive=false;
      try{ alive=!!(w&&!w.closed); }catch(e){ alive=false; }
      if(!alive){ _MY_CHILDREN.splice(i,1); i--; continue; }
      if(w===src)return true;
    }
    /* ② v5.13.8 关键：**反查 src 的 opener 是不是我**。
       实测发现 rememberChild 不一定被走到（例如窗口由其它路径创建、或页面重载后登记表丢失），
       而浏览器保证 src.opener 指向真正的打开者。读不到（跨域/已关闭）就当不是，不误判。 */
    try{
      if(src.opener && src.opener===window)return true;
    }catch(e){}
    return false;
  }
  function isAncestor(src){
    if(!src||src===window)return false;
    /* v5.13.8：**我自己开出去的子窗口**也要认。
       套娃场景：B 的请求只发给 opener(A)，A 必须认得出"这是 B 发来的"才能转发；
       而 A 的 hostChain() 只有 [H]，B 根本不在链上 → 旧代码直接丢弃 → 断链。 */
    if(isMyChild(src))return true;
    var chain=hostChain();
    for(var i=0;i<chain.length;i++){ if(chain[i]===src)return true; }
    try{ if(window.opener&&window.opener===src)return true; }catch(e){}
    /* ===== v5.12.9 安全收紧 =====
       旧代码这里直接 return true（「accept anything」），注释说"同源限定"但根本没实现 ——
       等于任何窗口都能给我推数据。虽然能推到这个窗口的必须持有我们的窗口引用，
       但一旦某个同源页面通过 window.open 链拿到引用，就能污染数据。
       现在：只有「链上成员」或「opener 本身」可信。
       若 opener 因跨域不可读导致链为空，则**允许一次**（用 __warmup 标记），
       让首屏数据能进来；之后必须能对上链，避免长期敞开。 */
    /* ===== v5.13.8 【关键修复】warmup 只能在「链确实为空」时用，且不能一次用光 =====
       实测现象：A 页面刚加载那一瞬间 window.opener 还没就绪，
         hostChain() 返回空 → 走进 warmup 分支 → HOST_WARMUP_DONE 被永久置 true。
       之后真正的数据到达时，链已经可读了（[H]），但代码先检查 warmup...
       而 warmup 已被消耗，且这条消息的来源确实在链上——所以不该走到这里。
       真正的问题是：**warmup 被一条无关消息消耗掉了**，之后如果链仍然读不到
       （多层套娃里 B 的链只有 A，而数据从 H 转来时要经过 A→B），就全被拒。

       新逻辑：
         · 只有 chain 为空（真的读不到 opener）才考虑放行；
         · 放行次数给 3 次而不是 1 次 —— 初始化期可能有多条握手消息；
         · 一旦链可读，warmup 立刻作废，不再放行任何来源。 */
    if(chain.length===0 && HOST_WARMUP_TRIES<3){
      HOST_WARMUP_TRIES++;
      lgDbg('host','opener 链暂不可读，放行消息以完成握手（第 '+HOST_WARMUP_TRIES+' 次）');
      return true;
    }
    return false;
  }
  /* ===== v5.12.9 安全：decodeURIComponent 必须包 try =====
     hash 里若出现畸形百分号编码（如 #only=% 或 #only=%E4 被截断），
     decodeURIComponent 会抛 URIError。而这两行在脚本最顶层，
     一抛就是**整个内层脚本中断** → 页面停在空白/「正在抓取」不动，
     表现为「点进来卡住、刷新才好」（和之前查的 opener 问题症状撞车，极难区分）。
     实测：decodeURIComponent('%') 与 decodeURIComponent('%E4') 均抛 URIError。 */
  function safeDecode(s){
    try{ return decodeURIComponent(s); }
    catch(e){ lgErr('boot','hash 参数含畸形编码，已忽略该段',{raw:String(s||'').slice(0,80)}); return ''; }
  }
  /* v5.13.2：SCOPED 会被拼进接口 host_mid 参数，必须是纯数字。
     原来不校验（实测 only=12%26only%3D666 还原后含特殊字符），
     会发出无效请求。非数字一律视为"没有作用域"。 */
  function onlyDigits(s){
    var t=String(s||'');
    if(!t)return '';
    for(var i=0;i<t.length;i++){var c=t.charCodeAt(i);if(c<48||c>57)return '';}
    return t;
  }
  var SCOPED=(function(){
    var m=location.hash.match(/(?:^#|&)only=([^&]+)/);
    if(!m)return '';
    return onlyDigits(safeDecode(m[1]));
  })();
  var SCOPED_NAME=(function(){var m=location.hash.match(/(?:^#|&)name=([^&]+)/);return m?safeDecode(m[1]):'';})();
  /* v5.5.0 收藏集视图：hash #dlc=<actId>,<lotteryId>。解析出的参数走外层代理调API。 */
  var DLC=(function(){
    var m=location.hash.match(/(?:^#|&)dlc=(\\d+),(\\d+)/);
    if(!m)return null;
    /* v5.10.5：lottery_id 必须 > 0，否则视为无效 hash（脏数据常是 0） */
    if(!(+m[2]>0)||!(+m[1]>0))return null;
    return {actId:m[1],lotteryId:m[2]};
  })();
  function parseDlcUrl(u){
    /* v5.5.5：改用纯正则抠参数，不依赖 new URL —— 粘贴的链接常带首尾空白/换行/&amp;转义，
       用 URL 解析偶发失败报"链接无效"。正则对以上全部免疫。 */
    var s=String(u==null?'':u).replace(/&amp;/g,'&').trim();
    // 优先 id=，其次 act_id=
    /* 注意：STANDALONE_HTML 是模板字符串，正则里的 \d 必须写成 \\d，否则反斜杠被吞成 d */
    var a=s.match(/[?&]id=(\\d+)/)||s.match(/[?&]act_id=(\\d+)/);
    var l=s.match(/[?&]lottery_id=(\\d+)/);
    /* v5.12.5：把用户粘贴的**原始链接**原样带出来（raw）。
       它可能就是 blackboard/activity-XXXX.html 形式 —— 那正是「最开始获得收藏集的那个链接」，
       存下来之后 chip 的「复制收藏集链接」就能原样还给他，而不是我们另拼一条 h5 地址。 */
    /* v5.13.2：原来只要正则匹配就返回，lottery_id=0 也会被接受
       （实测 'act_id=115197&lottery_id=0' ⇒ {lotteryId:'0'}）。
       下游虽在请求前有 >0 校验，但这里就把脏数据挡掉，避免它进 DLC_LIST 造成
       一个"永远打不开"的标签。同时限制长度，防超长数字串进接口。 */
    var validPair=function(x,y){
      if(!x||!y)return false;
      if(x.length>20||y.length>20)return false;          // 防超长数字
      if(!(+x>0)||!(+y>0))return false;                  // 必须 >0（0 是脏数据）
      return true;
    };
    if(a&&l&&validPair(a[1],l[1]))return {actId:a[1],lotteryId:l[1],raw:s};
    // 兜底：new URL 再试一次（应对参数顺序异常等）
    try{
      var x=new URL(s);
      var a2=x.searchParams.get('id')||x.searchParams.get('act_id');
      var l2=x.searchParams.get('lottery_id');
      /* ⚠️ 这里原来是 /^\\d+$/ —— 模板字符串会把 \\d 吃成 d，变成 /^d+$/，
         永远判假（同 v5.12.4 那个坑）。改成逐字符判数字。 */
      var okA=!!a2, okL=!!l2;
      for(var i9=0;i9<(a2||'').length;i9++){var c9=a2.charCodeAt(i9);if(c9<48||c9>57){okA=false;break;}}
      for(var j9=0;j9<(l2||'').length;j9++){var d9=l2.charCodeAt(j9);if(d9<48||d9>57){okL=false;break;}}
      if(a2&&l2&&okA&&okL)return {actId:a2,lotteryId:l2,raw:s};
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
  /* v5.13.3：内存容器也设上限，防长时间使用累积（实测浏览 2000 条后约 3KB，
     量不大但无上限；保留最近 300 条足够覆盖当前阅读上下文）。 */
  /* v3.1 过滤配置。新增字段靠 Object.assign(DEF, 旧配置) 自动补默认值，老用户不会爆。 */
  var DEF={
    onlyPic:true, hideNoTitle:false, charge:false, ad:false, preview:false,
    filler:false,          // 无内容(拖更/结束/分享图片)，默认关
    softMark:false,        // 软推只打标不删
    linkOnly:false,        // 纯链接刷屏
    minLikeOn:false, minLike:0,
    minCmtOn:false, minCmt:0,     // v5.9.2 按评论数筛（与点赞阈值同构）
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
    /* v5.13.0 看图遮罩不透明度（0~100 的百分比数值，存百分比而不是小数，滑杆直接用）
       imgScrim = 图文/收藏集看图（#cover）的遮罩
       vidScrim = 收藏集视频播放（#dlv）的遮罩
       默认 50 —— 用户要求「图片和视频都一样，都改成 50%」（v5.8.5 曾是 20%）。
       注意：改 DEF 只影响**新用户**与没存过该项的用户；
       老用户存的 20 会被 Object.assign 保留，故另有 scrimVer 迁移，见 loadCfg。 */
    imgScrim:50,
    vidScrim:50,
    /* v5.13.0：遮罩默认值版本。改动默认值时必须 +1，loadCfg 会据此把仍是旧默认的
       用户一次性迁到新默认（用户手动调过的值不动）。 */
    scrimVer:2,
    /* v5.8.6 视频音量/静音记忆（用户要求：退出重进保持上次设置）
       存 0~100 整数（和遮罩滑杆保持同一套约定，避免小数换算 bug）
       vidMuted 单独存，因为静音时 volume 仍保留原值，取消静音要恢复它 */
    vidVolume:60,          // v5.13.0：用户要求默认 60%（原 100%）
    vidMuted:false,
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
      /* ===== v5.13.0 遮罩默认值迁移（20 → 50）=====
         只改 DEF 是没用的：loadCfg 用 Object.assign({}, DEF, o)，
         老用户 localStorage 里存着 imgScrim:20 / vidScrim:20，会覆盖掉新默认。
         但也不能无条件覆盖 —— 用户可能**主动**调过 20，那要尊重。
         判据：值恰好等于旧默认 20（且 scrimVer 还是 1）⇒ 视为"没改过"，迁移到 50。
         只要值不是 20，就认定是用户自己设的，原样保留。 */
      if((o.scrimVer||1)<2){
        if(+o.imgScrim===20) o.imgScrim=50;
        if(+o.vidScrim===20) o.vidScrim=50;
        /* v5.13.0：音量同批迁移。旧默认 100 ⇒ 视为没改过 → 60。
           只要不是 100，就认定是用户自己设的，原样保留。 */
        if(+o.vidVolume===100) o.vidVolume=60;
        o.scrimVer=2;
        try{localStorage.setItem(FKEY,JSON.stringify(Object.assign({},DEF,o)));}catch(e){}
      }
      return Object.assign({},DEF,o);
    }catch(e){}
    return Object.assign({},DEF);
  }
  function saveCfg(){try{localStorage.setItem(FKEY,JSON.stringify(cfg));}catch(e){}}
  function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]});}
  /* ===== v5.4.0 配置备份：导出/导入 localStorage 配置快照 =====
     v5.4.7 安全收紧：只备份「配置类」键，不备份数据缓存(KEY/data_v6/SEEN/图片分类缓存)。
     数据缓存能从B站重新抓、体积大且含你的浏览历史，导出它既无用又是隐私泄露面。 */
  /* v5.13.1 修：原来写成 [FKEY,'bili_opus_agg_filter','bili_opus_agg_filter_su',THEME_KEY]，
     而 FKEY 本身就是 'bili_opus_agg_filter' 或 '..._su' 之一 —— **一定重复一项**。
     导出时因为写同一个 key 两次，看起来"没错"，但计数和意图都是错的。
     现在显式列出三个配置键并去重。 */
  function backupKeys(){
    var out=['bili_opus_agg_filter','bili_opus_agg_filter_su',THEME_KEY];
    if(out.indexOf(FKEY)<0)out.push(FKEY);   // 理论上不会发生，兜底
    return out.filter(function(k,i,a){return a.indexOf(k)===i;});
  }
  var BACKUP_KEYS=backupKeys();
  function bakHint(msg){var h=$('#bakHint');if(h)h.textContent=msg;}
  /* v5.13.1：取脚本自身版本号（GM_info 优先，其次扫注释头），用于备份文件里的 ver 字段 */
  /* v5.13.1：备份文件里的 ver 字段。
     版本号由**外层**从 UserScript 头的 @version 读出后，通过 withScriptVer()
     替换模板里的 __AGG_VERSION__ 占位符注进来（内层读不到 UserScript 头，也没有 GM_info）。
     这里直接返回注入值，不再自己猜。 */
  function scriptVer(){
    /* ⚠️ 不要在这里比较 '__AGG_VERSION__' 这个字面量 ——
       withScriptVer() 是全字符串替换，会把这里的占位写法也一起换掉，
       导致「v!=='真实版本号'」恒为真，永远返回 unknown。实测踩过。
       判据只认"是不是数字开头且含点"，与占位符内容无关。 */
    var v = (typeof SCRIPT_VERSION==='string') ? SCRIPT_VERSION : '';
    if(!v) return 'unknown';
    var ch0=v.charAt(0);
    if(!(ch0>='0'&&ch0<='9')) return 'unknown';   // 没被注入时是占位符，非数字开头
    return v;
  }
  function doBackupExport(){
    try{
      var data={};
      BACKUP_KEYS.forEach(function(k){try{var v=localStorage.getItem(k);if(v!=null)data[k]=v;}catch(e){}});
      /* v5.13.1 修：ver 原来写死 '5.4.3'（v5.4.x 的遗留），导出的备份永远自称 5.4.3，
         排查问题时容易误导。改为读取脚本自身的 @version。 */
      var payload={app:'bili-opus-agg',ver:scriptVer(),scope:SCOPED||'main',at:new Date().toISOString(),data:data};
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
    }catch(e){lgErr('backup','导出失败',{err:String(e&&e.message||e)});bakHint('导出失败，详情见控制台');}
  }
  /* ===== v5.13.1 导入加固 =====
     原实现的问题（均已实测确认）：
      ① **不校验键名** —— 备份文件里任何 key 都会被写进 localStorage，
         能覆盖别的脚本/站点的数据（如 KEY、别的扩展配置）。应只接受白名单键。
      ② **不校验值** —— 值本身是合法 JSON 文件的一部分，但内容可能是坏 JSON 字符串
         （实测：{"bili_opus_agg_filter":"{坏JSON"} 导入后原样写入，loadCfg 解析失败 →
          回落到默认，用户以为"导入没生效"，且坏值一直留在 localStorage 里）。
      ③ 失败时只说"详情见控制台"，用户不知道是哪个键坏了。
     现在：白名单 + 逐条 JSON 校验 + 明确报告跳过项。 */
  function doBackupImport(){
    var f=$('#bakFile')&&$('#bakFile').files&&$('#bakFile').files[0];
    if(!f){bakHint('请先选择一个 .json 备份文件（点「选择文件」）');return;}
    var rd=new FileReader();
    rd.onload=function(){
      try{
        var o=JSON.parse(rd.result);
        if(!o||o.app!=='bili-opus-agg'||!o.data||typeof o.data!=='object'){
          throw new Error('不是有效的聚合器备份文件（app 字段不符）');
        }
        var allow=backupKeys();                 // 只认这三个配置键
        var n=0, skipped=[];
        Object.keys(o.data).forEach(function(k){
          if(allow.indexOf(k)<0){ skipped.push(k+'(非配置键)'); return; }
          var v=o.data[k];
          if(typeof v!=='string'){ skipped.push(k+'(值不是字符串)'); return; }
          /* 配置值本身应当是合法 JSON 对象；坏值写进去会让 loadCfg 静默回落默认 */
          try{ JSON.parse(v); }
          catch(e){ skipped.push(k+'(内容不是合法 JSON)'); return; }
          try{ localStorage.setItem(k,v); n++; }
          catch(e){ skipped.push(k+'(写入失败)'); }
        });
        if(!n){
          bakHint('导入失败：没有任何可用配置'+(skipped.length?('（'+skipped.join('、')+'）'):''));
          lgErr('backup','导入未写入任何配置',{skipped:skipped});
          return;
        }
        /* v5.4.3：本页是 blob:，location.reload 会让 blob URL 失效变白屏 —— 不刷新，提示重开 */
        bakHint('已导入 '+n+' 项 ✓ 请关闭本页，从B站重新打开聚合页即生效'+
                (skipped.length?('｜跳过 '+skipped.length+' 项：'+skipped.join('、')):''));
        if(skipped.length) lgErr('backup','部分备份项被跳过',{skipped:skipped});
      }catch(e){lgErr('backup','导入失败',{err:String(e&&e.message||e)});bakHint('导入失败：'+(e&&e.message||'文件格式不对')+'（详情见控制台）');}
    };
    rd.onerror=function(){lgErr('backup','读取备份文件失败');bakHint('读取文件失败（详情见控制台）');};
    rd.readAsText(f);
  }
  /* ===== v5.13.1 修「重置本页设置」的实际范围 =====
     实测：主聚合页点重置后，FKEY 被清空，但 'bili_opus_agg_filter_su'（单UP页配置）
     仍留在 localStorage —— 面板上写的是「本页设置」，用户会以为两套都归零了。
     现在明确区分两种情况：
       · 单UP页（SCOPED 有值）→ 只清自己那套（本就该如此）
       · 主页面（SCOPED 为空）→ 顺带把 su 那套也清掉，并明确告知
     同时把主题是否重置也写清楚（主题是跨页共用的）。 */
  function doBackupReset(){
    var isSu=!!SCOPED;
    var msg=isSu
      ? '确定重置**本页（UP图文）**的设置？过滤规则、作者名单、关键词、加载设置将恢复默认；图文数据与主聚合页设置不受影响。'
      : '确定重置设置？将清空：主聚合页设置、UP图文页设置、主题。图文数据与收藏集缓存不受影响。';
    if(!confirm(msg))return;
    var removed=[];
    try{ localStorage.removeItem(FKEY); removed.push(FKEY); }catch(e){}
    /* 主页面重置时，把同样属于「设置」的 su 配置与主题一并清掉，避免残留造成"重置了没生效" */
    if(!isSu){
      ['bili_opus_agg_filter_su', THEME_KEY].forEach(function(k){
        if(removed.indexOf(k)>=0)return;
        try{ localStorage.removeItem(k); removed.push(k); }catch(e){}
      });
    }
    /* v5.4.3：blob 页不能 reload，提示重开 */
    bakHint('已重置 '+removed.length+' 项设置 ✓ 请关闭本页，从B站重新打开聚合页即生效');
    lgDbg('backup','已重置配置键',{keys:removed, scope:isSu?'su':'main'});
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
  /* ===== v5.9.2 修「单UP页过滤失效」根因 =====
     原来 B 档规则写成 if(p.enriched){...}，未补全的帖一律放行。
     后果：单UP页有大量帖永远补不到详情（风控/懒补没滚到），
     这些帖**绕过所有文本规则** —— 用户勾了「隐藏无标题」却仍看到「（无标题图文）」。
     正解：区分「字段缺失」与「字段可信」——
       · title 可信 ⇔ 已补全详情（列表接口根本没有 title 字段）
       · text 可信 ⇔ 有内容即可（列表 content 首行本身就是正文摘要，可用于无内容/纯链接判定）
       · comment 可信 ⇔ 已补全详情（列表的 comment 恒为 0，是"没数据"不是"真 0 条"）
     这样未补全的帖照样能按正文被判掉，同时不会误杀。 */
  function fieldTrust(p){
    var enriched=!!p.enriched;
    var text=String(p.text||'').trim();
    /* ===== v5.9.8 修「动态图文页（主 feed）无标题过滤完全不生效」=====
       根因：主 feed 走 parseOpusItem，**从来不做详情补全**（enrichOne 只在单UP页
       的 fetchAuthorAll 里调用）。于是 p.enriched 恒为 false，
       而旧 fieldTrust 里 title 可信 ⇔ enriched → 永远不可信 → hideNoTitle 永不触发。
       正解（也是用户提的）：**没有真 title 时，用正文首行当标题**。
       B站的图文动态形态本来就分两种：带标题的（opus.title/module_title）和
       纯图片无标题的；后者首行就是作者的"标题式开场"，用它判定完全合理，
       而且不会误杀——真正空内容的帖（首行也空）才放行。 */
    /* 关键区分：
       · 主 feed（parseOpusItem）：title 直接来自 opus.title/article.title，
         字段**缺失即为真空** —— 可信，无需补全。
       · 单UP页（parseOpusSpaceItem）：列表接口没有 title，必须补全才可信。
       用一个显式标记区分，而不是靠 enriched 猜。 */
    /* v5.9.9：旧缓存里的 post 没有 src 字段（v5.9.8 之前抓的）。
       若按 p.src==='main' 判断，undefined 会落到「单UP页」分支 → 仍要求 enriched → 再次失效。
       这里把「无 src」按主 feed 处理（旧版只存主 feed 到 KEY，
       单UP页本来就 SCOPED 不写共享缓存），保证老数据也能正确过滤。 */
    var mainFeed = (p.src === 'main' || p.src === undefined || p.src === null);
    var realTitle = String(p.title||'').trim();
    var titleTrusted = mainFeed ? true : enriched;
    return {
      title: titleTrusted,
      titleValue: realTitle,
      text:  text.length>0,
      comment: enriched,
      like:  true,
    };
  }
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
      /* v5.9.3 【修「只看带图」在单UP页失效】——这条规则原来只写在主 feed 分支里，
         单UP页的 judge() 里根本没有，所以勾了也一条都不过滤。
         数据依据（真实抓包实测）：
           列表接口 opus/feed/space 的 item.cover —— 有值 ⇒ 该帖至少有 1 张图；
           无值 ⇒ 详情里 picCount 也是 0（抽查 1276578539398758404/1276716940419661829/
           1276360694403432485 三条，cover 与详情 picCount 完全一致）。
         注意 cover 是「封面」语义：多图帖也只给 1 张，所以它只能判「有没有图」，
         不能判「有几张」——而 onlyPic 恰好只需要前者。 */
      if(cfg.onlyPic&&!(p.picCount>0||(p.pics&&p.pics.length)))return 'noPic';
      if(cfg.charge&&RE_CHG.some(function(r){return r.test(t)}))return 'charge';
      if(cfg.ad&&RE_HARD.some(function(r){return r.test(t)}))return 'ad';
      if(cfg.kwOn&&kwHit(t))return 'kw';
      if(cfg.minLikeOn&&cfg.minLike>0&&(p.like||0)<cfg.minLike)return 'minLike';
      if(cfg.hideKinds&&cfg.hideKinds.length){
        var w2=keptPicsOf(p);
        if(w2.total>0&&w2.kept===0)return 'imgClass';
      }
      /* v5.9.2：改为按「字段可信度」判定，不再整段绑在 p.enriched 上。
         未补全的帖也能按正文被判掉，不再集体逃逸。 */
      var TR=fieldTrust(p);
      if(cfg.minCmtOn&&cfg.minCmt>0&&TR.comment&&(p.comment||0)<cfg.minCmt)return 'minCmt';
      /* v5.9.4：用 TR.titleValue 判定 —— 已补全取真 title，未补全取 content 首行 */
      if(cfg.hideNoTitle&&TR.title&&!TR.titleValue)return 'noTitle';
      if(cfg.filler&&TR.text&&RE_FILLER.some(function(r){return r.test((p.title||'').trim())||r.test((p.text||'').trim())}))return 'filler';
      if(cfg.linkOnly&&TR.text){
        var lr2=linkRatio(p.text);
        if(lr2.count>0&&lr2.ratio>0.45&&lr2.strippedLen<12)return 'linkOnly';
      }
      if(cfg.preview&&(TR.title||TR.text)&&(/^视频更新预告$/.test((p.title||'').trim())||/^视频更新预告$/.test((p.text||'').trim())))return 'preview';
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
    /* v5.9.2：主 feed 的帖也统一走 fieldTrust，与单UP页同一套判据 */
    var TR2=fieldTrust(p);
    if(cfg.hideNoTitle&&TR2.title&&!TR2.titleValue)return 'noTitle';
    if(cfg.preview&&(TR2.title||TR2.text)&&(/^视频更新预告$/.test((p.title||'').trim())||/^视频更新预告$/.test((p.text||'').trim())))return 'preview';
    if(cfg.minLikeOn&&cfg.minLike>0&&(p.like||0)<cfg.minLike)return 'minLike';
    if(cfg.minCmtOn&&cfg.minCmt>0&&TR2.comment&&(p.comment||0)<cfg.minCmt)return 'minCmt';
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
    preview:'纯预告',minLike:'低于赞数',minCmt:'低于评论数',kw:'命中屏蔽词'};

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
  /* v5.11.8：drop() 已无调用点（buildImages 改为消费 visiblePosts），保留作语义占位。
     —— 别在这里加逻辑，过滤判定一律走 judge() / visiblePosts()。 */
  function drop(p){return !!judge(p);}
  /* ===== v5.11.8 瀑布流也走同一套「稳定可见集」=====
     v5.11.7 只修了卡片墙（renderCards / applyPost），而瀑布流这条路径当时还是自己
     forEach(ALL) + drop(p) 现算 —— 也就是说：
       · 「已显示就不再因后台补全被收走」这条粘性规则对瀑布流**完全没生效**；
       · 显示顺序也不吃 SHOW_SEQ。
     结果是切到瀑布流看，图片依然会在补全过程中被抽走/重排。
     现在两条视图共用 visiblePosts() 这一个入口：同一套过滤、同一套粘性、同一套顺序。 */
  function buildImages(){
    IMG=[];
    var toScan=[];
    visiblePosts().forEach(function(p){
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
  /* ===== v5.11.7 「已显示的卡不会自己消失」=====
     用户报：第一排的卡片一直在眼前晃、不停留。
     查下来有两台发动机在同时推：
       ① 卡片墙是 Grid 行优先布局，任何一张卡变高，下面所有行整体下移；
       ② 单UP页的详情是**逐条补全**的，补完之后 title/picCount/commentId 才齐全，
          而 judge() 里「无图 / 无标题 / 低于评论数」这些规则正好依赖这些字段
          —— 于是每补一条，就有一条帖从"不过滤"翻成"该过滤"（或反之），
          卡片被插进列表中间 / 从中间抽走，整墙跟着重排一次。默认 onlyPic=true，
          所以这个过程几乎每秒钟都在发生。
     解法：**一旦某条图文已经显示过，就不再因为后台补全而把它收走**；
           只有用户自己改了过滤/搜索/排序（sig 变了）才重新判定。
     这样后台怎么补，墙面上已存在的卡都原地不动。 */
  var SHOWN_IDS=Object.create(null);
  var FILTER_SIG=null;
  /* 上一次喂给卡片墙的 id 集合。只用来判断"这批数据是长大了还是换了"，
     长大了就绝不重排 —— 见 apply()。 */
  var LAST_IDS=null;
  function filterSig(){
    var se=$('#search');
    return [
      cfg.onlyPic?1:0,cfg.hideNoTitle?1:0,cfg.charge?1:0,cfg.ad?1:0,cfg.preview?1:0,
      cfg.filler?1:0,cfg.linkOnly?1:0,cfg.softMark?1:0,
      cfg.minLikeOn?1:0,cfg.minLike||0,cfg.minCmtOn?1:0,cfg.minCmt||0,
      cfg.kwOn?1:0,String(cfg.keywords||''),
      (cfg.authorBlock||[]).join(','),(cfg.authorOnly||[]).join(','),(cfg.authorWhite||[]).join(','),
      (cfg.hideKinds||[]).join(','),
      /* v5.12.1：**不要把 imgClassOn 放进签名**。它是图片分类总开关，会被后台异步扫描改写，
         一改写就等于"用户改了过滤条件" → SHOWN_IDS 清空 → 整墙重新判定 → 卡片成批消失/出现。
         这是"卡片时不时整片动一下"的隐藏触发源。它只影响 judge() 内部，不影响"墙上有谁"。 */
      SCOPED?(cfg.orderMode||'append'):'',
      se?String(se.value||''):''
    ].join('|');
  }
  function visiblePosts(){
    var q=$('#search').value.trim().toLowerCase();
    var sig=filterSig();
    if(sig!==FILTER_SIG){
      FILTER_SIG=sig;
      /* v5.12.1：允许重新判定"该不该显示"（这符合直觉），
         但**不重置 SHOW_SEQ** —— 序号只增不减，已上墙的卡永远保持自己的位置。
         原来这里调 resetShowOrder()，等于条件一变就全员重新发号 → 整片卡片重新流动。 */
      SHOWN_IDS=Object.create(null);
    }
    FILT={total:ALL.length, kept:0, byReason:{}, byAuthor:{}};
    var out=[];
    ALL.forEach(function(p){
      var r=judge(p);
      /* 已经显示过 → 粘住。后台补全导致规则翻转不再影响它。 */
      if(r&&SHOWN_IDS[String(p.id)]) r=null;
      var hay=(p.name||'')+' '+(p.title||'')+' '+(p.text||'');
      var missQ=!!q&&hay.toLowerCase().indexOf(q)<0;
      if(!r&&!missQ){FILT.kept++;SHOWN_IDS[String(p.id)]=1;out.push(p);return;}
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

  /* ===== v5.11.7 卡片墙的「显示游标」=====
     用户看到的顺序必须是**稳定**的：已上墙的卡不许因为后台补全而换位。
     做法：给每条图文记一个"首次上墙序号"，renderCards 一律按这个序号排，
     新卡只能拿到更大的序号 → 只能出现在队尾，绝不会插到第一排。
     只有用户主动改过滤/搜索/排序/列数/视图时才清空游标，允许一次完整重排。 */
  var SHOW_SEQ=Object.create(null);
  var SHOW_SEQ_N=0;
  function showOrderKey(id){
    var k=String(id);
    if(SHOW_SEQ[k]===undefined) SHOW_SEQ[k]=(++SHOW_SEQ_N);
    return SHOW_SEQ[k];
  }
  function resetShowOrder(){ SHOW_SEQ=Object.create(null); SHOW_SEQ_N=0; }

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
    /* v5.6.0：收藏集传送门是否已知也进签名 —— 单UP页的帖先渲染、补详情时才拿到 webLinks，
       不把它放进签名，卡片上的「收藏集」按钮永远补不出来（节点按签名复用，不重建）。 */
    var dlc=dlcLinkOf(p)?1:0;
    return [p.id,(p.title||'').length,(p.text||'').length,(p.pics||[]).length,(p.pubText||''),(p.name||''),blk,onl,wht,sf,dlc].join('|');
  }
  var lastSig='';
  /* v5.5.0：从动态正文的网页链接里找收藏集传送门 → 返回 {actId,lotteryId} */
  /* v5.6.0：单条 URL → {actId,lotteryId}。收藏集传送门一定同时带 act_id(或 id) 与 lottery_id。 */
  function dlcPairOf(u){
    if(!u)return null;
    var s=String(u);
    /* v5.13.13：这里原先想加 indexOf('id=') 预检，但 'lottery_id=' 含子串 'id=' 会恒真；
       而下面 m1 的正则 [?&](?:id|act_id)= 已带 ?/& 锚定并同时认两种形态，
       预检纯属多余，故删除（此前的同类改动还误留下未闭合注释，一并修掉）。 */
    if(s.indexOf('lottery_id=')<0)return null;
    var m1=s.match(/[?&](?:id|act_id)=(\\d+)/),m2=s.match(/[?&]lottery_id=(\\d+)/);
    if(!m1||!m2)return null;
    /* ===== v5.10.5 参数有效性校验 ===== */
    /* 用户报「没有收藏集的UP点进去也弹诊断面板」，贴出的请求是 act_id=100002&lottery_id=0。
       lottery_id=0 是**脏数据**：真实收藏集链接的 lottery_id 一定 > 0。
       这类参数送进接口必然返回 item_list 空，于是被误报成「收藏集存在但没有卡片」。
       直接把 0 / 空视为无效，从源头掐掉。 */
    if(!(+m2[1]>0)||!(+m1[1]>0))return null;
    /* v5.12.5：把**原始 URL 一起带出来**。
       收藏集最初就是这样被发现的——B站动态正文里的 jump_url / href，
       它的形态可能是 blackboard/activity-XXXX.html?type=dlc&id=...&lottery_id=...，
       也可能是 h5/mall/digital-card/home?...。这个原始地址才是"最正宗"的分发链接，
       之前只抽 actId/lotteryId 就把它丢了，于是只能拿参数自己拼一条。 */
    return {actId:m1[1],lotteryId:m2[1],url:String(s)};
  }
  function dlcLinkOf(p){
    if(!p)return null;
    var links=p.webLinks||[];
    for(var i=0;i<links.length;i++){
      var d=dlcPairOf(links[i]);
      if(d)return d;
    }
    /* 兜底：正文文本里直接拼着链接（有些动态只给文本不给 rich 节点） */
    if(p.text){
      var hits=String(p.text).match(/https?:\\/\\/[^\\s"'<>）)】\\]]+/g)||[];
      for(var k=0;k<hits.length;k++){var d2=dlcPairOf(hits[k]);if(d2)return d2;}
    }
    return null;
  }
  /* v5.6.0：在当前页已抓到的全部图文里找收藏集传送门（不只看过滤后的可见列表） */
  function dlcFromAllPosts(){
    var arr=(typeof ALL!=='undefined'&&ALL)?ALL:[];
    for(var i=0;i<arr.length;i++){var d=dlcLinkOf(arr[i]);if(d)return d;}
    return null;
  }
  /* v5.6.0：收藏集查找顺序「本页数据 → opener 扫DOM/缓存 → API详情」，第一层在这里 */
  function dlcFindLocal(){
    try{
      var d=dlcFromAllPosts();
      if(d)return d;
      /* 本页 hash 里若已带收藏集参数，也算命中 —— 但必须过校验。
         v5.10.5：hash 里的旧参数常是脏数据（如 lottery_id=0），
         不校验就会被当成"有收藏集"，进而对没有收藏集的UP也弹诊断面板。 */
      if(typeof DLC!=='undefined'&&DLC&&+DLC.lotteryId>0&&+DLC.actId>0){
        return {actId:DLC.actId,lotteryId:DLC.lotteryId};
      }
    }catch(e){}
    return null;
  }
  /* ===== v5.11.7 卡片改为「骨架 + 原地打补丁」，不再整卡 innerHTML =====
     用户报：第一排卡片一直在眼前晃。除了 DOM 顺序被打乱，还有一个更直观的原因：
     每补完一条详情，postSig() 变化 → applyPost() 整卡 el.innerHTML = … 重建 →
     **所有 <img> 节点被销毁重建**，图片从"已解码"退回"空白+重新下载"，
     在屏幕上就是一圈图在闪、在跳。补全期间一秒能发生几次。
     现在：骨架只建一次；之后按字段逐项比对，只改真的变了的那一处。
     图片列表没变就绝不碰 <img> 节点 —— 已解码的图原地不动。 */
  /* v5.13.2：正文变更检测用的轻量指纹。
     只比长度会漏掉"等长但内容不同"的情况（实测确认）。 */
  function bodyFingerprint(s){
    var t=String(s||'');
    var n=t.length;
    if(!n)return '0';
    var head=t.slice(0,8), tail=t.slice(Math.max(0,n-8)), mid=t.slice(Math.floor(n/2), Math.floor(n/2)+8);
    return n+':'+head+'|'+mid+'|'+tail;
  }
  function applyPost(el,p,pi){
    var body=p.text||'';
    var imgs=(p.pics||[]).slice(0,9);
    var imgKey=imgs.join('|');
    /* 第一次建卡（或卡片是旧版本建的，缺 data-skel）：一次性生成骨架。
       注意：老卡片即使有 .hd 也要走一次骨架重建，否则它的 .more/.like 没有
       data-ic / data-pid 这些新属性，后面的增量打补丁会漏更新。 */
    if(!el.querySelector('.hd')||el.getAttribute('data-skel')!=='2'){
      el.innerHTML=buildPostSkeleton(p,pi,imgs,body);
      el.setAttribute('data-skel','2');
      el.setAttribute('data-imgkey',imgKey);
      el.setAttribute('data-bodyprint',bodyFingerprint(body));
      el.setAttribute('data-sig',postSig(p));
      return;
    }
    /* —— 以下是增量路径 —— */
    var blocked=(cfg.authorBlock||[]).indexOf(String(p.mid))>=0;
    var onlyed=(cfg.authorOnly||[]).indexOf(String(p.mid))>=0;
    var hd=el.querySelector('.hd');
    var ga=hd.querySelector('.goauthor');
    if(ga){
      ga.setAttribute('data-mid',String(p.mid||''));
      var nm=ga.querySelector('.nm');if(nm)nm.innerHTML=hi(p.name);
      var face=ga.querySelector('.face');
      if(p.face&&!face){
        var fi=document.createElement('img');fi.className='face';fi.loading='lazy';fi.src=esc(p.face);
        ga.insertBefore(fi,ga.firstChild);
      }else if(face&&p.face&&face.getAttribute('src')!==p.face){
        /* v5.13.2：这里原来直接 face.src=p.face。设 src 属性本身不会执行脚本，
           但为与其它处一致、并防止 javascript: 之类被误用，统一走 httpsUrl 白名单化。 */
        /* 不用正则判协议前缀 —— 本文件是模板字符串，反斜杠会被吞（已踩三次）。 */
        var fu=String(p.face||'').toLowerCase();
        if(fu.indexOf('https://')===0||fu.indexOf('http://')===0||fu.indexOf('//')===0) face.src=p.face;
      }
    }
    var aa=hd.querySelector('.aact');
    if(aa){
      var bEl=aa.querySelector('[data-block]'), oEl=aa.querySelector('[data-only]');
      if(bEl){bEl.setAttribute('data-aname',String(p.name||''));
        bEl.textContent=blocked?'✓':'✕';bEl.title=blocked?'取消拉黑':'拉黑此UP';}
      if(oEl){oEl.setAttribute('data-aname',String(p.name||''));
        oEl.textContent=onlyed?'✓':'⊕';oEl.title=onlyed?'取消只看':'只看此UP';}
    }
    /* 「图文」/「收藏集」两个小按钮：按需挂/摘，不重建整行 */
    var gop=hd.querySelector('.goopus');
    if(p.mid){
      if(!gop){
        gop=document.createElement('span');gop.className='goopus';gop.title='新开聚合页，只看该UP的图文';
        gop.textContent='图文';hd.appendChild(gop);
      }
      gop.setAttribute('data-mid',String(p.mid));
      gop.setAttribute('data-aname',String(p.name||''));
    }else if(gop){gop.remove();}
    var d=dlcLinkOf(p);
    var gd=hd.querySelector('.godlc');
    if(d){
      if(!gd){
        gd=document.createElement('span');gd.className='godlc';
        gd.title='打开该动态的收藏集（图片+视频）';gd.textContent='收藏集';hd.appendChild(gd);
      }
      gd.setAttribute('data-act',String(d.actId));
      gd.setAttribute('data-lot',String(d.lotteryId));
    }else if(gd){gd.remove();}

    /* 标题：文字或链接变了才写 */
    var h3=el.querySelector('h3 a');
    if(h3){
      var t=p.title||'（无标题图文）';
      if(h3.innerHTML!==hi(t))h3.innerHTML=hi(t);
      if(h3.getAttribute('href')!==String(p.url||''))h3.setAttribute('href',String(p.url||''));
    }
    /* 正文：内容变了才重写。
       v5.13.2 修：原来只比 body.length —— 实测「等长但内容不同」时永不更新
       （补全把文字换掉但长度恰好相同，卡片就永远显示旧正文）。
       现在用轻量指纹替代：长度 + 首尾各 8 字 + 中间 8 字，碰撞概率极低且无额外开销。 */
    var bEl2=el.querySelector('.body');
    var bodyPrint=bodyFingerprint(body);
    if(bEl2&&el.getAttribute('data-bodyprint')!==bodyPrint){
      bEl2.innerHTML=hi(body||'（无正文）');
      el.setAttribute('data-bodyprint',bodyPrint);
    }
    /* 「展开全文」按钮：用 hidden 切换而不是增删节点。
       增删会改变卡片高度并让兄弟节点重排，正是"卡片高度一抖、整行高度跟着变"的来源之一。
       节点常驻后，显示/隐藏只影响自己那一行，且不会再触发 syncMore 的重复测量。 */
    var needMore = (body.length>90) || !!expanded[p.id];
    var moreEl=el.querySelector('.more');
    if(!moreEl){
      var sp=document.createElement('span');sp.className='more';sp.setAttribute('data-pid',String(p.id));
      if(bEl2)bEl2.insertAdjacentElement('afterend',sp);
      moreEl=sp;
    }
    moreEl.textContent=expanded[p.id]?'收起':'展开全文';
    moreEl.hidden=!needMore;
    if(moreEl.style.display!==(needMore?'':'none'))moreEl.style.display=needMore?'':'none';

    /* 图片：**只有 URL 列表真的变了才重建**。这是"不闪"的关键。 */
    if(el.getAttribute('data-imgkey')!==imgKey){
      el.setAttribute('data-imgkey',imgKey);
      var oldImgs=el.querySelector('.imgs');
      if(!imgs.length){
        if(oldImgs)oldImgs.remove();
      }else{
        var single=imgs.length===1;
        var ar=single?cardAR(imgs,true):cardAR(imgs,false);
        var gcls=single?'single':('n'+imgs.length);
        var box=oldImgs;
        if(!box){
          box=document.createElement('div');
          var ft0=el.querySelector('.ft');
          if(ft0)el.insertBefore(box,ft0);else el.appendChild(box);
        }
        box.className='imgs '+gcls;
        box.style.setProperty('--ar',ar.toFixed(4));
        box.innerHTML=imgs.map(function(u,ii){
          return '<span class="cell"><img src="'+esc(u)+'" loading="lazy" decoding="async" alt="" data-post="'+pi+'" data-pi="'+ii+'"></span>';
        }).join('');
      }
    }else{
      /* 图没变：只同步下标，节点原样留着（已解码的图不会重新加载） */
      Array.prototype.forEach.call(el.querySelectorAll('.imgs img[data-post]'),function(im){im.setAttribute('data-post',pi);});
      Array.prototype.forEach.call(el.querySelectorAll('.act[data-pi]'),function(a){a.setAttribute('data-pi',pi);});
    }

    /* 底栏：只改数字/状态 */
    var lk=el.querySelector('.lk');if(lk)lk.textContent=p.like||0;
    var ck=el.querySelector('.ck');if(ck)ck.textContent=p.comment||0;
    var likeEl=el.querySelector('.act.like');
    if(likeEl){
      likeEl.classList.toggle('liked',!!p.liked);
      likeEl.setAttribute('data-pi',pi);
      if(likeEl.getAttribute('data-ic')!==(p.liked?'1':'0')){
        likeEl.setAttribute('data-ic',p.liked?'1':'0');
        var sv=likeEl.querySelector('svg');
        if(sv){var tmp=document.createElement('span');tmp.innerHTML=(p.liked?ICON_LIKED:ICON_LIKE);likeEl.replaceChild(tmp.firstChild,sv);}
      }
    }
    var cmtEl=el.querySelector('.act.cmt');if(cmtEl)cmtEl.setAttribute('data-pi',pi);
    var tmEl=el.querySelector('.tm');if(tmEl)tmEl.textContent=String(p.pubText||'');
    el.setAttribute('data-sig',postSig(p));
  }
  /* 骨架生成（只在首次建卡时跑一次） */
  function buildPostSkeleton(p,pi,imgs,body){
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
    return '<div class="hd">'+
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
      '<div class="ft"><span class="act like'+(p.liked?' liked':'')+'" data-pi="'+pi+'" data-ic="'+(p.liked?'1':'0')+'">'+(p.liked?ICON_LIKED:ICON_LIKE)+' <i class="lk">'+(p.like||0)+'</i></span>'+
      '<span class="act cmt" data-pi="'+pi+'">'+ICON_CMT+' <i class="ck">'+(p.comment||0)+'</i></span>'+
      '<span class="tm">'+esc(p.pubText||'')+'</span></div>';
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
    /* v5.13.2：cfg.cols 可能是字符串/小数（实测 'abc' → Math 得到 NaN，
       '2.7' → 小数）。NaN 会让 CSS repeat(NaN,…) 整条声明失效、网格塌掉。 */
    var cols=Math.max(1,Math.min(8,Math.round(+cfg.cols)||4));
    if(!cg){
      grid.innerHTML='<div class="cardgrid"></div>';
      cg=grid.querySelector('.cardgrid');
    }
    cg.style.setProperty('--cols',cols);

    /* ===== v5.12.2 紧凑模式需要 .ccol 列容器 =====
       常规模式是 display:grid（行优先，浏览器自动按列排），不需要任何子容器；
       紧凑模式改成了 flex 固定列，必须有 N 个 .ccol 才能放下卡片。
       两种模式共用同一份卡片节点，只切换父容器结构：
         · compact → cg 下建 N 个 .ccol，卡片 append 到「当前最少的列」
         · classic → 不建，卡片直接 append 到 cg（Grid 自动排）
       切换时若结构不符，把已有卡片摘下来重新放一遍（用户主动切样式，重排一次可接受）。 */
    var compactMode = (normStyle(cfg.cardStyle)==='compact');
    var CQ = cg.__cq;
    var needCols = compactMode && (!CQ || CQ.cols!==cols || cg.querySelectorAll('.ccol').length!==cols);
    if(!compactMode && cg.querySelector('.ccol')){
      // 从紧凑切回常规：把列容器里的卡片搬回 cg，再删容器
      var back=[];
      Array.prototype.forEach.call(cg.querySelectorAll('.ccol'),function(col){
        Array.prototype.forEach.call(col.children,function(el){ back.push(el); });
      });
      cg.innerHTML='';
      back.forEach(function(el){ cg.appendChild(el); });
      cg.__cq=null; CQ=null;
    }
    if(needCols){
      var existing=[];
      Array.prototype.forEach.call(cg.querySelectorAll('.card'),function(el){ existing.push(el); });
      cg.innerHTML='';
      for(var c0=0;c0<cols;c0++){
        var col0=document.createElement('div');
        col0.className='ccol';
        col0.setAttribute('data-c',String(c0));
        cg.appendChild(col0);
      }
      CQ={cols:cols,colEls:[].slice.call(cg.children)};
      cg.__cq=CQ;
      // 已存在的卡片按顺序重新分配到最少的列（只在切样式/改列数时发生一次）
      existing.forEach(function(el){
        var best=0,bh=1e9;
        for(var ci=0;ci<CQ.colEls.length;ci++){
          var ch=CQ.colEls[ci].childElementCount;
          if(ch<bh){bh=ch;best=ci;}
        }
        CQ.colEls[best].appendChild(el);
      });
    }

    /* v5.11.7：按「首次上墙序号」稳定排序。
       用户切到「时间」排序时仍按时间展示（那是他自己要的），
       但那样也必须整批换一次 —— 由 layoutSig 里带上 orderMode 覆盖。 */
    /* 先按到达顺序一次性发号（不在比较器里改状态），再按号码排。
       新来的帖子只会拿到更大的号 → 只能落在队尾，绝不会插进第一排。 */
    posts.forEach(function(p){ showOrderKey(p.id); });
    var ordered=posts.slice(0);
    ordered.sort(function(a,b){
      return (SHOW_SEQ[String(a.id)]||0)-(SHOW_SEQ[String(b.id)]||0);
    });
    posts=ordered;

    // 按 data-id 复用已有卡片节点：只更新变化的，其余原样留着（滚动位置、已解码图片都保住）
    /* v5.13.2 修：原来用 cg.children —— 紧凑模式下 children 是 .ccol 容器，
       getAttribute('data-id') 恒为 null（实测 4 个 ccol 的 data-id 全是空串），
       于是 byId 永远为空 ⇒ 每次 render 都重建全部卡片 ⇒ 图片反复重载、滚动抖动。
       改用 querySelectorAll('.card')，两种布局都能取到真实卡片。 */
    var byId={};
    Array.prototype.forEach.call(cg.querySelectorAll('.card'),function(el){
      var id=el.getAttribute('data-id');if(id)byId[id]=el;
    });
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
    /* ===== v5.11.7 「第一排卡片一直晃」的真正修法：显示顺序只追加、不回插 =====
       实测根因（不是布局方向的问题）：
         单UP页 / 主 feed 的详情是**逐条补全**的，而 judge() 里 onlyPic / hideNoTitle /
         minCmt 这些规则恰好依赖只有详情才有的字段。于是补全过程中：
           · 某条帖从「被判掉」翻成「该显示」，它带着自己的 opus id 落在列表**中间**；
           · 旧代码按 posts 的全新顺序 rebuild，把这张卡 insertBefore 到中间；
           · 它前面所有卡整体后移一格 —— 第一排就这样被换了一批脸，看起来"晃来晃去"。
       修法：**DOM 顺序 = 首次出现的顺序，永不回插**。
         · 只有当「用户自己改了过滤/搜索/列数/视图/样式」或「整批刷新」时才允许重排；
         · 其余情况（加载更多、后台补全、点赞）新卡一律 append 到末尾，老卡一个不动。
       代价：极端情况下出现顺序与时间顺序不完全一致 —— 这正是 orderMode=append 的既定语义，
       而且 swap 掉"阅读时卡墙乱跳"是绝对值得的。 */
    var layoutSig=[filterSig(),cfg.cols||4,cfg.view||'cards',normStyle(cfg.cardStyle),
                   cfg.orderMode||'append'].join('##');
    var needReorder=(cg.getAttribute('data-lsig')!==layoutSig);
    cg.setAttribute('data-lsig',layoutSig);

    /* v5.12.2：卡片可能挂在 cg 下（常规 Grid），也可能挂在 .ccol 下（紧凑固定列）。
       所有"按顺序遍历卡片"的地方统一用这个取法，两种模式都正确。 */
    var allCards = function(){ return [].slice.call(cg.querySelectorAll('.card')); };
    var cur = allCards().map(function(el){return el.getAttribute('data-id')||'';});

    if(needReorder){
      // 用户改了条件/列数/样式：允许一次完整重排（他主动触发的，不动才奇怪）
      var want={};posts.forEach(function(p){want[p.id]=1;});
      allCards().forEach(function(el){
        var id=el.getAttribute('data-id');
        if(!id||!want[id])el.remove();
      });
      if(compactMode && CQ){
        /* 紧凑模式：按顺序重新分配到最少的列（只在用户主动改条件时发生） */
        for(var i3=0;i3<pick.length;i3++){
          var best3=0,bh3=1e9;
          for(var ci3=0;ci3<CQ.colEls.length;ci3++){
            var ch3=CQ.colEls[ci3].childElementCount;
            if(ch3<bh3){bh3=ch3;best3=ci3;}
          }
          CQ.colEls[best3].appendChild(pick[i3]);
        }
      }else{
        for(var i2=0;i2<pick.length;i2++){
          var at=cg.children[i2]||null;
          if(at!==pick[i2])cg.insertBefore(pick[i2],at);
        }
      }
    }else{
      /* 只增不减的稳态更新：
         ① 新卡 append 到末尾（绝不插到中间）；
         ② 已经显示、但这次 posts 里没有的卡 —— 占位隐身，不 remove。 */
      var shown={};cur.forEach(function(id){shown[id]=1;});
      pick.forEach(function(el){
        var id=el.getAttribute('data-id')||'';
        if(shown[id])return;
        if(compactMode && CQ){
          /* 紧凑模式：放到当前最少的列，保证各列长度接近、视觉自然 */
          var best2=0,bh2=1e9;
          for(var ci2=0;ci2<CQ.colEls.length;ci2++){
            var ch2=CQ.colEls[ci2].childElementCount;
            if(ch2<bh2){bh2=ch2;best2=ci2;}
          }
          CQ.colEls[best2].appendChild(el);
        }else{
          cg.appendChild(el);
        }
      });
      /* ===== v5.12.1 关键：不再 remove()，改为「占位隐身」=====
         实测（真机 rAF 测量）：删掉 3 张卡 → 同列后面 27 张全部上移 392px。
         因为补全期间 judge() 的判定会翻转（onlyPic 依赖 picCount），
         "这张该不该显示"一直在变，卡片被反复删掉 → 整列一直在向上爬。
         现在：不匹配的卡加 class 'gone'（visibility:hidden，但**高度照样占着**），
         同列其它卡片位置一动不动；它若后来又匹配上了，去掉 'gone' 即可原地复活。
         这是纯行为改动，不涉及任何布局/视觉样式。 */
      var present={};pick.forEach(function(el){present[el.getAttribute('data-id')||'']=1;});
      allCards().forEach(function(el){
        var id=el.getAttribute('data-id')||'';
        if(!id)return;
        if(!present[id]) el.classList.add('gone');
        else el.classList.remove('gone');
      });
    }
    bindImgClicks(grid);
    bindMore(grid);
    bindCtxMenu(grid);
    bindActs(grid,posts);
    learnImgs(grid);
    syncMore(grid,posts);
    syncHi(grid,posts);
    /* v5.13.9：如果本页是聚合页（blob:），把「图文」「收藏集」这两个会开新聚合页的入口
       **视觉上直接禁用**，而不是等用户点了才弹窗。
       用户要的是「一眼就知道这里点不动」，而不是点了才知道。 */
    markNestedBlocked(grid);
  }
  /* 把聚合页里「再开聚合页」的入口标成不可用：加 class + title 说明 + aria-disabled。
     只在 blob: 页（聚合页）里生效；B站主页不受影响。 */
  function markNestedBlocked(root){
    if(!_isAggPage) return;
    try{
      var els=root.querySelectorAll('.goopus,.godlc');
      for(var i=0;i<els.length;i++){
        var el=els[i];
        el.classList.add('nested-blocked');
        el.setAttribute('aria-disabled','true');
        el.title='聚合页里不能再开一个聚合页（会拿不到数据）· 请回到 B 站页面点「图文」';
      }
    }catch(e){}
  }
  /* 搜索词变化时只改三处文字节点，不重建卡片、不碰图片（postSig 不含搜索词，按节点复用不会重绘）。
     用 lastHiQ 去重：轮询/点赞触发的 render 不会反复改 innerHTML。 */
  var lastHiQ='__init__';
  function syncHi(grid,posts){
    var se=$('#search'),q=se?se.value.trim():'';
    if(q===lastHiQ)return;
    lastHiQ=q;
    /* v5.11.7：DOM 顺序不再保证等于 posts 顺序（只追加、不回插），
       所以一律按 data-id 反查，不能用 posts[i]。 */
    var byId={};posts.forEach(function(p){byId[String(p.id)]=p;});
    var cards=[].slice.call(grid.querySelectorAll('.cardgrid .card'));
    cards.forEach(function(card){
      var p=byId[String(card.getAttribute('data-id')||'')];if(!p)return;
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
    /* v5.11.7：DOM 顺序不再等于 posts 顺序（只追加不回插）—— 按 data-id 反查 */
    var byId={};posts.forEach(function(p){byId[String(p.id)]=p;});
    cards.forEach(function(card){
      var p=byId[String(card.getAttribute('data-id')||'')];if(!p)return;
      var b=card.querySelector('.body');if(!b)return;
      if(b.classList.contains('open'))return;     // 已展开：按钮文案由点击处维护
      var more=card.querySelector('.more');
      // 卡宽用 offsetWidth（列数/窗口变化会失效），正文长度变化也失效
      var key=b.parentNode.offsetWidth+'|'+(p.text||'').length;
      var cached=moreCache[p.id+key];
      if(cached!==undefined){
        /* v5.11.7：不再增删 .more 节点（增删会改变卡片高度、连带整行重排），
           只切换显示状态；节点由 applyPost 常驻维护。 */
        if(more){
          var wantShow=(cached||b.classList.contains('open'));
          more.hidden=!wantShow;
          more.style.display=wantShow?'':'none';
        }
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
      var btn=m.more;
      if(!btn){
        btn=document.createElement('span');
        btn.className='more';btn.setAttribute('data-pid',String(m.p.id));btn.textContent='展开全文';
        m.b.insertAdjacentElement('afterend',btn);
        m.more=btn;
      }
      var show=(over||m.b.classList.contains('open'));
      btn.hidden=!show;
      btn.style.display=show?'':'none';
    });
  }
  /* 列数/窗口宽度变化会让「是否溢出」整体失效 —— 缓存 key 里带了卡宽，
     旧条目自然不再命中，但为避免无限增长，宽度变化时直接清空。 */
  function invalidateMoreCache(){moreCache={};}
  /* v5.11.7：列数一变，卡片墙要重新分列（列容器数量变了），
     但已经显示过的卡**不能因为分列重算而换位置**——那正是"晃"的来源之一。
     所以这里只清缓存，真正的重建交给 renderCards 在 cols 变化时一次性做。 */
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
        /* v5.7.0：不再新开标签页 —— 就地切到收藏集视图，并把它登记进切换条。
           用户要在同一个页面里对比多个收藏集，新开窗反而打断。 */
        var da=gd.getAttribute('data-act'), dl2=gd.getAttribute('data-lot');
        if(da&&dl2){
          var seen2=false;
          for(var qi=0;qi<DLC_LIST.length;qi++){if(String(DLC_LIST[qi].actId)===String(da)){seen2=true;break;}}
          if(!seen2)DLC_LIST.push({actId:String(da),lotteryId:String(dl2),name:''});
          actDlcView(true);
          dlcSelect(da,dl2,'');
        }else{
          openDlcView(da,dl2);
        }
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
      /* v5.13.3：超上限时丢最早的展开记录（用户早已滚走的那些）。 */
      if(Object.keys(expanded).length>EXPANDED_MAX)evictOldest(expanded, EXPANDED_MAX);
      var card=upTo(el,'card');
      var b=card?card.querySelector('.body'):null;
      if(b)b.classList.toggle('open',!!expanded[pid]);
      el.textContent=expanded[pid]?'收起':'展开全文';
    },true);   // 捕获阶段：卡片内层若有别的处理器也不会吞掉
  }
  /* v5.11.7：改成事件委托 + 按 data-id 反查。
     原来给每个 <img> 挂 onclick，且用 data-post 下标去 visiblePosts()[pi] 取帖 ——
     详情补全会让可见列表的成员/顺序变化，下标一错就会打开**别人的图**。
     现在一律用所属卡片的 data-id 精确取帖，且节点重建也不用重绑。 */
  function bindImgClicks(root){
    var cg=root.querySelector('.cardgrid')||root;
    if(cg.getAttribute('data-imgbound'))return;
    cg.setAttribute('data-imgbound','1');
    cg.addEventListener('click',function(e){
      var img=upTo(e.target,'cell');
      var im=img?img.querySelector('img'):null;
      if(!im)return;
      var card=upTo(im,'card');
      var pid=card?card.getAttribute('data-id'):'';
      var ii=parseInt(im.getAttribute('data-pi'),10)||0;
      var p=null;
      for(var i=0;i<ALL.length;i++){ if(String(ALL[i].id)===String(pid)){p=ALL[i];break;} }
      if(!p){p=visiblePosts()[parseInt(im.getAttribute('data-post'),10)];}
      if(!p)return;
      e.stopPropagation();
      IMG=(p.pics||[]).map(function(u,idx){
        return {u:u,name:p.name,pub:p.pubText,url:p.url,id:p.id,idx:idx,total:p.pics.length};
      });
      openBig(ii);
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
    clsT=setTimeout(function(){
      /* v5.13.3：同 ARC，写盘前淘汰。CLS 单条约 112 字节，3000 条 ≈ 330KB。 */
      evictOldest(CLS, CLS_MAX);
      try{ localStorage.setItem(CLS_KEY,JSON.stringify(CLS)); }
      catch(e){
        try{
          var keys=Object.keys(CLS);
          for(var i=0;i<Math.floor(keys.length/2);i++)delete CLS[keys[i]];
          localStorage.setItem(CLS_KEY,JSON.stringify(CLS));
          lgErr('cache','CLS 配额不足，已砍半重写',{kept:Object.keys(CLS).length});
        }catch(e2){ lgErr('cache','CLS 写入失败',{err:String(e2&&e2.name||e2)}); }
      }
    },800);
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
  /* ===== v5.13.3 缓存淘汰（防 localStorage 配额耗尽）=====
     实测：ARC 涨到 119,000 条 / 5,099 KB 时 setItem 抛 QuotaExceededError，
     之后该缓存永久停止更新（卡片高度估算退化为 1:1，瀑布流占位失准）。
     ARC / CLS 都是**持久化**的（localStorage），只增不减 → 早晚撞配额。
     策略：按插入顺序保留最近 N 条。ES2015 规定字符串 key 保持插入序，
     所以 delete 掉最前面（最旧）的即可，无需额外时间戳字段。
     · ARC 上限 3000（≈260KB）：够覆盖常见浏览规模，淘汰的都是很久没重现的图
     · CLS 上限 3000（≈330KB）：同上
     两项合计约 590KB，占 5MB 配额的 12%，留足余量给图文数据与配置。 */
  var ARC_MAX=3000, CLS_MAX=3000, EXPANDED_MAX=300, LAZYVIS_MAX=3000, DLC_MID_MAX=40;
  function evictOldest(obj, limit){
    try{
      var keys=Object.keys(obj);
      if(keys.length<=limit)return 0;
      var excess=keys.length-limit;
      for(var i=0;i<excess;i++)delete obj[keys[i]];
      return excess;
    }catch(e){ return 0; }
  }
  var ARC=(function(){try{return JSON.parse(localStorage.getItem('bili_opus_ar_v1')||'{}')||{};}catch(e){return {};}})();
  var arcT=0;
  function saveARC(){
    clearTimeout(arcT);
    arcT=setTimeout(function(){
      /* v5.13.3：写盘前先淘汰，避免无限增长撞 5MB 配额（实测 119k 条时 QuotaExceededError） */
      evictOldest(ARC, ARC_MAX);
      try{ localStorage.setItem('bili_opus_ar_v1',JSON.stringify(ARC)); }
      catch(e){
        /* 配额真满时的兜底：激进砍到一半再试一次，保证功能不断 */
        try{
          var keys=Object.keys(ARC);
          for(var i=0;i<Math.floor(keys.length/2);i++)delete ARC[keys[i]];
          localStorage.setItem('bili_opus_ar_v1',JSON.stringify(ARC));
          lgErr('cache','ARC 配额不足，已砍半重写',{kept:Object.keys(ARC).length});
        }catch(e2){ lgErr('cache','ARC 写入失败',{err:String(e2&&e2.name||e2)}); }
      }
    },600);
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
    if(!mid){lgErr('open', '这条内容没有UP信息');return;}
    /* v5.13.7：先自检再决定要不要开。不合格就封路 + 告知，不再产生一个永远 0 条的空壳页。 */
    var chk=selfCheckCanOpenChild();
    if(!chk.ok){ blockDialog(chk.msg); return; }
    var wn='biliAggAuthor_'+mid,pre=null;
    try{ pre=window.open('',wn); if(pre)rememberChild(pre); }catch(e){}
    try{
      sendHost({type:'biliAggOpenAuthor',mid:mid,name:an||'',winName:pre?wn:''});
      setStatus('正在新标签页打开 '+(an||'该UP')+' 的全部历史图文…');
    }catch(err){lgErr('open', '打开UP聚合页请求失败', { mid: mid, err: String(err && err.message || err) });}
  }
  /* ===== v5.13.7 「先自检，不合格就封路」=====
     用户要求：不要再去抢救套娃，而是在**跳转前先判断自己站在哪一层**，
     能不能工作；不能工作就直接弹窗告诉用户，把这条路封死。

     自检要回答一个问题：**我开的子窗口，能不能连到真正的 B站主页？**
       · 我在第 1 层（opener 就是 B站主页）→ 子窗口的 opener 是我，
         而我 = B站主页，通道天然成立 → 放行
       · 我在第 2 层及以上（opener 是另一个聚合页）→ 子窗口只能看到我，
         而它的 opener.opener 是 null（实测），它拿不到 B站主页 → 封路
     判据：window.opener 上有没有脚本注入的标记 __AGG_HOST_MARK。
       B站主页是 https 页、脚本直接跑在页面里，可以打标记；
       聚合页是 blob: 页，它自己也会打标记——所以要区分"标记来自谁"。

     更可靠的判据：window.opener 是否是【能用 GM_xmlhttpRequest 的 https 页面】。
     但跨域读不到对方能力。所以退一步用**行为判据**：
       我在聚合页里（本页有 __AGG_IS_AGG 标记）且 opener 也有该标记 ⇒ 中间层 ⇒ 封路。 */
  /* 本页是不是聚合页（blob: 文档）。用 location.protocol 判断最直接。 */
  var _isAggPage = (function(){
    try{ return String(location.protocol)==='blob:' || !!window.__AGG_IS_AGG; }
    catch(e){ return false; }
  })();
  function selfCheckCanOpenChild(){
    /* 结论三态：'ok' 可开 / 'blocked' 不可开 / 'unknown' 判不了（按 ok 处理，避免误伤） */
    try{
      /* ⚠️ 字符串里的换行一律用 NL 拼，不能写 \n —— 本文件是模板字符串，反斜杠会被吞成真换行，
         直接把字符串字面量劈断（第四次踩这个坑，这次是致命语法错误）。 */
      var NL=String.fromCharCode(10)+String.fromCharCode(10);
      if(!window.opener) return {ok:false, why:'no-opener',
        msg:'这个页面没有上层的 B 站页面，拿不到数据。'+NL+'请从 B 站页面（动态页或 UP 空间页）重新点「图文」进入。'};

      /* ===== v5.13.9 【用户要求：直接封死套娃，不再尝试修复】=====
         判据只用「本页是不是聚合页」—— location.protocol === 'blob:'，
         100% 可靠、不依赖任何跨窗口属性读取（之前依赖 opener.__AGG_IS_AGG，
         实测在真实 B站页面下读不到，导致自检形同虚设、用户照样掉进空壳页）。

         规则：**聚合页里不允许再开聚合页**。
           · 你已经在某个 UP 的图文页里了 —— 想再看另一个 UP，
             请回到 B 站页面（动态页 / UP 空间页）点那个 UP 的「图文」；
           · 不去支持「聚合页里再套一层」，因为浏览器不给跨层窗口引用，
             数据通道天生断裂，修不好也不值得修。
         这是用户明确选择的产品取舍：宁可封路，也不给一个永远空白的页面。 */
      if(_isAggPage){
        return {ok:false, why:'nested',
          msg:'不能在图文页里再打开一个图文页。'+NL+
              '这里已经是图文聚合页，再套一层会拿不到数据（会一直显示 0 条）。'+NL+
              '想看另一个 UP：请回到 B 站页面（动态页或 UP 空间页），点那个 UP 的「图文」。'};
      }
      return {ok:true, why:'ok'};
    }catch(e){
      return {ok:false, why:'exception', msg:'无法判断当前页面层级：'+String(e&&e.message||e)};
    }
  }
  /* 用户可见的拦截弹窗（这里是**唯一**允许弹窗的场景：功能性封路提示） */
  function blockDialog(msg){
    try{
      if(typeof toast==='function'){ toast('无法新开：请从 B 站页面进入', false); }
    }catch(e){}
    try{ alert(msg); }catch(e){}
    lgErr('open','已阻止新开聚合页（层级自检未通过）',{msg:msg});
  }
  /* v5.5.0：新开收藏集视图页（由B站主页代理开窗，blob 页自己开会被拦） */
  function openDlcView(actId,lotteryId){
    var chk2=selfCheckCanOpenChild();
    if(!chk2.ok){ blockDialog(chk2.msg); return; }
    var wn='biliAggDlc_'+actId+'_'+lotteryId,pre=null;
    try{ pre=window.open('',wn); if(pre)rememberChild(pre); }catch(e){}
    try{
      sendHost({type:'biliAggOpenDlc',actId:actId,lotteryId:lotteryId,winName:pre?wn:''});
      setStatus('正在打开收藏集（图片+视频）…');
    }catch(err){lgErr('open', '打开收藏集页请求失败', { actId: actId, lotteryId: lotteryId, err: String(err && err.message || err) });}
  }
  /* 打开UP主主页。blob 页里 <a target=_blank> 最可靠（location.href 会污染本页历史） */
  function goAuthor(mid){
    if(!mid){lgErr('open', '这条内容没有UP信息');return;}
    goUrl('https://space.bilibili.com/'+encodeURIComponent(mid)+'/');
  }
  function goPost(url,id){
    var u=url||(id?('https://t.bilibili.com/'+id):'');
    if(u&&u.indexOf('//')===0)u='https:'+u;   // 补协议头，否则blob页里是无效地址
    if(!u){lgErr('open', '这条图文没有可用链接', { id: id || '' });return;}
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
        sendHost({type:'biliAggLike',id:p.id,up:newUp});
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
    /* v5.13.15：同上，HOST_CHAIN 已不存在，读它会抛 ReferenceError
       → 评论列表永远停在「加载评论中…」，且没有任何提示。 */
    if(hostChain().length||HOST) sendHost({type:'biliAggComments',oid:p.commentId,ctype:p.commentType});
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
    if(!cmtPost||!HOST)return;
    var msg=$('#cmtinput').value.trim();if(!msg)return;
    this.disabled=true;
    sendHost({type:'biliAggReply',oid:cmtPost.commentId,ctype:cmtPost.commentType,message:msg});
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
  /* ===== v5.13.21：看图交互对齐 B 站原生 =====
     B 站行为（用户实测）：①Ctrl+滚轮才缩放，单纯滚轮只上下滚动；②不能缩到比打开时的
     「适应视口尺寸」更小，到下限后滚轮无效；③缩小时图逐渐向中心靠拢；④拖动有边界。
     旧实现：滚轮直接缩放、下限 0.2、panX/panY 与 scale 无关——缩到 0.2 后 pan 原值不变，
     图就偏到天边。现在把平移改成「归一化」：panX = panNX*(bigScale-1)，scale=1 时 pan 必为 0，
     缩放时平移同比例收回，天然向中心靠拢；再配 clampPan 边界。 */
  // B站风格：缩略图→适应视口；点图片→放大；再点→还原；点遮罩→关闭
  var zoomed=false, panX=0, panY=0, panNX=0, panNY=0, drag=null;
  var BIG_MIN=1, BIG_MAX=8;   // 下限=适应视口(不许更小，对齐B站)；上限8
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
  /* 平移边界：放大后图片边缘最多拖到贴视口边，留 EDGE_PAD 余量（不贴死、露一点背景缝）。
     图片比视口小时居中、不允许平移。pan 用归一化存储，这里按当前 scale 折算成实际像素。 */
  var EDGE_PAD=24;   // 边界余量：图片边缘与视口边至少留 24px，不完全对齐
  function panLimit(){
    var img=$('#bigimg');
    var baseW=img?img.offsetWidth:0, baseH=img?img.offsetHeight:0;
    var cw=window.innerWidth, ch=window.innerHeight;
    var dispW=baseW*bigScale, dispH=baseH*bigScale;
    // 允许的最大平移 = 图片超出视口的一半 - 余量；不足 0 则不允许平移
    return {
      mx:Math.max(0,(dispW-cw)/2-EDGE_PAD),
      my:Math.max(0,(dispH-ch)/2-EDGE_PAD)
    };
  }
  function clampPan(){
    var lim=panLimit(), mx=lim.mx, my=lim.my;
    var px=panNX*(bigScale-1), py=panNY*(bigScale-1);
    px=Math.max(-mx,Math.min(mx,px));
    py=Math.max(-my,Math.min(my,py));
    panX=px;panY=py;
    // 反算归一化值，避免下次缩放时把已 clamp 的量又放大回去
    var k=Math.max(0.0001,bigScale-1);
    panNX=px/k;panNY=py/k;
  }
  /* 橡皮筋：拖动中允许把图片拖出边界（用户"抓住时自己控制"），超出部分按 RUBBER 阻尼衰减，
     越往外拖越沉；松手时由 mouseup 调 clampPan() 回弹到合法位置（"松开归程序管"）。 */
  var RUBBER=0.35;
  function rubberPan(){
    var lim=panLimit(), k=Math.max(0.0001,bigScale-1);
    var px=panNX*k, py=panNY*k;
    var mx=lim.mx, my=lim.my;
    if(px> mx) px= mx+(px- mx)*RUBBER;
    if(px<-mx) px=-mx+(px+mx)*RUBBER;
    if(py> my) py= my+(py- my)*RUBBER;
    if(py<-my) py=-my+(py+my)*RUBBER;
    panX=px;panY=py;
  }
  /* v5.13.23：未放大时的左右滑动切图（对齐 B 站图文手势）。
     拖动中图片跟手位移；松手若超过阈值 → 朝拖动方向快速滑出视口（180ms），滑完切上一/下一张；
     未过阈值 → 柔和回弹到原位。放大状态下不启用（放大时拖动是平移，见下方 mousedown）。 */
  var SLIDE_MS=180;              // 滑出动画时长（B 站边缘消失很快）
  /* v5.13.30：滑动切图改成「甩动速度」判定（对齐 B 站）——
     旧版看位移(视口18%)，慢慢拖到边缘也会切；B 站看松手瞬间的速度，
     慢慢拖到最边都不切，快速一甩才切。 */
  var SWIPE_VEL=0.45;            // 甩动速度阈值 px/ms（≈450px/s），够快才切
  var SWIPE_MIN=24;              // 最小位移，防手抖误触
  var SWIPE_WIN=120;             // 取最近 120ms 的轨迹算瞬时速度
  function slideAnim(on){
    var img=$('#bigimg');
    img.style.transition=on?('transform '+SLIDE_MS+'ms cubic-bezier(.4,0,1,1),opacity '+SLIDE_MS+'ms linear'):'';
  }
  function softSnapBack(){
    var img=$('#bigimg');
    slideAnim(true);
    panX=0;panY=0;panNX=0;panNY=0;applyTransform();
    setTimeout(function(){slideAnim(false);},SLIDE_MS+20);
  }
  /* ===== v5.13.31 遮罩随纵向拖动渐隐（对齐 B 站上下拖退出） =====
     v5.13.33 修根因：旧 baseScrimA 从 CSS 变量 --viewer-scrim 正则解析，但解析失败恒返回兜底 0.2，
     于是用户把遮罩调深(如 90%)后，一拖动就被内联 rgba(0,0,0,0.2) 覆盖 → "稍微一拖就全透明"。
     现在直接取 cfg.imgScrim（与 applyScrim 完全同源），拿到真实百分比。 */
  function baseScrimA(){
    var p=clampPct(cfg.imgScrim,50);      // applyScrim 也是这么算的
    return p/100;
  }
  var _scrimBase=null;
  var CLOSE_FADE_MS=200;
  /* 纵向关闭阈值：视口高的 25%（v5.13.32：由 18% 改为 25%，按用户要求）。 */
  function closeThY(){ return window.innerHeight*0.25; }
  function fadeScrimByDrag(dist){
    var cover=$('#cover');if(!cover)return;
    if(_scrimBase==null)_scrimBase=baseScrimA();
    /* v5.13.32：修「断崖式全透明」。旧版到 1.6 倍阈值就线性归零，且松手瞬间 display:none 直接消失。
       现在：①用 smoothstep 缓动，前段慢、后段快，视觉更连贯；②到 2 倍阈值才完全透明；
       ③图片本身也随拖动轻微淡出，和遮罩同步，避免"只剩图不发虚"。 */
    var k=Math.min(1,dist/(closeThY()*2));
    var e=k*k*(3-2*k);                       // smoothstep
    var a=_scrimBase*(1-e);
    cover.style.background='rgba(0,0,0,'+a.toFixed(3)+')';
    var img=$('#bigimg');
    if(img)img.style.opacity=(1-0.5*e).toFixed(3);
  }
  function fadeScrimRestore(){
    var cover=$('#cover');if(!cover)return;
    cover.style.transition='background '+SLIDE_MS+'ms ease';
    cover.style.background='';                 // 清掉内联，回落到 --viewer-scrim
    var img=$('#bigimg');
    if(img){ img.style.transition='opacity '+SLIDE_MS+'ms ease'; img.style.opacity=''; }
    setTimeout(function(){
      if(cover)cover.style.transition='';
      if(img)img.style.transition='';
    },SLIDE_MS+20);
    _scrimBase=null;
  }
  /* v5.13.32：纵向过阈值后「平滑淡出再关闭」——不再瞬间 display:none。
     图片顺着拖动方向继续滑出+淡出、遮罩同步淡到 0，动画结束才真正 closeBig()。 */
  function closeByDragFade(dir){
    var cover=$('#cover'), img=$('#bigimg');
    if(img){
      img.style.transition='transform '+CLOSE_FADE_MS+'ms ease-out, opacity '+CLOSE_FADE_MS+'ms ease-out';
      img.style.transform='translate('+panX+'px,'+(panY+dir*window.innerHeight*0.5)+'px) scale('+bigScale+')';
      img.style.opacity='0';
    }
    if(cover){
      cover.style.transition='background '+CLOSE_FADE_MS+'ms ease';
      cover.style.background='rgba(0,0,0,0)';
    }
    setTimeout(function(){
      closeBig();
      if(img){ img.style.transition=''; img.style.opacity=''; }
      if(cover){ cover.style.transition=''; cover.style.background=''; }
      _scrimBase=null;
    },CLOSE_FADE_MS+20);
  }
  function swipeSwitch(dir){
    var img=$('#bigimg');
    if(!img)return;
    var outX=(dir>0?-1:1)*window.innerWidth*1.15;   // 朝拖动方向滑出：向左拖(dir=1)→图向左出
    slideAnim(true);
    img.style.opacity='0';
    img.style.transform='translate('+outX+'px,0px) scale('+bigScale+')';
    setTimeout(function(){
      slideAnim(false);
      img.style.opacity='';
      img.style.transform='';
      stepBig(dir);                                   // 切下一张(dir=1)/上一张(dir=-1)
    },SLIDE_MS);
  }
  /* 统一缩放入口：以图片中心为锚点（transform-origin:center，pan 随 scale 等比变化）。
     下限 BIG_MIN=1：到下限后继续缩返回 false，调用方据此「滚轮无效」。 */
  /* v5.13.24：缩放以鼠标为锚点（zoom-to-cursor，对齐 B 站/主流看图）。
     视觉中心 = 视口中心 + pan。鼠标相对视口中心偏移 d，则鼠标指着的图像内容坐标 = (d - pan)/s_old；
     缩放后要让该内容仍落在鼠标处：pan_new = d - (d - pan_old)*(s_new/s_old)。
     ax/ay 不传（点击放大等）时退回中心缩放。 */
  function setScale(s,ax,ay){
    if(bigIdx<0)return false;
    s=Math.max(BIG_MIN,Math.min(BIG_MAX,s));
    if(Math.abs(s-bigScale)<0.001)return false;   // 已到边界，无效
    var oldS=bigScale;
    if(ax!=null&&ay!=null&&oldS>0){
      var cw=window.innerWidth, ch=window.innerHeight;
      var dx=ax-cw/2, dy=ay-ch/2;              // 鼠标相对视口中心
      var pxOld=panNX*(oldS-1), pyOld=panNY*(oldS-1);
      var ratio=s/oldS;
      var pxNew=dx-(dx-pxOld)*ratio;
      var pyNew=dy-(dy-pyOld)*ratio;
      var k=Math.max(0.0001,s-1);
      panNX=pxNew/k; panNY=pyNew/k;            // 转换回归一化存储
    }
    bigScale=s;
    zoomed=bigScale>1.02;
    clampPan();
    applyTransform();
    return true;
  }
  function resetZoom(){zoomed=false;bigScale=1;panX=0;panY=0;panNX=0;panNY=0;baseFit();placeImage();}
  // 点图片：适应 <-> 放大(1:1原图，放不下就以视口为上限)
  function toggleZoom(e){
    var img=$('#bigimg');
    if(!img.naturalWidth)return;
    if(!zoomed){
      /* B站点击放大 = 放大到原图 1:1 像素尺寸（看局部细节）。
         默认 baseFit 是 contain（整图适应视口，显示尺寸 ≤ 原图），
         所以放大倍率 = 原图宽 / 当前显示宽 = 1/r。
         原图大于视口时放大后只显示局部大图 —— 对齐 B 站看图。
         删掉旧的「填满视口」分支：那会把大图只放大到整图刚好铺满，看不到局部。 */
      var s=img.naturalWidth/img.offsetWidth;
      bigScale=Math.max(BIG_MIN,Math.min(BIG_MAX,s));
      zoomed=true;panX=0;panY=0;panNX=0;panNY=0;   // 放大回到居中
      img.classList.remove('grabbing');
    }else{
      resetZoom();
    }
    applyTransform();
  }
  var bigToken=0;   // 大图加载序号：用于丢弃过期的 onload 回调
  /* v5.7.1：收藏集卡面复用同一个大图查看器。
     做法是临时把查看器的数据源从 IMG 换成收藏集图集，关闭时还原 ——
     这样缩放/拖动/左右切换/键盘全部白拿，不必再写一套。 */
  var BIG_SRC=null;                  // null=用 IMG；数组=用外部图集
  function bigList(){return BIG_SRC&&BIG_SRC.length?BIG_SRC:IMG;}
  function openDlcBig(itemIndex){
    var it=DLC_ITEMS[itemIndex];if(!it)return;
    var list=[];
    for(var i=0;i<DLC_ITEMS.length;i++){
      var d=DLC_ITEMS[i];
      var src=d.img||d.imgDl||'';
      if(!src)continue;
      list.push({
        u:src,                       // 原图（不是缩略图）
        name:d.name||('卡片 '+(i+1)),
        pub:'', total:0, idx:0,
        id:null, url:'', kind:'dlc'
      });
    }
    if(!list.length)return;
    /* 找到被点那张在列表里的位置（可能前面有空图被跳过） */
    var at=0,cnt=0;
    for(var j=0;j<DLC_ITEMS.length;j++){
      if(!(DLC_ITEMS[j].img||DLC_ITEMS[j].imgDl))continue;
      if(j===itemIndex){at=cnt;break;}
      cnt++;
    }
    for(var k=0;k<list.length;k++){list[k].idx=k;list[k].total=list.length;}
    BIG_SRC=list;
    openBig(at);
  }
  function openBig(i){
    bigIdx=i;zoomed=false;bigScale=1;panX=0;panY=0;panNX=0;panNY=0;drag=null;
    var o=bigList()[i];if(!o){return;}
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
    bi.style.transform='';bi.style.width='';bi.style.height='';bi.classList.remove('grabbing');
    /* v5.8.4 修「切下一张时上一张先放大到左上角，再跳到下一张」（用户报：时有时无）：
       #bigimg 是 position:absolute;left:0;top:0。上面那一行清空 width/height 之后，
       图片立刻按 **natural 尺寸**（收藏集原图 1242×1863，比视口还大）渲染并锚在左上角，
       要等 onload → baseFit()+placeImage() 才缩回并居中。
       命中缓存时 onload 可能同步触发（一帧内补齐，看不出）；
       未命中/慢一拍时，这一帧就会被画出来 → 「快速放大到左上角」。
       这就是「时有时无」的来源：取决于新图是否已在缓存里。
       修法：清空尺寸的同时**先把图挪出视口并隐藏**，等尺寸算好、居中完成再露出来。
       visibility 不参与布局，不影响 offsetWidth 的读取。 */
    bi.style.visibility='hidden';
    bi.style.left='-9999px';bi.style.top='-9999px';
    /* v5.13.22：按用户要求整行图注（昵称 / 第几张 / 打开原图文）全部去掉 —— CSS 里 #cover .cap display:none，
       这里不再生成任何内容，也不再绑定「打开原图文」跳转。图片本身仍可点放大/拖动。 */
    var apply=function(){
      if(token!==bigToken)return;      // 过期回调，丢弃
      if(!bi.naturalWidth)return;
      /* v5.8.4：先算尺寸 → 再居中 → 最后才显示，中间态永远不上屏。
         双保险：baseFit() 写完 width/height 后立刻读 offsetWidth，
         这里强制一次 reflow 拿最新值，避免 placeImage() 读到旧布局把图放到错的位置。 */
      baseFit();
      void bi.offsetWidth;             // 强制 reflow，确保下面的 offsetWidth 是新的
      placeImage();
      bi.style.visibility='';
      if(imgInfoOpen)renderImgInfo();  // v5.13.27：切图时若属性面板开着，同步刷新内容
    };
    bi.onload=apply;
    bi.src=o.u;
    $('#cover').classList.add('show');
    document.body.classList.add('locked');
    if(bi.complete&&bi.naturalWidth)apply();
  }
  function closeBig(){
    $('#cover').classList.remove('show');bigIdx=-1;zoomed=false;bigScale=1;panX=0;panY=0;panNX=0;panNY=0;drag=null;
    document.body.classList.remove('locked');
    /* v5.8.4：复位 visibility/位置 —— 否则若在「隐藏中间态」时被关掉，
       下次打开第一帧会是一片空白（图藏着不出来）。 */
    var bi=$('#bigimg');
    if(bi){ bi.style.visibility=''; bi.style.left=''; bi.style.top=''; bi.style.opacity=''; bi.style.transition=''; }
    var cov=$('#cover');
    if(cov){ cov.style.background=''; cov.style.transition=''; }   // v5.13.31：清掉纵向拖动渐隐留下的内联遮罩
    _scrimBase=null;
    imgInfoHide();     // v5.13.27：关闭看图时收起属性面板
    BIG_SRC=null;   // v5.7.1：退出时还原数据源，别让图文页误用收藏集的图集
  }
  /* ===== v5.13.27：看图「图片属性信息」面板，Tab 键切换显示/收起 ===== */
  var imgInfoOpen=false, imgSizeCache={};   // imgSizeCache: url -> 已查询到的字节数
  function fmtBytes(n){
    if(!n&&n!==0)return '';
    if(n<1024)return n+' B';
    if(n<1024*1024)return (n/1024).toFixed(1)+' KB';
    return (n/1024/1024).toFixed(2)+' MB';
  }
  function imgExt(u){
    var m=String(u||'').split(/[?#]/)[0].match(/\.([a-zA-Z0-9]+)$/);
    if(!m)return '';
    var e=m[1].toLowerCase();
    return e==='jpeg'?'JPG':e.toUpperCase();
  }
  /* 异步查询图片字节数（HEAD content-length）。跨域失败就静默放弃，不阻塞面板。 */
  /* v5.13.29：加超时 + 失败必回调。
     旧版 fetch HEAD 失败/无 content-length 时 catch 是空的、**永不回调** → UI 卡在"查询中…"。
     B站图片/视频都在跨域 CDN 上，HEAD 常被 CORS 拦或拿不到 content-length，
     所以这里保证无论成败都在 cb 里回一个值（0 = 未知），并加 6s 超时兜底。 */
  function queryImgSize(url,cb){
    var done=false;
    function fin(v){ if(done)return; done=true; cb(v||0); }
    if(!url){fin(0);return;}
    if(imgSizeCache[url]!=null){fin(imgSizeCache[url]);return;}
    var timer=setTimeout(function(){fin(imgSizeCache[url]||0);},6000);
    try{
      fetch(url,{method:'HEAD',mode:'cors'}).then(function(r){
        clearTimeout(timer);
        var len=r.headers.get('content-length');
        if(len){imgSizeCache[url]=+len;fin(+len);}
        else fin(0);
      }).catch(function(){ clearTimeout(timer); fin(0); });
    }catch(e){ clearTimeout(timer); fin(0); }
  }
  function renderImgInfo(){
    var box=$('#imginfo');if(!box)return;
    var o=bigList()[bigIdx];if(!o){box.innerHTML='';return;}
    var bi=$('#bigimg');
    var nw=bi?bi.naturalWidth:0, nh=bi?bi.naturalHeight:0;
    var rows=[];
    if(nw&&nh) rows.push(['尺寸', nw+' × '+nh+' px']);
    var ext=imgExt(o.u);
    if(ext) rows.push(['格式', ext]);
    rows.push(['大小', '<span id="imginfoSize">查询中…</span>']);
    if(o.total>1) rows.push(['张数', '第 '+(o.idx+1)+' / '+o.total+' 张']);
    if(o.name) rows.push(['UP 主', esc(o.name)]);
    if(o.title) rows.push(['标题', esc(o.title)]);
    if(o.pub) rows.push(['发布', esc(o.pub)]);
    if(o.like!=null) rows.push(['点赞', esc(String(o.like))]);
    rows.push(['原图', '<a href="'+esc(o.u)+'" target="_blank" rel="noopener">新标签打开 ↗</a>']);
    if(o.url) rows.push(['原图文', '<a href="'+esc(o.url)+'" target="_blank" rel="noopener">打开 ↗</a>']);
    box.innerHTML='<h4>图片属性<span class="ix" id="imginfoClose" title="收起">×</span></h4>'+rows.map(function(r){
      return '<div class="ir"><span class="ik">'+r[0]+'</span><span class="iv">'+r[1]+'</span></div>';
    }).join('')+'<div class="ihint">再按 Tab 收起</div>';
    // v5.13.28：面板自带关闭按钮（标题栏 ×），点它收起面板
    var ix=$('#imginfoClose');
    if(ix)ix.onclick=function(e){e.stopPropagation();imgInfoHide();};
    // 异步填大小
    queryImgSize(o.u,function(bytes){
      var el=$('#imginfoSize');
      if(el&&bytes)el.textContent=fmtBytes(bytes);
      else if(el)el.textContent='未知';
    });
  }
  function toggleImgInfo(){
    if(bigIdx<0)return;
    var box=$('#imginfo');if(!box)return;
    imgInfoOpen=!imgInfoOpen;
    if(imgInfoOpen){renderImgInfo();box.classList.add('show');}
    else{box.classList.remove('show');}
  }
  function imgInfoHide(){
    imgInfoOpen=false;
    var box=$('#imginfo');if(box)box.classList.remove('show');
  }
  function stepBig(d){
    if(bigIdx<0)return;
    var arr=bigList(), n=bigIdx+d;
    if(n<0)n=arr.length-1;if(n>=arr.length)n=0;
    openBig(n);
  }
  $('#bigclose').onclick=function(e){e.stopPropagation();closeBig();};
  $('#prev').onclick=function(e){e.stopPropagation();stepBig(-1);};
  $('#next').onclick=function(e){e.stopPropagation();stepBig(1);};
  // 点图片本身：放大/还原；点遮罩空白：关闭；点说明栏：不关闭
  // 关键：拖动过就不算"点击"，否则拖完松手触发 click 会把放大状态还原
  var dragMoved=false, lastDragEnd=0;
  $('#bigimg').onclick=function(e){
    e.stopPropagation();
    if(dragMoved){dragMoved=false;return;}   // 刚才是拖动，忽略这次 click
    toggleZoom(e);
  };
  $('#cap').onclick=function(e){e.stopPropagation();};
  /* v5.13.31：松手时若光标已移出图片、落在遮罩上，浏览器补发的 click 会命中 #cover → 误关看图。
     用 lastDragEnd(拖动结束时间) 拦住拖动刚结束 300ms 内的 cover click。 */
  $('#cover').onclick=function(e){
    if(e.target.id!=='cover')return;
    if(Date.now()-lastDragEnd<300)return;    // 刚拖动过：不当作「点空白关闭」
    closeBig();
  };
  /* 拖动分两种（对齐 B 站）：
     - 未放大：左右滑切图（跟手 → 过阈值滑出切上一/下一张，否则回弹）；
     - 放大后：平移 + 橡皮筋（抓着可拖出边界，松手柔和回弹）。 */
  /* v5.13.31 拖动（未放大）三件事：
     ①横向甩动 → 切图（速度判定，v5.13.30）；
     ②纵向拖动 → 跟手上下移动 + 遮罩随距离渐隐，过阈值松手关闭（对齐 B 站）；
     ③松手时若光标在图片外，不触发 cover 的「点空白关闭」（用 dragMoved 拦住 click）。 */
  $('#bigimg').addEventListener('mousedown',function(e){
    if(bigIdx<0)return;
    drag={x:e.clientX,y:e.clientY,nx:panNX,ny:panNY,mode:zoomed?'pan':'swipe',
          t0:(e.timeStamp||Date.now()), traj:[{x:e.clientX,t:(e.timeStamp||Date.now())}],
          axis:null};
    dragMoved=false;
    slideAnim(false);              // 拖动中去掉过渡，跟手
    this.classList.add('grabbing');e.preventDefault();
  });
  document.addEventListener('mousemove',function(e){
    if(!drag)return;
    var dx=e.clientX-drag.x, dy=e.clientY-drag.y;
    if(Math.abs(dx)>3||Math.abs(dy)>3)dragMoved=true;
    if(drag.mode==='swipe'){
      // v5.13.30：记录轨迹（只留最近 SWIPE_WIN 内的点），用于松手时算甩动速度
      var t=(e.timeStamp||Date.now());
      if(drag.traj){
        drag.traj.push({x:e.clientX,t:t});
        while(drag.traj.length>2 && t-drag.traj[0].t>SWIPE_WIN) drag.traj.shift();
      }
      /* v5.13.31：先判主轴——|dy|>|dx| 且纵向够明显 → 进入「上下拖动退出」；否则横向切图。
         主轴一旦确定就不再改（避免中途漂移导致手感错乱）。 */
      if(!drag.axis && (Math.abs(dx)>6||Math.abs(dy)>6)){
        drag.axis = Math.abs(dy)>Math.abs(dx) ? 'y' : 'x';
      }
      if(drag.axis==='y'){
        // 纵向：图片跟手上下移动（0.9 跟手），遮罩随相对位移渐隐（B 站效果）
        panY=dy*0.9; panX=dx*0.25;
        applyTransform();
        fadeScrimByDrag(Math.abs(dy));
      }else{
        /* 横向切图跟手：轻阻尼 0.7；拖出超过视口 30% 后边际递减（越拖越沉）。 */
        var raw=dx*0.7;
        var soft=window.innerWidth*0.30;
        if(Math.abs(raw)>soft){
          var over=(Math.abs(raw)-soft)*0.35;
          raw=(raw<0?-1:1)*(soft+over);
        }
        panX=raw;panY=0;applyTransform();
      }
    }else{
      var k=Math.max(0.0001,bigScale-1);
      panNX=drag.nx+dx/k; panNY=drag.ny+dy/k;
      rubberPan(); applyTransform();   // 抓住时可拖出边界（橡皮筋），松手才回弹
    }
  });
  document.addEventListener('mouseup',function(e){
    if(!drag)return;
    var d=drag;drag=null;
    lastDragEnd=Date.now();       // v5.13.31：标记拖动结束，供 cover click 判断是否误关
    var img=$('#bigimg');
    if(d.mode==='swipe'){
      if(d.axis==='y'){
        /* v5.13.31：纵向拖动松手——过阈值关闭看图，否则回弹并恢复遮罩。
           v5.13.32：阈值改视口高 25%；过阈值走 closeByDragFade（平滑淡出再关，不再瞬间消失）。 */
        var dy=(e&&e.clientY!=null?e.clientY:d.y)-d.y;
        var th=closeThY();
        if(Math.abs(dy)>=th){
          closeByDragFade(dy>0?1:-1);                    // 顺着拖动方向继续滑出+淡出后关闭
          return;
        }
        slideAnim(true);
        panX=0;panY=0;panNX=0;panNY=0;applyTransform();
        fadeScrimRestore();
        setTimeout(function(){slideAnim(false);},SLIDE_MS+20);
      }else{
        var dx=(e&&e.clientX!=null?e.clientX:d.x)-d.x;
        /* v5.13.30：改「甩动速度」判定（对齐 B 站）。
           取最近 SWIPE_WIN 内的轨迹算速度：(松手位移)/(时间)。慢速拖到边缘速度接近 0 → 回弹；
           快速一甩速度够大 → 切图。位置不再作判据。 */
        var tEnd=(e&&e.timeStamp)||Date.now();
        var traj=d.traj||[];
        var speed=0;
        if(traj.length>=2){
          // 找窗口内最早的轨迹点
          var first=traj[0];
          for(var ti=0;ti<traj.length;ti++){ if(tEnd-traj[ti].t<=SWIPE_WIN){first=traj[ti];break;} }
          var dt=Math.max(1,tEnd-first.t);
          var xEnd=(e&&e.clientX!=null?e.clientX:traj[traj.length-1].x);
          speed=(xEnd-first.x)/dt;                 // px/ms，正=向右甩，负=向左甩
        }
        var fast=Math.abs(speed)>=SWIPE_VEL && Math.abs(dx)>=SWIPE_MIN;
        if(fast){
          panX=0;panY=0;panNX=0;panNY=0;
          swipeSwitch(speed<0?1:-1);               // 向左甩→下一张，向右甩→上一张
        }else{
          softSnapBack();                          // 速度不够：无论拖多远都柔和回弹
        }
      }
    }else{
      slideAnim(true);                              // 放大松手：柔和回弹（带过渡）
      clampPan();applyTransform();
      setTimeout(function(){slideAnim(false);},SLIDE_MS+20);
    }
    if(img)img.classList.remove('grabbing');
  });
  /* v5.13.34：兜底清理拖动状态。
     问题：mouseup 只绑在 document 上，若按住拖动时把鼠标甩出窗口外再松手，
     mouseup 不触发 → drag 变量残留、.grabbing 类残留（光标卡成"拳头/没描边"）、
     遮罩停在半透明。这里在窗口失焦 / 指针离开文档时统一收尾。 */
  function abortDrag(){
    var img=$('#bigimg');
    if(img)img.classList.remove('grabbing');
    if(!drag)return;
    lastDragEnd=Date.now();     // 让 cover 的 click 知道"刚拖动过"，别误关
    var d=drag; drag=null;
    if(d.mode==='swipe'){
      if(d.axis==='y'){
        panX=0;panY=0;panNX=0;panNY=0;applyTransform();
        fadeScrimRestore();
      }else{
        softSnapBack();
      }
    }else{
      slideAnim(true);clampPan();applyTransform();
      setTimeout(function(){slideAnim(false);},SLIDE_MS+20);
    }
  }
  window.addEventListener('blur',abortDrag);
  document.addEventListener('mouseleave',abortDrag);
  /* v5.13.21：滚轮行为对齐 B 站——
     Ctrl+滚轮 = 缩放（中心为锚，下限=适应视口，到下限后无效）；
     单纯滚轮 = 上下滚动/平移图片，绝不缩放。 */
  $('#cover').addEventListener('wheel',function(e){
    if(bigIdx<0)return;
    if(e.ctrlKey||e.metaKey){
      e.preventDefault();
      /* v5.13.24：改为线性增量（对齐 B 站）——按滚动距离算，不是固定倍率相乘。
         普通鼠标一格 deltaY≈120 → 0.35；触控板小步高频自然累积，手感顺滑。
         deltaMode=1(行) 时 deltaY 很小，乘 16 归一到像素量级。以鼠标位置为缩放锚点。 */
      var dy=e.deltaY*(e.deltaMode===1?16:1);
      setScale(bigScale+(-dy/120)*0.35, e.clientX, e.clientY);
      return;
    }
    // 单纯滚轮：只上下滚动图片（平移），不缩放；未放大时图已适配视口，无可滚动空间
    if(!zoomed)return;
    e.preventDefault();
    var k=Math.max(0.0001,bigScale-1);
    // 每格滚轮约滚动 60px（deltaY=120 时），再折算到归一化坐标
    // v5.13.22：方向调反 —— 滚轮向下(deltaY>0)图片内容上移看下方，panY 应减小
    panNY=panNY-(e.deltaY/100)*60/k;
    clampPan(); applyTransform();
  },{passive:false});
  window.addEventListener('resize',function(){if(bigIdx>=0){baseFit();placeImage();}});
  document.addEventListener('keydown',function(e){
    if(bigIdx<0)return;
    /* v5.13.27：Tab 切换「图片属性」面板。输入框（评论）里放行 Tab 以正常切焦点。 */
    if(e.key==='Tab'){
      var tag=(e.target&&e.target.tagName)||'';
      if(tag==='INPUT'||tag==='TEXTAREA')return;
      e.preventDefault();toggleImgInfo();return;
    }
    if(e.key==='Escape')closeBig();
    if(e.key==='ArrowLeft')stepBig(-1);
    if(e.key==='ArrowRight')stepBig(1);
  });
  /* ===== 筛选面板绑定 v3.1 ===== */
  function panelActiveCount(){
    var n=0;
    ['onlyPic','hideNoTitle','filler','linkOnly','ad','softMark','charge','preview','minLikeOn','minCmtOn'].forEach(function(k){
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
        /* v5.13.2 安全：原来写的是 (window.__esc?esc(...):(...)) —— 而 window.__esc 从未定义过，
           恒走 else 分支，等于**完全没转义**。UP 名来自 B站 API，属于外部输入，必须转义。 */
        return '<span class="chip">'+esc(nameOf[mid]||mid)+
          '<i data-del="'+esc(mid)+'" title="取消拉黑">×</i></span>';
      }).join('');
    }
    var box2=$('#aonly');
    if(box2){
      var l2=cfg.authorOnly||[];
      if(!l2.length)box2.innerHTML='<span class="chip-empty">在卡片上点 ⊕ 加入</span>';
      else box2.innerHTML=l2.map(function(mid){
        /* v5.13.2 安全：原来完全没转义（实测可注入 <img onerror> 执行脚本）。 */
        return '<span class="chip">'+esc(nameOf[mid]||mid)+'<i data-del2="'+esc(mid)+'" title="移出只看">×</i></span>';
      }).join('');
    }
    var box3=$('#awhite');
    if(box3){
      var l3=cfg.authorWhite||[];
      if(!l3.length)box3.innerHTML='<span class="chip-empty">这些 UP 永远保留，不受任何过滤影响（右键卡片可加入）</span>';
      else box3.innerHTML=l3.map(function(mid){
        /* v5.13.2 安全：同上，补转义。 */
        return '<span class="chip chip-white">'+esc(nameOf[mid]||mid)+'<i data-del3="'+esc(mid)+'" title="移出免过滤">×</i></span>';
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
      sendHost({type:'biliAggOrderMode',mode:m});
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
  /* ===== v5.8.5 看图遮罩：把 cfg 里的百分比写成 CSS 变量 =====
     用 CSS 变量而不是直接改元素 style，好处是切换主题/重绘都不会被覆盖，
     而且拖动滑杆是纯样式更新，不触发任何重新渲染。 */
  function clampPct(v,dft){
    var n=parseInt(v,10);
    if(isNaN(n))n=(dft==null?50:dft);   // v5.13.0：兜底默认 20 → 50
    return Math.max(0,Math.min(100,n));
  }
  function applyScrim(){
    var a=clampPct(cfg.imgScrim,50), b=clampPct(cfg.vidScrim,50);
    var root=document.documentElement;
    root.style.setProperty('--viewer-scrim','rgba(0,0,0,'+(a/100)+')');
    root.style.setProperty('--video-scrim','rgba(0,0,0,'+(b/100)+')');
    var ia=$('#imgScrimVal'), va=$('#vidScrimVal');
    if(ia)ia.textContent=a+'%';
    if(va)va.textContent=b+'%';
  }
  /* ===== v5.8.6 视频音量/静音记忆 =====
     用户："在视频模式下更改了声音，退出去，再重进声音变回了原样"
     原因：dlcVideoPaint() 每次都 stage.innerHTML=... 重建 <video>，
     新元素一律是浏览器默认（volume=1, muted=false），所以改过的音量丢了。
     做法：① 播放器创建时套用 cfg 里的音量/静音
           ② 监听 volumechange（音量拖动/静音切换都触发它），写回 cfg 并落盘 */
  function clampVol(v,dft){
    var n=parseInt(v,10);
    if(isNaN(n))n=(dft==null?60:dft);   // v5.13.0：兜底默认 100 → 60
    return Math.max(0,Math.min(100,n));
  }
  function applyVideoPrefs(v){
    if(!v)return;
    var vol=clampVol(cfg.vidVolume,60);
    v.volume=vol/100;
    v.muted=!!cfg.vidMuted;
  }
  function bindVideoPrefs(v){
    if(!v||v.__prefsBound)return;
    v.__prefsBound=1;
    v.addEventListener('volumechange',function(){
      /* 用实际元素状态回写，不用事件参数 —— 拖动音量条会高频触发，这里只更新内存，
         落盘交给下面的防抖，避免一次拖动写上百次 localStorage */
      cfg.vidVolume=clampVol(Math.round(v.volume*100),100);
      cfg.vidMuted=!!v.muted;
      scheduleSaveCfg();
    });
  }
  var _saveCfgT=0;
  function scheduleSaveCfg(){
    clearTimeout(_saveCfgT);
    _saveCfgT=setTimeout(function(){ try{saveCfg();}catch(e){} },400);
  }

  function bindScrimSliders(){
    var si=$('#cfgImgScrim'), sv=$('#cfgVidScrim');
    if(si){
      si.oninput=function(){
        cfg.imgScrim=clampPct(si.value,50);
        applyScrim();
      };
      si.onchange=function(){ cfg.imgScrim=clampPct(si.value,50); applyScrim(); saveCfg(); };
    }
    if(sv){
      sv.oninput=function(){
        cfg.vidScrim=clampPct(sv.value,50);
        applyScrim();
      };
      sv.onchange=function(){ cfg.vidScrim=clampPct(sv.value,50); applyScrim(); saveCfg(); };
    }
    /* v5.8.6：视频音量 / 静音 —— 设置里改要立刻同步到正在播的 <video> */
    var vv=$('#cfgVidVolume'), vm=$('#cfgVidMuted');
    if(vv){
      vv.oninput=function(){
        cfg.vidVolume=clampVol(vv.value,60);
        var lab=$('#vidVolumeVal');if(lab)lab.textContent=cfg.vidVolume+'%';
        var el=$('#dlvvideo'); if(el){ el.volume=cfg.vidVolume/100; if(cfg.vidVolume>0)el.muted=false; }
      };
      vv.onchange=function(){
        cfg.vidVolume=clampVol(vv.value,60);
        var el=$('#dlvvideo'); if(el){ el.volume=cfg.vidVolume/100; if(cfg.vidVolume>0)el.muted=false; }
        saveCfg();
      };
    }
    if(vm){
      vm.onchange=function(){
        cfg.vidMuted=!!vm.checked;
        var el=$('#dlvvideo'); if(el)el.muted=cfg.vidMuted;
        saveCfg();
      };
    }
  }
  function syncVolumeControls(){
    var vv=$('#cfgVidVolume'), vm=$('#cfgVidMuted'), lab=$('#vidVolumeVal');
    var vol=clampVol(cfg.vidVolume,60);
    if(vv&&document.activeElement!==vv)vv.value=vol;
    if(vm&&document.activeElement!==vm)vm.checked=!!cfg.vidMuted;
    if(lab)lab.textContent=vol+'%';
  }
  function syncScrimSliders(){
    var si=$('#cfgImgScrim'), sv=$('#cfgVidScrim');
    if(si&&document.activeElement!==si)si.value=clampPct(cfg.imgScrim,50);
    if(sv&&document.activeElement!==sv)sv.value=clampPct(cfg.vidScrim,50);
    applyScrim();
  }

  function syncPanel(){
    Array.prototype.forEach.call(document.querySelectorAll('#filters input[data-f], #panel input[data-f]'),function(el){
      el.checked=!!cfg[el.getAttribute('data-f')];
    });
    var kw=$('#kw');if(kw&&kw.value!==(cfg.keywords||''))kw.value=cfg.keywords||'';
    var ml=$('#minlike');if(ml&&String(ml.value)!==String(cfg.minLike||''))ml.value=cfg.minLike||'';
    var mc=$('#mincmt');if(mc&&String(mc.value)!==String(cfg.minCmt||''))mc.value=cfg.minCmt||'';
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
    syncScrimSliders();   // v5.8.5：面板每次同步都刷新遮罩滑杆与 CSS 变量
    syncVolumeControls(); // v5.8.6：音量/静音控件也跟着配置走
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
    bindScrimSliders();   // v5.8.5：绑定「图片/视频遮罩」两个滑杆（v5.8.6 里一并绑了音量/静音）
    /* v5.4.0 配置备份按钮 */
    var be=$('#bakExport');if(be)be.onclick=doBackupExport;
    var bi=$('#bakImport');if(bi)bi.onclick=doBackupImport;
    var br=$('#bakReset');if(br)br.onclick=doBackupReset;
    Array.prototype.forEach.call(document.querySelectorAll('#panel input[data-f]'),function(el){
      el.onchange=function(){
        var key=el.getAttribute('data-f');
        var wasFull=needFullEnrich();
        cfg[key]=el.checked;
        saveCfg();render();syncPanel();
        /* v5.9.4：刚打开「隐藏无标题 / 按评论筛」时，已抓到的帖里还有大量未补全的，
           此时只重渲染没用（title 仍是空）。通知外层把未补全的补一遍，补完会重推数据。 */
        var nowFull=needFullEnrich();
        if(!wasFull&&nowFull&&SCOPED&&window.opener){
          setStatusHtml('<span class="spin"></span> 正在补全详情（该规则需要完整数据）…');
          sendHost({type:'biliAggSuEnrichAll',mid:String(SCOPED)});
        }
      };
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
        var wasCompact = normStyle(cfg.cardStyle)==='compact';
        cfg.cardStyle=v;
        saveCfg();applyCardStyle();
        /* ===== v5.13.4 修「切到紧凑后卡片全压成细条」=====
           实测复现：常规模式 display:grid、无 .ccol；切到 compact 后 display:flex，
           但 .ccol 列容器只有 render() 才会建 —— 于是 8 张卡成了 flex 的直接子项，
           flex:1 1 0 让它们平分宽度，每张只剩 10px，全变成细竖条。
           两种布局的 DOM 骨架不同（grid 靠浏览器排 / flex 靠 .ccol 容器），
           所以切换时必须重建骨架 ⇒ 这里必须调用 render()。
           只在「常规↔紧凑」真的换了骨架时重渲染；同骨架内的其它样式改动不受影响。 */
        if(wasCompact !== (v==='compact')){
          render();
        }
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
    var mc=$('#mincmt');
    if(mc)mc.oninput=function(){cfg.minCmt=parseInt(mc.value,10)||0;saveCfg();render();};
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
          try{navigator.clipboard.writeText(p.url||'');setStatus('已复制链接');}catch(err){lgErr('clip', '复制链接失败', { url: p.url || '' });}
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
  applyScrim();     // v5.8.5：首帧就把遮罩设成用户配置值（默认 20%），别等面板打开才生效
  applyCardStyle(); // 首帧就定好样式，避免先按常规渲染再跳成紧凑
  applyOrderMode(); // 把排序模式同步给主页（排序在外层做）
  syncLoadCfg();    // 把 batchPages / autoRefreshMin 同步给外层
  scheduleAutoRefresh();
  bindPanel();      // 必须先绑，再渲染：面板控件状态要能反映到 cfg
  syncPanel();
  bindHeader();     // 浮动按钮与头部收起（HDR 已在顶部声明）

  /* ===== v5.5.0 收藏集视图：图片/视频展示与下载 ===== */
  var DLC_ITEMS=[], DLC_ACTIVE=false;
  /* v5.7.0：本UP的收藏集清单（外层翻列表时抓到的，可能多个）+ 当前选中的那个 */
  var DLC_LIST=[], DLC_CUR='';
  /* v5.9.0：最近一次收藏集失败的诊断信息（外层回传），供 renderDlc 空态使用 */
  var DLC_LAST_DIAG=null;
  /* v5.10.6：用户是否「主动」点了 UP收藏集/收藏集按钮。
     用来区分「他自己要看」和「后台进度消息顺手切视图」，
     后者会让正常滚动图文的人被反复拽进收藏集页。 */
  var DLC_USER_OPEN=false;
  /* v5.9.6 用户要求：
     ① 不要因为「当前正在看」就把该 chip 挪到第一排 —— 顺序必须固定为发现顺序；
     ② 选中只做视觉高亮（底色/描边变粉），位置不动；
     ③ 加载失败的收藏集在名字末尾点一个红点，提示"这个有问题"。
     错误状态存 DLC_BAD（actId -> 原因），换页/刷新不清，只有成功加载才清掉，
     这样用户切走再切回来仍能看到哪个是坏的。 */
  var DLC_BAD={};
  /* ===== v5.11.5 清单合并（唯一入口，两处消息共用）=====
     v5.11.4 只给 biliAggDlcList 加了合并，biliAggDlcDiscoverResult 仍在直接覆盖，
     于是「切换条上已回填的真名」会被后到的回执冲掉。现在统一走这里：
       · 空推送 → 忽略，保留现有（修「之前有现在没了」）
       · 非空 → 按 actId 合并，保留 name/isOwn/ownerMid/红点状态 */
  function mergeDlcList(incoming){
    var arr = Array.isArray(incoming) ? incoming : [];
    if (!arr.length) return false;
    var merged = [], byAct = {};
    (DLC_LIST || []).forEach(function (x) {
      if (!x || !x.actId) return;
      byAct[String(x.actId)] = x;
      merged.push(x);
    });
    arr.forEach(function (x) {
      if (!x || !x.actId) return;
      var old = byAct[String(x.actId)];
      if (old) {
        if (x.name && String(x.name).trim()) old.name = x.name;
        if (x.ownerMid) old.ownerMid = x.ownerMid;
        /* v5.13.13：原来只并 name/ownerMid/isOwn/lotteryId，ownerName 与创作者字段
           在后一次推送里被丢掉 → chip 的「来自 xxx」和创作者块时隐时现 */
        if (x.ownerName && String(x.ownerName).trim()) old.ownerName = String(x.ownerName).trim();
        if (x.creatorName && String(x.creatorName).trim()) old.creatorName = String(x.creatorName).trim();
        if (x.creatorMid && String(x.creatorMid).trim()) old.creatorMid = String(x.creatorMid).trim();
        if (x.isOwn !== undefined) old.isOwn = x.isOwn;
        if (x.lotteryId) old.lotteryId = x.lotteryId;
      } else {
        byAct[String(x.actId)] = x;
        merged.push(x);
      }
    });
    DLC_LIST = merged;
    renderDlcChips();
    return true;
  }
  /* ===== v5.12.4 收藏集可分享链接（修「复制出来是空的」）=====
     此前 dlcWebUrl() 在 lottery_id 缺失/为 0 时直接 return ''，
     于是 chip 的 data-url 为空 → 右键菜单被守卫拦掉 → 用户看到的是"点了没反应、复制不出来"。
     而真实场景里 lottery_id 确实经常缺失（清单里有些条目只有 act_id）。
     现在改成分级回退，**任何情况都能给出一个能打开的链接**：
       ① act_id + lottery_id 都有 → h5 digital-card home（最准，能直接看卡片）
       ② 只有 act_id → 带上 act_id 的同一路径（B站会按 act 打开对应活动，或给出提示页）
       ③ 连 act_id 都没有 → 空（理论上不该发生，日志会记一笔）
     另外：只有 act_id 时，链接仍然可用 —— 实测该路径返回 200。 */
  function dlcWebUrl(actId, lotteryId){
    var a=String(actId||'').trim(), l=String(lotteryId||'').trim();
    /* ⚠️ 不要在这里用 /^\d+$/ —— STANDALONE_HTML 是模板字符串，\d 会被吃成 d，
       变成 /^d+$/（只匹配纯 d 字符），于是永远判假 → 链接永远是空串。
       这正是「右键复制收藏集链接，复制出来是空的」的根本原因。
       改用纯数字判断，避开反斜杠转义。 */
    var isNum=function(s){
      if(!s)return false;
      for(var i=0;i<s.length;i++){
        var c=s.charCodeAt(i);
        if(c<48||c>57)return false;     // 非 0-9
      }
      return s.length>0;
    };
    var aOk = isNum(a) && (+a>0);
    var lOk = isNum(l) && (+l>0);
    if(!aOk) return '';
    var base='https://www.bilibili.com/h5/mall/digital-card/home?-Abrowser=live'+
      '&act_id='+encodeURIComponent(a);
    if(lOk){
      return base+'&hybrid_set_header=2&lottery_id='+encodeURIComponent(l)+'&f_source=social';
    }
    /* 没有 lottery_id：仍然给出带 act_id 的链接（可打开、可再粘回本页） */
    return base+'&hybrid_set_header=2&f_source=social';
  }
  /* v5.12.3：用户是否通过「粘贴链接」手动添加过收藏集。
     用来让"只有一个收藏集"时也显示标签栏（否则添加成功看不到任何变化）。 */
  var DLC_USER_ADDED=false;

  /* ===== v5.13.13 收藏集头部：作品名右边显示创作者昵称（可点跳 UP 主页）=====
     数据来源优先级（v5.13.12 曾以为要拆 act_title，那是错的，已换成接口直给）：
       ① 回执带上来的 upName / upMid —— 外层取 module/list 的 creator.relate_users[0]
       ② DLC_LIST 该条目的 creatorName / creatorMid（上一次成功取到后写盘的）
       ③ ownerName（动态卡片 DOM 抓的文案，可能是发动态的人，仅作最后兜底）
     跳主页只认 creatorMid（创作者本人 uid）；没有 mid 才退到按昵称搜 UP。
     用户要求：只要文字昵称，不要头像。拿不到就整块隐藏，不占位、不显示"未知"。 */
  function renderDlcCreator(actId, upName, upMid){
    var box=$('#dlccreator'), nm=$('#dlcuname');
    if(!box||!nm) return;
    var item=null;
    try{
      for(var i=0;i<DLC_LIST.length;i++){
        if(String(DLC_LIST[i].actId)===String(actId)){ item=DLC_LIST[i]; break; }
      }
    }catch(e){}
    var typed=String(upName||'').trim();
    /* ===== v5.13.14：只认权威昵称，不再兜底 ownerName =====
       creatorName 来自 module/list 的 creator.relate_users[0].nickname（准）。
       ownerName 是「在谁的动态里发现这条链接」（来源/转发者），
       拿它兜底会把来源显示成创作者 —— 正是这次用户截图里的误判。
       所以取不到权威昵称就整块隐藏（不猜、不显示「未知」）。 */
    var stored='';
    if(item){
      stored=String(item.creatorName||'').trim();
    }
    var name=typed || stored;
    /* v5.13.13：跳主页要用的是**创作者自己的 uid**（creatorMid，来自 relate_users[0].uid）。
       ownerMid 是「这个收藏集登记在哪个UP名下」——别人的收藏集时它是来源UP，不是创作者，
       拿它跳主页会跳错人。所以只认 creatorMid，且必须是纯数字。
       ⚠️ 这里是内层模板字符串，不能用 /^\d+$/（反斜杠会被吞成 d），改成逐字符判数字。 */
    var mid=(item&&String(item.creatorMid||'').trim())?String(item.creatorMid).trim():'';
    if(!mid){
      var tm=String(upMid||'').trim();
      if(tm.length && tm.length<=20){
        var allDig=true;
        for(var ti=0;ti<tm.length;ti++){ var tc=tm.charCodeAt(ti); if(tc<48||tc>57){ allDig=false; break; } }
        if(allDig) mid=tm;
      }
    }
    if(!name){ box.hidden=true; nm.textContent=''; box.onclick=null; return; }
    box.hidden=false;
    nm.textContent = name;
    box.title = '打开创作者主页：' + name;
    box.onclick = function(e){
      e.preventDefault(); e.stopPropagation();
      /* 知道 mid 就直接跳；不知道就用名字去搜索页（比不响应好） */
      if(mid){ goAuthor(mid); return; }
      goUrl('https://search.bilibili.com/upuser?keyword=' + encodeURIComponent(name));
    };
  }

  function renderDlcChips(){
    var box=$('#dlclist');if(!box)return;
    /* v5.12.3：原来是「<=1 就整个隐藏」。但用户通过粘贴链接主动添加收藏集时，
       即使只有 1 个也应该让他看见结果 —— 否则添加成功却毫无反馈，像是没生效。
       所以：只要用户手动添加过（DLC_USER_ADDED），1 个也显示。 */
    if(!DLC_LIST||!DLC_LIST.length||(DLC_LIST.length<=1&&!DLC_USER_ADDED)){box.hidden=true;box.innerHTML='';return;}
    box.hidden=false;
    /* 保持 DLC_LIST 的原始顺序，不排序、不置顶 */
    box.innerHTML=DLC_LIST.map(function(d){
      var isCur=String(d.actId)===String(DLC_CUR);
      var isBad=!!DLC_BAD[String(d.actId)];
      /* ===== v5.11.2 用户要求：别人的收藏集也列出，但要标注 ===== */
      var realName = (d.name && String(d.name).trim()) ? String(d.name).trim() : '';
      /* ===== v5.13.14 归属判定：有权威就说权威，没权威就不硬说 =====
         旧写法 isOwn ? '属于当前UP' 里的 isOwn 真实含义只是
         「这条链接在当前UP发的动态里被发现」（缓存 mid 由卡片 DOM 反查），
         而转发/合集动态里发现的往往是**别人**的收藏集 ——
         实测：当前UP=沐霂是MUMU呀，正在看的「恋爱猫词」创作者其实是花园Serena，
         chip 却宣称「属于当前UP」。
         现在以 module/list 的 creator.relate_users[0].uid（creatorMid）为权威：
           · 等于当前 mid  -> 创作者就是当前UP
           · 不等于当前 mid -> 明确标出真正的创作者
           · 拿不到 creatorMid -> 只说「在当前UP动态里发现」，绝不宣称归属
           · 主聚合页（无 #only=）-> 没有「当前UP」概念，措辞改用「关注的UP」 */
      var curMid = String(SCOPED || '');
      var cm = onlyDigits(String(d.creatorMid || ''));
      var cn = String(d.creatorName || '').trim();
      var isOwn = d.isOwn !== false;
      /* yes/no 需要「当前UP」作参照；主聚合页（无 #only=）没有参照，
         但权威创作者本身照样能报出来 —— 记为 'known'，比说「归属未知」有用。 */
      var ownState = cm ? (curMid ? (cm === curMid ? 'yes' : 'no') : 'known') : 'unknown';
      var srcLabel = (d.ownerName && String(d.ownerName).trim()) ? String(d.ownerName).trim()
                    : (d.ownerMid ? ('UP ' + d.ownerMid) : '');
      var ownerLabel = (ownState === 'no' || ownState === 'known')
                     ? ('创作者 ' + (cn || ('UP ' + cm)))
                     : (ownState === 'unknown' && !isOwn && srcLabel ? ('来自 ' + srcLabel) : '');
      var label = realName ? (realName + ' · ' + d.actId) : ('收藏集 ' + d.actId);
      /* v5.13.14：ownState==='yes' 时不加任何后缀（避免「属于当前UP」这种误判文案）；
         有 ownerLabel 才加括号说明 */
      if (ownerLabel) label = label + '（' + ownerLabel + '）';
      var nm = esc(label);
      /* ===== v5.12.5 chip 的复制链接：优先用**原始跳转地址** =====
         d.url 是收藏集被首次发现时 B站动态里那个真实 href/jump_url，
         形态可能是 blackboard/activity-XXXX.html?type=dlc&id=...&lottery_id=...，
         也就是"最开始获得收藏集的那个链接"。它才是官方分发的地址，尽量原样给用户。
         只有拿不到原始地址时，才按 act_id/lottery_id 自己拼一条 h5 链接。 */
      var webUrl = (d.url && String(d.url).trim()) ? String(d.url).trim() : dlcWebUrl(d.actId, d.lotteryId);
      /* ===== v5.13.14 tooltip 按权威事实措辞，不再宣称猜出来的归属 ===== */
      var ownTip;
      if (ownState === 'yes')      ownTip = ' · 创作者就是当前UP';
      else if (ownState === 'no')  ownTip = ' · 创作者是 ' + (cn || ('UP ' + cm)) + '（不是当前UP）';
      else if (ownState === 'known') ownTip = ' · 创作者是 ' + (cn || ('UP ' + cm));
      else if (curMid)             ownTip = ' · 在当前UP（' + (SCOPED_NAME || ('UP ' + curMid)) + '）的动态里发现' +
                                          (srcLabel && srcLabel !== (SCOPED_NAME || '') ? ('，来源 ' + srcLabel) : '') +
                                          '（创作者归属未知）';
      else                         ownTip = ' · 在你关注的UP的动态里发现（创作者归属未知）';
      var tip = '收藏集 ' + d.actId + (realName ? ('（' + realName + '）') : '') + ownTip +
                ' · 点击切换 · 右键可复制链接' +
                (isBad ? ('（加载失败：' + DLC_BAD[String(d.actId)] + '）') : '');
      /* v5.13.14：dashed 弱化的语义 = 「明确不是当前UP的」或「来源是别的UP」；
         归属未知但来源就是当前UP的，不再误标成别人的收藏集 */
      /* 'known' 只是本页没得比，不能据此判定是别人的 → 不弱化 */
      var isOther = (ownState === 'no') || (ownState === 'unknown' && !isOwn);
      return '<button class="chip'+(isCur?' on':'')+(isBad?' bad':'')+(isOther?' other':'')+'"'+
        ' data-act="'+esc(d.actId)+'" data-lot="'+esc(d.lotteryId)+'"'+
        ' data-url="'+esc(webUrl)+'"'+
        ' title="'+esc(tip)+'">'+
        nm+(isBad?'<i class="chipdot" aria-label="加载失败"></i>':'')+
        '</button>';
    }).join('');
  }
  /* 标记/清除某个收藏集的错误状态。reason 为空表示恢复正常。 */
  function markDlcBad(actId,reason){
    var k=String(actId||'');if(!k)return;
    if(reason)DLC_BAD[k]=String(reason);
    else delete DLC_BAD[k];
    renderDlcChips();
  }
  /* ===== v5.10.9 批量预取收藏集名字 =====
     同一UP常有多个收藏集，但名字只有在「打开过那个收藏集」之后才知道，
     所以切换条上其余几个只能显示 actId。这里在进入收藏集视图时
     依次把没名字的拉一遍（串行、间隔 300ms 防风控），拉到就回填 chip。
     失败不影响使用（chip 仍显示「收藏集 <actId>」）。 */
  var DLC_NAME_FETCHING = false;
  function prefetchDlcNames() {
    if (DLC_NAME_FETCHING) return;
    var todo = (DLC_LIST || []).filter(function (d) {
      return d && d.actId && d.lotteryId && !(d.name && String(d.name).trim());
    });
    if (!todo.length) return;
    DLC_NAME_FETCHING = true;
    var i = 0;
    function step() {
      if (i >= todo.length) { DLC_NAME_FETCHING = false; return; }
      var it = todo[i++];
      try {
        sendHost({
          type: 'biliAggDlcNameFetch',
          actId: String(it.actId),
          lotteryId: String(it.lotteryId),
        });
      } catch (e) {}
      setTimeout(step, 300);
    }
    step();
  }

  /* ===== v5.12.3 收藏集标签右键菜单 ===== */
  var DLCHIP_MENU=null;
  var DLCHIP_MENU_BOUND=false;   // v5.12.9：全局监听器只注册一次
  function dlcCloseChipMenu(){
    if(DLCHIP_MENU&&DLCHIP_MENU.parentNode)DLCHIP_MENU.parentNode.removeChild(DLCHIP_MENU);
    DLCHIP_MENU=null;
  }
  function dlcChipMenu(x,y,url,actId,lotteryId){
    dlcCloseChipMenu();
    var m=document.createElement('div');
    m.className='dlchipmenu';
    m.innerHTML=
      '<div class="it" data-a="copyurl">复制收藏集链接</div>'+
      '<div class="it" data-a="copyid">复制 act_id / lottery_id</div>'+
      '<div class="it" data-a="open">在浏览器打开</div>';
    /* 先挂到 body 再量尺寸，才能避免贴边溢出 */
    document.body.appendChild(m);
    var W=m.offsetWidth||170, H=m.offsetHeight||100;
    var vw=window.innerWidth, vh=window.innerHeight;
    var left=Math.min(x, vw-W-8), top=Math.min(y, vh-H-8);
    m.style.left=Math.max(8,left)+'px';
    m.style.top=Math.max(8,top)+'px';
    DLCHIP_MENU=m;
    m.addEventListener('click',function(ev){
      ev.stopPropagation();
      var it=ev.target.closest?ev.target.closest('.it'):null;
      if(!it)return;
      var act=it.getAttribute('data-a');
      dlcCloseChipMenu();
      if(act==='copyurl'){
        copyText(url,'收藏集链接已复制');
      }else if(act==='copyid'){
        copyText('act_id='+actId+'&lottery_id='+lotteryId,'参数已复制（act_id / lottery_id）');
      }else if(act==='open'){
        var a2=document.createElement('a');
        a2.href=url;a2.target='_blank';a2.rel='noopener noreferrer';
        a2.style.display='none';document.body.appendChild(a2);
        a2.click();
        setTimeout(function(){a2.remove();},800);
      }
    });
    /* ===== v5.12.7 【真实根因】点不到菜单项 =====
       用户反馈「点了复制没反应、也没有气泡、像是穿透了」——确实是事件被提前吃掉：
       真实鼠标的时序是 mousedown → mouseup → click。
       旧代码在 document 上用**捕获阶段**监听 mousedown 关闭菜单，
       于是点在菜单项上时，mousedown 先到 document（捕获最先执行）→ 菜单被 remove，
       等到 click 时目标已经不在 DOM 里 → click 处理器永不执行 → 复制函数根本没跑。
       （我之前用 CDP 的 el.click() 直接派发 click，绕过了 mousedown，所以测试"通过"，
        这是测试方法的盲区。）

       修法：关闭逻辑改成「只关菜单以外的区域」。
       在 mousedown 里先判断事件目标是否在菜单内，在内就放行。 */
    /* ===== v5.12.9 修泄漏：监听器只注册一次 =====
       旧代码在**每次开菜单**时都 addEventListener 一次，且从不解绑。
       右键 50 次就累积 50 个 mousedown 监听器 —— 不仅泄漏，
       每次点击都要跑 50 遍关闭判断，越用越卡。
       现在改为常驻注册一次（DLCHIP_MENU_BOUND 标记），监听器内部自判菜单是否存在。 */
    if(!DLCHIP_MENU_BOUND){
      DLCHIP_MENU_BOUND=true;
      document.addEventListener('mousedown',function(ev){
        var m2=DLCHIP_MENU;
        if(!m2)return;
        var t=ev.target;
        if(t&&(t===m2||(m2.contains&&m2.contains(t)))) return;   // 点在菜单内 → 不关
        dlcCloseChipMenu();
      },true);
      document.addEventListener('keydown',dlcMenuKey,true);
      window.addEventListener('scroll',function(){ if(DLCHIP_MENU)dlcCloseChipMenu(); },true);
    }
  }
  function dlcMenuKey(e){
    if(e.key==='Escape')dlcCloseChipMenu();
  }
  /* ===== v5.12.3 统一复制：三级回退 =====
     本页是 blob: 文档，剪贴板权限比普通页面严得多。实测：
       · navigator.clipboard.writeText —— 有用户手势时可用（右键菜单点击算手势）；
       · document.execCommand('copy') —— 在 blob 页里实测直接返回 false；
       · 两者都失败时 —— 把文本放进一个可见的只读输入框并**自动全选**，
         用户按 Ctrl+C 即可。这比"复制失败，请手动选中"（其实没东西可选）有用得多。 */
  /* ===== v5.12.6 复制：改成**先同步 execCommand**，再异步 clipboard =====
     用户反馈「点了复制，剪贴板里没有东西」。原因是顺序反了：
       · 旧代码先调 navigator.clipboard.writeText()，它是 Promise；
       · 在 blob: 文档里该 API 常被拒（NotAllowedError），失败后回调里再执行
         execCommand('copy') —— 此时**用户手势已经过期**，浏览器同样拒绝；
       · 于是两条路都失败，只剩"弹框让用户自己按 Ctrl+C"，而那个框在小屏上容易被忽略。
     现在改成：
       ① 同步立即执行 execCommand('copy')（此时手势仍然有效，成功率最高）；
       ② 失败再试 clipboard.writeText；
       ③ 都失败才弹框（并明确提示）。
     另外：**无论成功失败都弹气泡**，让用户立刻知道到底复制上了没有。 */
  function copyText(text,okMsg){
    var t=String(text==null?'':text);
    if(!t){ toast('没有可复制的内容', false); return false; }

    /* ① 同步 execCommand —— 保留用户手势 */
    if(syncCopy(t)){
      toast(okMsg||'已复制到剪贴板', true);
      setStatus(okMsg||'已复制');
      return true;
    }
    /* ② 异步 clipboard API */
    try{
      if(navigator.clipboard&&navigator.clipboard.writeText){
        navigator.clipboard.writeText(t).then(function(){
          toast(okMsg||'已复制到剪贴板', true);
          setStatus(okMsg||'已复制');
        },function(){
          toast('浏览器拒绝写入剪贴板，请用下方框手动复制', false);
          showManualCopy(t);
        });
        return true;
      }
    }catch(e){}
    /* ③ 兜底 */
    toast('复制受限，请用下方框手动复制', false);
    showManualCopy(t);
    return false;
  }
  /* 同步复制：必须在一个用户手势的同步调用栈里执行才有效 */
  function syncCopy(t){
    try{
      var ta=document.createElement('textarea');
      ta.value=t;
      ta.setAttribute('readonly','');
      /* 不能用 display:none / visibility:hidden —— 那样 select() 选不中，copy 必失败。
         放到视口外但保持可渲染。 */
      ta.style.cssText='position:fixed;top:0;left:-9999px;width:1px;height:1px;opacity:0;';
      document.body.appendChild(ta);
      var ok=false;
      try{
        ta.focus();
        ta.select();
        ta.setSelectionRange(0,t.length);
        ok=document.execCommand('copy');
      }catch(e){ ok=false; }
      ta.remove();
      return !!ok;
    }catch(e){ return false; }
  }
  /* ===== 气泡提示：复制成功/失败都给明确反馈（用户要求）===== */
  var TOAST_T=0;
  function toast(msg, ok){
    try{
      var old=document.getElementById('aggToast');
      if(old&&old.parentNode)old.parentNode.removeChild(old);
      clearTimeout(TOAST_T);
      var d=document.createElement('div');
      d.id='aggToast';
      d.className='aggtst'+(ok?' ok':' bad');
      d.textContent=(ok?'✓ ':'! ')+String(msg||'');
      document.body.appendChild(d);
      TOAST_T=setTimeout(function(){
        if(d&&d.parentNode){ d.classList.add('out'); setTimeout(function(){ if(d.parentNode)d.remove(); },260); }
      }, 1800);
    }catch(e){}
  }
  /* 兜底：弹出一个小框把文本摊开并自动全选，用户 Ctrl+C 即可 */
  var MANUAL_BOX=null;
  function showManualCopy(text){
    try{
      if(MANUAL_BOX&&MANUAL_BOX.parentNode)MANUAL_BOX.parentNode.removeChild(MANUAL_BOX);
      var b=document.createElement('div');
      b.className='dlcopybox';
      b.innerHTML='<div class="t">复制受限，请按 <b>Ctrl+C</b>（已全选）</div>'+
                  '<textarea readonly></textarea>'+
                  '<div class="ft"><button class="mini" data-a="close">关闭</button></div>';
      document.body.appendChild(b);
      var ta=b.querySelector('textarea');
      ta.value=text;
      MANUAL_BOX=b;
      b.addEventListener('click',function(ev){
        var cl=ev.target.closest?ev.target.closest('[data-a=close]'):null;
        if(cl){ b.remove(); MANUAL_BOX=null; }
      });
      setTimeout(function(){
        ta.focus();ta.select();
        try{ ta.setSelectionRange(0,ta.value.length); }catch(e){}
      },30);
      setStatus('复制受限，已全选文本，请按 Ctrl+C');
      toast('已全选，请按 Ctrl+C 复制', false);
    }catch(e){
      setStatus('复制失败，详情见控制台');
      lgErr('clip','复制失败',{err:String(e&&e.message||e),len:String(text||'').length});
    }
  }
  function dlcSelect(actId,lotteryId,label){
    if(!actId||!lotteryId)return;
    DLC_CUR=String(actId);
    renderDlcChips();
    renderDlcCreator(actId);   // v5.13.11：作品名右边显示创作者
    fetchDlc(String(actId),String(lotteryId),label);
  }
  function dlcsay(t){var e=$('#dlcname');if(e)e.textContent=t;}
  /* v5.13.11：把格子里原本的「返回图文」「暂停」按钮重新摆位后，需要控制「返回图文」的显隐。
     返回图文按钮已挪到状态行（紧跟暂停键），**只在收藏集视图里出现**（不在收藏集时没必要占位）。 */
  function syncDlcBackBtn(){
    var b=$('#dlcback');
    if(!b)return;
    b.hidden=!DLC_ACTIVE;
  }
  function actDlcView(on){
    DLC_ACTIVE=!!on;
    var dv=$('#dlcview'),grid=$('#grid'),tail=$('#tail'),bar=$('.bar');
    if(dv)dv.classList.toggle('on',!!on);
    if(grid)grid.style.display=on?'none':'';
    if(tail)tail.style.display=on?'none':'';
    /* 隐藏原工具栏的多余部分：保留顶部 title，隐藏筛选栏 */
    if(bar)bar.style.display=on?'none':'';
    syncDlcBackBtn();
  }
  /* ===== v5.12.3 恢复「粘贴收藏集链接」输入行 =====
     v5.6.0 曾把它改成"载入成功后收起、只在找不到/失败时才展开"，
     结果用户正常进入收藏集时那一行整个消失 —— 反馈「之前的粘贴链接功能没了」。
     现在改为**常驻显示**：无论载入成功与否，粘贴框与「打开收藏集」按钮都在，
     随时可以贴一条新链接把收藏集加进来（等价于"收藏集搜索/添加"入口）。
     参数 on 保留兼容（true=显示），但不再允许把它藏掉。 */
  function dlcTogglePaste(on){
    var box=$('#dlcurl'),go=$('#dlcgo'),hint=$('#dlchint');
    if(box)box.style.display='';
    if(go)go.style.display='';
    if(hint)hint.style.display='';
  }
  function fetchDlc(actId,lotteryId,label){
    if(!window.opener){lgErr('dlc','没有 opener，无法经B站页面拉取收藏集',{actId:actId,lotteryId:lotteryId});return;}
    DLC_CUR=String(actId||'');
    renderDlcChips();
    renderDlcCreator(actId);   // v5.13.11：作品名右边显示创作者
    dlcsay(label?('收藏集 · '+label):'收藏集 · 载入中…');
    dlcTogglePaste(false);   // 已确定要载入，先把粘贴行收起来（找不到时才需要它）
    var g=$('#dlcgrid');if(g)g.innerHTML='<div style="padding:20px;color:var(--mut)">正在拉取收藏集卡片…</div>';
    if(!sendHost({type:'biliAggDlcFetch',actId:actId,lotteryId:lotteryId}))
      lgErr('dlc','收藏集请求发不出去（没有可用宿主）',{actId:actId,lotteryId:lotteryId});
  }
  /* v5.6.0：收藏集卡面统一走缩略图。
     实测原图是 3MB 一张 PNG（13 张 = 40MB），旧版还把 13 个带 preload="metadata" 的
     <video> 一次性塞进 DOM（每张再拉一次 22MB 视频的头），慢网下就是"迟迟看不到内容"。
     现在：①图床加 @360w_1c 后缀（3MB → ~1MB）；②video 只在用户点「播放」时才创建。 */
  /* B站图床的缩略后缀 @<宽>w_<高>h_1c 是「等比缩到能装进这个框」，只给宽会导致高度不变
     → 图片被压成细条（实测 @360w_1c 出来 360x1863）。必须按卡片原始宽高比给成对的宽高。 */
  function dlcThumb(u,w,h){
    if(!u)return '';
    var s=String(u);
    if(s.indexOf('@')>=0)return s;           // 已带缩略后缀
    if(s.indexOf('hdslb.com/')<0)return s;   // 只有 hdslb 图床认这个后缀
    var tw=w||360;
    if(!h||!w)return s;                      // 没有原始宽高就不冒险加后缀
    var th=Math.max(1,Math.round(tw*h/w));
    return s+'@'+tw+'w_'+th+'h_1c';
  }
  /* ===== v5.9.0 收藏集诊断面板 =====
     用户："该收藏集没有卡片能不能展示更多的信息啊？我想知道它是这个链接是错误的还是怎么样的"
     把 diag 里各阶段的状态翻译成「结论 + 证据」，结论在前、原始数据可折叠。 */
  function dlcStageVerdict(diag){
    var s = diag && diag.stage;
    var map = {
      'param':     {level:'err',  title:'链接参数不对',
                    why:'act_id 与 lottery_id 必须是纯数字。常见于粘贴了带空格/引号/转义的链接，或复制到的是活动页而不是收藏集页。'},
      'request':   {level:'err',  title:'请求没发出去 / 被拦',
                    why:'网络异常、被风控打断、或浏览器扩展拦截。可稍等片刻重试。'},
      'api':       {level:'err',  title:'收藏集接口返回失败',
                    why:'B站接口明确拒绝了这次查询。常见原因：收藏集已下架、act_id 对但 lottery_id 不匹配、活动已结束、或需要登录态。'},
      'no-data':   {level:'warn', title:'接口通了，但没有 data',
                    why:'请求被接受却没返回数据体，通常是参数组合无效（act_id 真、lottery_id 假）或活动未开始。'},
      'empty-list':{level:'warn', title:'收藏集存在，但里面没有卡片',
                    why:'接口成功、收藏集名也拿到了，只是 item_list 为空。这种多半是「卡片还没上架」或「已全部下架」，不是链接错误。'},
      'ok':        {level:'ok',   title:'正常'},
    };
    return map[s] || {level:'err', title:'未知阶段', why:'没有拿到诊断信息，可能是脚本版本不一致。'};
  }
  function renderDlcDiag(name, diag){
    var g = $('#dlcgrid'); if(!g) return;
    var v = dlcStageVerdict(diag);
    var color = v.level==='err' ? 'var(--danger,#ff7b8a)' : (v.level==='warn' ? 'var(--warn,#ffb454)' : 'var(--ok,#7ec98a)');
    var rows = [];
    function row(k, val, mono){
      if(val===undefined || val===null || val==='') return;
      rows.push('<div class="dlcdiagrow"><span class="k">'+esc(k)+'</span>'+
        '<span class="v'+(mono?' mono':'')+'">'+esc(String(val))+'</span></div>');
    }
    /* ===== v5.10.5 用户要求：把收藏集网页链接原样显示出来 =====
       「链接错误既然不是链接错误，为什么不把链接显示出来」——
       有 act_id/lottery_id 就拼出真实可点的 H5 链接，让用户自己核对。 */
    var webUrl = '';
    if (diag.actId && diag.lotteryId && +diag.lotteryId > 0) {
      webUrl = 'https://www.bilibili.com/h5/mall/digital-card/home?-Abrowser=live' +
        '&act_id=' + encodeURIComponent(diag.actId) +
        '&hybrid_set_header=2&lottery_id=' + encodeURIComponent(diag.lotteryId) +
        '&f_source=social';
    }
    row('act_id', diag.actId);
    row('lottery_id', diag.lotteryId);
    row('接口地址', diag.url, true);
    row('接口 code', diag.code);
    row('接口 message', diag.message);
    row('data 字段', (diag.dataKeys||[]).join(', ') || '(无)');
    row('收藏集名', diag.actName);
    row('接口回的 lottery_id', diag.lotteryIdBack);
    row('item_list 条数', diag.itemCount);
    row('附加说明', diag.detail);
    var hint = '';
    if(diag.stage==='api' && diag.code===-404){
      hint = '提示：-404 通常表示「这个收藏集/活动不存在」，请核对 act_id 是否来自正确的收藏集链接。';
    } else if(diag.stage==='api' && (diag.code===-352||diag.code===-799)){
      hint = '提示：这是 B站风控码，等几分钟再点重试即可，参数本身没问题。';
    } else if(diag.stage==='api' && diag.code===-101){
      hint = '提示：-101 是未登录。请在已登录的 B站页面里打开本聚合页。';
    } else if(diag.stage==='empty-list'){
      hint = '提示：这不是链接错误 —— 接口成功、收藏集也认出来了，只是当前没有任何卡片可展示。';
    }
    /* v5.9.1：lottery_id 对不上是「链接拼错」最硬的证据，两种阶段都要提示 */
    if(diag.lotteryIdBack!==undefined && diag.lotteryIdBack!==null && diag.lotteryIdBack!=='' &&
       String(diag.lotteryIdBack)!==String(diag.lotteryId)){
      hint = (hint?hint+' ':'') +
        '⚠ 关键线索：接口返回的 lottery_id 是 ' + diag.lotteryIdBack +
        '，而你请求的是 ' + diag.lotteryId + ' —— 两者不一致，说明链接里的 lottery_id 与 act_id 不配套（多半是复制时串了另一个收藏集的参数）。';
    }
    g.innerHTML =
      '<div class="dlcdiag">'+
        '<div class="dlcdiagtop" style="border-color:'+color+'">'+
          '<b style="color:'+color+'">'+(v.level==='ok'?'✓ ':(v.level==='warn'?'! ':'✕ '))+esc(v.title)+'</b>'+
          (name?('<span class="nm2">'+esc(name)+'</span>'):'')+
        '</div>'+
        '<div class="dlcdiagwhy">'+esc(v.why)+'</div>'+
        (hint?('<div class="dlcdiaghint">'+esc(hint)+'</div>'):'')+
        '<div class="dlcdiagrows">'+rows.join('')+'</div>'+
        /* v5.10.5：把收藏集网页链接原样展示，可点可复制 */
        (webUrl?('<div class="dlcdiagurl"><span class="k">收藏集链接</span>' +
          '<a href="'+esc(webUrl)+'" target="_blank" rel="noopener noreferrer">'+esc(webUrl)+'</a></div>'):'')+
        (diag.raw?('<details class="dlcdiagraw"><summary>原始响应（点击展开）</summary><pre>'+esc(diag.raw)+'</pre></details>'):'')+
        '<div class="dlcdiagfoot">'+
          (webUrl?('<button id="dlcdiagcopyurl">复制链接</button>'):'')+
          '<button id="dlcdiagcopy">复制诊断信息</button>'+
          '<button id="dlcdiagretry">重试</button>'+
        '</div>'+
      '</div>';
    var cp = $('#dlcdiagcopy');
    if(cp) cp.onclick = function(){
      var txt = ['收藏集诊断', '结论：'+v.title, '原因：'+v.why];
      if(hint) txt.push('提示：'+hint);
      txt = txt.concat(rows.map(function(h){
        return h.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
      }));
      if(diag.raw) txt.push('原始响应：'+diag.raw);
      /* ⚠️ 模板字符串里写 '\n' 会被外层吃掉变成真换行 —— 用 charCode 拼，同 v5.5.5 的教训 */
      var NL=String.fromCharCode(10);
      var s = txt.join(NL);
      try{
        if(navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(s);
        else { var ta=document.createElement('textarea'); ta.value=s; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); }
        setStatus('诊断信息已复制到剪贴板');
      }catch(e){ lgErr('clip', '复制诊断信息失败', { err: String(e && e.message || e) }); }
    };
    /* v5.10.5：复制收藏集网页链接 */
    var cu = $('#dlcdiagcopyurl');
    if (cu) cu.onclick = function(){
      var NL2 = String.fromCharCode(10);
      void NL2;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(webUrl);
        else { var ta = document.createElement('textarea'); ta.value = webUrl; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); }
        setStatus('收藏集链接已复制');
      } catch (e) { lgErr('clip', '复制收藏集链接失败', { webUrl: webUrl, err: String(e && e.message || e) }); setStatus('复制失败，请手动选中链接'); }
    };
    var rt = $('#dlcdiagretry');
    if(rt) rt.onclick = function(){
      if(DLC_CUR){ var it=null; for(var i=0;i<DLC_LIST.length;i++){ if(String(DLC_LIST[i].actId)===String(DLC_CUR)){it=DLC_LIST[i];break;} }
        if(it) fetchDlc(it.actId,it.lotteryId,it.name||''); }
    };
  }

  function renderDlc(name,items){
    dlcsay(name||'收藏集');
    var g=$('#dlcgrid');if(!g)return;
    /* v5.9.0：没有卡片时不再只给一句「该收藏集没有卡片」，而是渲染诊断面板 */
    if(!items||!items.length){
      /* v5.11.6 用户要求：没有卡片也只写控制台，页面上不再铺一整块诊断说明 */
      if(DLC_LAST_DIAG) lgErr('dlc', '收藏集没有卡片', DLC_LAST_DIAG);
      else lgErr('dlc', '收藏集没有卡片（没有拿到诊断信息）', { name: name || '' });
      g.innerHTML='<div style="padding:18px;color:var(--mut);line-height:1.7">该收藏集没有卡片（详情见控制台）</div>';
      dlcTogglePaste(true);return;
    }
    dlcTogglePaste(false);
    /* v5.8.0 改版要点（按用户要求）：
       · 卡面只保留「播放/查看」语义 —— 点缩略图或播放键都进全屏查看器
       · 原来「图片 / 水印图 / 画质0-2 / 视频↓」四个控件塞满一行，现在收成一个「下载」
         按钮，点开弹出菜单，把带水印/无印、清晰度这些选项一次讲清楚
       · 实测三档 orderid 指向的是同一个文件（Content-Range 总长完全一致），
         所以「画质 0/1/2」是假选项，绝不能留下来误导人 */
    g.innerHTML=items.map(function(it,i){
      var img=it.img||it.imgDl||'';
      var vids=(it.videos&&it.videos.length)?it.videos:(it.videosDl||[]);
      var isVid=!!(vids.length&&it.type===2);
      var poster=dlcThumb(img,360,it.h&&it.w?Math.round(360*it.h/it.w):0);
      var arv=(it.w&&it.h)?(it.w/it.h):(2/3);
      var thumb=(poster?'<img src="'+esc(poster)+'" loading="lazy" decoding="async" alt="" data-poster="'+i+'" title="点击全屏查看">':'')+
        (isVid?'<button class="playbig" data-play="'+i+'" data-i="'+i+'" title="全屏播放">'+
          '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg></button>':'');
      var badge=isVid?'<span class="badge">动态</span>':'<span class="badge">静态</span>';
      return '<div class="dlccard" data-card="'+i+'">'+
        '<div class="thumb" data-t="'+i+'" style="--ar:'+arv.toFixed(4)+'">'+thumb+badge+'</div>'+
        '<div class="cap" title="'+esc(it.name)+'">'+(esc(it.name)||'卡片 '+(i+1))+'</div>'+
        '<div class="ops"><button class="dlbtn" data-dlmenu="'+i+'" title="选择下载方式">下载 ▾</button></div></div>';
    }).join('');
  }
  /* ===== v5.8.0 全屏查看器（图片 + 视频共用一层）=====
     用户要求：「播放视频时采用全屏播放，点击视频以外的区域会退出，照片也是如此」。
     所以不再往卡片里塞 <video>，改成铺满整屏的查看层：
       · 图 → 原图居中，可缩放/拖动/左右切
       · 视频 → 铺满，带播放条；点画面 = 播放/暂停；点画面外 = 退出
     卡片里只保留缩略图，永远不加载视频流（13 张卡 = 0 个 video 元素）。 */
  var DLV_IDX=-1, DLV_VIDEO=false;
  /* v5.8.2：图片缩放/拖动状态 —— 与图文页 #cover 那套完全一致的交互 */
  var DLV_ZOOM=false, DLV_SCALE=1, DLV_PX=0, DLV_PY=0, DLV_DRAG=null, DLV_MOVED=false;
  function dlvImgEl(){ return document.getElementById('dlvimg'); }
  function dlvBaseFit(){
    var im=dlvImgEl(); if(!im||!im.naturalWidth)return;
    var pad=72, topPad=24, botPad=64;
    var availW=window.innerWidth-pad*2, availH=window.innerHeight-topPad-botPad;
    var r=Math.min(availW/im.naturalWidth, availH/im.naturalHeight, 1);
    im.style.width=Math.round(im.naturalWidth*r)+'px';
    im.style.height=Math.round(im.naturalHeight*r)+'px';
  }
  function dlvApplyTransform(){
    var im=dlvImgEl(); if(!im)return;
    im.style.transform='translate('+DLV_PX+'px,'+DLV_PY+'px) scale('+DLV_SCALE+')';
  }
  /* 点图片：适应 <-> 放大（1:1 原图，放不下就以视口为上限），与图文页 toggleZoom 同逻辑 */
  function dlcViewerZoom(){
    var im=dlvImgEl(); if(!im||!im.naturalWidth)return;
    if(!DLV_ZOOM){
      var availW=window.innerWidth-32, availH=window.innerHeight-32;
      DLV_SCALE=Math.min(im.naturalWidth/availW, im.naturalHeight/availH)<=1
        ? Math.min(im.naturalWidth/im.offsetWidth, 6)
        : Math.min(availW/im.offsetWidth, availH/im.offsetHeight, 6);
      DLV_SCALE=Math.max(1,DLV_SCALE);
      DLV_ZOOM=true;DLV_PX=0;DLV_PY=0;
      im.style.cursor='grab';
    }else{
      DLV_ZOOM=false;DLV_SCALE=1;DLV_PX=0;DLV_PY=0;
      im.style.cursor='zoom-in';
    }
    dlvApplyTransform();
  }
  function dlcViewerList(){
    /* 只收「能看的」：有图或有视频 */
    var out=[];
    for(var i=0;i<DLC_ITEMS.length;i++){
      var d=DLC_ITEMS[i];
      var img=d.img||d.imgDl||'';
      var vids=(d.videos&&d.videos.length)?d.videos:(d.videosDl||[]);
      if(!img&&!vids.length)continue;
      out.push({i:i,name:d.name||('卡片 '+(i+1)),img:img,vid:(d.type===2&&vids.length)?vids[0]:''});
    }
    return out;
  }
  function dlcViewerShow(at){
    var list=dlcViewerList();
    if(!list.length)return;
    if(at<0||at>=list.length)at=0;
    DLV_IDX=at;
    var o=list[at];
    var box=$('#dlv');
    if(!box)return;
    box.classList.add('show');
    document.body.classList.add('locked');
    dlcViewerPaint();
  }
  function dlcViewerPaint(){
    var list=dlcViewerList();
    var o=list[DLV_IDX];if(!o){dlcViewerClose();return;}
    var stage=$('#dlvstage'), capEl=$('#dlvcap');
    if(!stage)return;
    var showVid=!!o.vid;
    DLV_VIDEO=showVid;
    stage.className='dlvstage'+(showVid?' isvideo':'');
    if(showVid){
      /* v5.8.0：视频只在切到这张时才加载，且同一时刻只有 1 个 video 元素 */
      stage.innerHTML='<video id="dlvvideo" controls autoplay playsinline preload="metadata" '+
        'poster="'+esc(o.img||'')+'" src="'+esc(o.vid)+'"></video>';
      var v=$('#dlvvideo');
      if(v){
        /* v5.8.6：套用记忆的音量/静音（这是第二处创建点，两处都要处理） */
        applyVideoPrefs(v);
        bindVideoPrefs(v);
        /* v5.8.2：视频按「画面大小自适应」，不再铺满整屏 ——
           ① 铺满时 stage 被吃满，没有"视频外"区域可点，只能靠右上角 × 退出
           ② 进度条跟着拉满整屏宽度，长得离谱
           这里按可用区域等比缩放到刚好放下，四周留白给「点外面退出」，
           控制条长度自然跟着视频宽度走。 */
        /* v5.8.8：元数据没到就【不要】设 width —— 旧代码在这里硬设 width=availW + height:auto，
           没有 videoWidth 时 height:auto 会按默认比例撑开，元素宽高比远大于视频源，
           object-fit:contain 就在元素内居中画面并留左右黑边，而原生控制条跟着元素走满整宽，
           播放键因此偏到最左端。等 loadedmetadata 按真实比例算，元素比例==源比例，无黑边。 */
        var fitVideo=function(){
          var nw=v.videoWidth||0, nh=v.videoHeight||0;
          if(!nw||!nh)return;                 // 没元数据：交给 CSS 的 max-width/max-height
          var pad=72, topPad=24, botPad=64;
          var availW=window.innerWidth-pad*2;
          var availH=window.innerHeight-topPad-botPad;
          if(!(availW>0&&availH>0))return;
          var r=Math.min(availW/nw, availH/nh);
          v.style.width=Math.round(nw*r)+'px';
          v.style.height=Math.round(nh*r)+'px';
        };
        v.addEventListener('loadedmetadata',fitVideo);
        if(v.readyState>=1)fitVideo();
        window.addEventListener('resize',function(){
          if(document.querySelector('#dlv').classList.contains('show'))fitVideo();
        });
        v.play().catch(function(){});
      }
    }else{
      stage.innerHTML='<img id="dlvimg" src="'+esc(o.img)+'" alt="">';
      /* v5.8.2：图片加载完按视口定尺寸（和图文页 baseFit 一致），并接上拖动 */
      var im=dlvImgEl();
      DLV_ZOOM=false;DLV_SCALE=1;DLV_PX=0;DLV_PY=0;
      if(im){
        var bindFit=function(){ dlvBaseFit(); dlvApplyTransform(); };
        im.onload=bindFit;
        if(im.complete&&im.naturalWidth)bindFit();
        im.addEventListener('mousedown',function(e){
          if(!DLV_ZOOM)return;
          DLV_DRAG={x:e.clientX,y:e.clientY,px:DLV_PX,py:DLV_PY};DLV_MOVED=false;
          this.style.cursor='grabbing';e.preventDefault();
        });
      }
    }
    if(capEl)capEl.innerHTML='<b>'+esc(o.name)+'</b>'+
      '<span class="dlvpos">'+(DLV_IDX+1)+' / '+list.length+'</span>'+
      '<span class="dlvhint">'+(showVid?'点画面播放/暂停 · 点画面外退出':'点画面外或按 Esc 退出')+'</span>';

  }
  function dlcViewerStep(d){
    var list=dlcViewerList();
    if(list.length<2)return;
    DLV_IDX=(DLV_IDX+d+list.length)%list.length;
    dlcViewerPaint();
  }
  function dlcViewerClose(){
    var box=$('#dlv');
    if(box){box.classList.remove('show');}
    vidInfoHide();                 // v5.13.28：关闭视频层时收起属性面板
    var stage=$('#dlvstage');
    if(stage)stage.innerHTML='';   // 关键：清掉 <video>，停流、释放解码器
    /* v5.13.19：#dlvprev/#dlvnext 已从 DOM 删除，这里不再需要复位它们的显隐 */
    document.body.classList.remove('locked');
    if(dlcFsEl()) dlcExitFs();          // 全屏里关闭：先退出，别让页面卡在裸黑屏
    DLV_VIDX=-1;
    DLV_IDX=-1;DLV_VIDEO=false;
    DLV_ZOOM=false;DLV_SCALE=1;DLV_PX=0;DLV_PY=0;DLV_DRAG=null;DLV_MOVED=false;
  }
  /* ===== v5.8.3 分流（用户要求：收藏集看图必须和图文完全同一套）=====
     · 静态卡 / 点的是图片 → 走图文页那套 #cover（openDlcBig）
       缩放、拖动、滚轮、左右切、键盘、关闭，全部是同一份代码，零分叉
     · 动态卡 / 点的是播放键 → 走 #dlv（只负责视频播放）
     之前 v5.8.2 想用一套 #dlv 同时干两件事，结果"像"但不等，"像"就是不一样。 */
  function dlcPlay(i){
    var it=DLC_ITEMS[i];if(!it)return;
    var vids=(it.videos&&it.videos.length)?it.videos:(it.videosDl||[]);
    var hasVid=!!(vids.length&&it.type===2);
    if(hasVid){ dlcVideoShow(i); return; }        // 动态卡 → 视频层
    var list=dlcViewerList();
    for(var k=0;k<list.length;k++){ if(list[k].i===i){ openDlcBig(i); return; } }
    lgDbg('dlc', '这张卡没有可看的内容', { index: i });
  }
  /* ===== v5.13.15 视频层支持「上一个 / 下一个」切换 =====
     旧版注释写着「视频不是图集，不支持左右切」，于是把切换按钮
     display:none 掉了。用户要求补回来，并且要图标形式、视频内外各一套。
     切换序列只收「有视频的卡」—— 在视频之间跳，
     不会跳到静态卡（那会把图片渲染进视频层，行为很怪）。 */
  var DLV_VIDX=-1;
  function dlcVideoList(){
    var out=[];
    for(var i=0;i<DLC_ITEMS.length;i++){
      var d=DLC_ITEMS[i];
      var vids=(d.videos&&d.videos.length)?d.videos:(d.videosDl||[]);
      if(!(vids.length&&d.type===2))continue;
      /* w/h：卡片已知比例，供切换瞬间预定位尺寸（防闪烁） */
      out.push({ i:i, name:(d.name||("卡片 "+(i+1))), vid:vids[0], img:(d.img||d.imgDl||""),
        w:(+d.w||0), h:(+d.h||0) });
    }
    return out;
  }
  function dlcVideoShow(i){
    var list=dlcVideoList();
    if(!list.length){ lgDbg("dlc","这个收藏集里没有视频",{index:i}); return; }
    var at=-1;
    for(var k=0;k<list.length;k++){ if(list[k].i===i){ at=k; break; } }
    if(at<0) at=0;
    var b=$("#dlv"); if(!b)return;
    DLV_VIDX=at; DLV_IDX=at;
    b.classList.add("show"); document.body.classList.add("locked");
    dlcVideoPaint(list[at]);
  }
  /* 切换：在视频序列里循环 */
  function dlcVideoStep(d){
    var list=dlcVideoList();
    if(list.length<2)return;
    DLV_VIDX=(DLV_VIDX+d+list.length)%list.length;
    DLV_IDX=DLV_VIDX;
    dlcVideoPaint(list[DLV_VIDX]);
  }
  /* ===== 全屏接管 =====
     原生全屏只让 <video> 自己铺满，它的 DOM 兄弟节点（包括「里面」
     那套按钮）都不在全屏元素子树里 → 全屏后按钮会消失。
     所以拦住 video 自己的全屏请求，改让**容器** #dlvvidwrap 进全屏，
     这样里面的按钮、以及容器自身样式都还在。 */
  function dlcWrap(){ return document.getElementById("dlvvidwrap"); }
  function dlcFsEl(){ return document.fullscreenElement||document.webkitFullscreenElement||null; }
  function dlcInFs(){ return !!dlcFsEl(); }
  function dlcExitFs(){
    try{
      if(dlcFsEl()){
        var f=document.exitFullscreen||document.webkitExitFullscreen;
        if(f) f.call(document);
      }
    }catch(e){}
  }
  /* ===== v5.13.16 把「video 自己全屏」重定向到容器 =====
     实测故障链（真机复现）：用户点 video 原生控制条里的全屏键 →
       浏览器让 <video> 成为全屏元素 → 我们的按钮在 wrap 里，不在全屏子树 →
       接管逻辑 exit + setTimeout 再请求 wrap → 那一刻已脱离用户手势 →
       浏览器拒绝 → 结果「完全没有全屏」，看起来就是点了没反应。
     正解：在源头改写 HTMLVideoElement.prototype.requestFullscreen，
     让它**同步**转交给容器。同步调用仍算在同一次手势里，所以不会被拒。
     配合 controlslist=nofullscreen（原生键已消失）双保险。 */
  var DLV_VFS_PATCHED=false;
  function dlcPatchVideoFs(){
    if(DLV_VFS_PATCHED)return;
    var proto=(typeof HTMLVideoElement!=="undefined"&&HTMLVideoElement.prototype)||null;
    if(!proto)return;
    DLV_VFS_PATCHED=true;
    [[ "requestFullscreen", "requestFullscreen" ], [ "webkitRequestFullscreen", "webkitRequestFullscreen" ]]
      .forEach(function(pair){
        var name=pair[0];
        var orig=proto[name];
        if(typeof orig!=="function")return;
        proto[name]=function(){
          var w=dlcWrap();
          /* 只在我们的视频层里重定向，其它场景保持原行为 */
          if(!w||w.contains(this)!==true){ return orig.apply(this,arguments); }
          var host=w;
          var fn=host.requestFullscreen||host.webkitRequestFullscreen;
          if(typeof fn!=="function")return orig.apply(this,arguments);
          try{ return fn.call(host,arguments[0]); }
          catch(e){ return orig.apply(this,arguments); }
        };
      });
  }
  function dlcEnterFs(){
    var w=dlcWrap(); if(!w)return;
    /* 用户点了全屏却没任何反应，是最难自查的一类故障。
       失败一律在页面状态栏写一句话（不弹窗、不跳转，符合既定要求），
       同时 console 留详细原因。 */
    var tell=function(msg){ try{ setStatus(msg); }catch(e){} lgErr("dlc",msg); };
    try{
      if(document.fullscreenEnabled===false){
        tell("本浏览器已禁用全屏 · 切换按钮仍可用");
        return;
      }
      var r=w.requestFullscreen||w.webkitRequestFullscreen;
      if(!r){ tell("该浏览器不支持全屏 · 切换按钮仍可用"); return; }
      var p=r.call(w);
      if(p&&p.catch){
        p.catch(function(err){
          var n=String(err&&err.name||"");
          if(n==="NotAllowedError") tell("全屏被浏览器拒绝（需要直接点击按钮，不能用快捷键触发）");
          else if(n==="SecurityError") tell("当前页面不允许全屏 · 请从B站页面重新点「图文」进入");
          else tell("进入全屏失败 · 切换按钮仍可用");
        });
      }
    }catch(e){ tell("进入全屏异常 · 切换按钮仍可用"); }
  }
  /* ===== v5.13.15 视频层控件只建一次 =====
     实测教训：旧写法每次切换都 stage.innerHTML=... 重建 wrap，
     而 wrap 正是全屏元素 —— 它被销毁，浏览器就自动退出全屏，
     表现为「全屏里点下一个，结果退出了全屏」。
     现在容器与控件常驻，切换只改 video 的 src/poster，全屏状态得以保持。 */
  /* estW/estH：卡片已知的宽高（接口给的 w/h）。
     实测教训（v5.13.17）：切换时若清空内联尺寸而新元数据未到，
     video 会塌成浏览器默认 300x150，等元数据到达再跳回真实尺寸 ——
     逐帧实测：1110x624 → 300x150（连续 9 帧）→ 401x712，
     用户看到的「闪一下、当前视频瞬间变大再切走」就是这个来回。
     所以：元数据未到先用卡片已知比例顶上；连比例也没有就保持当前尺寸
     不动（保持旧尺寸比塌成 300x150 好看得多）。 */
  function dlcVideoFit(estW, estH){
    var v=$("#dlvvideo"); if(!v)return;
    /* 全屏时交给 CSS（wrap:fullscreen video 已是 100%/100%），
       内联尺寸反而会盖掉它 —— 这里必须清掉内联值 */
    if(dlcInFs()){ v.style.width=''; v.style.height=''; return; }
    var nw=v.videoWidth||0, nh=v.videoHeight||0;
    if(!nw||!nh){ nw=(+estW||0); nh=(+estH||0); }   // 元数据未到：用已知比例顶上
    /* v5.13.19：画面左右还要让出切换按钮的槽位（46px 按钮 + 10px 间距 = 56px/侧 = 112px），
       否则按钮会把画面挤出可用宽度之外。stage 自身左右各 72px padding，这里再加 56px/侧。 */
    var pad=72+56, topPad=24, botPad=64;
    var availW=window.innerWidth-pad*2, availH=window.innerHeight-topPad-botPad;
    if(!(availW>0&&availH>0))return;
    var r=Math.min(availW/nw, availH/nh);
    v.style.width=Math.round(nw*r)+'px';
    v.style.height=Math.round(nh*r)+'px';
  }
  function dlcVideoChrome(){
    var stage=$("#dlvstage"); if(!stage)return null;
    var wrap=$("#dlvvidwrap");
    if(wrap&&$("#dlvvideo"))return wrap;      // 已建好，直接复用（关键：全屏元素不能被销毁）
    wrap=document.createElement("div");
    wrap.className="dlvvidwrap"; wrap.id="dlvvidwrap";
    stage.innerHTML="";
    stage.appendChild(wrap);
    /* ×、⛶、序号 必须挂在 wrap 内：原生全屏只让「全屏元素及其子节点」可见，
       挂在 #dlv 层的那一套在全屏时用户根本看不见（用户提的正是这点）。
       v5.13.20：这组改为只在全屏显示，正常模式由下方说明栏 / 控制条承载，不重复。 */
    var mk=function(tag,cls,id,ttl,d,par){
      var e=document.createElement(tag);
      if(id)e.id=id;
      if(cls)e.className=cls;
      if(ttl)e.title=ttl;
      if(tag==="button")e.type="button";
      if(d)e.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>';
      (par||wrap).appendChild(e); return e;
    };
    var v=document.createElement("video");
    v.id="dlvvideo";
    v.controls=true; v.autoplay=true; v.playsInline=true;
    v.setAttribute("playsinline",""); v.setAttribute("preload","metadata");
    /* ===== v5.13.17 保留 video 原生全屏键 =====
       v5.13.16 用 controlslist="nofullscreen" 把它禁掉了，用户明确反对：
       「为什么要禁止全屏键？」—— 说得对。那是我的修法不完备，不该拿掉
       用户习惯的入口。真正的解法是下面的原型级重定向：原生键请求 video
       全屏时**同步**转交给容器，仍在同一次用户手势内，所以能成功，按钮也可见。
       现在原生全屏键与我们的 ⛶ 行为一致，两个都能用。 */
    /* ===== v5.13.19 结构：wrap = [上一个] [.dlvvidbox：画面 + ×/⛶/序号] [下一个]
       按钮在正常流内 → 窗口模式下必然位于画面左右**外侧**（不再压在画面上）；
       全屏时 CSS 把它们改回绝对定位浮在画面左右（.dlvvidwrap:fullscreen）。
       ×/⛶/序号挂进 .dlvvidbox，所以是贴画面角，而不是贴按钮槽位。
       v5.13.20：×/⛶/序号只在全屏显示，正常模式不再重复浮在画面上。 */
    var box=document.createElement("div");
    box.className="dlvvidbox"; box.id="dlvvidbox";
    box.appendChild(v);
    mk("button","vnav in","dlvprevIn","上一个视频（←）","M14.5 6l-6 6 6 6",wrap);
    wrap.appendChild(box);
    mk("button","vnav in","dlvnextIn","下一个视频（→）","M9.5 6l6 6-6 6",wrap);
    mk("button","vchrome in vclose","dlvcloseIn","关闭（Esc）","M6 6l12 12M18 6L6 18",box);
    mk("button","vchrome in vfs","dlvfsIn","全屏 / 退出全屏（F）","M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5",box);
    var pin=document.createElement("span");
    pin.className="vpos in"; pin.id="dlvposIn";
    box.appendChild(pin);
    /* 绑定只做一次（控件常驻，不再随切换重建）。
       #dlvprev/#dlvnext（贴浏览器窗口边缘那套）已在 v5.13.19 删除，绑定随之移除。 */
    [[ "#dlvprevIn", -1 ], [ "#dlvnextIn", 1 ]].forEach(function(p){
      var e=$(p[0]); if(!e)return;
      e.onclick=function(ev){ ev.stopPropagation(); dlcVideoStep(p[1]); };
    });
    var cin=$("#dlvcloseIn");
    if(cin)cin.onclick=function(ev){ ev.stopPropagation(); if(dlcFsEl())dlcExitFs(); dlcViewerClose(); };
    var fin=$("#dlvfsIn");
    if(fin)fin.onclick=function(ev){ ev.stopPropagation(); if(dlcFsEl())dlcExitFs(); else dlcEnterFs(); };
    /* 双击画面 = 容器全屏（在用户手势内同步请求，不会因脱离手势被拒）。
       video 原生全屏键已用 controlslist=nofullscreen 去掉，
       另有原型级重定向兜底（见 dlcPatchVideoFs）。 */
    v.addEventListener('dblclick',function(ev){
      ev.preventDefault(); ev.stopPropagation(); dlcEnterFs();
    });
    dlcPatchVideoFs();
    /* 元数据到达后用真实宽高精确校正（v5.8.8「播放键往左歪」的教训保留）。
       必须包一层：直接把 dlcVideoFit 当回调，Event 对象会被当成 estW 传入。 */
    v.addEventListener('loadedmetadata',function(){ dlcVideoFit(); });
    return wrap;
  }
  function dlcVideoPaint(o){
    var capEl=$("#dlvcap");
    var wrap=dlcVideoChrome();
    if(!wrap)return;
    var v=$("#dlvvideo"); if(!v)return;
    var list=dlcVideoList();
    var navable=list.length>1;
    DLV_VIDEO=true;
    /* 切换 = 只换源。元素不换，全屏才不会掉。
       注意：这里绝不能再清空 v.style.width/height ——
       清空就是闪烁的直接原因（塌成 300x150 再跳回来）。 */
    v.setAttribute('poster',o.img||'');
    v.src=o.vid||'';
    applyVideoPrefs(v);        // 每次换源都要重新套用音量/静音
    bindVideoPrefs(v);
    /* 立刻用新卡已知比例定尺寸，让中间态就是接近最终尺寸的状态 */
    dlcVideoFit(o.w, o.h);
    v.play().catch(function(){});
    [ "#dlvprevIn", "#dlvnextIn" ].forEach(function(id){
      var e=$(id); if(e)e.disabled=!navable;
    });
    var pin=$("#dlvposIn");
    if(pin)pin.textContent=navable?("视频 "+(DLV_VIDX+1)+" / "+list.length):"";
    if(capEl)capEl.innerHTML='<b>'+esc(o.name||'')+'</b>'+
      (navable?('<span class="dlvpos">视频 '+(DLV_VIDX+1)+' / '+list.length+'</span>'):"")+
      '<span class="dlvhint">点画面播放/暂停 · 点画面外退出 · ←→ 切换视频</span>';
    if(vidInfoOpen)renderVidInfo();   // v5.13.28：切视频时若属性面板开着，同步刷新
  }
  /* ===== v5.13.28：视频也是「按 Tab 切换属性面板」（与图片同款，复用 .imginfo 样式） ===== */
  var vidInfoOpen=false;
  function fmtDur(sec){
    sec=Math.floor(sec||0);
    if(!isFinite(sec)||sec<=0)return '';
    var h=Math.floor(sec/3600), m=Math.floor((sec%3600)/60), s=sec%60;
    var mm=(m<10?'0':'')+m, ss=(s<10?'0':'')+s;
    return (h>0?(h+':'):'')+mm+':'+ss;
  }
  function vidExt(u){
    var m=String(u||'').split(/[?#]/)[0].match(/\.([a-zA-Z0-9]+)$/);
    if(!m)return 'MP4';
    return m[1].toUpperCase();
  }
  function renderVidInfo(){
    var box=$('#vidinfo');if(!box)return;
    var list=dlcVideoList();
    var o=list[DLV_VIDX]||list[0];
    if(!o){box.innerHTML='';return;}
    var v=$('#dlvvideo');
    var vw=v?v.videoWidth:0, vh=v?v.videoHeight:0;
    var dur=v?fmtDur(v.duration):'';
    var rows=[];
    if(vw&&vh) rows.push(['分辨率', vw+' × '+vh+' px']);
    if(dur) rows.push(['时长', dur]);
    var ext=vidExt(o.vid); if(ext) rows.push(['格式', ext]);
    rows.push(['大小', '<span id="vidinfoSize">查询中…</span>']);
    if(list.length>1) rows.push(['序号', '视频 '+(DLV_VIDX+1)+' / '+list.length]);
    if(o.name) rows.push(['卡片', esc(o.name)]);
    if(o.vid) rows.push(['视频', '<span class="ivlink" id="vidinfoCopy" style="color:var(--accent);cursor:pointer">复制直链 ⧉</span>']);
    box.innerHTML='<h4>视频属性<span class="ix" id="vidinfoClose" title="收起">×</span></h4>'+rows.map(function(r){
      return '<div class="ir"><span class="ik">'+r[0]+'</span><span class="iv">'+r[1]+'</span></div>';
    }).join('')+'<div class="ihint">再按 Tab 收起</div>';
    var ix=$('#vidinfoClose');
    if(ix)ix.onclick=function(e){e.stopPropagation();vidInfoHide();};
    /* v5.13.29：视频直链「新标签打开」会被浏览器当下载（且 B站 CDN 带防盗链），
       改成复制直链。点完不关闭面板。 */
    var cp=$('#vidinfoCopy');
    if(cp)cp.onclick=function(e){e.stopPropagation();copyText(o.vid,'视频直链已复制');};
    queryImgSize(o.vid,function(bytes){
      var el=$('#vidinfoSize');
      if(el&&bytes)el.textContent=fmtBytes(bytes);
      else if(el)el.textContent='未知（跨域无法读取）';
    });
  }
  function toggleVidInfo(){
    var box=$('#vidinfo');if(!box)return;
    vidInfoOpen=!vidInfoOpen;
    if(vidInfoOpen){renderVidInfo();box.classList.add('show');}
    else{box.classList.remove('show');}
  }
  function vidInfoHide(){
    vidInfoOpen=false;
    var box=$('#vidinfo');if(box)box.classList.remove('show');
  }
  function dlcDownload(url,name){
    /* blob 页无法可靠 <a download> 跨域资源：交给外层用 fetch→blob→下载 */
    /* v5.13.15：HOST_CHAIN 在 v5.12.6 已改成函数 hostChain()，
       这里还按变量读 → 直接 ReferenceError，收藏集下载一点就崩（无提示）。
       改成实时取链。 */
    if(!HOST&&!hostChain().length){lgErr('dlc-dl', '没有可用宿主窗口，无法经B站页面代理下载');return;}
    if(!url){lgErr('dlc-dl', '这个选项没有可下载的文件', { name: name || '' });return;}
    if(!sendHost({type:'biliAggDlcDownload',url:url,name:name}))
      lgErr('dlc-dl', '下载请求发送失败', { url: url });
  }
  /* ===== v5.8.0 下载菜单 =====
     把原来一排零碎按钮收进一个弹层，每个选项都写清楚「是什么 / 有什么区别 / 多大」。
     文案按用户要求：不写「水印图」，写「带水印」；不写「画质 0/1/2」——
     实测三档是同一个文件，所以视频只给「无印 / 带水印」两种，不再造假选项。 */
  var DLM_CARD=-1;
  function dlcOpenDlMenu(i,anchor){
    var it=DLC_ITEMS[i];if(!it)return;
    var m=$('#dlmenu');if(!m)return;
    DLM_CARD=i;
    var img=it.img||'';
    var imgDl=it.imgDl||'';
    var vids=(it.videos&&it.videos.length)?it.videos:([]);
    var vidsDl=(it.videosDl&&it.videosDl.length)?it.videosDl:([]);
    var rows=[];
    if(img)rows.push({
      kind:'img',url:img,tag:'原图',
      title:'原图 · 无遮挡',
      desc:'画质最高，无水印，保存后可直接用',
    });
    if(imgDl&&imgDl!==img)rows.push({
      kind:'imgdl',url:imgDl,tag:'带水印',
      title:'原图 · 带水印',
      desc:'B站官方加的水印版本，和未带水印的是同一张图',
    });
    if(vids.length)rows.push({
      kind:'vid',url:vids[0],tag:'无印',
      title:'视频 · 无遮挡',
      desc:'无水印版本，适合自己观看或剪辑',
    });
    if(vidsDl.length)rows.push({
      kind:'viddl',url:vidsDl[0],tag:'带水印',
      title:'视频 · 带水印',
      desc:'官方水印版，文件更大（未压缩原始码率）',
    });
    if(!rows.length){
      m.innerHTML='<div class="dlmempty">这张卡没有可下载的文件</div>';
      m.classList.add('show');return;
    }
    m.innerHTML='<div class="dlmtitle">'+esc(it.name||('卡片 '+(i+1)))+' · 选择下载方式</div>'+
      rows.map(function(r,ri){
        return '<button class="dlmrow" data-ri="'+ri+'">'+
          '<span class="dlmtag">'+r.tag+'</span>'+
          '<span class="dlmmain"><b>'+esc(r.title)+'</b><em>'+esc(r.desc)+'</em></span>'+
          '<span class="dlmgo">下载</span></button>';
      }).join('')+
      '<div class="dlmfoot">点空白处关闭</div>';
    m.setAttribute('data-rows',JSON.stringify(rows));
    m.classList.add('show');
    /* 定位到按钮下方，超出视口就往上弹 */
    var r0=anchor?anchor.getBoundingClientRect():null;
    if(r0){
      var mw=Math.min(340,window.innerWidth-24);
      m.style.width=mw+'px';
      var left=Math.max(12,Math.min(window.innerWidth-mw-12,r0.left));
      var top=r0.bottom+6;
      var mh=m.offsetHeight||260;
      if(top+mh>window.innerHeight-12)top=Math.max(12,r0.top-mh-6);
      m.style.left=Math.round(left)+'px';
      m.style.top=Math.round(top)+'px';
    }
  }
  function dlcCloseDlMenu(){
    var m=$('#dlmenu');if(m)m.classList.remove('show');
    DLM_CARD=-1;
  }
  function dlcPickDl(ri){
    var m=$('#dlmenu');if(!m)return;
    var rows;try{rows=JSON.parse(m.getAttribute('data-rows')||'[]');}catch(e){rows=[];}
    var r=rows[ri];if(!r)return;
    var it=DLC_ITEMS[DLM_CARD]||{};
    var base=(it.name||('card'+DLM_CARD)).replace(/[\\/:*?"<>|]/g,'_');
    var ext=r.kind==='vid'||r.kind==='viddl'?'.mp4':'.png';
    var suffix=r.kind==='imgdl'?'-带水印':(r.kind==='viddl'?'-视频-带水印':(r.kind==='vid'?'-视频':''));
    dlcDownload(r.url,base+suffix+ext);
    dlcCloseDlMenu();
    setStatus('开始下载：'+r.title);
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
        /* v5.11.6：链接无效只进控制台，不往页面写错误句子、不弹窗 */
        lgErr('dlc','粘贴的收藏集链接无效（需含 act_id/id 与 lottery_id）',{raw:String(raw||'').slice(0,200)});
        return;
      }
      /* ===== v5.12.3 「粘贴链接 = 添加一个收藏集」=====
         原来这里只 actDlcView(true)+fetchDlc()，等于仅仅是"打开看"，不会把它登记进切换条，
         所以粘完链接后标签栏里没有它、下次也找不回来 —— 用户感知就是"粘贴添加的功能没了"。
         现在：先登记进 DLC_LIST（去重），再切视图载入，于是它会作为新标签出现，
         并且和其它收藏集一样支持右键复制链接、点击切换。 */
      var exists=false;
      for(var qi=0;qi<DLC_LIST.length;qi++){
        if(String(DLC_LIST[qi].actId)===String(p.actId)){exists=true;break;}
      }
      if(!exists){
        DLC_LIST.push({actId:String(p.actId),lotteryId:String(p.lotteryId),
                       url:p.raw||'',           // v5.12.5：保留用户粘进来的原始地址
                       name:'',isOwn:true});
        lgDbg('dlc','已通过粘贴链接添加收藏集',{actId:p.actId,lotteryId:p.lotteryId,raw:!!p.raw});
      }else{
        /* 已存在则补上/更新原始地址（用户可能这次贴的是 blackboard 版） */
        for(var ri=0;ri<DLC_LIST.length;ri++){
          if(String(DLC_LIST[ri].actId)===String(p.actId)&&p.raw){
            DLC_LIST[ri].url=p.raw;break;
          }
        }
      }
      DLC_USER_ADDED=true;   // 手动添加过 → 标签栏即使只有 1 个也显示
      renderDlcChips();
      dlcsay('收藏集 · 正在打开…');
      actDlcView(true);
      dlcSelect(String(p.actId),String(p.lotteryId),'');
      if(inp)inp.value='';          // 用完清空，避免下次误点重复添加
      prefetchDlcNames();           // 顺手把名字拉回来，标签上就不是裸 actId
    };
    /* v5.5.7：抽出「返回图文」逻辑，供返回按钮 + 顶部 scope 标签共用 */
    function backToPosts(){
      if(!DLC_ACTIVE)return;              // 不在收藏集视图就不用切
      DLC_USER_OPEN=false;                // v5.10.6：返回图文后重置，后续进度消息不再拽人
      actDlcView(false);
      var g=$('#dlcgrid');if(g)g.innerHTML='';
      DLC_ITEMS=[];
      /* v5.7.1：⚠️ 这里绝不能清 DLC_LIST —— 它是「这个UP有哪些收藏集」的清单，
         和视图是否打开无关。v5.7.0 清空它导致「切回图文再点 UP收藏集 → 直接走查找流程 →
         外层回的是缓存空壳 → 显示『该收藏集没有卡片』」。只重置「当前选中」的视觉状态。 */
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
    /* v5.7.0：多个收藏集的切换条 */
    var chipBox=$('#dlclist');
    if(chipBox)chipBox.addEventListener('click',function(e){
      var c=e.target.closest?e.target.closest('.chip'):null;if(!c)return;
      var a=c.getAttribute('data-act'),l=c.getAttribute('data-lot');
      if(!a||!l)return;
      if(String(a)===String(DLC_CUR)&&DLC_ITEMS.length)return;   // 已是当前且已加载
      dlcSelect(a,l,c.textContent||'');
    });
    /* ===== v5.12.3 收藏集标签右键菜单：复制该收藏集的链接 =====
       用户需求：鼠标移到「黄豆粉」这样的标签上，右键就能复制该收藏集的分享链接。
       菜单项：
         · 复制收藏集链接   —— 拼好的 h5 地址，可直接发给别人/浏览器打开
         · 复制 act_id/lottery_id —— 调试用，排查「链接里参数对不对」
         · 在浏览器打开     —— 新标签页直接看
       菜单是自建的小浮层，不复用卡片右键菜单（那个绑在 .cardgrid 上，作用域不同）。 */
    if(chipBox){
      chipBox.addEventListener('contextmenu',function(e){
        var c=e.target.closest?e.target.closest('.chip'):null;if(!c)return;
        e.preventDefault();e.stopPropagation();
        var url=c.getAttribute('data-url')||'';
        var a=c.getAttribute('data-act')||'', l=c.getAttribute('data-lot')||'';
        /* v5.12.4：即使 data-url 为空也**照常弹菜单**。
           之前这里直接 return，用户右键毫无反应 —— 那正是"复制不出来"的直接原因。
           现在 url 为空时现场用 act_id 重新拼一次；仍为空才在菜单里给出明确提示。 */
        if(!url) url = dlcWebUrl(a, l);
        /* v5.12.5：若 chip 上没有原始地址，回查一次 DLC_LIST（那里可能存着最初的 href） */
        if(!url){
          for(var di=0;di<DLC_LIST.length;di++){
            if(String(DLC_LIST[di].actId)===String(a)&&DLC_LIST[di].url){url=String(DLC_LIST[di].url);break;}
          }
        }
        if(!url) lgErr('dlc','该标签缺少 act_id，无法拼出链接',{actId:a, lotteryId:l});
        dlcChipMenu(e.clientX, e.clientY, url, a, l);
      });
    }
    var grid=$('#dlcgrid');
    if(grid)grid.addEventListener('click',function(e){
      /* v5.8.0：卡面上只有两种动作 —— 点缩略图/播放键 = 全屏查看；点「下载」= 弹菜单 */
      var dm=e.target.closest?e.target.closest('[data-dlmenu]'):null;
      if(dm){
        e.preventDefault();e.stopPropagation();
        var mi=parseInt(dm.getAttribute('data-dlmenu'),10);
        if(DLM_CARD===mi&&$('#dlmenu').classList.contains('show')){dlcCloseDlMenu();return;}
        dlcOpenDlMenu(mi,dm);
        return;
      }
      var th=e.target.closest?e.target.closest('.thumb'):null;
      if(th){
        var ii=parseInt(th.getAttribute('data-t'),10);
        if(ii>=0&&DLC_ITEMS[ii]){e.preventDefault();dlcPlay(ii);}
        return;
      }
    });
    /* 下载菜单：选项点击 + 点空白关闭 */
    var dmenu=$('#dlmenu');
    if(dmenu)dmenu.addEventListener('click',function(e){
      var row=e.target.closest?e.target.closest('.dlmrow'):null;
      if(row){e.stopPropagation();dlcPickDl(parseInt(row.getAttribute('data-ri'),10));return;}
      e.stopPropagation();
    });
    document.addEventListener('click',function(e){
      if($('#dlmenu').classList.contains('show')){
        if(!e.target.closest||!e.target.closest('#dlmenu'))dlcCloseDlMenu();
      }
    });
    /* 全屏查看层：点画面外退出；左右切；Esc 退出 */
    var dlv=$('#dlv');
    if(dlv){
      dlv.addEventListener('click',function(e){
        var t=e.target;
        /* v5.8.3：#dlv 现在**只负责视频**。图片走图文页的 #cover（那才是同一套）。
             · 点视频画面 → 原生控件（播放/暂停）
             · 点画面外 / 遮罩 / stage 留白 → 退出
             · 点按钮、说明栏 → 不退出 */
        if(t.id==='dlvimg'){ dlcViewerClose(); return; }
        if(t.tagName==='VIDEO'){ return; }
        if(t.closest&&t.closest('button'))return;
        if(t.closest&&t.closest('.dlvcap'))return;
        dlcViewerClose();
      });
    }
    var dvc=$('#dlvclose');if(dvc)dvc.onclick=function(e){e.stopPropagation();dlcViewerClose();};
    /* v5.13.15：#dlvprev/#dlvnext 改由 dlcVideoPaint() 统一绑到 dlcVideoStep，
       这里不再重复绑定 —— 旧代码绑的是 dlcViewerStep（图片查看器），
       而 #dlv 现在只放视频；两处都绑同一个元素只会互相覆盖。
       v5.13.19：#dlvprev/#dlvnext 这两个按钮本身已删除（用户要求去掉贴浏览器
       窗口最边缘的那套），相关绑定代码一并移除。 */
    /* ===== v5.13.15 全屏接管 =====
       用户要求切换按钮「视频里面和视频外分别要有」，原因正是
       「视频全屏的话，视频外就看不到了」。
       但原生全屏只让 <video> 自己铺满，它的兄弟节点（包括我们
       放在 wrap 里的按钮）都不在全屏子树里 → 同样看不到。
       所以：让**容器** #dlvvidwrap 进全屏，按钮作为容器子节点才留得住。
       若浏览器/用户点了 video 自带的全屏键，这里纠正过来。 */
    function dlcTakeOverFs(){
      var el=dlcFsEl(), v=$("#dlvvideo");
      /* 若某些浏览器忽略 controlslist，video 仍自己全屏了：
         这里**不要** exit 后再异步请求 —— 异步那一下已脱离用户手势，
         会被拒绝，等于把已经成功的全屏也弄没了。
         保持现状（画面全屏可用），只记一条日志，下次进层时按钮仍在。 */
      if(el && v && el===v){
        lgDbg("dlc","video 元素自身进入全屏，切换按钮暂不可见（可用 Esc 退出）",{fsEl:String(el.tagName)});
      }
      /* 进出全屏都要重算适配：全屏时清掉内联尺寸交给 CSS，退出后按真实比例重算 */
      /* 退出全屏后重算：带上当前项的已知比例，元数据未到也不会塌 */
      var cur=dlcVideoList()[DLV_VIDX]||{};
      setTimeout(function(){ dlcVideoFit(cur.w, cur.h); },80);
    }
    document.addEventListener('fullscreenchange',dlcTakeOverFs);
    document.addEventListener('webkitfullscreenchange',dlcTakeOverFs);
    document.addEventListener('keydown',function(e){
      var box=$("#dlv"); if(!box||!box.classList.contains("show"))return;
      /* v5.13.28：Tab 切换「视频属性」面板（与图片看图同款）。全屏时 video 控制条自己用 Tab，
         所以只在非全屏拦截；输入框内也放行。 */
      if(e.key==="Tab"){
        var tag=(e.target&&e.target.tagName)||'';
        if(tag==="INPUT"||tag==="TEXTAREA")return;
        if(dlcFsEl())return;                 // 全屏里交给 video 原生 Tab 行为
        e.preventDefault();toggleVidInfo();return;
      }
      /* 视频模式：←/→（与图标一致）以及 ↑/↓ 都切视频；Esc 先退出全屏，再退出查看层 */
      if(e.key==="Escape"){
        if(dlcFsEl()){ e.preventDefault(); dlcExitFs(); return; }
        e.preventDefault(); dlcViewerClose(); return;
      }
      if(e.key==="f"||e.key==="F"){ e.preventDefault(); if(dlcFsEl())dlcExitFs(); else dlcEnterFs(); return; }
      if(e.key==="ArrowUp"||e.key==="ArrowLeft"){ e.preventDefault(); dlcVideoStep(-1); }
      else if(e.key==="ArrowDown"||e.key==="ArrowRight"){ e.preventDefault(); dlcVideoStep(1); }
    });
    /* v5.8.2：放大后拖动平移 + 滚轮缩放（与图文页完全同一套手感） */
    document.addEventListener('mousemove',function(e){
      if(!DLV_DRAG)return;
      var dx=e.clientX-DLV_DRAG.x, dy=e.clientY-DLV_DRAG.y;
      if(Math.abs(dx)>3||Math.abs(dy)>3)DLV_MOVED=true;
      DLV_PX=DLV_DRAG.px+dx;DLV_PY=DLV_DRAG.py+dy;
      dlvApplyTransform();
    });
    document.addEventListener('mouseup',function(){
      if(!DLV_DRAG)return;
      DLV_DRAG=null;
      var im=dlvImgEl();
      if(im&&DLV_ZOOM)im.style.cursor='grab';
    });
    (function(){
      var box=$('#dlv');
      if(!box)return;
      box.addEventListener('wheel',function(e){
        if(!box.classList.contains('show'))return;
        if(!dlvImgEl())return;                    // 视频不拦截滚轮
        e.preventDefault();
        if(!DLV_ZOOM)return;
        var k=e.deltaY<0?1.12:1/1.12;
        DLV_SCALE=Math.max(1,Math.min(8,DLV_SCALE*k));
        dlvApplyTransform();
      },{passive:false});
    })();
    /* v5.5.2：header「UP收藏集」按钮——从本页已抓到的动态里找收藏集传送门，直接进收藏集视图 */
    var hd=$('#hdrDlc');
    if(hd){
      /* v5.6.0：查找顺序改为「本页数据 → opener DOM/缓存 → 输入框兜底」，
         并把等待窗口拉长、支持重复点击重试。v5.5.x 只问 opener 且 1.5 秒就判负，
         而外层那条回执因 OPENER_ORIGIN 未定义直接抛错，等于永远失败。 */
      hd.onclick=function(){
        DLC_USER_OPEN=true;   // v5.10.6：用户主动打开了收藏集
        /* v5.7.0：外层抓列表时已经把收藏集线索收齐了，优先直接用清单（可能是多个）。
           v5.7.1：回到「上次看的那个」，并且**每次都重新拉卡面**——
           因为 backToPosts 会把 #dlcgrid 清空，不重拉就是一片空白。 */
        if(DLC_LIST&&DLC_LIST.length){
          var pick=null;
          for(var q0=0;q0<DLC_LIST.length;q0++){
            if(String(DLC_LIST[q0].actId)===String(DLC_CUR)){pick=DLC_LIST[q0];break;}
          }
          if(!pick)pick=DLC_LIST[0];
          actDlcView(true);
          dlcSelect(pick.actId,pick.lotteryId,pick.name||'');
          return;
        }
        var local=dlcFindLocal();
        if(local){
          actDlcView(true);fetchDlc(local.actId,local.lotteryId);
          return;
        }
        /* v5.11.6 用户要求：查找期间**不切视图**，也不往收藏集网格塞「查找中」占位块。
           整个查找过程静默进行：进度/异常只写控制台，按钮文字给一点即时反馈；
           查到才进收藏集视图，查不到就复原按钮，绝不跳转、绝不弹窗。 */
        lgDbg('dlc-discover', '开始查找该UP的收藏集', { mid: String(SCOPED||'') });
        hd.textContent='查找中…';
        /* ===== v5.11.3 关键修复：主动触发「全量补详情」 =====
           为什么需要：收藏集链接常在正文**中段**，而 candidates 队列只收
           content 首行摘要命中关键词的帖子 → 大量带收藏集的帖被漏掉。
           个人空间入口之所以能拿到几十个，是因为那边恰好开了
           「隐藏无标题/按评论筛」→ needFullEnrich() 为真 → 走了全量补全。
           动态页入口没开那些开关 → 只补了几条 → 只找到 1 个收藏集。
           现在：点「UP收藏集」时无条件触发一次全量补全，
           让两个入口走完全相同的路径。 */
        if(window.opener){
          sendHost({type:'biliAggSuEnrichAll',mid:String(SCOPED||'')});
        }
        var settled=false;
        function finish(d){
          if(settled)return;settled=true;
          hd.textContent='UP收藏集';
          /* v5.11.6：只有真的查到才切到收藏集视图 */
          if(d){actDlcView(true);fetchDlc(d.actId,d.lotteryId);return;}
          /* ===== v5.11.6 用户要求：查不到收藏集时【不跳转、不切视图、不弹任何东西】=====
             原来这里会 actDlcView(true) 把用户从图文拽进收藏集空页，还在 #dlcgrid 里塞一大段
             「没能自动找到收藏集链接」的说明（就是用户截图里那股突兀文字）。
             现在：保持图文视图不动，只复原按钮文字，具体原因全部 console.error 输出。 */
          DLC_USER_OPEN=false;                 // 本次没成功，复位「用户正在等」标记
          lgErr('dlc-discover', '没有自动找到收藏集链接：保持当前图文视图不做跳转', {
            mid: String(SCOPED||''),
            hint: '常见原因：这条动态不在 B站页面当前视口里（动态列表会回收 DOM）、本页还没抓到该UP的图文、或该UP确实没有收藏集。' +
                  ' 可手动粘贴链接（…/digital-card/home?…act_id=数字&lottery_id=数字）到页面内输入框。',
          });
        }
        if(window.opener){
          sendHost({type:'biliAggDlcDiscover',mid:String(SCOPED||'')});
          /* v5.6.1：窗口 4s → 15s。API 兜底要翻列表 + 逐条查详情（实测用户这条在第 2 页），
             4 秒必然来不及；期间任何一次回执都会立刻 settle，不会让用户白等。 */
          setTimeout(function(){
            /* v5.6.1：外层还在查（progress 一直在来）就不要判负——否则 15 秒弹"没找到"，
               而外层其实还在翻，用户会以为结束了。只有 DLC_ACTIVE 为假才收尾。 */
            if(!DLC_ACTIVE) finish(dlcFindLocal());
          },15000);
          lgDbg('dlc-discover', '已向 B站页面请求查找（15s 内无结果则静默放弃）');
        }else{
          finish(null);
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
    if(!window.opener){lgErr('refresh', '没有 opener，请从B站页面重新打开本页');return;}
    busy=true;noMore=false;autoFilled=0;isRefreshRound=true;
    /* v5.12.1：这是**用户主动点刷新**，此时清空显示序号是合理的（他要看最新排序）。
       除此之外任何地方都不重置 SHOW_SEQ —— 那是"卡片乱动"的源头。 */
    resetShowOrder();
    SHOWN_IDS=Object.create(null);
    $('#refresh').disabled=true;$('#more').disabled=true;
    setStatusHtml('<span class="spin"></span> 正在抓取…');
    // 单UP页刷新只重抓该UP全部历史，不走主 feed
    if(SCOPED){
      beginSuRound();
      SU.state='loading';SU.err='';renderTail();
      setStatusHtml('<span class="spin"></span> 正在重新抓取该UP的全部历史图文…');
      /* v5.7.0：刷新会重新翻列表，旧清单先清掉，避免拿到过期的收藏集 */
      DLC_LIST=[];DLC_CUR='';renderDlcChips();
      /* v5.13.5：刷新是用户主动重来，必须清掉「已确认」标记，
         否则新用户第一次没收到回执就以为已成功，之后再也不重试。 */
      _suConfirmed=false;
      requestAuthorFetch();return;
    }
    sendHost({type:'biliAggRefresh'});
  }
  /* v5.13.10：busy 超时看门狗。
     问题：requestMore 置 busy=true 后，只有外层回 done 才会在 apply() 里释放。
     如果外层因为任何原因不回应（isOurAgg 认不出窗口、页面切后台、请求异常被吞），
     busy 就永久为 true —— 之后滚动、点击「加载更多」全部被 if(busy) 挡掉，
     表现就是「加载了一小部分，后面再也不加载」。这是最难查的一类：没有任何报错。
     对策：每次请求给 20 秒看门狗；超时若仍 busy，强制释放并提示。 */
  var moreWatchdog=0;
  function armMoreWatchdog(){
    clearTimeout(moreWatchdog);
    moreWatchdog=setTimeout(function(){
      if(!busy)return;
      busy=false;
      try{ $('#more').disabled=!!noMore; }catch(e){}
      lgErr('more','加载超时未收到回应，已强制解除忙状态',{waited:20000});
      if(!SCOPED) setStatus('加载超时 · 可点「加载更多」重试，或刷新页面');
    },20000);
  }
  function clearMoreWatchdog(){ clearTimeout(moreWatchdog); moreWatchdog=0; }
  function requestMore(){
    if(PAUSED){setStatus(pauseStatusText());return;}   // v5.8.1
    if(busy||noMore)return;
    /* v4.6.0：单UP页是一次性抓完该UP全部历史的，没有"加载更多"。
       之前这里仍会向主页发 biliAggMore，导致主页去抓**主 feed**，
       把全站内容灌进单UP页 —— 这是"没完全实现目标"的直接原因之一。 */
    if(SCOPED){setStatus('该页已抓取全部历史图文');return;}
    if(!HOST&&!window.opener){lgErr('more', '没有可用宿主窗口，请从B站页面重新打开本页');return;}
    busy=true;$('#more').disabled=true;setStatusHtml('<span class="spin"></span> 加载更多中…');
    armMoreWatchdog();
    sendHost({type:'biliAggMore'});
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
  /* ===== v5.9.4 「需要全量补全详情」判定 =====
     为什么必须：列表接口 opus/feed/space 没有 title 字段，60 条 content 全非空，
     无法区分「真无标题」和「未补全」。所以只要用户开了任何依赖标题/评论的规则，
     就必须把全部帖子的详情补全，否则这些规则对未补全的帖永远失效
     —— 这正是「无法过滤无标题」的根因。 */
  /* ===== v5.11.3 用户要求：单UP页的收藏集收集自成一路，不吃过滤设置 =====
     原来：needFullEnrich() 只看 hideNoTitle / minCmtOn 两个**过滤开关**，
           开了才全量补详情 → 才能扫出所有收藏集。
     后果：同样是「某UP的图文页」，
           · 从个人空间进（那次恰好开着过滤）→ 全量补 → 找到几十个收藏集
           · 从动态页进（没开过滤）→ 只补首屏 8 条 → 只找到 1 个
           两个入口本应完全一样，却被一个无关的过滤开关决定了结果。
     现在：单UP页（SCOPED）**无条件**全量补详情 —— 收藏集发现是这一页的核心能力，
           不该受「隐藏无标题/按评论筛」这类过滤开关影响。
           主 feed 仍按原逻辑（那边不需要扫收藏集）。 */
  function needFullEnrich(){
    if (SCOPED) return true;                       // 单UP页：永远全量
    return !!(cfg.hideNoTitle || cfg.minCmtOn);
  }
  function syncLoadCfg(){
    if(!HOST)return;
    try{
      /* UP图文页不发 batchPages —— 它走 fetchAuthorAll（按 suMaxPages 翻到底），
         跟主页的「一次拉几页」无关；发过去会把动态图文页的设置改掉（跨页泄漏）。 */
      sendHost({type:'biliAggLoadCfg',
        batchPages:SCOPED?undefined:Math.max(1,Math.min(10,+(cfg.batchPages||3))),
        autoRefreshMin:+(cfg.autoRefreshMin||0),
        /* UP 图文页：这两个参数只作用于本 mid 的抓取，不影响主聚合页 */
        scope:SCOPED?String(SCOPED):'',
        suDelay:Math.max(0,Math.min(5000,+(cfg.suDelay||300))),
        suMaxPages:+(cfg.suMaxPages||0),   // 0=无限制，抓到该UP全部历史图文
        /* v5.9.4：开了「隐藏无标题 / 按评论筛」就必须全量补详情，
           否则这两条规则对未补全的帖永远失效。 */
        fullEnrich:needFullEnrich()?1:0});
    }catch(e){}
  }
  function setStatus(s){$('#status').textContent=s;}
  /* v5.5.1：设状态并允许内嵌 spinner HTML；调用方必须自行 esc 用户输入部分 */
  function setStatusHtml(s){var e=$('#status');if(e)e.innerHTML=s;}

  /* ===== v5.8.1 抓取暂停 =====
     用户："在文字末尾创建一个暂停键…当我觉得够了，我就点击暂停就不会进行接下来的抓取动作"
     暂停必须真的掐断三条链路，缺一条都会"还在偷偷跑"：
       ① 内层滚动懒补（lazyPump）—— 本地判断，直接 return
       ② 内层自动补水位（requestMore 链式）—— 同上
       ③ 外层翻页 / 详情调度 / 收藏集线索核实 —— postMessage 通知，由外层自己停
     恢复时不是"重启一轮"，而是接着刚才的进度继续。 */
  var PAUSED=false;
  function pauseStatusText(){
    return '⏸ 已暂停抓取 · 已抓到的照常能看，点「继续」接着抓';
  }
  function setPaused(on){
    PAUSED=!!on;
    var b=$('#pausefetch');
    if(b){
      b.textContent=PAUSED?'继续':'暂停';
      b.classList.toggle('on',PAUSED);
      b.hidden=false;
    }
    sendHost({type:'biliAggPause',paused:PAUSED});
    if(PAUSED){
      setStatus(pauseStatusText());
      if(typeof renderTail==='function')renderTail();
    }else{
      lazyPending=false;
      try{ if(typeof lazyPump==='function')lazyPump(); }catch(e){}
      if(typeof syncScopedStatus==='function')syncScopedStatus();
      if(typeof renderTail==='function')renderTail();
      setStatus(SCOPED?'已继续抓取…':'已继续抓取…');
    }
    if(typeof syncPauseBtn==='function')syncPauseBtn();
  }
  /* 暂停键只在「还能继续抓」时露出：还在翻页 / 还在补详情 / 懒补没完 */
  function syncPauseBtn(){
    var b=$('#pausefetch');if(!b)return;
    var canFetch=(SU.state==='loading'||SU.state==='enriching'||SU.state==='lazy')||
                 (typeof busy!=='undefined'&&busy)||
                 (typeof noMore!=='undefined'&&!noMore);
    b.hidden=!(canFetch||PAUSED);
  }
  (function(){
    var b=$('#pausefetch');
    if(b)b.onclick=function(){setPaused(!PAUSED);};
  })();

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
      /* v5.11.6：底部只留一个中性状态，不把错误原文铺在页面上；详情看控制台 */
      cls+='error';
      txt='⚠ 抓取已停止 · 已抓 '+(SU.fetched||0)+' 条（第 '+(SU.page||0)+'/'+(SU.maxPages||'?')+' 页）· 详情见控制台';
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
    /* v5.6.1：这里原来用 setStatus(textContent) 却传了 HTML，转圈图标被当文本显示成
       "<span class="spin"></span> 正在补全…"（v5.5.1 修过同类 bug，这处漏了）。改用 setStatusHtml。 */
    syncPauseBtn();   // v5.8.1：状态一刷新就重算暂停键显隐
    var spin='<span class="spin"></span> ';
    setStatusHtml(SU.state==='done'
      ?('该UP全部历史图文已抓取完毕 · 共 '+SU.fetched+' 条 · 显示 '+shown+' 条')
      :(SU.state==='enriching'
        ?(spin+'正在补全图片与发布时间 · '+SU.enrichDone+'/'+SU.enrichTotal+' 条')
        :(SU.state==='error'
          ?('抓取已停止 · 已抓 '+SU.fetched+' 条')
          :(spin+'正在抓取该UP的全部历史图文… · 已抓 '+SU.fetched+' 条 · 显示 '+shown+' 条'))));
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
    if(PAUSED)return;                      // v5.8.1：用户点了暂停，懒补不再发请求
    if(lazyPending)return;                 // 在途，等回执
    var ids=lazyTargets();
    if(!ids.length){
      clearTimeout(lazyWatchT);
      renderTail();                        // 全补完，tail 显示「详情已全部补全」
      return;
    }
    lazyPending=true;
    sendHost({type:'biliAggSuEnrich',mid:String(SCOPED),ids:ids.slice(0,LAZY_BATCH)});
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
    if(PAUSED)return;                      // v5.8.1：暂停期间不排期，恢复时 setPaused 会重新踢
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
          if(id){
        lazyVis[id]=1;hit=true;
        /* v5.13.3：lazyVis 只在内存，但浏览上千条后无上限增长。
           超过 LAZYVIS_MAX 时丢最早的一批（它们多半早已补全，保留也无用）。 */
        if(Object.keys(lazyVis).length>LAZYVIS_MAX)evictOldest(lazyVis, LAZYVIS_MAX);
      }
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
  /* v5.13.5：抓取请求的「回执确认」状态。
     必须定义在 onSuMsg 之前 —— onSuMsg 会在首次 su 消息到达时立刻调用 markSuConfirmed，
     若状态变量声明在后面，那时它是 undefined（var 提升只提名字不提值）。 */
  var _suConfirmTimer=0, _suConfirmed=false;
  function markSuConfirmed(){
    _suConfirmed=true;
    if(_suConfirmTimer){ clearTimeout(_suConfirmTimer); _suConfirmTimer=0; }
  }
  function onSuMsg(d){
    if(String(d.mid||'')!==String(SCOPED))return;
    /* 收到任何本UP的进度回执 ⇒ 说明 B站主页**确实在处理**，
       立刻停止重发。这是「请求真的送达」的唯一可靠证据。 */
    markSuConfirmed();
    /* 'lazy' 是滚动补全的回执：**必须在这里 return**。
       主状态（loading/enriching/done/error）由抓取流程管，lazy 只带计数回来；
       若让它继续往下走，SU.state 会被写成 'lazy'，tail 直接退回「等待主页传输数据」。
       （v4.8.1 打补丁时就漏了这行 return，症状一模一样。） */
    if(d.state==='lazy'){
      if(d.latestTs)SU.latestTs=d.latestTs;   // 补出真实时间后要能把「待补全」刷成实际时间
      onLazyReply(d);   // 泵/看门狗/风控等待都在里面（riskStop 必须赋值不能累积 OR）
      return;
    }
    /* v5.11.6：单UP页抓取中断 → 错误原文只进控制台，页面只留中性状态 */
    if(d.state==='error'){
      lgErr('su','该UP图文抓取中断',{ mid:String(SCOPED||''), page:d.page, maxPages:d.maxPages,
        fetched:d.fetched, err:String(d.err||'') });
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
    /* v5.11.7：阈值 2 → 8。原来 2px 的微小位移也会 scrollBy，
       首屏卡片墙在详情补全期间每帧都有 2~3px 的抖动，被这个阈值放大成"一直有小幅滚动"，
       看起来就是卡片在眼前晃。8px 以内视为正常排布变化，不动滚动条。 */
    if(Math.abs(dy)>8)window.scrollBy(0,dy);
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
    /* ===== v5.11.7 「第一排一直晃」的最大元凶就在这里 =====
       单UP页每翻一页、每补完一批详情，外层都会 push 一次**完整快照**，
       内层走 apply(replace=true)。旧代码一看到 replace 就当作"换了一批数据"，
       于是清掉布局签名 → renderCards 走完整重排 → **第一排整排换脸**。
       实测一分钟能发生十几次，视觉上就是"卡片在眼前晃、不停留"。

       现在改成按**集合关系**判断：
         · 新快照包含旧快照的全部 id（只增不减）→ 是同一份数据在长大 → 不重排；
         · 旧 id 丢失（刷新 / 切UP / 过滤后数据整批换）→ 才重排一次。 */
    var prevIds=LAST_IDS, nextIds=Object.create(null);
    (ALL||[]).forEach(function(x){nextIds[String(x.id)]=1;});
    var grew=(function(){
      if(!prevIds)return false;                 // 首次：要走一次完整重排（正常渲染）
      var oldKeys=Object.keys(prevIds);
      for(var i=0;i<oldKeys.length;i++){ if(!nextIds[oldKeys[i]])return false; }
      return true;                              // 旧的全在 → 只是长大了
    })();
    LAST_IDS=nextIds;
    if(!grew||fromCache){
      /* v5.12.1：只有「数据整批换了」（刷新 / 切UP / 旧 id 丢失）才允许重判。
         单UP页每翻一页、每补一批详情都会 push 完整快照，但旧 id 全在 ⇒ grew=true，
         这里不执行 —— 于是布局签名与显示序号都保持原样，卡片一个都不挪。
         （之前无条件清 data-lsig + resetShowOrder，等于每批推送都整墙重排一次。） */
      var cg0=document.querySelector('#grid .cardgrid');
      if(cg0)cg0.removeAttribute('data-lsig');
      SHOWN_IDS=Object.create(null);            // 数据整批换了，粘住策略随之重置
      /* 不重置 SHOW_SEQ：序号只增不减，墙上的卡保持原位。
         真要清空位置，只在用户主动点刷新时做（见 doRefresh）。 */
    }
    render();
    if(anchor)restoreAnchor(anchor);   // 增量更新后把视口钉回原来那张卡
    if(done){
      busy=false;noMore=!!more;$('#refresh').disabled=false;$('#more').disabled=noMore;
      /* v5.13.10：收到 done 就清看门狗，避免已成功还弹超时提示 */
      if(typeof clearMoreWatchdog==='function')clearMoreWatchdog();
      // 单UP页按过滤后的条数报数，否则显示「共4条」但只有2张卡，看着像丢了内容
      var shown=SCOPED?visiblePosts().length:ALL.length;
      /* 单UP页：顶部一行只报进度，「到底/加载中/中断」由列表底部 tail 负责 ——
         两处分工，不要都写完整句子（用户反馈过顶栏那行滚到底就看不见了）。 */
      if(SCOPED){syncScopedStatus();renderTail();}
      else setStatus(noMore?('共 '+shown+' 条图文 · 已到底'):('共 '+shown+' 条图文 · 继续下滑将自动加载更多'));
      syncPauseBtn();   // v5.8.1：主聚合页也显示暂停键（翻页/详情同样能停）
      /* 链式补水位：一批回来立刻量缓冲，还没到 HIGH_WATER 就接着抓，
         直到够了或到底或超上限。这是自适应模型的执行端 ——
         不关心"这批抓了多少条"，只关心"现在够不够几屏"。 */
      /* 刷新后把视口带回顶部，让用户看到新拉到的内容。
         只在本轮是"刷新"（而不是"加载更多"）时做，避免打断阅读。 */
      if(isRefreshRound){
        isRefreshRound=false;
        try{window.scrollTo(0,0);}catch(e){}
      }
      /* ===== v5.13.10 【修「加载一部分就不加载了」—— 第二个真因】=====
         旧逻辑只有「水位够了」才把 autoFilled 归零。如果连续多批都判「水位不够」
         （页面很短、或卡片把高度撑得很高、或 MAX_BUFFER 挡着），
         autoFilled 会一路涨到 MAX_CHAIN(16)，之后**永久不再自动补取** ——
         表现就是「加载了一小部分，后面怎么滚都不加载」。

         新逻辑拆成两件事：
           · 自动链式补取有上限（防死循环），但到上限后**归零重来**，
             不是永久锁死；
           · 用户主动滚动时，只要还没到底（!noMore），就一定允许再抓一批 ——
             这个不受 autoFilled 限制（用户意图优先）。
         同时给状态栏一句实话：如果因为缓冲上限不自动抓了，告诉用户「下滑继续加载」。 */
      if(!noMore){
        autoFilled++;
        var water=remainScreens();
        var canAuto=(autoFilled<MAX_CHAIN) && (water<WATER_HIGH()) && (water<MAX_BUFFER());
        if(canAuto){
          // 越接近见底越急：缓冲不到半屏时不等，否则给点喘息让渲染落定
          var delay=water<0.5?0:120;
          setTimeout(function(){if(!busy&&!noMore)requestMore();},delay);
        }else{
          /* v5.13.10：到上限就归零重来，绝不永久锁死。
             否则一旦连撞 MAX_CHAIN 次「水位不够」，这条页就再也不自动加载了。 */
          if(autoFilled>=MAX_CHAIN) autoFilled=0;
          /* 还有更多但没自动抓 → 状态栏明确告诉用户可以下滑（而不是让人干等） */
          if(!noMore && !SCOPED){
            setStatus('共 '+ALL.length+' 条图文 · 继续下滑将自动加载更多');
          }
        }
      }
    }
  }
  window.addEventListener('message',function(e){
    var d=e.data;if(!d||typeof d!=='object')return;
    /* ===== v5.13.6 【多层套娃：B 请求 A，A 必须转发给真正的 B站主页】=====
       现象：在「UP图文」页的卡片上再点「图文」，新开的第 3 层窗口一直 0 条、不加载。
       实测根因（真机三层复刻确认）：
         · 窗口链是 B(第3层) → A(第2层) → H(B站主页)；
         · 但 **B 读 window.opener.opener 得到 null** —— 浏览器安全模型不允许
           隔层访问祖先，它只交出直接 opener；
         · 于是 B 的 hostChain() 只有 [A]，请求只发到 A；
         · 而 A 是聚合页，没有 biliAggAuthorFetch 处理器 → 什么都不做 → B 永远 0 条。
       修法：内层（聚合页）收到「自己处理不了的请求」时**向上转发给它的 opener**。
       这正是 A 该做的事：它是中间层，本来就该当传声筒。
       安全性：只有 isAncestor(e.source) 通过（即来自我们自己的子窗口）才转发，
       外部页面无法触发；转发目标只用 window.opener，不扩大信任面。 */
    if(!isAncestor(e.source))return;

    /* ===== v5.13.6 中间层转发（解决「套娃后第 3 层永远 0 条」）=====
       A 作为中间层，要做两件事：
         ① 收到子窗口 B 的请求 → 向上转给 H（B站主页）；
         ② H 把数据推回给 A 时 → A 再转发给 B。
       注意：**不能**试图把 B 的窗口引用塞进消息里带给 H ——
       postMessage 用结构化克隆，Window 对象无法跨窗口传递（实测拿到 null）。
       所以只能逐层接力。这里维护 RELAY_SUBS：谁向我请求过，就把回执转给谁。 */
    var RELAY_TYPES={
      'biliAggAuthorFetch':1, 'biliAggRefresh':1, 'biliAggMore':1,
      'biliAggOrderMode':1, 'biliAggLoadCfg':1, 'biliAggPause':1,
      'biliAggSuEnrich':1, 'biliAggSuEnrichAll':1, 'biliAggDlcDiscover':1,
      'biliAggDlcFetch':1, 'biliAggDlcNameFetch':1, 'biliAggDlcDownload':1,
      'biliAggLike':1, 'biliAggComments':1, 'biliAggReply':1
    };
    /* 需要向子窗口转发回去的「数据/回执」类型 */
    var RELAY_BACK={
      'biliAggData':1, 'biliAggSu':1, 'biliAggStatus':1, 'biliAggDlcList':1,
      'biliAggDlcProgress':1, 'biliAggDlcResult':1, 'biliAggDlcDiscoverResult':1,
      'biliAggDlcNameResult':1, 'biliAggLikeResult':1, 'biliAggCommentsResult':1,
      'biliAggReplyResult':1
    };
    if(RELAY_TYPES[d.type]){
      try{
        if(window.opener){
          window.opener.postMessage(Object.assign({}, d, {__forwardedBy:1}), '*');
          lgDbg('relay','↑ 已把 '+d.type+' 转给上层 B站页面',{mid:String(d.mid||SCOPED||'')});
        }
      }catch(err){
        lgErr('relay','向上转发失败',{type:String(d.type),err:String(err&&err.message||err)});
      }
      /* 记下这个子窗口：H 回推数据时要转给它 */
      try{
        if(!window.__RELAY_SUBS)window.__RELAY_SUBS=[];
        if(window.__RELAY_SUBS.indexOf(e.source)<0)window.__RELAY_SUBS.push(e.source);
      }catch(err2){}
      /* 不 return：本层可能也要处理（如 Pause 更新自己的按钮） */
    }

    /* ② 反向：H 把数据/回执推给 A 时，A 要转给向它请求过的子窗口 B。
       判据：消息来自 A 的 opener（即 H），且类型属于「数据/回执类」。 */
    if(RELAY_BACK[d.type]){
      var fromUpper=false;
      try{ fromUpper = (window.opener && e.source===window.opener); }catch(err3){ fromUpper=false; }
      if(fromUpper && window.__RELAY_SUBS && window.__RELAY_SUBS.length){
        for(var ri=0;ri<window.__RELAY_SUBS.length;ri++){
          var sub=window.__RELAY_SUBS[ri];
          var alive=false;
          try{ alive = sub && !sub.closed; }catch(err4){ alive=false; }
          if(!alive){ window.__RELAY_SUBS.splice(ri,1); ri--; continue; }
          try{
            sub.postMessage(d, '*');
            lgDbg('relay','↓ 已把 '+d.type+' 转给下层聚合页',{mid:String(d.mid||SCOPED||'')});
          }catch(err5){
            lgErr('relay','向下转发失败',{type:String(d.type),err:String(err5&&err5.message||err5)});
          }
        }
      }
    }

    /* v5.7.0：外层翻列表时抓到的收藏集清单（可能多个）→ 渲染切换条 */
    if(d.type==='biliAggDlcList'){
      /* v5.13.15：守卫不通过时不再静默丢弃 —— 这类「消息到了但没人处理」
         正是之前「卡住不出内容」最难查的原因（postMessage 成功、无任何报错）。 */
      if(SCOPED&&String(d.mid||'')!==SCOPED){
        lgErr('dlc-list','清单 mid 与本页作用域不符，已忽略',{pageScoped:String(SCOPED),msgMid:String(d.mid||''),count:(d.list||[]).length});
        return;
      }
      if(!mergeDlcList(d.list)) lgDbg('dlc-list','清单为空，未更新',{msgMid:String(d.mid||'')});
      return;
    }
    /* v5.6.1：外层查找进度（列表翻到第几页 / 查了几条详情），让用户知道还在动 */
    if(d.type==='biliAggDlcProgress'){
      /* ===== v5.10.6 修「滚动滚动着自己跳到收藏集」=====
         原来这里无条件 actDlcView(true)：只要外层还在查进度，就把视图强行切走。
         用户根本没点「UP收藏集」，只是在正常滚动图文，就会被反复拽进收藏集页。
         现在只有「用户确实主动点了」才切视图（DLC_USER_OPEN 由点击时置位）。 */
      /* v5.11.6 用户要求：查找进度一律静默 —— 不切视图、不写页面文字，
         只更新按钮状态（仅当他确实点过「UP收藏集」）并把进度打到控制台。 */
      lgDbg('dlc-discover', '查找进度：' + String(d.text||''), { mid: String(SCOPED||'') });
      if(!DLC_USER_OPEN) return;      // 没主动点过 → 完全静默
      var hd2=$('#hdrDlc');if(hd2)hd2.textContent='查找中…';
      return;
    }
    /* v5.5.8：外层从B站页面DOM扫到的收藏集链接 → 当前页内切收藏集标签并抓取 */
    if(d.type==='biliAggDlcDiscoverResult'){
      var hd3=$('#hdrDlc');if(hd3)hd3.textContent='UP收藏集';   // 复位按钮文字
      /* v5.11.5：清单合并统一走同一个函数，避免这里覆盖掉已回填的名字 */
      if(Array.isArray(d.list)&&d.list.length) mergeDlcList(d.list);
      /* ===== v5.11.4 修「浏览图文时突然跳到收藏集」=====
         v5.10.6 我只给 biliAggDlcProgress 加了 DLC_USER_OPEN 守卫，
         **漏了这条同类的 biliAggDlcDiscoverResult** —— 它依然无条件 actDlcView(true)。
         后果：用户点了「UP收藏集」→ 等回执期间又点了「返回图文」（DLC_USER_OPEN 复位）→
               回执此时到达 → 又把他强行拽回收藏集页。
         另外这条回执可能因网络延迟在很久之后才到，此时用户早已在正常浏览图文。
         现在：只有「用户当前确实在等这个结果」才切视图。
           · DLC_USER_OPEN 为真（他点过、还没返回）→ 切
           · 否则只更新清单/名字，不动视图 */
      if(d.ok&&d.actId&&d.lotteryId){
        if(!DLC_USER_OPEN){
          /* 不在等他 → 静默记下，不抢视图 */
          DLC_PENDING_RESULT={actId:d.actId,lotteryId:d.lotteryId};
          return;
        }
        actDlcView(true);
        var nm='';for(var li=0;li<DLC_LIST.length;li++){if(String(DLC_LIST[li].actId)===String(d.actId)){nm=DLC_LIST[li].name||'';break;}}
        fetchDlc(d.actId,d.lotteryId,nm);
        /* v5.10.9：把其余没名字的收藏集名字也拉回来，切换条才能显示真实名 */
        setTimeout(prefetchDlcNames, 600);
      }else{
        /* ===== v5.11.6 用户要求：没找到 = 完全静默 =====
           不弹窗、不跳转、不切视图、不在页面上写任何字，只 console.error 说明原因。 */
        DLC_USER_OPEN=false;
        lgErr('dlc-discover', '未找到收藏集链接（保持当前视图）', {
          mid: String(SCOPED||''),
          reason: d.reason || 'not-found',
          hint: '可手动把 …/digital-card/home?…act_id=数字&lottery_id=数字 粘到页面内输入框。',
        });
      }
      return;
    }
    /* v5.10.9：静默回传的收藏集名字（预取用），只更新 chip，不动当前视图 */
    if(d.type==='biliAggDlcNameResult'){
      if(d.ok && d.actId && d.name){
        for(var ni=0;ni<DLC_LIST.length;ni++){
          if(String(DLC_LIST[ni].actId)===String(d.actId)){DLC_LIST[ni].name=d.name;break;}
        }
        renderDlcChips();
      }
      return;
    }
    /* v5.5.0 收藏集数据回传 */
    if(d.type==='biliAggDlcResult'){
      var hd4=$('#hdrDlc');if(hd4)hd4.textContent='UP收藏集';
      /* v5.9.0：把外层回传的诊断信息存下来，失败时渲染成可读面板 */
      DLC_LAST_DIAG = d.diag || null;
      if(!d.ok){
        DLC_ITEMS=[];
        /* v5.9.6：给这个 chip 打红点，用户切走再回来也知道它是坏的。
           原因按诊断阶段压缩成短语，鼠标悬停能看到。 */
        var badReason='打不开';
        if(d.diag){
          var st=d.diag.stage;
          badReason = st==='api' ? ('接口 '+(d.diag.code==null?'失败':d.diag.code))
                    : st==='no-data' ? '无数据'
                    : st==='empty-list' ? '没有卡片'
                    : st==='param' ? '参数不对'
                    : st==='request' ? '请求失败'
                    : '打不开';
        }
        markDlcBad(DLC_CUR, badReason);
        /* ===== v5.11.6 用户要求：收藏集打不开时【不切视图、不弹窗、不往页面塞诊断文字】=====
           原来这里 renderDlcDiag() 把整张诊断面板写进 #dlcgrid（用户截图里的那段说明文字），
           并且失败常伴随 actDlcView(true) 把人拽进收藏集空页。
           现在：当前在收藏集视图就只留一行极简「打不开」+ chip 红点（悬停看原因），
                当前在图文视图就什么都不动；完整诊断一律 console.error。 */
        lgErr('dlc', '收藏集打不开', { actId: String(DLC_CUR||''), err: d.err || '', diag: d.diag || null });
        if(DLC_ACTIVE){
          var gg=$('#dlcgrid');
          if(gg)gg.innerHTML='<div style="padding:18px;color:var(--mut);line-height:1.7">该收藏集打不开（原因见控制台）</div>';
          dlcTogglePaste(true);   // 已在该视图内，露出粘贴行便于手动纠正；不跳转、不弹窗
        }
        return;
      }
      /* v5.9.6：加载成功 → 清掉该 chip 的红点 */
      markDlcBad(DLC_CUR, '');
      DLC_ITEMS=(d.items||[]).slice(0);
      /* v5.7.0：捞到真实收藏集名后回填到切换条，chip 上显示的就是「歌予梦恋」而不是 UP 名 */
      if(d.name&&DLC_CUR){
        for(var ci=0;ci<DLC_LIST.length;ci++){
          if(String(DLC_LIST[ci].actId)===String(DLC_CUR)){DLC_LIST[ci].name=d.name;break;}
        }
        renderDlcChips();
      }
      renderDlc(d.name||'收藏集',DLC_ITEMS);
      /* ===== v5.13.13：创作者昵称 + uid 由外层从 module/list 的 creator.relate_users 取，随回执带来。
         同时写回 DLC_LIST：切走再切回来仍可直接跳主页，不必重新等接口。 ===== */
      if(d.upName || d.upMid){
        for(var ui=0;ui<DLC_LIST.length;ui++){
          if(String(DLC_LIST[ui].actId)===String(DLC_CUR)){
            if(d.upName) DLC_LIST[ui].creatorName=String(d.upName);
            if(d.upMid)  DLC_LIST[ui].creatorMid=String(d.upMid);
            break;
          }
        }
      }
      renderDlcCreator(DLC_CUR, d.upName || '', d.upMid || '');
      return;
    }
    if(d.type==='biliAggStatus'){
      /* v5.11.6：错误类文案由外层 lgErr 打控制台，这里只显示纯进度文字 */
      var st8=String(d.text||'');
      if(st8 && !/(失败|中断|错误|无效|不合法|异常|未登录)/.test(st8)) setStatus(esc(st8));
      else if(st8) lgDbg('status', st8);
    }
    if(d.type==='biliAggSu')onSuMsg(d);
    if(d.type==='biliAggData'){
      /* v4.6.0：单UP页只吃 scope 匹配的数据。
         否则主页任何一次主 feed 推送都会灌进单UP页（之前就是这个症状：
         单UP页里冒出别人的内容 / 数量对不上）。 */
      if(SCOPED && String(d.scope||'')!==SCOPED) return;
      apply(d.posts,d.done,false,d.noMore,true);
    }
    if(d.type==='biliAggLikeResult'){
      /* v5.11.6：失败只回滚 + 打控制台，不写状态栏 */
      if(!d.ok){ lgErr('like', '点赞失败，已回滚', { id: d.id, err: d.err || '' }); render(); }
    }
    if(d.type==='biliAggCommentsResult'){
      if(d.ok)renderComments(d.replies);
      else { lgErr('comments', '评论加载失败', { oid: d.oid, err: d.err || '' }); }
    }
    if(d.type==='biliAggReplyResult'){
      $('#cmtsend').disabled=false;
      if(d.ok){$('#cmtinput').value='';say('评论发送成功');
        if(cmtPost)sendHost({type:'biliAggComments',oid:cmtPost.commentId,ctype:cmtPost.commentType});
      }else lgErr('reply', '评论发送失败', { oid: d.oid, err: d.err || '' });
    }
  });
  /* v4.7.0：设置页按页面类型分区。UP 图文页没有「水位/一次拉几页」的概念
     （它一次性翻到底），改成「页间延迟/最多翻几页」；主聚合页反之。 */
  /* ===== v5.11.9 单UP页的「请求抓取」必须带重试 =====
     卡片点「图文」走的是「先开具名空白窗 → 主页按窗口名导航」这条路径。
     空白窗里的内层脚本执行时 opener 有可能还没稳定（部分场景直接是 null），
     而旧代码写的是 if(window.opener){ postMessage(...) } —— 一旦为 null 就静默跳过，
     页面永远停在「正在抓取… 已抓 0 条」，转圈却一直在转。这正是用户截图里的状态。
     现在：最多试 6 次（0/120/400/900/1800/3000ms），拿到 opener 就发，发出去就停；
     全部失败才在页面上给一句中性提示（错误详情仍只进控制台）。 */
  /* ===== v5.12.6 「进来卡在 0 条，刷新才出内容」的根因修复 =====
     现象：从外面点「图文」进来，一直「正在抓取… 已抓 0 条」，手动刷新后才正常。
     根因两层：
       ① HOST_CHAIN 开机算一次就固化（已在本版改成实时 hostChain()）；
       ② 更直接的一层 —— requestAuthorFetch() 只重试 6 次（约 6 秒）就**永久放弃**，
          而新标签页的 window.opener 常常要更久才可用（按窗口名导航的空白窗尤其明显）。
          放弃后就再也不发了，页面永远转圈；刷新时 opener 已就绪，所以"刷一下就好"。
     现在改成**持续轮询**：每 250ms 检查一次，直到真正发出去为止；
     只有页面被关闭才停。同时保留可见提示，避免用户完全不知道在等什么。 */
  /* ===== v5.13.5 【「一直 0 条、等多久都不出」的真正修法】=====
     现象：进来后一直「正在抓取… 已抓 0 条」，第 0/10000 页，等一小时也不动。
     根因：**旧代码把「postMessage 没抛异常」当成了「对方已受理」**。
       sendHost() 只要 postMessage 不报错就返回 true，而 B站主页那边可能因为
         · isOurAgg(e.source) 没认出这个窗口（窗口引用丢失 / 页面被浏览器恢复、
           opener 为 null、aggWins 里是过期引用）
         · 或者页面已切到后台、监听器没跑
       而**什么都不会做**。于是 requestAuthorFetch 拿到 ok=true 就 return，
       再也不重试 —— 请求石沉大海，页面永远停在 0 条。

     修法：改成「发出去不算数，收到回执才算数」。
       · 每次发出后启动一个 3.5 秒的确认窗口；
       · 收到任何 biliAggSu（外层抓到页时的进度回执）就清除定时器，视为成功；
       · 超时未收到回执 → 重发，并逐步放宽间隔，直到成功或用户手动刷新；
       · 连续多次无响应时在状态栏给出明确原因（而不是让用户对着「正在抓取」干等）。

     注意：biliAggSu 是外层 fetchAuthorAll 一开始就发的（su({state:'loading',page:0})），
     所以只要外层真的在处理，3.5 秒内必然能收到 —— 这个判据是可靠的。 */
  function requestAuthorFetch(){
    var tries=0, stopped=false;
    var DELAYS=[0,80,200,400,700,1000];
    function nextDelay(){
      return tries<DELAYS.length ? DELAYS[tries] : 800;
    }
    function attempt(){
      if(stopped)return;
      try{ if(window.closed)return; }catch(e){}
      if(_suConfirmed)return;                 // 已经收到回执，不再重发
      if(!String(SCOPED||''))return;

      var sent=sendHost({type:'biliAggAuthorFetch',mid:String(SCOPED),name:SCOPED_NAME||''});

      /* 无论发送成功与否，都要在 3.5 秒后检查有没有回执 */
      if(_suConfirmTimer)clearTimeout(_suConfirmTimer);
      _suConfirmTimer=setTimeout(function(){
        _suConfirmTimer=0;
        if(_suConfirmed)return;
        tries++;
        /* 分阶段提示，让用户知道到底卡在哪一层 */
        if(tries===2){
          lgErr('su','已发出抓取请求但没收到回执，重试中',{mid:String(SCOPED),sent:sent,tries:tries});
        }else if(tries===4){
          var noOpener=false;
          try{ noOpener=!window.opener; }catch(e){ noOpener=true; }
          if(noOpener){
            setStatus('本页没有上层的 B站页面，取不到数据 · 请从B站页面重新点「图文」进入');
            lgErr('su','opener 不可用，数据通道断了',{mid:String(SCOPED)});
            return;                            // 真断了，不再空转
          }
          setStatus('正在等待 B站页面响应…（若一直无响应，请刷新本页）');
          lgErr('su','多次发出请求均无回执，B站主页可能未处理',{mid:String(SCOPED),tries:tries,sent:sent});
        }else if(tries>=8){
          setStatus('B站页面未响应 · 请关闭本页并从B站重新点「图文」进入');
          lgErr('su','持续无回执，停止重试',{mid:String(SCOPED),tries:tries});
          return;
        }
        setTimeout(attempt,nextDelay());
      },3500);

      if(sent) lgDbg('su','已发出抓取请求，等待回执',{mid:String(SCOPED),tryIndex:tries});
      else     lgErr('su','抓取请求没能发出去（opener 链不可达）',{mid:String(SCOPED),tryIndex:tries});
    }
    attempt();
  }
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
    /* v5.11.9：初始化这三步任何一步抛错，下面的 postMessage 就永远发不出去，
       页面会停在「正在抓取… 已抓 0 条」并且转圈一直在转 —— 正是用户截图里那个状态。
       现在逐步包起来：出错只进控制台，绝不阻断「发请求」这条唯一的生命线。 */
    try{ beginSuRound(); }catch(e){ lgErr('su','beginSuRound 失败',{err:String(e&&e.message||e)}); }
    try{ SU.state='loading'; renderTail(); }catch(e){ lgErr('su','renderTail 失败',{err:String(e&&e.message||e)}); }
    try{ syncScopePane(); }catch(e){ lgErr('su','syncScopePane 失败',{err:String(e&&e.message||e)}); }
    requestAuthorFetch();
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
      /* v5.11.6：text 只放「进度」类文案；错误已由 lgErr 进控制台，这里见到错误关键词就不再写状态栏，
         彻底避免「页面顶部冒一句红字/错误提示」。 */
      if (text && !/(失败|中断|错误|无效|不合法|异常|未登录)/.test(String(text))) {
        w.postMessage({ type: 'biliAggStatus', text }, '*');
      } else if (text) {
        lgDbg('status', String(text));
      }
      if (posts) w.postMessage({ type: 'biliAggData', posts, done: !!done, noMore: !!noMore }, '*');
    });
  }
  function doFetch(reset) {
    fetchBatch((msg, found, done, noMore) => notify(msg, found, done, noMore), reset !== false);
  }
  /* hash 传作用域：blob 页 URL 也能带 #，内层初始化时读一次，比 postMessage 更不会丢消息 */
  /* ===== v5.12.9 blob URL 回收 =====
     每次 window.open(URL.createObjectURL(blob)) 都会永久占住一份 ~450KB 的 blob。
     旧代码从不 revokeObjectURL —— 反复开关聚合页会持续累积内存。
     策略：打开后延时 revoke 是**不安全**的（新窗口可能尚未完成导航，会白屏），
     所以改为「登记 + 在该窗口关闭后回收」：轮询 closed 再 revoke。 */
  const BLOB_URLS=[];
  function trackBlobUrl(url){
    try{
      BLOB_URLS.push(url);
      if(BLOB_URLS.length>30) BLOB_URLS.splice(0, BLOB_URLS.length-30);   // 兜底上限
    }catch(e){}
  }
  function revokeWhenClosed(url, win){
    try{
      if(!url)return;
      var tries=0;
      var t=setInterval(function(){
        tries++;
        var closed=false;
        try{ closed = !win || win.closed; }catch(e){ closed=true; }
        if(closed||tries>600){          // 关窗 或 最多等 5 分钟
          clearInterval(t);
          try{ URL.revokeObjectURL(url); }catch(e){}
          var i=BLOB_URLS.indexOf(url);
          if(i>=0)BLOB_URLS.splice(i,1);
        }
      },500);
    }catch(e){}
  }
  function openAggPage(hash) {
    const blob = new Blob([withScriptVer(STANDALONE_HTML)], { type: 'text/html;charset=utf-8' });
    const blobUrl = URL.createObjectURL(blob);
    trackBlobUrl(blobUrl);
    const w = window.open(blobUrl + (hash || ''), '_blank');
    revokeWhenClosed(blobUrl, w);
    /* v5.11.6：弹窗被拦也只进控制台，不再 alert 打断用户 */
    if (!w) { lgErr('open', '聚合页窗口被浏览器拦截（请允许本站弹窗）'); return null; }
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
     blob 页 origin 继承 bilibili.com，但单靠 origin 不够（同源恶意页可伪造），故用窗口引用白名单。

     ===== v5.11.9 白名单补一条「孙窗口」=====
     卡片上的「图文」按钮跑在**子聚合页**里：子页 window.open 开窗 → 主页导航它，
     于是新窗口的 opener 是子页，它本身**不在本页（B站主页）的 aggWins 里**。
     旧校验直接丢消息 → 单UP页永远「已抓 0 条」，这正是用户遇到的症状。
     现在：除了 aggWins 直系，还接受「某个 aggWins 成员窗口的 opener 指向它」——
     也就是我们自己的子页再开的窗口。外部页面拿不到这些窗口引用，安全性不变。 */
  function isOurAgg(source){
    if(!source)return false;
    try{
      var list=aggWins.filter(function(w){return w&&!w.closed;});
      if(list.indexOf(source)>=0)return true;
      /* 孙窗口：它的 opener 是我们开的某个聚合页 */
      for(var i=0;i<list.length;i++){
        try{ if(source.opener && source.opener===list[i])return true; }catch(e){}
      }
      /* 再多追一层：它的 opener 的 opener 是我们开的聚合页（子页→孙页） */
      for(var j=0;j<list.length;j++){
        try{
          var p1=source.opener;
          if(p1&&p1.opener&&p1.opener===list[j])return true;
        }catch(e2){}
      }
      return false;
    }catch(e){return false;}
  }
  window.addEventListener('message', (e) => {
    if (!e.data || typeof e.data!=='object') return;
    if(!isOurAgg(e.source))return;   // 来源不是我们开的聚合页 → 一律忽略
    /* 卡片「图文」按钮：新开一个聚合页，只看该UP。blob 页自己开窗会被拦，必须由这个 https 主页代理。 */
    if (e.data.type === 'biliAggOpenAuthor' && e.data.mid) {
      const mid = String(e.data.mid), name = String(e.data.name || '');
      const wn = e.data.winName ? String(e.data.winName) : '';
      const blob = new Blob([withScriptVer(STANDALONE_HTML)], { type: 'text/html;charset=utf-8' });
      const blobUrl = URL.createObjectURL(blob);
      trackBlobUrl(blobUrl);
      const url = blobUrl +
        '#only=' + encodeURIComponent(mid) + '&name=' + encodeURIComponent(name);
      // 内层点击时已用用户手势开好同名空白窗；这里按名字导航，避开「消息处理器里开窗被弹窗拦截」
      const w = wn ? window.open(url, wn) : window.open(url, '_blank');
      revokeWhenClosed(blobUrl, w);
      if (w && aggWins.indexOf(w) < 0) aggWins.push(w);
      return;
    }
    /* v5.5.8：聚合页请求「从本页DOM发现收藏集链接」。
       收藏集URL只存在于浏览器渲染后的<a href>里(API正文只有"网页链接"文字)，
       所以必须由这个B站主页(有完整DOM)扫描，再把actId/lotteryId回传并新开标签页。 */
    if (e.data.type === 'biliAggDlcDiscover') {
      let found = null;
      const wantMid = String(e.data.mid || '');
      /* v5.7.0 第一优先：抓列表时已经攒下的清单（可能是多个）。
         用户诉求是「别再各翻一遍列表」——这里是兑现点：
         如果 fetchAuthorAll 已经跑过，DLC_BY_MID / localStorage 里就有，零请求直接回。 */
      const harvested = dlcListAll(wantMid);
      const ownFirst = harvested.filter((x) => x.isOwn);
      const anyHarvested = ownFirst.length ? ownFirst : harvested;
      if (anyHarvested.length) {
        let origin0 = '*';
        try { if (e.origin && e.origin !== 'null') origin0 = e.origin; } catch (err0) {}
        try {
          e.source.postMessage({
            type: 'biliAggDlcDiscoverResult', ok: true,
            actId: harvested[0].actId, lotteryId: harvested[0].lotteryId,
            list: harvested.map((x) => ({ actId: x.actId, lotteryId: x.lotteryId, name: x.fromName || '' })),
          }, origin0);
        } catch (err1) {}
        return;
      }
      /* ===== v5.11.5 用户要求：「两个入口必须是同一个东西，包括设置」=====
         之前的实现里，查找收藏集这一步**依赖打开聚合页时所在的 B站页面**：
           · 从 space 页打开 → DOM 扫到的天然属于该UP → 找得到
           · 从动态页打开 → DOM 里混着别人的 → 要么跳过、要么找错
         但用户说得对：动态卡片上的「图文」和 UP 空间统计栏的「图文」，
         **指向的是同一个页面、同一套设置**，不该有行为差异。
         所以现在统一：只要拿到 wantMid（内层总会带过来），
         就完全按 mid 走「缓存 → B站API兜底扫描」，
         **DOM 扫描降级为最后的补充手段**（且仍要校验归属）。
         这样两个入口走的是同一条数据路径，结果必然一致。 */

      /* ① 缓存（按 mid 精确匹配，严格） */
      try{
        const cache=JSON.parse(localStorage.getItem('bili_opus_agg_dlc_links')||'{}');
        const vals=Object.keys(cache).map((k)=>cache[k]).filter((v)=>v&&typeof v==='object');
        let hit=null;
        if(wantMid)hit=vals.find((v)=>String(v.mid||'')===wantMid&&v.pair);
        if(hit){const q=String(hit.pair).split(',');if(q.length===2)found={actId:q[0],lotteryId:q[1]};}
      }catch(err){}

      /* ② DOM 扫描：只作为补充，且必须校验归属。
            （有 wantMid 时若已命中缓存就跳过，避免拿到别人页面上的链接） */
      if(!found){
        const anchors = document.querySelectorAll('a[href]');
        for (let i = 0; i < anchors.length; i++) {
          const h = anchors[i].href || '';
          /* v5.13.13：与下方正则一致，认 blackboard 的 ?id= 形态 */
          if (!hasActIdParam(h) || h.indexOf('lottery_id=') < 0) continue;
          const a = h.match(/[?&](?:id|act_id)=(\d+)/), l = h.match(/[?&]lottery_id=(\d+)/);
          if (!a || !l) continue;
          if (!(+a[1] > 0) || !(+l[1] > 0)) continue;   // 过滤 lottery_id=0
          const ownerMid = midFromCardOf(anchors[i]);
          /* 有 wantMid 时必须归属匹配；认不出归属就不采用（宁可交给③的 API 扫描） */
          if (wantMid && ownerMid !== wantMid) continue;
          if (!wantMid && !ownerMid) continue;
          /* v5.13.18：这条路径同样拿到了卡片级归属证据，顺手登记。
             否则「发现成功但没入库」，下次进同一个UP的标签栏里就没有它，
             用户会觉得时灵时不灵。ownerMid 到这里必定非空（上面两条 continue 已保证）。 */
          found = { actId: a[1], lotteryId: l[1] };
          onDlcFound(found, ownerMid, '', 'card');
          break;
        }
      }
      /* 不新开浏览器标签页——把找到的actId回传给当前聚合页，由它切到内部的「收藏集」标签视图。
         v5.6.0 修：这里原来写 OPENER_ORIGIN，而该变量只声明在内层模板字符串里，外层根本不存在
         → 每回都抛 ReferenceError 被 catch 吞掉 → 内层永远收不到回执，等 1.5 秒只能亮出输入框。
         这就是「点 UP收藏集 没反应」的根因。改用发送方 origin（同源必中），拿不到退 '*'。 */
      let origin = '*';
      try { if (e.origin && e.origin !== 'null') origin = e.origin; } catch (err2) {}
      const reply = (obj) => {
        try { e.source.postMessage(Object.assign({ type: 'biliAggDlcDiscoverResult' }, obj), origin); } catch (err) {}
      };
      if (found) { reply(Object.assign({ ok: true }, found)); return; }
      /* v5.6.1 第三层兜底：DOM 里没有、缓存里也没有（动态被虚拟滚动回收了），
         就用该UP的图文列表 + 详情接口去核实——收藏集链接确实在 opus/detail 的
         module_content.paragraphs[].text.nodes[].rich.jump_url 里（真实抓包实测）。
         ⚠️ v5.6.0 只扫第 1 页 15 条，实测用户这条动态在【第 2 页 index 17】——正好漏掉。
         现在按页翻、边翻边查详情，命中即停；详情预算 DLC_DETAIL_BUDGET 条，防 -352 风控。 */
      if (!wantMid || !/^\d+$/.test(wantMid)) {
        lgErr('dlc-discover', '缺少有效的 UP mid，无法自动查找收藏集', { mid: wantMid });
        reply({ ok: false }); return;
      }
      /* v5.6.1 核心优化：列表项的 content 摘要里**就带关键词**（实测目标动态 content 含
         「收藏集/典藏卡/网页链接」，60 条里只有 6 条命中）。所以先把命中关键词的排到队首查详情，
         再查其余 —— 原来按原顺序查、预算 30 条，目标在第 2 页第 18 条，永远差一步。
         实测：60 条全扫，关键词队列 6 条，目标排第 0 位 → 第 1 次详情请求即命中。 */
      (async () => {
        const BUDGET = 40;          // 详情请求总预算（保留了兜底再查普通条的余量）
        const MAX_PAGES = 6;        // 最多翻 6 页（≈120 条）
        const KW = ['收藏集', '典藏卡', '网页链接', '传送门', 'digital-card', 'digital_card', 'mall'];
        let spent = 0, offset = '', page = 0;
        const prio = [], rest = [];   // prio=摘要含关键词的，优先查
        try {
          /* 阶段一：先翻列表，把候选 ID 分两档（这阶段不打详情，只花列表请求） */
          while (page < MAX_PAGES) {
            logDlc('正在翻列表第 ' + (page + 1) + ' 页…');
            const listUrl = OPUS_SPACE_API + '?host_mid=' + encodeURIComponent(wantMid) +
              '&page=' + (page + 1) + '&type=all&web_location=333.1387' +
              (offset ? '&offset=' + encodeURIComponent(offset) : '');
            const lj = await request(listUrl);
            const d = lj.data || {};
            const items = d.items || [];
            /* 万一列表本身就带了链接（不同接口版本），直接命中 */
            const quick = dlcPairFromDetail(lj);
            if (quick) { quick.ev = 'feed'; saveDlcCache(quick, wantMid); reply(Object.assign({ ok: true }, quick)); return; }
            items.forEach((it) => {
              const id = String(it.opus_id || '');
              if (!id) return;
              const c = String(it.content || '') + ' ' + String(it.summary || '');
              const hot = KW.some((k) => c.indexOf(k) >= 0);
              (hot ? prio : rest).push(id);
            });
            page++;
            offset = d.offset || '';
            if (!d.has_more || !offset || !items.length) break;
            await sleep(300);
          }
          logDlc('列表 ' + page + ' 页（' + (prio.length + rest.length) + ' 条），其中 ' + prio.length + ' 条带链接线索，正在核实…');
          /* 阶段二：先查关键词队列，再查其余（总预算封顶防 -352） */
          const queue = prio.concat(rest);
          for (let qi = 0; qi < queue.length && spent < BUDGET; qi++) {
            const id = queue[qi];
            spent++;
            if (qi === prio.length && prio.length) logDlc('线索条已查完，继续查其余动态…');
            try {
              const dj = await request(OPUS_DETAIL_API + '?id=' + encodeURIComponent(id) + '&features=itemOpusStyle');
              const hit = dlcPairFromDetail(dj);
              if (hit) {
                hit.ev = 'feed';   /* v5.13.18：查的是该UP自己的动态详情 */
                saveDlcCache(hit, wantMid);
                logDlc('已找到收藏集 ' + hit.actId + '/' + hit.lotteryId + '（查了 ' + spent + ' 条）');
                reply(Object.assign({ ok: true }, hit));
                return;
              }
            } catch (e3) {
              /* v5.11.6：单条失败只进控制台，逐条记录便于判断是风控还是接口变更 */
              lgErr('dlc-discover', '详情核实失败（单条，继续下一条）', { id: id, err: String(e3 && e3.message || e3) });
            }
            await sleep(240);
          }
          lgErr('dlc-discover', '未找到收藏集链接（已查 ' + spent + ' 条详情 / 翻 ' + page + ' 页列表）',
            { mid: wantMid, pages: page, probed: spent, candidates: prio.length + rest.length });
          logDlc('共查 ' + spent + ' 条详情，未找到收藏集链接');
          reply({ ok: false, reason: 'not-found' });
        } catch (e4) {
          lgErr('dlc-discover', '查找收藏集过程异常', { mid: wantMid, pages: page, probed: spent,
            err: String(e4 && e4.message || e4) });
          reply({ ok: false, reason: 'error' });
        }
      })();
      return;
    }
    /* v5.5.0 收藏集视图：开一个带 #dlc=actId,lotteryId 的聚合页 */
    if (e.data.type === 'biliAggOpenDlc' && e.data.actId && e.data.lotteryId) {
      const aid = String(e.data.actId), lid = String(e.data.lotteryId);
      if (!/^\d+$/.test(aid) || !/^\d+$/.test(lid)) return;
      const wn = e.data.winName ? String(e.data.winName) : '';
      const blob = new Blob([withScriptVer(STANDALONE_HTML)], { type: 'text/html;charset=utf-8' });
      const blobUrl = URL.createObjectURL(blob);
      trackBlobUrl(blobUrl);
      const url = blobUrl + '#dlc=' + aid + ',' + lid;
      const w = wn ? window.open(url, wn) : window.open(url, '_blank');
      revokeWhenClosed(blobUrl, w);
      if (w && aggWins.indexOf(w) < 0) aggWins.push(w);
      return;
    }
    /* 单UP页请求抓该UP全部历史图文：只回给发起的窗口 */
    if (e.data.type === 'biliAggAuthorFetch' && e.data.mid && e.source) {
      const mid = String(e.data.mid);
      /* v5.13.6：多层套娃时，e.source 是**转发它的中间层聚合页 A**，
         数据推给 A 即可 —— A 会再转发给真正发起请求的 B（见内层的 relay 分支）。
         注：不能试图携带「原始窗口引用」，postMessage 的结构化克隆不传 Window 对象，
         跨窗口拿到的是 null。所以必须逐层接力转发。 */
      if (SU_FEED[mid]) SU_FEED[mid].target = e.source;
      fetchAuthorAll(mid, e.source, String(e.data.name || ''));
      return;
    }
    /* v5.9.4：内层开了「隐藏无标题/按评论筛」→ 把该 mid 还没补全的帖全部补一遍。
       与懒补共用同一个 DetailPump（并发/缓存/熔断都在那边，不会重复请求）。 */
    if (e.data.type === 'biliAggSuEnrichAll' && e.data.mid) {
      const mid2 = String(e.data.mid);
      const feed2 = SU_FEED[mid2];
      if (!feed2) { return; }
      (async () => {
        const todo = feed2.posts.filter((p) => !p.enriched).map((p) => p.id);
        if (!todo.length) { return; }
        feed2.target = e.source || feed2.target;
        for (let i = 0; i < todo.length; i += 6) {
          if (extPaused()) break;
          const chunk = todo.slice(i, i + 6);
          for (const id of chunk) {
            const post = feed2.posts.find((p) => p.id === id);
            if (post && !post.enriched) {
              await detEnqueue({ post, mid: mid2, fromName: feed2.name || '' });
            }
          }
          try {
            feed2.target.postMessage({ type: 'biliAggData', posts: feed2.posts.slice(),
              done: true, noMore: true, scope: mid2 }, '*');
          } catch (err) {}
          await sleep(120);
        }
      })();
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
          fullEnrich: !!e.data.fullEnrich,      // v5.9.4：需要全量补详情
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
    /* v5.8.1：内层点「暂停」→ 外层停止翻页 / 详情调度 / 收藏集线索核实 */
    if (d.type === 'biliAggPause') {
      EXT_PAUSED = !!d.paused;
      if (!EXT_PAUSED) detPump();       // 恢复时把积压的详情队列重新踢起来
      return;
    }
    /* ===== v5.10.9 静默取收藏集名字 =====
       只为回填切换条上的 chip 名称，不渲染视图、不报诊断。
       走和正常拉取相同的接口，但只取 data.name。 */
    if (d.type === 'biliAggDlcNameFetch') {
      var naid = String(d.actId || ''), nlid = String(d.lotteryId || '');
      if (!/^\d+$/.test(naid) || !/^\d+$/.test(nlid) || !(+naid > 0) || !(+nlid > 0)) return;
      var nurl = 'https://api.bilibili.com/x/vas/dlc_act/lottery_home_detail?act_id=' +
        encodeURIComponent(naid) + '&lottery_id=' + encodeURIComponent(nlid);
      let norigin = '*';
      try { if (e.origin && e.origin !== 'null') norigin = e.origin; } catch (e0) {}
      request(nurl)
        .then((r) => {
          const nm = ((r && r.data) || {}).name || '';
          try {
            e.source.postMessage({
              type: 'biliAggDlcNameResult', ok: !!(r && r.code === 0 && nm),
              actId: naid, lotteryId: nlid, name: nm,
            }, norigin);
          } catch (e1) {}
        })
        .catch(() => {});
      return;
    }
    if (d.type === 'biliAggDlcFetch') {
      var aid = String(d.actId || ''), lid = String(d.lotteryId || '');
      /* v5.9.0：失败时要能说清「到底卡在哪一步」。原来只回一个 err 字符串，
         用户看到「该收藏集没有卡片」根本不知道是链接错、接口错、还是真没卡。
         现在把 请求URL / HTTP状态 / 接口 code / message / item_list 长度 / 原始响应片段
         全部回传给内层，由内层渲染成可复制的诊断面板。 */
      var diag = { actId: aid, lotteryId: lid };
      if (!/^\d+$/.test(aid) || !/^\d+$/.test(lid)) {
        diag.stage = 'param';
        diag.detail = 'act_id / lottery_id 必须是纯数字，实际读到 act_id="' + aid + '" lottery_id="' + lid + '"';
        lgErr('dlc', '收藏集参数无效（不是纯数字）', diag);
        notify2('biliAggDlcResult', { ok: false, err: '收藏集参数无效（不是纯数字）', diag: diag }); return;
      }
      /* ===== v5.10.5 最后一道闸：数值必须 > 0 =====
         真实收藏集的 act_id / lottery_id 一定 > 0；lottery_id=0 是脏数据。
         这一层如果放过，接口会返回 item_list:[]，界面就误报「收藏集存在但没有卡片」——
         用户报的正是这个（没有收藏集的UP点进去也弹面板）。 */
      if (!(+aid > 0) || !(+lid > 0)) {
        diag.stage = 'param';
        diag.detail = 'lottery_id 必须大于 0，实际读到 act_id="' + aid + '" lottery_id="' + lid +
          '"。这通常说明链接里的 lottery_id 缺失或被写成 0（真实收藏集链接一定是 act_id 与 lottery_id 成对且非零）。';
        lgErr('dlc', '收藏集参数无效（lottery_id 为 0）', diag);
        notify2('biliAggDlcResult', { ok: false, err: '收藏集参数无效（lottery_id 为 0）', diag: diag }); return;
      }
      var durl = 'https://api.bilibili.com/x/vas/dlc_act/lottery_home_detail?act_id=' +
        encodeURIComponent(aid) + '&lottery_id=' + encodeURIComponent(lid);
      diag.url = durl;
      request(durl)
        .then((r) => {
          var raw = null;
          try { raw = JSON.stringify(r).slice(0, 1500); } catch (e) { raw = String(r); }
          diag.code = (r && r.code);
          diag.message = (r && r.message) || '';
          diag.ttl = (r && r.ttl);
          diag.hasData = !!(r && r.data);
          var dataObj = (r && r.data) || {};
          diag.dataKeys = Object.keys(dataObj);
          diag.actName = dataObj.name || '';
          diag.lotteryIdBack = dataObj.lottery_id;      // 接口回的 lottery_id，可和请求值对比
          diag.itemCount = ((dataObj.item_list) || []).length;
          diag.raw = raw;
          var items = ((dataObj.item_list) || []).map(function(it){
            var c = it.card_info || {};
            return {
              name: c.card_name || '', type: c.card_type || 0,
              img: c.card_img || '', imgDl: c.card_img_download || '',
              w: +c.width || 0, h: +c.height || 0,
              videos: (c.video_list || []).slice(0), videosDl: (c.video_list_download || []).slice(0),
            };
          });
          /* 逐层判定卡在哪 */
          if (r.code !== 0) {
            diag.stage = 'api';
          } else if (!diag.hasData) {
            diag.stage = 'no-data';
          } else if (items.length === 0) {
            diag.stage = 'empty-list';
          } else {
            diag.stage = 'ok';
          }
          /* v5.11.6：失败只进控制台（带完整 diag），notify2 仍回执给内层用于 chip 红点/空态，
             但内层不再因失败切视图、也不弹任何东西。 */
          var okAll = (r.code === 0 && items.length > 0);
          if (!okAll) {
            lgErr('dlc', '收藏集接口返回不可用（stage=' + diag.stage + '）', diag);
          } else {
            lgDbg('dlc', '收藏集已取到 ' + items.length + ' 张卡', { actId: aid, lotteryId: lid, name: diag.actName });
          }
          /* ===== v5.13.13 顺带取创作者（正确接口）=====
             用户指出收藏集页面的「创作者」区块自带 UP 主页链接，直接从这里取。
             真机抓完整响应体确认：module/list 的 data.creator.relate_users
             才是页面渲染用的数据（带 uid，可直接跳主页）。
             失败不影响主流程（upName/upMid 为空，内层就不显示那块）。 */
          var sendResult=function(up){
            notify2('biliAggDlcResult', {
              ok: okAll,
              name: diag.actName, items: items,
              upName: (up && up.name) || '',
              upMid: (up && up.mid) || '',
              err: r.code === 0 ? (items.length ? '' : '接口返回成功，但 item_list 为空') : (r.message || '接口返回失败'),
              diag: diag,
            });
          };
          var modUrl='https://api.bilibili.com/x/vas/dlc_act/module/list?act_id='+
            encodeURIComponent(aid)+'&web_location=333.40208';
          request(modUrl).then(function(mj){
            var cr=pickCreatorFromModules((mj&&mj.data)||{});
            if(cr) lgDbg('dlc','已取到创作者',{name:cr.name, mid:cr.mid});
            else   lgDbg('dlc','该收藏集没有创作者信息',{actId:aid});
            cacheCreator(aid, cr);   // v5.13.13：写盘，刷新后 chip 与创作者块都能直接命中
            sendResult(cr);
          }).catch(function(be){
            lgErr('dlc','取创作者信息失败（不影响收藏集加载）',{err:String(be&&be.message||be)});
            sendResult(null);
          });
        })
        .catch((err) => {
          diag.stage = 'request';
          diag.detail = String(err && err.message || err);
          lgErr('dlc', '收藏集请求失败', diag);
          notify2('biliAggDlcResult', { ok: false, err: '请求失败：' + diag.detail, diag: diag });
        });
      return;
    }
    /* v5.5.0 收藏集图片/视频下载代理：fetch 成 blob 再下载，绕开跨域 <a download> 失效。
       URL 白名单：仅 https + bilibili.com 及其 CDN，杜绝被诱导下载任意资源。 */
    if (d.type === 'biliAggDlcDownload') {
      try{
        var du=new URL(String(d.url||''),location.href);
        if(du.protocol!=='https:'||!(/(^|\.)bilibili\.com$/.test(du.hostname)||/(^|\.)hdslb\.com$/.test(du.hostname)||/(^|\.)bilivideo\.com$/.test(du.hostname)||/(^|\.)akamaized\.net$/.test(du.hostname))){
          lgErr('dlc-dl', '下载链接不合法（非 https / 非 B站域名）', { url: String(d.url||'') });
          return;
        }
        fetch(du.href,{credentials:'omit',headers:{Referer:'https://www.bilibili.com/'}})
          .then(function(r){if(!r.ok)throw new Error('HTTP '+r.status);return r.blob();})
          .then(function(bl){
            var url=URL.createObjectURL(bl),a=document.createElement('a');
            a.href=url;a.download=String(d.name||'download');
            document.body.appendChild(a);a.click();
            setTimeout(function(){URL.revokeObjectURL(url);a.remove();},2000);
          })
          .catch(function(err){lgErr('dlc-dl', '下载失败', { url: du.href, err: String(err && err.message || err) });});
      }catch(err){lgErr('dlc-dl', '下载链接无效', { url: String(d.url||''), err: String(err && err.message || err) });}
      return;
    }
    if (d.type === 'biliAggLike') {
      var csrf = getCsrf();
      if (!csrf) { lgErr('like', '未登录或读不到 csrf'); notify2('biliAggLikeResult', { ok: false, err: '未登录或读不到 csrf' }); return; }
      postReq('https://api.bilibili.com/x/dynamic/feed/dyn/thumb?csrf=' + csrf,
        { dyn_id_str: String(d.id), up: d.up || 1, spmid: '333.1369.0.0', from_spmid: '333.999.0.0' }, true)
        .then((r) => {
          if (r.code !== 0) lgErr('like', '点赞接口返回失败', { id: d.id, code: r.code, message: r.message || '' });
          notify2('biliAggLikeResult', { ok: r.code === 0, code: r.code, err: r.code === 0 ? '' : (r.message || '失败'), id: d.id, up: d.up });
        })
        .catch((err) => { lgErr('like', '点赞请求失败', { id: d.id, err: String(err && err.message || err) });
          notify2('biliAggLikeResult', { ok: false, err: err.message }); });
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
          if (r.code !== 0) lgErr('comments', '评论接口返回失败', { oid: d.oid, code: r.code, message: r.message || '' });
          notify2('biliAggCommentsResult', { ok: r.code === 0, replies: replies, err: r.code === 0 ? '' : (r.message || '') });
        })
        .catch((err) => { lgErr('comments', '评论请求失败', { oid: d.oid, err: String(err && err.message || err) });
          notify2('biliAggCommentsResult', { ok: false, replies: [], err: err.message }); });
    }
    if (d.type === 'biliAggReply') {
      var csrf2 = getCsrf();
      if (!csrf2) { lgErr('reply', '未登录或读不到 csrf'); notify2('biliAggReplyResult', { ok: false, err: '未登录或读不到 csrf' }); return; }
      postReq('https://api.bilibili.com/x/v2/reply/add', {
        type: d.ctype || 11, oid: d.oid, message: d.message, plat: 1, csrf: csrf2,
      }, false)
        .then((r) => {
          if (r.code !== 0) lgErr('reply', '发送评论失败', { oid: d.oid, code: r.code, message: r.message || '' });
          notify2('biliAggReplyResult', { ok: r.code === 0, err: r.code === 0 ? '' : (r.message || '发送失败') });
        })
        .catch((err) => { lgErr('reply', '发送评论请求失败', { oid: d.oid, err: String(err && err.message || err) });
          notify2('biliAggReplyResult', { ok: false, err: err.message }); });
    }
  });
  /* ===== v5.8.1 外层抓取暂停 =====
     内层点「暂停」后发 biliAggPause 过来，把外层三条链路一起停：
       ① fetchAuthorAll 的翻页循环
       ② DetailPump 的详情调度（detPump 直接不取任务）
       ③ 收藏集线索核实 + biliAggDlcDiscover 的 API 兜底
     用全局标记而不是每处塞参数，因为这三个循环散在不同函数里。 */
  var EXT_PAUSED = false;
  function extPaused() { return EXT_PAUSED; }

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
    const blob = new Blob([withScriptVer(STANDALONE_HTML)], { type: 'text/html;charset=utf-8' });
    const blobUrl = URL.createObjectURL(blob);
    trackBlobUrl(blobUrl);
    const url = blobUrl + '#only=' + encodeURIComponent(mid) + '&name=' + encodeURIComponent(name);
    const w = window.open(url, '_blank');
    revokeWhenClosed(blobUrl, w);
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
  /* ===== v5.10.2 space 页统计栏入口 =====
     找「关注数」那个统计项。B 站不同版本类名不一，所以按**文字**匹配，
     再向上走到「分组外壳」（自身含数字/多项子元素的那一层），保证插进去是一个完整的统计块。 */
  function findStatItem() {
    const LABEL = '关注数';
    const all = document.querySelectorAll('div,span,a,li');
    const cands = [];
    for (const el of all) {
      const t = (el.textContent || '').trim();
      /* 只接受「关注数」开头、后面跟数字/万/亿这类计数的元素（避免命中更外层的容器） */
      if (t.indexOf(LABEL) !== 0) continue;
      const rest = t.slice(LABEL.length).trim();
      if (rest && !/^[\d.]+[万亿]?$/.test(rest) && rest.length > 12) continue;
      const r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0 || r.height > 120 || r.top > 600) continue;
      cands.push(el);
    }
    if (!cands.length) return null;
    /* 取「最小」的那个（文字最少、层级最深）作为起点 */
    cands.sort((a, b) => (a.textContent || '').length - (b.textContent || '').length);
    let el = cands[0];
    /* v5.10.2 修正：命中的往往是最内层的 <span>（只包着「关注数」三个字），
       直接往里插会把它拆开。要向上走到「完整统计项外壳」——
       特征是：父容器里还有兄弟统计项（≥2 个），自身子元素数 ≥1、且高度合理。 */
    for (let i = 0; i < 4 && el.parentElement; i++) {
      const par = el.parentElement;
      const sibCount = par.children.length;
      const r = el.getBoundingClientRect();
      /* 外壳应当：有多个兄弟（说明是并列的一组统计项）且自身不是整行容器 */
      if (sibCount >= 2 && sibCount <= 12 && r.width > 0 && r.width < 260 && r.height > 0 && r.height < 120) {
        /* 再确认这个外壳的文本仍然是「关注数+数字」这种统计格式 */
        const t = (el.textContent || '').trim();
        if (t.indexOf(LABEL) === 0 && t.replace(LABEL, '').trim().length > 0) return el;
      }
      el = par;
    }
    return cands[0];
  }
  /* 造统计栏里的「图文」项：不用 cloneNode（统计项结构简单，直接建更可控，
     也不会像 tab 那样继承 active 态）。 */
  function makeStatEntry(id, onClick) {
    const box = document.createElement('div');
    box.id = id;
    box.className = 'agg-stat-entry';
    box.title = '打开该UP的全部历史图文';
    box.style.cssText = [
      'display:flex', 'flex-direction:column', 'align-items:center', 'justify-content:center',
      'cursor:pointer', 'user-select:none', 'padding:0 4px',
    ].join(';');
    const label = document.createElement('span');
    label.textContent = '图文';
    label.className = 'agg-stat-label';
    label.style.cssText = 'font-size:12px;line-height:1.4;';
    const value = document.createElement('span');
    /* v5.10.3 用户要求：下面那行由「聚合」改成「?」 */
    value.textContent = '?';
    value.className = 'agg-stat-value';
    value.style.cssText = 'font-size:16px;font-weight:600;line-height:1.3;';
    box.appendChild(label);
    box.appendChild(value);
    box.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); onClick(); });
    /* ===== v5.10.3 修「hover 没反应」=====
       原来只设 box.style.color，但 label/value 各自带内联 color（由 alignStatStyle 抄自相邻项），
       内联色优先于父级继承 → 父级变色被子元素盖住，看起来毫无变化。
       现在：hover 时**同时**给两个子元素上色，并把 transition 放在子元素上。 */
    box.addEventListener('mouseenter', () => {
      const hl = 'var(--agg-hl,#00aeec)';
      label.style.color = hl;
      value.style.color = hl;
      label.style.transition = 'color .15s ease';
      value.style.transition = 'color .15s ease';
    });
    box.addEventListener('mouseleave', () => {
      /* 恢复成 alignStatStyle 记录的「原始色」（存在 dataset 里） */
      label.style.color = label.dataset.origColor || '';
      value.style.color = value.dataset.origColor || '';
    });
    return box;
  }
  /* 让新项和相邻统计项的字号/间距/颜色一致：
     直接读 anchor 的 label/value 计算样式，抄过来。 */
  function alignStatStyle(node, anchor) {
    try {
      const aLabel = anchor.querySelector('span,div,p');
      const aValue = anchor.querySelectorAll('span,div,p')[1] || null;
      const nLabel = node.querySelector('.agg-stat-label');
      const nValue = node.querySelector('.agg-stat-value');
      /* v5.10.3：把抄来的原始色记进 dataset，hover 结束时用它还原。
         顺手把 font-family 也抄过来，避免字体不一致。 */
      if (aLabel && nLabel) {
        const cs = getComputedStyle(aLabel);
        nLabel.style.fontSize = cs.fontSize;
        nLabel.style.fontFamily = cs.fontFamily;
        nLabel.style.color = cs.color;
        nLabel.style.fontWeight = cs.fontWeight;
        nLabel.dataset.origColor = cs.color;
      }
      if (aValue && nValue) {
        const cs2 = getComputedStyle(aValue);
        nValue.style.fontSize = cs2.fontSize;
        nValue.style.fontFamily = cs2.fontFamily;
        nValue.style.color = cs2.color;
        nValue.style.fontWeight = cs2.fontWeight;
        nValue.dataset.origColor = cs2.color;
      }
      /* 与相邻项的横向间距：读 anchor 的 margin/gap，取左外边距近似 */
      const acs = getComputedStyle(anchor);
      node.style.marginRight = acs.marginRight && acs.marginRight !== '0px' ? acs.marginRight : '0px';
      node.style.marginLeft = '0px';
      /* 高度对齐，避免撑高整行 */
      const ar = anchor.getBoundingClientRect();
      if (ar.height > 0) node.style.height = Math.round(ar.height) + 'px';
    } catch (e) {}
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
      /* ===== v5.10.2 用户要求：把「图文」从 tab 栏挪到统计栏，放在「关注数」左边 =====
         原因：之前插在 tab 栏里，紧挨「投稿」且继承了它的激活态样式，
         视觉上像「投稿」被选中了（用户报「点击图文时会选中投稿」）。
         挪到统计栏后：①不再和 tab 的激活态纠缠；②位置更贴近 UP 数据，语义更清楚。 */
      if (document.getElementById('agg-stat-space')) return;
      const m = location.pathname.match(/^\/(\d+)/);
      if (!m) return;
      const mid = m[1];
      const anchor = findStatItem();
      if (anchor && anchor.parentNode) {
        const node = makeStatEntry('agg-stat-space', () => openSpaceAuthorFromTab(mid));
        anchor.parentNode.insertBefore(node, anchor);
        /* 同步 anchor 的类名/字号，保证和「关注数」等视觉一致 */
        alignStatStyle(node, anchor);
      }
    }
  }
  injectAggTabs();
  /* ===== v5.13.2 定时器治理 =====
     6 个 setInterval 原本无条件永久运行，页面切到后台/被隐藏时照样扫 DOM、读缓存，
     长时间挂着会持续耗电。这里统一用 bgTick() 包一层：document.hidden 时直接跳过，
     并登记到 TIMERS，页面卸载时统一 clear。 */
  var TIMERS=[];
  function bgTick(fn, ms){
    var t=setInterval(function(){
      if(document.hidden)return;      // 后台不干活
      try{ fn(); }catch(e){ lgErr('timer','定时任务异常',{err:String(e&&e.message||e)}); }
    }, ms);
    TIMERS.push(t);
    return t;
  }
  window.addEventListener('pagehide',function(){
    TIMERS.forEach(function(t){ try{ clearInterval(t); }catch(e){} });
    TIMERS.length=0;
  });
  bgTick(injectAggTabs, 900);
  /* v5.5.9：持续扫描本页DOM里的收藏集链接并缓存到 localStorage。
     B站动态会虚拟滚动，滚出视口的<a>会被移除；缓存下来后即使链接滚走也能拿到。
     收藏集URL只存在于渲染后的<a href="…digital-card/home?…act_id=X&lottery_id=Y">，API正文只有文字。 */
  /* v5.6.1：收藏集参数写缓存（按 actId 去重，带 mid 便于按 UP 精确取） */
  function saveDlcCache(hit, mid) {
    try {
      /* v5.10.6：没有 mid 的记录不入缓存 —— 无法判定归属，留着只会污染 */
      if (!hit || !String(mid || '').trim()) return;
      const key = 'bili_opus_agg_dlc_links';
      const old = JSON.parse(localStorage.getItem(key) || '{}');
      const prev = old[hit.actId] && typeof old[hit.actId]==='object' ? old[hit.actId] : {};
      /* v5.12.5：把**原始跳转地址**存下来（hit.url）。
         这是收藏集最初被发现时的真实链接形态，可能是 blackboard/activity-XXX.html，
         也可能是 h5/mall/...。有它就优先用它，没有才按 actId/lotteryId 自己拼。 */
      /* ===== v5.13.13 不降级合并 =====
         原来是整条重写对象：只带 pair/actId/lotteryId/url/mid，
         等于每次 saveDlcCache 都把 cacheDlcLinks 写过的 ownerName、
         以及 cacheCreator 写过的 creatorMid 抹掉（chip 的「来自 xxx」和
         创作者跳转就是这么丢的）。现在一律「已有值优先，新值只补缺」。 */
      const isBB=(u)=>String(u||'').indexOf('/blackboard/activity-')>=0;
      const prevUrl=String(prev.url||'');
      const newUrl=String(hit.url||'');
      let url=prevUrl||newUrl;
      if(prevUrl && newUrl && !isBB(prevUrl) && isBB(newUrl)) url=newUrl;  // blackboard 优先升级
      const keepMid=String(prev.mid||'');
      const inMid=String(mid||'').trim();
      old[hit.actId] = {
        pair: hit.actId + ',' + hit.lotteryId, actId: hit.actId, lotteryId: hit.lotteryId,
        url: url,
        mid: inMid || keepMid,          // 传进来为空时保留原归属，别抹空
        ownerName: String(prev.ownerName||''),
        creatorName: String(prev.creatorName||''),
        creatorMid: String(prev.creatorMid||''),
        /* v5.13.18：归属证据等级 vmid/card/page。
           旧记录没有该字段 → 视为 "page"（弱证据），
           读取时据此决定是否列进某个UP的标签栏。 */
        ev: String(hit.ev || prev.ev || 'page'),
        at: Date.now(),
      };
      localStorage.setItem(key, JSON.stringify(old));
    } catch (e) {}
  }
  /* ===== v5.13.13 把创作者（昵称 + uid）回写 dlc_links 缓存 =====
     旧版只在回执里传一次，刷新后又要重新请求；写盘后「来自 xxx」标注和点创作者跳主页
     都能直接命中。只补字段，绝不覆盖已有 pair/mid/url；未登记的收藏集不新建条目。 */
  function cacheCreator(actId, cr) {
    try {
      if (!cr || (!cr.name && !cr.mid)) return;
      const key = 'bili_opus_agg_dlc_links';
      const raw = JSON.parse(localStorage.getItem(key) || '{}');
      const prev = raw[actId] && typeof raw[actId] === 'object' ? raw[actId] : null;
      if (!prev) return;
      /* ===== v5.13.14 语义分离 =====
         ownerName 的含义是「在谁的动态里发现这条链接」（来源/转发者），
         由 cacheDlcLinks 从卡片 DOM 抓；这里写的是 module/list 的**权威创作者**，
         必须写进 creatorName。此前两者共用 ownerName，互相覆盖，
         于是 chip 的「来自 xxx」和「属于当前UP」说的根本不是同一件事。 */
      if (cr.name) prev.creatorName = String(cr.name);
      if (cr.mid) prev.creatorMid = String(cr.mid);
      prev.at = Date.now();
      raw[actId] = prev;
      localStorage.setItem(key, JSON.stringify(raw));
    } catch (e) {}
  }
  /* ===== v5.10.6 清理历史脏缓存（一次性） =====
     之前几年版本往 bili_opus_agg_dlc_links 里写过不少脏数据：
       · mid 为空串（无法判定归属）
       · lottery_id 为 0
       · 超过 7 天没更新的旧记录
     这些会让「按 mid 查收藏集」命中错误条目，表现为「打开 A 的图文页却显示 B 的收藏集」。
     这里在启动时清扫一次，清完打标记不再重复跑。 */
  function purgeDlcCacheOnce() {
    try {
      const FLAG = 'bili_opus_agg_dlc_links_purged_v2';
      if (localStorage.getItem(FLAG)) return;
      const key = 'bili_opus_agg_dlc_links';
      const raw = JSON.parse(localStorage.getItem(key) || '{}');
      const out = {};
      let removed = 0;
      const now = Date.now();
      Object.keys(raw).forEach((k) => {
        const v = raw[k];
        const one = (v && typeof v === 'object') ? v : null;
        /* 老格式（字符串 'a,l'）没 mid，直接丢 —— 无法判定归属 */
        if (!one) { removed++; return; }
        const mid = String(one.mid || '').trim();
        const lot = String(one.lotteryId || '');
        if (!mid || !/^\d+$/.test(mid)) { removed++; return; }
        if (!(+lot > 0)) { removed++; return; }
        if (now - (one.at || 0) > 7 * 24 * 3600 * 1000) { removed++; return; }
        out[k] = one;
      });
      localStorage.setItem(key, JSON.stringify(out));
      localStorage.setItem(FLAG, String(removed));
    } catch (e) {}
  }
  purgeDlcCacheOnce();

  /* v5.6.1：查找进度回传内层状态栏，用户能看到"正在翻第几页"，不再是干等 */
  function logDlc(text) {
    eachWin((w) => { try { w.postMessage({ type: 'biliAggDlcProgress', text }, '*'); } catch (e) {} });
  }
  /* v5.6.0：缓存结构升级为 actId -> {pair:'a,l', mid, vmid, at}
     - 带 mid：点按钮时按当前UP精确取，不再 keys[0] 乱拿别人的收藏集
     - 兼容老格式（字符串 'a,l'），读到就顺手升级
     当前页是 space/{mid} 时，扫到的链接就归这个 mid（B站动态正文里的 vmid 参数不可靠，先用页面归属）。 */
  /* ===== v5.11.0 修「从动态页进入的UP图文页找不到收藏集」=====
     旧实现只在 space.bilibili.com 上返回 mid：
       if(location.hostname!=='space.bilibili.com') return '';
     于是**动态页 t.bilibili.com** 上恒为空串，cacheDlcLinks 扫到的收藏集链接
     只能靠 href 里的 vmid 参数定归属，而 B站收藏集链接通常不带 vmid →
     mid 为空 → 记录被丢弃或永远匹配不上。
     这就是用户报的：「通过动态页打开的UP图文找不到收藏集，从个人空间打开就能找到」。
     现在补一条：动态页上从收藏集链接所在的**卡片**里反查 UP mid
     （B站动态卡片的作者名节点带 biliscope-userid）。 */
  function dlcPageMid(){
    if(location.hostname==='space.bilibili.com'){
      const m=location.pathname.match(/^\/(\d+)/);
      return m?m[1]:'';
    }
    return '';
  }
  /* 从某个 DOM 节点向上找出「这条动态属于哪个UP」 */
  /* ===== v5.13.18 归属必须有卡片证据，严禁越出卡片 =====
     实测污染：页面级链接（推荐位 / 轮播 / 活动入口 / 广告卡）不在任何动态卡片内，
     旧实现从它向上爬 12 层找 biliscope-userid，会一路爬到 feed 容器，
     于是**抓到第一张卡片的 UP**，把毫不相干的收藏集记到那个 UP 名下。
     真机实测：loose 链接（期望归属为空）实际返回 111111（= 第一张卡片的 UP）。
     修法：先确定「所在卡片」边界，只在卡片内部查找；定位不到卡片就返回空。 */
  /* ===== v5.13.18 归属必须有卡片证据，严禁越出卡片 =====
     实测污染：页面级链接（推荐位 / 轮播 / 活动入口 / 广告卡）不在任何动态卡片内，
     旧实现从它向上爬 12 层找 biliscope-userid，会一路爬到 feed 容器，
     于是抓到「第一张卡片的 UP」，把毫不相干的收藏集记到那个 UP 名下。
     真机实测：loose 链接（期望归属为空）实际返回 111111（= 第一张卡片的 UP）。
     判据：一张动态卡片只有 1 个作者。子树里出现 ≥2 个作者名节点，
     就说明已经爬出卡片、进到列表容器 —— 此时一律不认归属。 */
  var DLC_CARD_SEL = ".bili-dyn-item, [data-oid], .bili-dyn-item__card, .dynamic-card";
  function ownerInScope(scope){
    if(!scope||!scope.querySelector) return "";
    var n = scope.querySelector("[biliscope-userid]");
    if(n){
      var v = (n.getAttribute("biliscope-userid") || "").trim();
      if(/^\d+$/.test(v)) return v;
    }
    var a = scope.querySelector('a[href*="space.bilibili.com/"]');
    if(a){
      var m = (a.getAttribute("href") || "").match(/space\.bilibili\.com\/(\d+)/);
      if(m) return m[1];
    }
    return "";
  }
  /* 找到 node 所属的动态卡片；找不到（或范围里作者不唯一）就返回 null */
  function cardOf(node){
    if(!node) return null;
    var card = null;
    try{ card = node.closest ? node.closest(DLC_CARD_SEL) : null; }catch(e){ card = null; }
    if(card) return card;
    /* B站结构变了就退化为逐层上爬，但一旦作者不唯一立刻停 */
    var cur = node, up = 0;
    while(cur && up < 12){
      if(cur.querySelectorAll){
        var all = cur.querySelectorAll("[biliscope-userid]");
        if(all.length === 1) return cur;      // 恰好一个作者 → 就是一张卡片
        if(all.length > 1) return null;       // 多个作者 → 已越出卡片，不认
      }
      cur = cur.parentElement; up++;
    }
    return null;
  }
  /* 这条链接是否真的处在「动态列表」里？
     空间页/动态页都有侧栏推荐、热门活动、官方入口等收藏集链接，
     它们不属于任何 UP 的动态，绝不能登记成归属。 */
  function inDynList(node){
    if(!node) return false;
    var SEL = ".bili-dyn-item, .bili-dyn-list__item, [data-oid], .dynamic-card, .bili-dyn-item__card";
    try{ if(node.closest && node.closest(SEL)) return true; }catch(e){}
    /* 兜底：向上找带动态列表特征的容器，但最多 8 层，避免爬到 body */
    var cur = node, up = 0;
    while(cur && up < 8){
      var c = (cur.className && String(cur.className)) || "";
      if(/dyn[-_]?(item|list|content|card)/i.test(c)) return true;
      if(cur.id && /dyn|feed/i.test(cur.id)) return true;
      cur = cur.parentElement; up++;
    }
    return false;
  }
  function midFromCardOf(node){
    var card = cardOf(node);
    if(!card) return "";                      // 定位不到卡片 → 不认归属（关键）
    return ownerInScope(card);
  }
  /* ===== v5.13.13 创作者昵称：**正确数据源是 module/list 的 creator.relate_users** =====
     用户指出：收藏集页面里的「创作者」区块本身就有 UP 主页链接，直接从那里取。
     真机抓包 + 抓完整响应体，逐个接口核对（之前两次都找错了地方）：
       · lottery_home_detail   → 只有 name(作品名)/item_list/collect_list，无创作者
       · act/basic/v2          → act_title 只是「UP名·作品名」的字符串，官方活动还会误判
       · **module/list**       → data.creator.relate_users = [{uid, nickname, avatar}, ...]
         ← 这才是页面「创作者」区块渲染用的数据，带 uid（可直接跳主页）。
     实测三个 act_id 全部命中：
       111370 → 沐霂是MUMU呀(1878154667) + VirtuaReal(413748120)  ← 两个创作者
       115197 → 炫神_(299013902)
       113550 → 明日方舟(161775300)
     取第一项作为主创作者；组件里也只显示这一个（用户要求「只要文字昵称」）。 */
  function pickCreatorFromModules(modData){
    try{
      var cr=(modData && modData.creator) || null;
      if(!cr) return null;
      var arr=cr.relate_users;
      if(!Array.isArray(arr) || !arr.length) return null;
      var u=arr[0]||{};
      var uid=String(u.uid||'').trim();
      var nick=String(u.nickname||'').trim();
      if(!nick && !uid) return null;
      return { mid: /^\d+$/.test(uid)?uid:'', name: nick };
    }catch(e){ return null; }
  }
  /* 兼容旧调用点保留（不再作为主路径） */
  function upNameFromTitles(actTitle, lotteryName){
    var t=String(actTitle||'').trim();
    var l=String(lotteryName||'').trim();
    if(!t) return '';
    if(t.indexOf('·')>=0){
      var i=t.lastIndexOf('·');
      var head=t.slice(0,i).trim(), tail=t.slice(i+1).trim();
      if(l && tail===l) return head;
      if(!l) return head;
      return '';
    }
    if(l && t===l) return '';
    return t;
  }
  /* 兼容旧调用点：保留名字但改为从卡片文案取（仅作为接口失败时的兜底） */
  /* v5.13.18：同样必须限定在卡片内 —— 旧实现同样会爬到 feed 容器，
     把「第一张卡片的 UP 名」当成这条链接的作者名记进缓存。
     注意：这里取的是「在谁的动态里发现」（来源），不是收藏集创作者，
     后者由 module/list 的 creatorName 提供，两者不可混用。 */
  function creatorNameFromCardOf(node){
    try{
      var card=cardOf(node);
      if(!card) return '';                    // 定位不到卡片 → 不猜来源
      var nm=card.querySelector('.bili-dyn-title__text,[biliscope-userid]');
      if(nm){
        var s=String(nm.textContent||'').trim();
        if(s && s.length<=40 && s.indexOf('投稿')<0 && s.indexOf('动态')<0) return s;
      }
    }catch(e){}
    return '';
  }
  function cacheDlcLinks(){
    try{
      const key='bili_opus_agg_dlc_links';
      const pageMid=dlcPageMid();
      const found=[];
      const as=document.querySelectorAll('a[href]');
      for(let i=0;i<as.length;i++){
        const h=as[i].href||'';
        /* v5.13.13：与下一行正则统一 —— blackboard 形态用 ?id=，此前整批被跳过，
           「右键复制不到原始 blackboard 地址」有一部分就是这个原因 */
        if(!hasActIdParam(h)||h.indexOf('lottery_id=')<0)continue;
        const m=h.match(/[?&](?:id|act_id)=(\d+)/),l=h.match(/[?&]lottery_id=(\d+)/);
        if(!m||!l)continue;
        /* v5.11.1：真实收藏集 act_id / lottery_id 都 > 0；lottery_id=0 是脏链接，
           写进缓存只会让后续查询命中无效参数（用户看到的 act_id=113550&lottery_id=0 就是这种）。 */
        if(!(+m[1] > 0) || !(+l[1] > 0)) continue;
        /* ===== v5.13.18 归属判定：卡片证据优先，页面 mid 只做佐证 =====
           旧优先级把「当前是 space/{mid} 页」排在卡片反查之前，于是
           UP 空间页上**任何**收藏集链接（侧栏推荐、热门活动、官方入口、
           被转发的别人收藏集）都无条件记到当前 UP 名下 —— 这是
           「标签栏里出现一堆他动态里根本没有的收藏集」的主要来源。
           现在：
             ① 链接自带 vmid —— 明确指定，最可信
             ② 卡片反查到的作者 —— 有实证
             ③ 只有卡片反查不到作者、且确实在该 UP 空间页时，才用 pageMid
                （保留 v5.11.0 修「动态页入口找不到收藏集」的能力）
             ④ 都没有 → 不入库（宁缺勿滥，不再乱挂） */
        const vm=h.match(/[?&]vmid=(\d+)/);
        const cardMid=midFromCardOf(as[i]);
        let mid = vm ? vm[1] : (cardMid || pageMid);
        /* 证据等级：vmid/card 是实证，page 只是推断。
           推断值必须额外满足「链接确实在动态列表里」，否则不认。
           这是拦住空间页侧栏推荐、热门活动被当成该UP收藏集的关键。 */
        var ev = vm ? "vmid" : (cardMid ? "card" : "");
        if(!ev && pageMid){
          if(cardMid) mid = cardMid;                 /* 卡片明确是别人 → 以卡片为准 */
          else if(inDynList(as[i])) { mid = pageMid; ev = "page"; }
          else mid = "";                             /* 不在动态列表里 → 不认归属 */
        }
        const pair=m[1]+','+l[1];
        /* v5.13.11：顺手抓创作者昵称（接口不返回，只能从卡片 DOM 取） */
        const ownerNm=creatorNameFromCardOf(as[i]);
        /* v5.13.18：拿不到归属证据就不入库。旧版会把 mid="" 的记录写下去，
           之后 dlcListOf 按 mid 匹配不到、dlcListAll 又可能把它当别人的，
           表现为「标签栏莫名多出一批收藏集」。宁缺勿滥。 */
        if(!mid) continue;
        if(!found.some(function(x){return x.pair===pair&&x.mid===mid;}))
          found.push({pair:pair,actId:m[1],lotteryId:l[1],mid:mid,url:h,ownerName:ownerNm,ev:ev});
      }
      if(!found.length)return;   // 不覆盖已有缓存（动态滚走时found为空）
      let old={};try{old=JSON.parse(localStorage.getItem(key)||'{}');}catch(e){}
      let changed=false;
      found.forEach(function(f){
        const prev=old[f.actId];
        const prevPair=prev&&typeof prev==='object'?prev.pair:prev;
        const prevMid=prev&&typeof prev==='object'?(prev.mid||''):'';
        const prevUrl=prev&&typeof prev==='object'?(prev.url||''):'';
        const prevOwn=prev&&typeof prev==='object'?(prev.ownerName||''):'';
        const prevCM=prev&&typeof prev==='object'?(prev.creatorMid||''):'';
        const prevCN=prev&&typeof prev==='object'?(prev.creatorName||''):'';
        const prevEv=prev&&typeof prev==='object'?String(prev.ev||'page'):'page';
        /* ===== v5.13.13 修「缓存字段被 DOM 扫描降级/抹掉」 =====
           旧写法只在 pair/mid 变化时整条重写对象，重写时丢掉 url 与 ownerName；
           而 mid 会因为动态卡片滚出视口、节点被 B站复用而反查失败（返回空串），
           于是归属被抹空 → 表现为「收藏集突然找不到了 / 串到别人名下」。
           规则：已有值优先，扫描结果只用来**补齐缺失**，绝不降级覆盖。
           （差分实测：先前改成 f.url||prevUrl 反而让 h5 地址覆盖了 blackboard 原始地址，
             已纠正为 prevUrl||f.url，并把 mid 一并纳入不降级。） */
        /* 地址优先级：blackboard 原始分发地址 > h5 拼接/常规地址 > 空。
           先抓到 h5、之后才在页面上看见 blackboard 时，要升级过去。 */
        const isBB=(u)=>String(u||'').indexOf('/blackboard/activity-')>=0;
        let newUrl=prevUrl||f.url;
        if(prevUrl && f.url && !isBB(prevUrl) && isBB(f.url)) newUrl=f.url;
        const newOwn=prevOwn||f.ownerName;
        const newMid=String(f.mid||prevMid||'');
        /* 证据只升级不降级：card > vmid 同级 > page */
        const EVR={vmid:2,card:2,page:1};
        const newEv=(EVR[f.ev]||0)>=(EVR[prevEv]||0)?(f.ev||prevEv):prevEv;
        if(prevPair!==f.pair||prevMid!==newMid||prevUrl!==newUrl||prevOwn!==newOwn){
          old[f.actId]={pair:f.pair,actId:f.actId,lotteryId:f.lotteryId,mid:newMid,
                        url:newUrl,ownerName:newOwn,creatorName:prevCN,creatorMid:prevCM,
                        ev:newEv,at:Date.now()};
          changed=true;
        }
      });
      if(changed)localStorage.setItem(key,JSON.stringify(old));
    }catch(e){}
  }
  cacheDlcLinks();
  bgTick(cacheDlcLinks,1500);

  /* ===== v5.4.3：动态卡片UP名旁注入「图文」小按钮，直达该UP的单UP图文聚合页 =====
     真实 DOM（2026-12 实测）：卡片是普通 div.bili-dyn-item（不是 web component）；
     UP名是 <span class="bili-dyn-title__text" biliscope-userid="mid">名字</span>，
     mid 直接在该 span 的 biliscope-userid 属性上。data 标记防重复，只在 t.bilibili.com 跑。 */
  /* ===== v5.10.7 修「动态页图文标记不持久」=====
     现象：滚动刷新后，有的卡片有「图文」按钮，有的没有（用户截图里 FU_君 有、窝窝奶兔 没有）。
     根因：原来用 nameEl.setAttribute('data-opus-done','1') 做「已注入」标记，
     而 B站动态列表是**虚拟滚动 + DOM 节点复用** —— 同一个 .bili-dyn-title__text 节点
     会被回收去显示另一个 UP，但 data-opus-done 留在节点上不会清。
     于是新 UP 一进来就被这条属性挡掉，按钮永远插不进去。
     正确做法：不看属性，看**按钮是否还在、且指向当前 mid**。
       · 已有按钮且 act===当前mid  → 什么都不做
       · 已有按钮但 act!==当前mid  → 删掉重建（节点被复用了）
       · 没有按钮                  → 插入 */
  const OPUS_BTN_ATTR = 'data-agg-opus-btn';

  /* ===== v5.10.8 修「部分卡片没有图文标记」的真正根因 =====
     旧选择器要求 mid 属性与文字在同一个节点上：
        .bili-dyn-title__text[biliscope-userid]
     但实测 B站至少有 4 种结构，只有第 1 种能命中：
        ① <span class="bili-dyn-title__text" biliscope-userid="111">A</span>      ✅
        ② <span class="bili-dyn-title" biliscope-userid="222">
             <span class="bili-dyn-title__text">B</span></span>                   ❌ 属性在父级
        ③ <span class="bili-dyn-title__text">C</span>                            ❌ 无属性
        ④ <a href="//space.bilibili.com/444">
             <span class="bili-dyn-title__text">D</span></a>                      ❌ mid 在 href 里
     这就是用户「刷新/滚动后有的卡有图文标记、有的没有」的原因。
     现在按 ①自身属性 → ②父级属性 → ③祖先 a[href] 里的 mid 顺序解析。 */
  function resolveMidOf(nameEl) {
    if (!nameEl) return '';
    /* ① 自身属性 */
    let v = (nameEl.getAttribute('biliscope-userid') || '').trim();
    if (/^\d+$/.test(v)) return v;
    /* ② 向上找带 biliscope-userid 的祖先（最多 4 层） */
    let cur = nameEl.parentElement, up = 0;
    while (cur && up < 4) {
      v = (cur.getAttribute && cur.getAttribute('biliscope-userid') || '').trim();
      if (/^\d+$/.test(v)) return v;
      cur = cur.parentElement; up++;
    }
    /* ③ 祖先里有没有指向 space.bilibili.com/<mid> 的链接 */
    cur = nameEl.parentElement; up = 0;
    while (cur && up < 4) {
      if (cur.tagName === 'A' && cur.getAttribute) {
        const h = cur.getAttribute('href') || '';
        const m = h.match(/space\.bilibili\.com\/(\d+)/);
        if (m) return m[1];
      }
      cur = cur.parentElement; up++;
    }
    return '';
  }

  function injectDynAuthorOpusBtn() {
    if (location.hostname !== 't.bilibili.com') return;
    /* 放宽选择器：只要名字节点就收，mid 由 resolveMidOf 从各处推断 */
    const names = document.querySelectorAll('.bili-dyn-title__text, .bili-dyn-title');
    names.forEach((nameEl) => {
      /* .bili-dyn-title 是外层壳，若它内部还有 __text 就跳过，避免重复插 */
      if (nameEl.classList.contains('bili-dyn-title') &&
          nameEl.querySelector('.bili-dyn-title__text')) return;
      const mid = resolveMidOf(nameEl);
      if (!/^\d+$/.test(mid)) return;
      const uname = (nameEl.textContent || '').trim().slice(0, 40);

      /* 找紧跟在 nameEl 后面的、我们插入的按钮（跳过空白文本节点） */
      let existing = null;
      let n = nameEl.nextSibling;
      while (n) {
        if (n.nodeType === 1) {
          if (n.getAttribute && n.getAttribute(OPUS_BTN_ATTR)) { existing = n; }
          break;   // 只看紧邻的第一个元素
        }
        n = n.nextSibling;
      }

      if (existing) {
        /* 指向同一个 mid → 已经好了，什么都不做 */
        if (existing.getAttribute('data-agg-mid') === mid) return;
        /* 节点被复用，按钮还指着旧UP → 删掉重建 */
        existing.remove();
      }

      const b = document.createElement('span');
      b.textContent = '图文';
      b.setAttribute(OPUS_BTN_ATTR, '1');
      b.setAttribute('data-agg-mid', mid);
      b.title = '打开 ' + (uname || '该UP') + ' 的图文聚合页';
      Object.assign(b.style, {
        display: 'inline-block', marginLeft: '12px', padding: '0 7px',
        fontSize: '11px', lineHeight: '18px', borderRadius: '4px',
        border: '1px solid #fb7299', color: '#fb7299', background: 'transparent',
        cursor: 'pointer', verticalAlign: 'middle', whiteSpace: 'nowrap',
      });
      b.onmouseenter = () => { b.style.background = '#fb7299'; b.style.color = '#fff'; };
      b.onmouseleave = () => { b.style.background = 'transparent'; b.style.color = '#fb7299'; };
      b.onclick = (e) => {
        e.preventDefault(); e.stopPropagation();
        /* 点击时重新读 mid，避免闭包拿到被复用前的旧值 */
        const curMid = (nameEl.getAttribute('biliscope-userid') || '').trim();
        const curName = (nameEl.textContent || '').trim().slice(0, 40);
        if (!/^\d+$/.test(curMid)) return;
        openSpaceAuthorFromTab(curMid, curName);
      };
      nameEl.parentNode.insertBefore(b, nameEl.nextSibling);
    });
  }
  injectDynAuthorOpusBtn();
  bgTick(injectDynAuthorOpusBtn, 900);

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
  bgTick(placeFabUp, 2000);
  console.log('[B站图文聚合器 v5.13.34] 已加载。');
})();