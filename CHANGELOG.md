# B站图文聚合器 · 更新日志

> 本文件装全部历史更新记录。脚本头部的 `@changelog` 只保留最近三版，避免文件头臃肿。

**仓库**
- GitHub：<https://github.com/ZhiShuide77/bilibili-opus-aggregator>
- Gitea：<https://gitea.com/zhishui/scripts-collection>

**反馈**：QQ 群 **1130509805**

---

## 目录

| 版本 | 一句话 |
|---|---|
| v5.13.16 | 修「无法进入全屏播放」：用户点的是 video 原生全屏键，脱离手势被拒 → 去掉原生键 + 原型级同步重定向到容器；图标改成左右 ‹ › |
| v5.13.15 | 收藏集视频支持↑↓切换（图标，视频内外各一套）；全屏改由容器承载且切换不掉全屏；修控件重建导致掉全屏、按钮重叠4px；修下载/评论的 HOST_CHAIN 断链 |
| v5.13.14 | 修收藏集标签悬浮说明说错归属：来源≠创作者，isOwn 被当成归属宣称；改四态权威判定 |
| v5.13.13 | 补完创作者 uid 链路 + 修缓存被 DOM 扫描降级 + blackboard 地址整批没进缓存（5 处守卫） |
| v5.13.12 | 创作者昵称修好了：真数据源是 act/basic/v2 的 act_title（「UP名·作品名」） |
| v5.13.11 | 收藏集头部改两行：作品名+创作者昵称（可点跳主页），返回图文挪到状态行，只要文字不要头像 |
| v5.13.10 | 修「加载一部分后不再加载」：has_more 空页误判到底 + busy 永久卡死 |
| v5.13.9 | 按用户要求封死套娃：聚合页里禁止再开聚合页，入口直接置灰并写明原因 |
| v5.13.8 | 套娃第 2 层打通：sendHost 只发 opener / isAncestor 认子窗口 / warmup 不一次用光 |
| v5.13.7 | 按用户要求「打开前自检，不合格就封路」——不再抢救套娃，直接拦死并弹窗说明 |
| v5.13.6 | 修「套娃后第 3 层永远 0 条」——浏览器不允许隔层读 opener，中间层需转发 |
| v5.13.5 | 修「一直 0 条等一小时也不出」——把「postMessage 没报错」误当成「对方已受理」 |
| v5.13.4 | 修「切到紧凑后卡片全压成细竖条」——切样式未重建 .ccol 骨架 |
| v5.13.3 | 五个无上限容器加淘汰策略（ARC/CLS 持久化会撞 5MB 配额，实测 119k 条触发 QuotaExceededError） |
| v5.13.2 | 全量安全审计：修 XSS（名单未转义）/ 2 处崩溃 / 紧凑模式全量重建 / 正文不更新 / cols=NaN 等 8 处 |
| v5.13.1 | 备份导入/导出审计：修 5 处（键名无校验 / 值无校验 / keys 重复 / ver 写死 / 重置范围不全） |
| v5.13.0 | 默认值调整：看图遮罩 20%→50%、视频音量 100%→60%（含老用户迁移） |
| v5.12.9 | 安全审计：修 6 处潜在问题（hash 崩溃 / 监听器泄漏 / blob 泄漏 / SU_FEED 增长 / isAncestor 过宽） |
| v5.12.8 | 整理：更新日志搬出脚本，头部只留最近三版 |
| v5.12.7 | 【真根因：收藏集标签右键菜单「点了没反应、没气泡」= mousedown 抢跑】 用户描述「… |
| v5.12.6 | 【两个实测 bug：①进来卡在 0 条 ②复制点了没东西】 ①【卡在 0 条，刷新才好】真机… |
| v5.12.5 | 【收藏集链接改为「原样返回最初那条地址」——不再自己拼】 用户问得对：脚本本来就有「最开始获… |
| v5.12.4 | 【修「右键复制收藏集链接，复制出来是空的」——模板字符串吞掉反斜杠】 根因：v5.12.3 … |
| v5.12.3 | 【收藏集标签右键复制链接 + 恢复「粘贴链接添加收藏集」】 ①新增收藏集标签右键菜单：在「黄… |
| v5.12.2 | 【修「紧凑模式依旧在动」——CSS columns 是平衡列布局，会整列重排】 常规模式（G… |
| v5.12.1 | 【撤回 v5.12.0 的布局重做，恢复原视觉；只保留"不再自己乱动"的最小改动】 用户指出… |
| v5.11.9 | 【修「卡片点「图文」进入的单UP页一直 已抓 0 条」——结构性根因】 现象：在卡片上点「图… |
| v5.11.8 | 【v5.11.7 只修了一半：瀑布流视图漏了，现在两条视图统一】 v5.11.7 的粘性过滤… |
| v5.11.7 | 【修「卡片墙第一排的卡片一直在眼前晃、不停留」】 结论先说：排布方向（左→右、上→下）本来是… |
| v5.11.6 | 【用户要求：收藏集 / UP 图文出错误时一律静默，只打控制台，不弹窗、不跳转、不切视图】 … |
| v5.11.5 | 【按用户要求把两个入口彻底统一】用户指出：动态卡片UP名旁的「图文」与UP空间统计栏的「图文… |
| v5.11.4 | 【修「浏览图文时突然跳进收藏集 + 已有收藏集突然消失」】两个都是 v5.10.6 修漏的同… |
| v5.11.3 | 【修「同一UP的图文页，从个人空间进能扫出几十个收藏集，从动态页进只有1个」——根因是收藏集… |
| v5.11.2 | 按用户要求改为「别人的收藏集也列出，但要标注」——v5.11.1 的做法是「归属不符就跳过」… |
| v5.11.1 | 【修「动态页扫到别人的收藏集」——这才是两入口差异的真根因】用户问得很准：两条入口调的是同一… |
| v5.11.0 | 【修「从动态页进入找不到收藏集，从个人空间进入却正常」】根因在 dlcPageMid()：它… |
| v5.10.9 | 【修「多个收藏集全叫同一个名字、分不清」】用户截图里三个 chip 全显示「星瞳」。根因：c… |
| v5.10.8 | 【修「部分卡片始终没有图文标记」的真根因】v5.10.7 只解决了 DOM 复用，但用户刷新… |
| v5.10.7 | 【修「动态页图文标记不持久」】用户截图里有的卡片有「图文」按钮、有的没有。根因：原来用 na… |
| v5.10.6 | 【修「收藏集串到别的UP」+「滚动时自己跳收藏集」】①串味根因：biliAggDlcDisc… |
| v5.10.5 | 【修「没有收藏集的UP点进去也弹诊断面板 + 面板不显示链接」】用户贴出请求是 act_id… |
| v5.10.4 | 【修「从动态页进UP个人图文，已抓 0 条」】根因：单UP页抓取只调 opus/feed/s… |
| v5.10.3 | 统计栏「图文」两项小改（用户要求）——①**下面那行「聚合」改成「?」**；②**补 hov… |
| v5.10.2 | space 页「图文」入口从 tab 栏挪到统计栏、放在「关注数」左边（用户要求）。根因：原… |
| v5.10.1 | 【找到并修掉「有标题却显示（无标题图文）」的最底层根因】用户贴了真实 opus(126323… |
| v5.9.9 | 【补齐 v5.9.8 的两个缺口】①**旧缓存兼容**：v5.9.8 给 post 打了 s… |
| v5.9.8 | 【修「动态图文页（主 feed）无标题过滤完全不生效」】用户切到主聚合页后依旧过滤不了。根因… |
| v5.9.7 | 【修「投稿视频类动态永远被判无标题」】根因：enrichFromDetail 只读 modu… |
| v5.9.6 | 收藏集切换条三处改动（用户要求）——①**去掉「选中项置顶」排序**：原来 renderDl… |
| v5.9.5 | 【修「仍然无法过滤无标题」】根因有两个，缺一不可：①**队列上限**：SU_DETAIL_M… |
| v5.9.2 | ①新增「按评论筛」（与「按点赞筛」完全对称，阈值输入框 mincmt/minCmt，判定码 … |
| v5.9.1 | 收藏集打不开时给出可读诊断（用户："该收藏集没有卡片能不能展示更多的信息啊？我想知道它是这个… |
| v5.8.7 | 「UP图文 · xxx」scope 标签补 hover 反馈（用户报：鼠标放 UP收藏集 上… |
| v5.8.6 | 视频音量/静音持久化（用户报：退出重进声音变回原样）——根因是 dlcVideoPaint(… |
| v5.8.5 | 看图遮罩可调（用户要求：默认 20%，视频/图片分开给滑杆）——①#cover（图文/收藏集… |
| v5.8.4 | 修「切下一张时上一张快速放大到左上角」（用户描述：时有时无，靠运气复现）。根因：#bigim… |
| v5.8.2 | 收藏集查看器与图文那套对齐 + 视频退出/进度条/遮罩修（用户四点）——①静态图交互改成和图… |
| v5.8.0 | 收藏集观看体验改版（用户五点要求）——①视频改全屏播放：不再往卡片里塞 <video>，图片… |
| v5.7.1 | 修两个实测 bug：①「收藏集→图文→再点UP收藏集」显示"该收藏集没有卡片"——根因是 b… |
| v5.6.1 | 修「兜底翻页够不到」：实测用户这条动态在 UP 图文列表的【第 2 页 index 17】，… |
| v5.6.0 | 【根因修复·收藏集始终看不到内容】三处致命问题一起改：①收藏集URL其实在 opus/det… |
| v5.5.9 | 「UP收藏集」链接发现加缓存——B站动态列表是虚拟滚动，滚出视口的<a>会被移除导致扫不到。… |
| v5.5.8 | 「UP收藏集」按钮改为自动从B站页面DOM发现收藏集链接——收藏集URL只存在于浏览器渲染后… |
| v5.5.7 | ①scope标签去掉「只看」字样(改「UP图文 · <名字>」)；②收藏集视图里点顶部「UP… |
| v5.5.6 | 修收藏集视图「返回图文」按钮失效——原实现改location.href的hash，但blob… |
| v5.5.5 | 修粘贴收藏集链接报"链接无效"——parseDlcUrl 改用纯正则抠 id/lottery… |
| v5.5.4 | 修 HTTP 412 抓取中断——GM_xmlhttpRequest 分支补带 docume… |
| v5.5.3 | header「UP收藏集」按钮改为单UP页始终显示——v5.5.2虽加了按钮但默认displ… |
| v5.5.2 | ①单UP页恢复显示排序条(之前被display:none隐藏)，且「时间」模式在visibl… |
| v5.5.1 | 修回归：v5.4.7安全审计把内层所有 opener.postMessage 目标源写死 t… |
| v5.5.0 | 新增收藏集视图——动态正文里的收藏集传送门(type=dlc链接)解析出act_id/lot… |
| v5.4.8 | 设置页「导出配置」按钮配色跟随主题——之前粉底白字在浅色主题下与周围白底按钮格格不入，改为 … |
| v5.4.7 | 安全审计：①双层message监听器加来源校验(外层只认aggWins自己开的窗口、内层只认… |
| v5.4.6 | 源头修复工具栏误收起(举一反三)——v5.4.5只锁了切tab/展开fab，点筛选按钮仍触发… |
| v5.4.5 | 修「手动展开工具栏后从设置/作者切回过滤，工具栏瞬间收起」——切tab时各pane高度差异巨… |
| v5.4.4 | ①动态卡片UP名与「图文」按钮间距加大(6→12px)；②补上设置页「页间延迟/最多翻」输入… |
| v5.4.3 | 按用户提供的真实DOM修正动态卡片「图文」按钮注入——卡片是普通div.bili-dyn-i… |
| v5.4.2 | 动态页 t.bilibili.com 每条动态卡片的UP名后注入「图文」小按钮，点击直达该U… |
| v5.4.1 | 粉色圆按钮改为只在 www.bilibili.com 首页出现——t.bilibili.co… |
| v5.4.0 | 设置标签页新增「配置备份」——导出/导入/重置。导出把全部 localStorage 键(主… |
| v5.3.11 | 右下角粉色圆形「图文」按钮保持原样，只把位置向上挪到顶部分区栏「社区中心」那一行（右侧），不… |
| v5.3.4 | 修「图文」与前面「投稿 277」贴太近——数字徽标后面没有 gap，克隆项直接插在徽标后就紧… |
| v5.3.3 | 修「图文」跟着「投稿」一起变蓝、共用下划线——cloneNode 把模板的激活态 class… |
| v5.3.2 | 修两个偶发问题：①头部收起后顶部留大片空白——.hdr.hid 只用 transform 移… |
| v5.3.1 | 页内入口融入 tab 栏——v5.3.0 自己造的 button 把「投稿 999+」劈成「… |
| v5.3.0 | 新增两个页内入口：①动态页 t.bilibili.com 的 tab 栏「专栏」右边插入「图… |
| v5.2.2 | 发布到 GitHub（ZhiShuide77/bilibili-opus-aggregato… |
| v5.2.1 | ①瀑布流图注UP名在浅色主题下看不见——遮罩 --grad-info 两种主题都刻意保持深色… |
| v5.2.0 | 新增白天主题（顶栏太阳/月亮图标一键切换，存 cfg.theme，UP图文页与动态图文页各存… |
| v5.1.0 | 加载参数默认值改为 一次拉3页 / 补到5屏 / 低于4.5屏补（含 6 处 fallbac… |
| v5.0.3 | 紧凑模式卡片边界不清——旧写法是 column-gap:0 + 卡片透明无边框，只靠相邻选择… |

---

## 详细记录

### v5.13.16

【修「无法进入全屏播放」+ 切换图标改成左右 ‹ ›】

用户反馈两点：

> 无法进入全屏播放，图标的方向不对应该是要这样子的方向 < 或 >

#### ① 图标方向

上一版我做成上下箭头（↑↓），用户对照图片查看器的 \`‹ ›\` 指出应为左右。改成左右尖角：

\`\`\`
prev: M14.5 6l-6 6 6 6     ← 左尖
next: M9.5 6l6 6-6 6       ← 右尖
\`\`\`

同时把「里面那套」按钮从上下摆放改为**画面左右两侧**。顺带让上一版「上下两颗重叠 4px」的问题从结构上消失 —— 不再需要靠 \`min-height\` 硬撑间距。

#### ② 全屏失败的真根因（真机复现）

用户点的是 **video 原生控制条里的全屏键**。故障链：

\`\`\`
video.requestFullscreen()
  → 浏览器让 <video> 自己成为全屏元素
  → 我们的按钮在 wrap 里，不在全屏子树 → 全屏后按钮全消失
  → 接管逻辑 exit + setTimeout 再请求 wrap
  → 那一刻已脱离用户手势 → 浏览器拒绝
实测：native="called" 而 fullscreenElement=null   ← 完全没全屏
\`\`\`

表现就是「点了没反应」。上一版我测的是**自己的 ⛶ 按钮**（走 click 手势内同步请求），所以测不出这个 —— 用户点的入口和我测的入口不是同一个。

**修法（两层）**：

\`\`\`
· controlslist="nofullscreen" —— 从源头去掉原生全屏键，只留我们自己的 ⛶
· 原型级重定向 HTMLVideoElement.prototype.requestFullscreen：
  任何「让 video 自己全屏」的请求，**同步**转交给容器 #dlvvidwrap。
  同步调用仍在同一次用户手势内，所以不会被「需要用户激活」拒绝。
· 删掉 exit 后异步 re-request —— 那正是把已经成功的全屏也弄没的路径
\`\`\`

#### ③ 全屏失败不再静默

按错误类型在状态栏写人话（不弹窗、不跳转，符合既定要求），console 留详细原因：

\`\`\`
fullscreenEnabled===false  → 「本浏览器已禁用全屏 · 切换按钮仍可用」
NotAllowedError            → 「全屏被浏览器拒绝（需要直接点击按钮…）」
SecurityError              → 「当前页面不允许全屏 · 请从B站页面重新点「图文」进入」
无 API / 异常              → 「该浏览器不支持全屏 · 切换按钮仍可用」
\`\`\`

提示文案也同步改成 \`←→ 切换视频\`。键盘仍同时兼容 \`←/→\` 与 \`↑/↓\`。

#### 实测（真机 headless Chrome + CDP，真实鼠标事件）

\`\`\`
13/13 PASS
  video.requestFullscreen → fullscreenElement = dlvvidwrap（不是 VIDEO）
  重定向后 promise = ok
  全屏里按钮在全屏子树内 = true
  全屏里切换 → src=clip2 且仍保持全屏
  controlslist=nofullscreen 已设 ／ 原型补丁生效
  prev 图标 = M14.5 6l-6 6 6 6 ／ next = M9.5 6l6 6-6 6（out/in 两套都验）
  in 按钮左右布局、不重叠
  fullscreenEnabled=false → 状态栏「本浏览器已禁用全屏 · 切换按钮仍可用」

tooltip 四态回归（v5.13.14/15 无回归）：
  单UP页  自己家的集 → 创作者就是当前UP
          恋爱猫词   → 创作者是 花园Serena（不是当前UP）[other]
          归属未知集 → 在当前UP（沐霂是MUMU呀）的动态里发现（创作者归属未知）
          别人家的集 → …来源 张三（创作者归属未知）[other]
  主聚合页 恋爱猫词   → 创作者是 花园Serena
          归属未知集 → 在你关注的UP的动态里发现（创作者归属未知）
\`\`\`

---

### v5.13.15

【收藏集视频支持「上一个 / 下一个」切换：图标形式，视频内外各一套】

用户要求：

> 收藏集的播放视频要是有上下切换播放视频就好…我希望是以图标的形式进行呈现，在视频里面和视频外分别要有，因为视频全屏的话，视频外就看不到了，所以视频里面也要有

#### ① 旧版是刻意禁用的

\`dlcVideoPaint()\` 里有一行 \`['#dlvprev','#dlvnext'].forEach(e => e.style.display='none')\`，上方注释写着「视频层：只播视频，不支持左右切（视频不是图集）」。按钮本来就存在，只是被藏了。

现在启用，并改成**上下箭头图标**（↑ 上一个 / ↓ 下一个）。切换序列只收「有视频的卡」：

\`\`\`
dlcVideoList()：只保留 videos 非空且 type===2 的卡
→ 在视频之间循环，不会跳到静态卡
  （旧 dlcViewerStep 会把图片渲染进视频层，行为很怪）
\`\`\`

#### ② 两套按钮

| 位置 | 挂在哪 | 作用 |
|---|---|---|
| \`.vnav.out\` | \`#dlv\` 层（视频两侧留白） | 非全屏时最好点，不被原生控制条挡 |
| \`.vnav.in\` | \`#dlvvidwrap\` 内 | 随容器进全屏 |

\`×\`、\`⛶\`、序号也各补一套在容器内 —— 它们原本只存在于 \`#dlv\` 层，全屏时用户完全看不见，正是用户指出的那点。

#### ③ 全屏接管

原生全屏只让 \`<video>\` 自己铺满，**它的兄弟节点（包括放在 wrap 里的按钮）都不在全屏子树内**，所以「给 video 加按钮」这条路根本走不通。

\`\`\`
拦住 video 自身的 fullscreenchange / dblclick
→ 改让容器 #dlvvidwrap 进全屏
→ 按钮作为容器子节点，全屏时依然可见
→ fullscreenchange 里若发现全屏元素是 video，纠正为容器
\`\`\`

#### ④ 实测抓到的关键 bug：切换会掉出全屏

第一版每次切换都 \`stage.innerHTML=...\` 重建 wrap，而 **wrap 正是全屏元素** —— 它被销毁，浏览器自动退出全屏。实测表现：

\`\`\`
全屏里点 nextIn → src 确实变了，但 A_stillFs = null   ← 退出了全屏
\`\`\`

改成**控件只建一次、切换只改 video 的 src/poster**：

\`\`\`
dlcVideoChrome()  // 建 wrap + video + 4 控件 + 绑定（已存在则直接复用）
dlcVideoPaint(o)  // 只做 v.src=… / poster=… / disabled / 序号
\`\`\`

修后：\`A_stillFs = "dlvvidwrap"\`，全屏里连续切换不掉。

#### ⑤ 按钮重叠（实测 4px）

旧定位 \`prevIn{top:16px}\` + \`nextIn{bottom:76px}\`，在 wrap 最小高度下：

\`\`\`
prevIn y=326..372   nextIn y=368..414   → 重叠 4px
点「上一个」实际命中「下一个」
\`\`\`

改为 \`top:max(16px,10%)\` / \`bottom:max(76px,10%)\` 并把 \`min-height\` 提到 260。实测 \`overlap=false\`、\`elementFromPoint\` 命中自身。

只有一部视频时四颗按钮 \`disabled\`、不显示序号（不假装能按）。

#### ⑥ 顺手修两处 v5.10.5 改名漏下的断链

\`HOST_CHAIN\` 早在 v5.12.6 改成函数 \`hostChain()\`，但仍有两处当变量读：

| 位置 | 后果 |
|---|---|
| \`dlcDownload()\` | 点收藏集「下载」直接 ReferenceError，无任何提示 |
| \`openComments()\` | 评论永远停在「加载评论中…」，无提示 |

改成实时 \`hostChain()\`。另把 \`biliAggDlcList\` 的 mid 守卫从静默 \`return\` 改成 \`lgErr\` 记原因 —— 这类「消息到了但没人处理」正是之前「卡住不出内容」最难查的原因。

#### 实测（真机 headless Chrome + CDP，真实鼠标事件）

\`\`\`
13/13 PASS：
  全屏元素 = dlvvidwrap
  里面 4 控件 inFsSubtree 全 true ／ 外面 2 按钮 false
  全屏里点 nextIn → src=clip2 且仍在全屏
  Esc 只退全屏、不关层
  按钮不重叠、命中测试=自身
  单视频：四颗 disabled + 无序号
  评论/下载无 ReferenceError（评论面板 boxCls 含 show）
  静态卡仍走 #cover（图片路径未受影响）
  tooltip 四态 9/9 无回归
\`\`\`

#### 一个我自己写错的测试（差点误判成产品 bug）

R1（单UP页）chips 一直为空，我一度以为归属判定被这次改动改坏了。逐层排查（消息是否送达 → \`isAncestor\` → \`SCOPED\` 值 → 分支顺序）都正常，最后给守卫加了 \`lgErr\` 才看清：**是我的测试脚本 \`snip()\` 只替换 \`__SEL__\`，而 \`pushCases\` 用的占位符是 \`__CUR__\`**，于是推出去的 mid 是字面量 \`"__CUR__"\`，被守卫正确拦下。R2「通过」也是假通过（那边 \`SCOPED=""\` 直接放行）。

修正占位符后 R1 立刻 4/4 正确。产品代码从头到尾没这个问题 —— 但那条 \`lgErr\` 留下来了，因为它本来就该有。

---

### v5.13.14

【修「收藏集标签悬浮说明说错归属」—— 来源 ≠ 创作者】

用户实测截图：当前UP=沐霂是MUMU呀，正在看的收藏集「恋爱猫词」创作者其实是**花园Serena**，chip 悬浮却写「属于当前UP」。

#### 根因是语义混用，不是文案笔误

`isOwn` 的真实含义只是「**这条链接是在当前UP发的动态里发现的**」（缓存 `mid` 由卡片 DOM 反查），而 tooltip 把它当成「这个收藏集**属于**当前UP」来说。转发/合集动态里发现的往往是别人的收藏集，于是必然误报。

另有一处是我在 v5.13.13 自己埋的字段冲突：

| 字段 | 本该表示 | 实际被写入 |
|---|---|---|
| `ownerName` | 在**谁**的动态里发现这条链接（来源/转发者） | `cacheCreator` 把**创作者**昵称也写进了这里 |
| `creatorMid` | 权威创作者 uid（`module/list`） | 只有它可信 |

两者互相覆盖 → 「来自 xxx」说的根本不是来源。

#### 修法

```
cacheCreator → 写 creatorName（不再污染 ownerName，ownerName 回归「来源」本义）
saveDlcCache / cacheDlcLinks 的不降级合并一并保住 creatorName
内层归属改四态判定，以 creatorMid(uid) 为权威：
  yes     创作者 == 当前UP   → 「创作者就是当前UP」
  no      创作者 != 当前UP   → 「创作者是 花园Serena（不是当前UP）」+ 虚线弱化
  known   有uid但本页无参照   → 「创作者是 花园Serena」（主聚合页走这条）
  unknown 拿不到uid          → 「在当前UP（…）的动态里发现（创作者归属未知）」
主聚合页（无 #only=）不存在「当前UP」概念 → 措辞改「你关注的UP」
创作者块 stored 不再兜底 ownerName（会把来源显示成创作者）
```

核心原则：**拿不到权威值时只陈述发现位置，绝不宣称归属。**

#### 实测（真机 headless Chrome + CDP，两种页面 × 四种归属）

```
单UP页（当前UP=沐霂是MUMU呀 1878154667）
  自己家的集 → · 创作者就是当前UP                        [normal]  PASS
  恋爱猫词   → · 创作者是 花园Serena（不是当前UP）        [other]   PASS
  归属未知集 → · 在当前UP（沐霂是MUMU呀）的动态里发现（创作者归属未知）  [normal] PASS
  别人家的集 → · 在当前UP（沐霂是MUMU呀）的动态里发现，来源 张三（创作者归属未知） [other] PASS

主聚合页（无「当前UP」参照）
  恋爱猫词   → · 创作者是 花园Serena          ← 有uid就直接报，不再谎称归属未知  PASS
  归属未知集 → · 在你关注的UP的动态里发现（创作者归属未知）                        PASS
  残留「属于当前UP」/「不是当前UP的收藏集」误判文案：无                            PASS
```

回归 10/10 全通过（T1 缓存不降级 / T2 真实鼠标点击跳创作者 uid / T3 清单合并 / T4 昵称搜索兜底 / T5 畸形 hash 不崩）。

---
### v5.13.13

【补完创作者链路 + 修「复制链接又变回拼接地址」——顺带查出两处一直没通的老断点】

上一版（v5.13.12）把数据源换对了（`module/list` 的 `creator.relate_users`），但**只改到外层就断了**：内层 `renderDlcCreator` 仍拿 `ownerMid` 跳主页，而 `ownerMid` 是「这个收藏集登记在哪个 UP 名下」——别人的收藏集时它是来源 UP，**点创作者会跳错人**。

#### ① 创作者 uid 真正贯通

```
module/list -> data.creator.relate_users[0] = {uid, nickname}
  -> 回执 biliAggDlcResult{ upName, upMid }
  -> 内层写回 DLC_LIST.creatorName / creatorMid
  -> 点昵称跳 space/{uid}
```

新增 `cacheCreator()` 把昵称 + uid 写进 `bili_opus_agg_dlc_links`，刷新后免重取。

#### ② 守卫与正则不一致：blackboard 地址整批没进缓存

`cacheDlcLinks` 的白名单守卫写 `indexOf('act_id=')`，但下一行解析正则 `[?&](?:id|act_id)=(\d+)` 本来就认 `id=`。而 B 站官方分发的收藏集地址正是 blackboard 形态（`?type=dlc&id=111370&lottery_id=111371`）——**守卫先跳过它，正则永远轮不到执行**。同类不一致共 5 处，统一改为 `hasActIdParam()`。

⚠️ 不能简单写成 `indexOf('id=')`：`'lottery_id='` 本身含子串 `id=`，那样判断恒真、守卫形同虚设。必须锚定在 `?` 或 `&` 之后（且不能用正则——模板字符串会吞反斜杠）。

#### ③ 缓存被 DOM 扫描降级（我先修错、后纠正）

`cacheDlcLinks()` 每 1.5 秒扫一次 DOM，命中就整条重写缓存对象，丢掉 `url` / `ownerName` / `creatorMid`。我第一版改成「新值优先」（`f.url||prevUrl`），**差分实测反而更糟**：动态卡片上的链接是 h5 形态，于是每轮扫描都用 h5 地址**覆盖掉**原本更好的 blackboard 原始地址。

正确规则 = **不降级合并 + blackboard 优先升级**：

```
已有 blackboard + 扫到 h5  -> 保持 blackboard（不降级）
已有 h5       + 扫到 BB    -> 升级为 blackboard
mid 传空                   -> 保留原归属（此前会被抹成空串 -> 「收藏集突然找不到 / 串到别人名下」）
```

#### ④ `dlcPairFromDetail` 从来没带出过原始 URL

`hit = { actId, lotteryId }` 少了 `url`，于是 `saveDlcCache` 里的 `hit.url` 恒为 `undefined`——**「从 opus/detail 的 jump_url 发现收藏集」这条路径从未存下原始地址**，v5.12.5 声称修好的能力在这里其实是断的。补上 `url`，并只在整串确实是 URL 时才记（正文里拼的半截文本不算）。

#### 实测（真机 headless Chrome + CDP）

```
T1 外层扫描 26 秒 / ~17 轮：url(blackboard)、ownerName、mid 全保留，且 at 时间戳不再变化（不再抖动重写）
T2 创作者块 hidden=false text=沐霂是MUMU呀 cursor=pointer
   真实鼠标点击 -> space.bilibili.com/1878154667/   <- 创作者本人；ownerMid 故意设成 999999 作诱饵
T3 二次推送清单后创作者块仍在（mergeDlcList 已合并 creator* 字段）
T4 全新页面无 creatorMid -> 退到 search.bilibili.com/upuser?keyword=仅昵称UP
T5 畸形 hash #only=%&name=%E4 -> 页面正常渲染，无异常
```

缓存合并逐情形验证：

| 场景 | 结果 |
|---|---|
| 空缓存写 blackboard | BLACKBOARD ✅ |
| 已有 blackboard 再来 h5 | 仍是 BLACKBOARD（未降级）✅ |
| 已有 h5 后来 blackboard | 升级为 BLACKBOARD ✅ |
| `saveDlcCache` 时 mid 传空 | 保留原 777，ownerName/creatorMid 未被抹 ✅ |
| mid 传新值 888 | 显式新归属优先 ✅ |
| 无 mid 且无原值 | 不入库（沿用 v5.10.6）✅ |
| 半截文本含 `act_id=123&lottery_id=456` | 不误判为 URL，返回 null ✅ |
| `lottery_id=0` 脏数据 | 仍被拒 ✅ |

#### 一个自己写坏又修回的过程

改守卫时用批量替换，误把注释写成**未闭合的 `/*`**——它位于 `STANDALONE_HTML` 模板字符串内，把下面的 `var m1/m2` 整段吞进注释，而 `node --check` 只检查外层 JS、**看不见模板里的这个错**（外层照样通过）。是单独编译内层脚本 + 真机行为异常才暴露的。教训：改内层模板必须单独编译内层，光靠 `node --check` 会漏。

---
### v5.13.12

【修「创作者昵称不显示」——找到真正的数据源】

用户反馈：v5.13.11 布局已变（输入框下移了），但创作者昵称没出现。

#### 之前找错了地方

真机抓包逐个接口核对：

| 接口 | 结果 |
|---|---|
| `lottery_home_detail` | 只有 `name`(作品名)/`item_list`/`collect_list`，**无创作者** |
| `x/space/acc/info` | 未登录返回 `-401`/`-799`，拿不到 |
| `module/list` | `collector.rank_list` 是「中奖排行」，不是创作者 |
| **`act/basic/v2`** | **`act_title` 形如「UP名·作品名」** ← 正确来源 |

实测 `act_id=111370` 的 `act_title` = `沐霂是MUMU呀·沐色圣歌`。

#### 拆分规则（不能盲拆）

| 情况 | 处理 | 实测样本 |
|---|---|---|
| 含「·」且末段 == `lottery_name` | UP 名 = 前面所有段 | `沐霂是MUMU呀·沐色圣歌` → `沐霂是MUMU呀` ✅ |
| 不含「·」且 != `lottery_name` | UP 名 = `act_title` 本身 | `炫神` → `炫神` ✅ |
| == `lottery_name` | 官方活动，无 UP，返回空 | `2026明日方舟音律联觉` → 空 ✅ |

为什么不能盲拆：官方活动（如明日方舟联名）的 `act_title` 就是活动名，硬拆会得到假 UP 名。

实测 **6/6 通过**，包括「UP名·别的作品」这种末段不匹配的情况也保守返回空。

#### 链路

```
biliAggDlcFetch → lottery_home_detail（拿卡片）
                → act/basic/v2（拿 act_title）
                → upNameFromTitles() 拆出 UP 名
                → biliAggDlcResult{ upName } → renderDlcCreator() 显示
```

取创作者失败不影响收藏集加载（`catch` 后仍正常回执）。

拿不到 `mid` 时，点击创作者改为跳 B站用户搜索页（用名字搜），而不是完全不响应。

---

### v5.13.11

【按用户要求重排收藏集头部，给创作者腾位置】

用户原话：

> 在作品名字的右边去显示创作者的昵称，点击昵称跳转到对应的主页，跟昵称排在同一行…需要把链接输入框移动到打印消息的同一行，它的右边有继续暂停的按钮，就移到这一行，包括打开或者关闭那个按钮，也要往上挪。

后续明确：**不要头像，只要文字昵称**。

#### ① 头部改两行

| 行 | 内容 |
|---|---|
| 第 1 行 | 作品名 + 创作者昵称（可点跳主页） |
| 第 2 行 | 提示 + 链接输入框 + 「打开收藏集」 |

原来一行塞了 5 个元素（名称/提示/输入框/打开/返回），宽度不够，创作者完全没位置。

#### ②「返回图文」挪到状态行

紧跟暂停键，只在收藏集视图里显示。这样头部第 1 行整行都是创作者的位置——**实测整行可用宽度 824px**。

#### ③ 创作者数据从哪来

B站收藏集接口**不返回创作者**，实测确认：

| 接口 | 结果 |
|---|---|
| `lottery_home_detail` | 只有 `name`(作品名)/`item_list`/`collect_list` |
| `x/space/acc/info` | 未登录返回 `-799` 风控 |
| 其他 8 个猜测路径 | 全部 404 |

所以昵称只能从「收藏集链接所在的那张动态卡片」的 DOM 抓：

```
creatorNameFromCardOf() → dlc_links 缓存 → dlcListAll → pushDlcList → DLC_LIST → renderDlcCreator()
```

拿不到就整块隐藏，不占位、不显示「未知」。

#### ④ 只要文字，不要头像

按用户要求去掉了 `<img>` 和对应 CSS，创作者块变成纯文字胶囊。

#### 实测

```
第1行: 2 个子元素  「收藏集 沐霖是MUMU呀」
第2行: 3 个子元素  「提示 + 输入框 + 打开」
创作者块: 102x23, cursor:pointer（可点）
第1行宽度: 824px（整行可用）
无数据时: hidden=true，不占位
```

---

### v5.13.10

【修「动态页点入图文，加载一小部分后不再加载」】

审出两个**不报错**、因而最难查的真因：

#### ① hasMore 误判到底

```js
// 旧：任意一项成立就停机
if (!d.has_more || !d.offset || !items.length) { feed.hasMore = false; break; }
```

B站 feed 会偶尔返回「**items 为空但 has_more 仍为 true**」的中间页（风控缓冲 / 过滤页 / 游标过渡页）→ 旧代码直接判定到底，后续再也不翻。

修复分三级：

| 情况 | 处理 |
|---|---|
| `has_more === false` | 真的到底，停 |
| `has_more` 为 true 但无 `offset` | 记日志后停 |
| `has_more` 为 true 且 `items` 为空 | **不断言到底**，继续翻；连续 3 页空才放弃 |

实测对比：

```
空页 + has_more=true   | 旧: 停止  | 新: 继续(空页)
```

#### ② busy 永久卡死

`requestMore()` 置 `busy=true` 后，**只有外层回 done 才释放**。外层若不回应（`isOurAgg` 认不出窗口 / 页面切后台 / 请求被吞），`busy` 永久为 true → 之后滚动与「加载更多」全被 `if(busy)` 挡掉。

修复：新增 20 秒看门狗 `armMoreWatchdog()`，超时强制解除 `busy` 并提示可重试。

#### 另外

- `autoFilled` 到上限归零（原逻辑其实也会归零，已确认不是真因，但顺手写清楚）
- 还有内容但未自动抓时，状态栏明确写「继续下滑将自动加载更多」，避免用户干等

---

### v5.13.9

【按用户要求：直接封死套娃，不再尝试修复】

用户原话：

> 我又作为用户，我又不看控制台里面有什么东西，我哪知道那么多，我只知道没加载出来。

说得对。之前让对方看控制台日志是推卸责任。决定不再抢救。

#### ① 自检判据换成 100% 可靠的

```js
// 旧：依赖 opener.__AGG_IS_AGG —— 实测在真实 B站页面下跨域读不到，自检形同虚设
// 新：
if (location.protocol === 'blob:') { /* 是聚合页 → 禁止再开 */ }
```

#### ② 不只靠弹窗，入口直接置灰

渲染完就把卡片上的「图文」「收藏集」加 `class="nested-blocked"`：

```css
.card .goopus.nested-blocked { opacity:.35; cursor:not-allowed; }
```

`title` 写明原因 —— **用户不用点就知道这里点不动**。

#### ③ 文案改成用户能懂的话

> 不能在图文页里再打开一个图文页。
> 这里已经是图文聚合页，再套一层会拿不到数据（会一直显示 0 条）。
> 想看另一个 UP：请回到 B 站页面（动态页或 UP 空间页），点那个 UP 的「图文」。

#### 实测（真机 blob 页）

```
protocol:  blob:
cards:     1                                    ← 卡片正常渲染
blocked:   1                                    ← 入口已置灰
gopClass:  goopus nested-blocked
gopTitle:  聚合页里不能再开一个聚合页（会拿不到数据）· 请回到 B 站页面点「图文」
```

---

### v5.13.8

【套娃第 2 层终于打通——三个真 bug 一起修】

用户现场：从 UP 空间进「图文」（第 1 层 A），在 A 的卡片上再点「图文」（第 2 层 B），B 能打开但一直 0 条。

真机三层复刻（H→A→B 可控宿主）逐个实测，定位到**三个独立缺陷**：

#### ① sendHost 沿链广播，中间层收不到

旧实现把请求同时发给 A 和 H，H 直接用 `e.source` 回复 B，**完全绕过 A**。

结果 A 的 `__RELAY_SUBS` 永远是空，回执无法逐层传回。

**修**：`sendHost` 只发给直接 opener，由 opener 逐层转发。

#### ② isAncestor 不认自己开出去的子窗口

A 的 `hostChain()` 只有 `[H]`，B 不在链上 → A 收到 B 的请求时被 `isAncestor` 拒绝，消息在 relay 之前就丢了。

实测证据：A 的 `RELAY_SUBS` 为 `undefined`，**完全没有 relay 日志**。

**修**：新增 `isMyChild(src)`，两路判定：

| 路径 | 说明 |
|---|---|
| 显式登记表 `_MY_CHILDREN` | `openAuthorAgg` / `openDlcView` 里 `rememberChild` 记 |
| **反查 `src.opener === window`** | 关键——不依赖登记是否走到 |

#### ③ HOST_WARMUP_DONE 被无关消息一次用光

旧代码无条件把该标记置 `true`，之后链即使可读也不再放行。初始化期一条无关消息就能把后续真数据全拒。

**修**：只在 `chain` 确实为空时放行，给 3 次机会（`HOST_WARMUP_TRIES`）。

#### 实测（真机三层）

```
A 卡片: 1                          ✅
B 卡片: 1  「显示 1 条图文」        ✅
H 收到: biliAggAuthorFetch:222:fwd=true   ← B 的请求经 A 转发到达
```

v5.13.7 的「打开前自检」保留——自检通过才开，通过后现在真的能用。

---

### v5.13.7

【按用户要求：不再抢救套娃，改为「打开前自检，不合格就封路」】

用户原话：

> 做一个判断在跳转前先确定自己的位置，跳转后能不能工作，不能工作弹出弹窗告诉用户，直接把这条路封死，而不是去解决他。

#### 新增 `selfCheckCanOpenChild()`

在 `openAuthorAgg` / `openDlcView` 之前调用：

| 场景 | 判定 |
|---|---|
| 无 opener（浏览器恢复的标签页 / 直接打开地址） | **封路** |
| 本页是聚合页 且 opener 也是聚合页（套娃第 2 层起） | **封路** |
| B站主页 / 第 1 层聚合页（opener 是 B站主页） | 放行 |

#### 判据

聚合页初始化时给自己打 `__AGG_IS_AGG` 标记（不可枚举、不可改）。子窗口读 `opener.__AGG_IS_AGG` 即可识别「我的上一层是不是另一个聚合页」。

**实测跨窗口可读**：`true`。同源 blob 页无阻碍。

#### 封路时的表现

- toast 气泡 + alert 弹窗，说明原因与正确入口
- **不再产生一个永远「已抓 0 条」的空壳页**

这是本版**唯一保留弹窗**的场景——因为它是功能性封路提示，用户明确要求。

#### 第四次踩模板字符串吞反斜杠

```js
msg: '第一行\n\n第二行'   // 生成后 \n 变成真实换行 → 字符串字面量被劈断 → 致命语法错误
msg: '第一行'+NL+'第二行'  // 改用 String.fromCharCode(10) 拼
```

#### 实测

```
三种场景判定：第1层放行 / 第3层封路 / 无opener封路   全部正确
聚合页标记：存在，且可跨窗口读取（true）
```

---

### v5.13.6

【修「套娃后第 3 层永远 0 条」】

现象：在「UP图文」页的卡片上再点「图文」，新开的第 3 层窗口一直 0 条、不加载。

#### 真机三层复刻实测根因

```
窗口链:  B（第3层） → A（第2层） → H（B站主页）
实测:    B.opener.opener === null
         B 的 hostChain() 长度 = 1   （只有 A）
```

**浏览器安全模型不允许隔层访问祖先**，只交出直接 opener。所以：

- B 的请求只发到 A
- 而 A 是聚合页，没有 `biliAggAuthorFetch` 处理器 → 什么都不做
- → B 永远 0 条

#### 修法：让中间层当传声筒

| 方向 | 逻辑 |
|---|---|
| 向上 | 聚合页收到自己处理不了的请求 → 转发给 `window.opener` |
| 向下 | 收到上层推回的数据/回执 → 转发给记录过的子窗口 `__RELAY_SUBS` |

```js
var RELAY_TYPES = { 'biliAggAuthorFetch':1, 'biliAggRefresh':1, 'biliAggMore':1, ... };
var RELAY_BACK  = { 'biliAggData':1, 'biliAggSu':1, 'biliAggStatus':1, ... };
```

#### 为什么不能把原始窗口引用塞进消息

`postMessage` 走结构化克隆，**Window 对象无法跨窗口传递**（实测拿到 `null`）。所以只能逐层接力。这一点我最初尝试过 `__replyTo` 方案，实测失败后才换成接力转发。

#### 安全性

向上、向下转发都先过 `isAncestor(e.source)`，外部页面无法触发。

#### 实测

```
A → H 通道打通：PROBE_TEST 消息成功到达 H  ✅
转发分支：RELAY_TYPES / RELAY_BACK / __RELAY_SUBS / 双向 postMessage 全部就位
```

---

### v5.13.5

【修「一直 0 条、等一小时也不出内容」】

现象：进入 UP 图文页后一直「正在抓取… 已抓 0 条」，tail 显示「第 0/10000 页」，等一小时也不动，必须手动刷新才有内容。

#### 实测定位

真机复刻后确认：内层**确实发出了** `biliAggAuthorFetch`（宿主能收到），但之后再也收不到任何 `biliAggSu` 进度回执 → 外层从未真正开始抓。

#### 根因

**旧代码把「postMessage 没抛异常」当成了「对方已受理」。**

```js
ok = sendHost({type:'biliAggAuthorFetch', ...});  // 只要 postMessage 不报错就是 true
if (ok) { return; }                              // 拿到 true 就 return，再也不重试
```

而 B站主页那边可能因为：

- `isOurAgg(e.source)` 没认出这个窗口（窗口引用丢失、页面被浏览器恢复时 opener 为 null、`aggWins` 里是过期引用）
- 或页面在后台、监听器没跑

而**什么都不做**。请求石沉大海 —— 页面永远停在 0 条。这也解释了「刷新就好」：刷新时 opener 链已就绪。

#### 修法：发出去不算数，收到回执才算数

| 环节 | 处理 |
|---|---|
| 发出后 | 开 3.5 秒确认窗 |
| 收到 `biliAggSu` | `markSuConfirmed()` 停止重发 |
| 超时未收到 | 重发，间隔 0/80/200/400/700/1000/800… |
| 连续 4 次无回执 | 提示「正在等待 B站页面响应…」 |
| 连续 8 次无回执 | 提示「B站页面未响应 · 请关闭本页并从B站重新点「图文」进入」，停止空转 |
| opener 为 null | 直接给明确指引 |
| 用户点刷新 | 重置 `_suConfirmed` |

#### 为什么 3.5 秒这个判据可靠

外层 `fetchAuthorAll` 一开始就发 `su({state:'loading', page:0})`，所以只要外层真的在处理，3.5 秒内必然能收到。

#### 实测（真机，可控宿主）

**宿主故意不回：**

```
t=4s   请求 2 次 | 正在抓取…
t=16s  请求 5 次 | 正在等待 B站页面响应…（若一直无响应，请刷新本页）
t=36s  请求 8 次 | B站页面未响应 · 请关闭本页并从B站重新点「图文」进入
```

**宿主正常回执：**

```
t=4s → t=20s  请求始终 1 次   ✅ 只发 1 次就停
```

确认机制无误判。

---

### v5.13.4

【修「切到紧凑后卡片全压成细竖条」】

现象：暂停中切到紧凑排布，所有卡片挤成一条条细竖线。

#### 实测复现

```
常规模式  display=grid  ccol=0  卡片宽 170px
切到紧凑  display=flex  ccol=0  卡片宽 10px    ← 全压扁
```

#### 根因

两种布局的 DOM 骨架不同：

| 布局 | 排布方式 | 依赖 |
|---|---|---|
| 常规 classic | CSS Grid，卡片直接挂 `.cardgrid` | 浏览器自动分列 |
| 紧凑 compact | flex + `.ccol` 固定列 | 卡片必须放进 `.ccol` |

而 `.ccol` 只有 `renderCards()` 才会创建。原代码切样式只调 `applyCardStyle()`，注释写着「只切样式，不重渲染 —— 零延迟、不闪」。

于是 `display` 已经变成 `flex`，却没有 `.ccol`，8 张卡成了 flex 的直接子项，`flex: 1 1 0` 平分宽度 → 每张只剩 10px。

#### 修复

切换时若「常规↔紧凑」真的换了骨架，就调用 `render()` 重建；同骨架内的其它样式改动仍走轻量路径。

```js
var wasCompact = normStyle(cfg.cardStyle) === 'compact';
cfg.cardStyle = v;
saveCfg(); applyCardStyle();
if (wasCompact !== (v === 'compact')) {
  render();          // 骨架变了，必须重建
}
```

#### 实测验证（暂停中往返切换）

| 操作 | 卡片宽度 | .ccol 数量 |
|---|---|---|
| 初始 classic | 170px | 0 |
| → 紧凑 | 178px | 4 |
| → 常规 | 170px | 0 |
| → 紧凑 | 178px | 4 |

全部正常。

---

### v5.13.3

【五个无上限容器加淘汰策略】

v5.13.2 审计时留了一项未修，这次补上。先做定量实测确认它不是理论风险。

#### 实测：ARC 会撞 localStorage 配额

```
ARC 灌到 119,000 条 / 5,099 KB
  → setItem 抛 QuotaExceededError
  → 该缓存永久停止更新
  → 卡片高度估算退化为 1:1，瀑布流占位失准
```

按真实 B站图床 URL 估算单条体积：

| 容器 | 单条 | 2000 张图 |
|---|---|---|
| ARC | ≈85 B | 166 KB |
| CLS | ≈112 B | 219 KB |

合计 385 KB，占 5 MB 配额 7.5%。约 8 千张图就会逼近上限。

#### 淘汰策略

按插入顺序保留最近 N 条（ES2015 规定字符串 key 保持插入序，无需额外时间戳字段）：

| 容器 | 上限 | 说明 |
|---|---|---|
| `ARC` | 3000 | ≈260KB，淘汰很久没重现的图 |
| `CLS` | 3000 | ≈330KB |
| `EXPANDED` | 300 | 展开全文状态 |
| `LAZYVIS` | 3000 | 懒补观察记录 |
| `DLC_BY_MID` | 40 | 最多记 40 个 UP 的收藏集清单 |

**ARC / CLS 额外加配额兜底**：真抛 `QuotaExceededError` 时激进砍半重写一次，保证功能不冻结。

#### 实测验证

```
灌 5000 条 ARC → 真实渲染触发 saveARC
  → 淘汰到 3000 条 / 135KB
  → 新写入的图片比例被正确保留（hasNoface: true，未误删最新）
```

淘汰方向验证：

```
before: 5000  removed: 2000  after: 3000
keptNewest: true   droppedOldest: true
```

---

### v5.13.2

【全量安全与健壮性审计：逐项实测，修 8 处问题】

审计方式：每项都写可复现实测，不靠推演。

#### ① XSS —「只看」「免过滤」名单完全没转义（最严重）

```js
// 修复前
box2.innerHTML = l2.map(function(mid){
  return '<span class="chip">'+(nameOf[mid]||mid)+'<i data-del2="'+mid+'">×</i></span>';
});
```

`nameOf[mid]` 来自 B站 API 的 UP 名。实测注入：

```
修复前: <span class="chip"><img src=x onerror=window.__X=1>...</span>   → onerror 触发: true
修复后: <span class="chip">&lt;img src=x onerror=...&gt;</span>          → 不触发
```

另一处「拉黑」名单写的是 `(window.__esc ? esc(...) : (...))`——而 `window.__esc` **从未定义过**，恒走 else 分支，等于一样没转义。三处一并修。

#### ② 两处崩溃（中断整批解析）

| 输入 | 修复前 |
|---|---|
| `parseOpusItem(null)` | `Cannot read properties of null (reading 'modules')` |
| `paragraphs` 是字符串 | `(mc.paragraphs \|\| []).forEach is not a function` |

修复后全部返回 `null`，不再抛。

#### ③ lottery_id=0 被接受

```
修复前: act_id=115197&lottery_id=0  =>  {actId:'115197', lotteryId:'0'}   ← 脏数据入库
修复后: 拒绝（要求 >0 且长度 ≤20）
```

#### ④ 紧凑模式每次 render 重建全部卡片

`renderCards` 用 `cg.children` 取已有卡片，但紧凑模式下 children 是 `.ccol` 容器：

```
修复前 cg.children      → 0 个   ❌ data-id 全为空
修复后 querySelectorAll → 8 个   ✅
```

后果是图片反复重载、滚动抖动——这正是之前「紧凑模式还在乱动」的残留原因。

#### ⑤ 正文等长时永不更新

`applyPost` 只比较 `body.length`。实测「等长但内容不同」→ 永不刷新。改用 `bodyFingerprint()`（长度 + 首尾各 8 字 + 中间 8 字）。

#### ⑥ cols 非数字 → NaN → 网格塌陷

```
修复前: cols='abc' → Math 得 NaN → CSS repeat(NaN,…) 整条声明失效
修复后: NaN→4，'2.7'→3，'0'→4，99→8
```

#### ⑦ 6 个定时器无后台保护

统一用 `bgTick()` 包装：`document.hidden` 时跳过，`pagehide` 时统一 `clearInterval`。

#### ⑧ SCOPED 未做数字校验

UP mid 会被拼进 `host_mid` 参数，加了 `onlyDigits()`。

#### 审计通过项（实测确认无问题）

| 项 | 实测结论 |
|---|---|
| `request()` cookie 外发 | 7 种 `ctype` 注入，主机名恒为 `api.bilibili.com` |
| 内层 `isAncestor` | 3 条路径（自我/子窗口/warmup 抢发）均拒绝非祖先来源 |
| 外层 `isOurAgg` | 真实双窗口：W 接受 / X 拒绝 |
| `visiblePosts` 粘性 | 收紧过滤会重置 `SHOWN_IDS`，正确剔除 |
| `loadCfg` 迁移链 | 8 种异常输入全部安全回落默认 |

#### 又双叒踩了模板字符串的坑

写 `/^https?:\/\//i` 判协议，生成后变成 `/^https?:///i`（非法正则）——这是本项目**第三次**。改用 `indexOf` 字符串判断。

---

### v5.13.1

【备份导入/导出审计：修 5 处问题】

#### ① 导入不校验键名（安全）

备份文件里的**任何 key** 都会被写进 localStorage，可以覆盖别的脚本/站点的数据。

实测：`{"some_foreign_key":"x"}` → 原样写入成功。

修复：只接受 3 个白名单配置键，其余跳过并报告。

#### ② 导入不校验值（静默失败）

值本身可能是坏 JSON：

```json
{"bili_opus_agg_filter": "{坏JSON"}
```

实测：写入成功，但 `loadCfg` 解析失败 → 回落默认，用户以为“导入没生效”，坏值还留在库里。

修复：逐条 `JSON.parse` 校验，坏了就跳过并说明原因。

#### ③ BACKUP_KEYS 有重复项

```js
// FKEY 本身就是后两项之一，必然重复
var BACKUP_KEYS=[FKEY,'bili_opus_agg_filter','bili_opus_agg_filter_su',THEME_KEY];
```

导出时同一 key 被读两次（靠覆盖掩盖了问题）。修复：显式列出三项并去重。

#### ④ 导出 ver 写死 5.4.3

```js
var payload={app:'bili-opus-agg',ver:'5.4.3', ...};   // v5.4.x 的遗留
```

导出的备份永远自称 5.4.3，排查时误导。修复：外层从 `@version` 读，经 `withScriptVer()` 注入内层。

#### ⑤ 「重置本页设置」范围不全

主页面点重置只清 `FKEY`，`..._filter_su` 与主题仍残留。

实测：
```
重置前  MAIN: {"__mark":"MAIN"}   SU: {"__mark":"SU"}
重置后  MAIN: null                SU: {"__mark":"SU"}   ← 残留
```

修复：主页面重置时一并清 su 配置与主题，并报出清除项数。

#### 又一个模板字符串吞反斜杠的坑

```js
// 写的是                    // 生成后变成
/@version\s+/            →   /@versions+/      （匹配不到）
replace(/\.$/,'')       →   replace(/.$/,'')  （吃掉版本号最后一位）
```

最终版本号解析改成**纯字符串遍历，零正则**。

#### 实测

| 场景 | 结果 |
|---|---|
| 坏 JSON 值 | 拒绝，提示「内容不是合法 JSON」 |
| 含外键 | 外键被拒，合法项正常写入 |
| 主页面重置 | 清除 3 项（MAIN + SU + 主题） |
| 导出 ver | `5.13.1` |

---

### v5.13.0

【默认值调整：看图遮罩 50%、视频音量 60%】

| 配置项 | 旧默认 | 新默认 |
|---|---|---|
| `imgScrim`（图文/收藏集看图遮罩） | 20% | **50%** |
| `vidScrim`（收藏集视频遮罩） | 20% | **50%** |
| `vidVolume`（视频音量） | 100% | **60%** |

#### 一个必须注意的坑

只改 `DEF` 对**老用户无效**：

```js
return Object.assign({}, DEF, o);   // o 里存着 imgScrim:20，会盖掉新默认
```

所以加了 `scrimVer` 迁移：

- 值恰好等于旧默认（`20` / `100`）⇒ 视为「从没改过」→ 迁到新默认
- 值不是旧默认 ⇒ 认定用户自己调过 → **原样保留**

#### 实测

```
全新用户                  → 图片 50% / 视频 50% / 音量 60%
                          → --viewer-scrim: rgba(0,0,0,0.5)
旧默认用户 20/20/100      → 迁移到 50/50/60（已落盘 scrimVer:2）
手动调过 35/70/80         → 原样保留 35/70/80
```

---

### v5.12.9

【安全审计：从头到尾通读 7935 行，发现并修掉 6 处潜在问题】

#### ① decodeURIComponent 未包 try —— 会导致整页卡死

```js
// 修复前：hash 含畸形编码时抛 URIError，且在脚本最顶层
var SCOPED = (function(){ ... return m ? decodeURIComponent(m[1]) : ''; })();
```

`#only=%` 或截断的 `#only=%E4` 都会抛 `URIError`，**整个内层脚本中断** → 停在空白/「正在抓取」。症状与 opener 问题完全撞车，极难区分。

实测确认：`decodeURIComponent('%')` 与 `decodeURIComponent('%E4')` 均抛 `URIError`。

修复：抽出 `safeDecode()`，失败只记日志并返回空串。

#### ② 收藏集菜单监听器累积

每次右键开菜单都 `addEventListener` 一次，从不解绑。右键 50 次累积 50 个 mousedown 监听器，之后每次点击都要跑 50 遍关闭判断，越用越卡。

修复：改为常驻注册一次（`DLCHIP_MENU_BOUND` 标记）。

#### ③ blob URL 泄漏

4 处 `window.open(URL.createObjectURL(blob))` 从不 revoke，每开一个聚合页永久占住 ~450KB。

修复：新增 `revokeWhenClosed()`，登记后在窗口关闭时回收（不用定时 revoke——新窗口可能尚未完成导航，会白屏）。

#### ④ SU_FEED 无限增长

按 mid 缓存 feed，只写不删，每个含上千条 posts 及图片 URL。看过十几个 UP 后全部常驻内存。

修复：超过 8 条且窗口已关的旧 feed 淘汰。

#### ⑤ isAncestor 安全过宽

```js
// 修复前：兜底直接 return true，等于接受任意窗口
// 注释写着「同源限定」但根本没实现
```

修复：收紧为「链成员 / opener」；链不可读时只放行首条消息完成握手（`HOST_WARMUP_DONE`）。

#### ⑥ 已确认无问题的部分

| 检查项 | 结论 |
|---|---|
| 用户数据转义（UP名/标题/正文/评论/收藏集名） | 全部经 `esc()`，无 XSS |
| 外层 `isOurAgg` 信任校验 | 窗口引用比对，外部页面拿不到引用 |
| `@connect` 白名单 | 只有 `api.bilibili.com`，cookie 不会外发 |
| `localStorage` 的 JSON.parse | 全部在 try 内 |
| 详情队列上限 | `SU_DETAIL_MAX`；缓存 400 条淘汰 |

#### 实测验证

```
畸形 hash #only=%&name=%E4  → 页面异常: (无)，DOM 正常渲染
菜单连开合 20 次          → 功能正常，复制仍可用（气泡「✓ 收藏集链接已复制」）
```

---

### v5.12.8

【整理：更新日志搬出脚本】

脚本头部原先堆了 73 条 `@changelog`（210 行），文件头过长、难维护。

- 全部历史记录移到本文件（目录索引 + 逐版详情）
- 脚本头部只保留最近三版（v5.12.7 / v5.12.6 / v5.12.5）＋一行指向 CHANGELOG.md 的说明
- 头部从 210 行压到 52 行
- 行为无改动，纯整理

---

### v5.12.7

【真根因：收藏集标签右键菜单「点了没反应、没气泡」= mousedown 抢跑】
用户描述「像是穿透了、没点到目标」——判断完全正确，确实是事件被提前吃掉。
真实鼠标时序是 mousedown → mouseup → click。旧代码在 document 上用【捕获阶段】
监听 mousedown 无差别关闭菜单，于是：
mousedown 捕获（最先执行）→ 菜单被 remove → click 的目标已不在 DOM →
click 处理器永不执行 → copyText 根本没跑 → 无复制、无气泡。
前几个版本一直没发现，是因为我用 CDP 的 el.click() 直接派发 click，
绕过了 mousedown，所以自动化测试能过而真实点击必失败（测试方法盲区）。
修法：mousedown 关闭逻辑改为「只关菜单以外的区域」——目标在菜单内就放行。
已复现验证：模拟旧行为 → 复制未发生、无气泡（复现成功）；
新行为 → 真实 mousePressed/mouseReleased → 气泡「收藏集链接已复制」。
回归：copyurl/copyid 两项均成功且有气泡；点空白/Esc/滚动三种关闭方式均正常。

### v5.12.6

【两个实测 bug：①进来卡在 0 条 ②复制点了没东西】
①【卡在 0 条，刷新才好】真机 CDP 抓到证据：子页控制台连续报
「[host] 向 B站页面发送消息失败（opener 不可用）」，状态栏停在「已抓 0 条」。
两层根因：
a) HOST_CHAIN 在脚本执行**第一刻**算成常量并固化。新标签页/按窗口名导航的空白窗，
那一刻 window.opener 常常还是 null → 链永久为空 → sendHost 发不出、
isAncestor 恒假把 B站主页推来的数据也全拒掉。
b) requestAuthorFetch() 只重试 6 次（≈6 秒）就**永久放弃**，放弃后不再发任何请求。
刷新时 opener 已就绪，所以表现为「刷一下就好」。
修法：HOST_CHAIN → 改为实时 hostChain()；isAncestor 链为空时退化认 opener；
requestAuthorFetch 改为持续轮询（250~800ms），直到真正发出去，页面关闭才停；
约 30 秒仍无 opener 才给一句明确指引（但仍不停重试）。
实测：父页打开子页 → 父页收到 [biliAggAuthorFetch]；
「先开空白窗→再导航」这条真实路径 → 同样成功。
②【复制点了剪贴板里没东西】根因是顺序反了：旧代码先调异步 clipboard.writeText()，
它被拒后再执行 execCommand('copy')，此时**用户手势已过期**，浏览器同样拒绝 → 两条路都失败。
修法：改成**先同步 execCommand('copy')**（保住手势），失败再试 clipboard API，
都失败才弹手动框。实测 execCommand 现在返回 true（之前 false）。
并按用户要求新增**气泡提示**：复制成功弹绿色「✓ …已复制到剪贴板」，
失败弹红色提示，1.8 秒后自动淡出。

### v5.12.5

【收藏集链接改为「原样返回最初那条地址」——不再自己拼】
用户问得对：脚本本来就有「最开始获得收藏集的那个链接」，为什么不用它。查证结果：
**确实有，但一路都被丢掉了**：
· cacheDlcLinks() 扫页面 <a href> 时只抽 act_id/lottery_id，原始 href 扔掉；
· dlcPairFromDetail() 从 opus/detail 的 rich.jump_url 里也只抽两个数字，URL 扔掉；
· parseDlcUrl() 用户粘贴的链接同样只留参数；
· saveDlcCache / DLC_LIST / pushDlcList 都没有 url 字段。
所以 chip 只能按 act_id+lottery_id 自己拼一条 h5 地址，而原始地址可能是
blackboard/activity-XXXX.html?type=dlc&id=...&lottery_id=... 这种官方分发形态，拼不出来。
现在整条链路把 url 带上：dlcPairOf→hit.url、saveDlcCache→缓存 url、dlcListOf/dlcListAll→
pushDlcList→DLC_LIST→chip data-url。chip 优先用原始地址，拿不到才回退 dlcWebUrl()。
顺带修掉 parseDlcUrl 兜底分支里同样的 /^\d+$/ 模板吞反斜杠问题（已改逐字符判数字）。
实测：粘贴 blackboard 链接后，chip 的 data-url 原样保留了
https://www.bilibili.com/blackboard/activity-Mz9T5bO5Q3.html?type=dlc&id=115197&lottery_id=115198…

### v5.12.4

【修「右键复制收藏集链接，复制出来是空的」——模板字符串吞掉反斜杠】
根因：v5.12.3 的 dlcWebUrl() 里写了 /^\d+$/ 做纯数字校验，但 STANDALONE_HTML
是**模板字符串**，\d 被吃成 d → 实际代码变成 /^d+$/（只匹配纯 d 字符），
于是 aOk 恒为 false、函数永远 return ''，chip 的 data-url 恒为空，
右键菜单即使弹出也复制不到东西。生成页面里实测：/^d+$/。
修法：改用逐字符 charCodeAt 判断数字，彻底绕开反斜杠转义。
另加两道保险：
· lottery_id 缺失/为 0 时不再直接返回空，改为给出带 act_id 的可用链接（实测 200）；
· 右键时若 data-url 为空，现场用 act_id 重拼一次，仍失败才记日志，菜单照常弹出。
实测（真机，走真实 UI 粘贴三个链接）：
id=115197&lottery_id=115198 → ...act_id=115197...lottery_id=115198&f_source=social ✓
id=101209&lottery_id=0      → ...act_id=101209...f_source=social ✓（降级可用）

### v5.12.3

【收藏集标签右键复制链接 + 恢复「粘贴链接添加收藏集」】
①新增收藏集标签右键菜单：在「黄豆粉」「柚柚吃泡泡吗」这类 chip 上右键，弹出三项——
「复制收藏集链接」/「复制 act_id / lottery_id」/「在浏览器打开」。
链接拼法与诊断面板里的「收藏集链接」一致（h5 mall digital-card home + act_id + lottery_id），
挂成 chip 的 data-url，点别处/滚动/Esc 自动收起。
②修复「粘贴收藏集链接」入口消失：v5.6.0 曾把 #dlcurl/#dlcgo 改成「载入成功后收起、
只在找不到/失败时展开」，于是正常浏览收藏集时那一行永远消失，用户以为功能被删了。
现在 dlcTogglePaste() 改为常驻显示——粘贴框、按钮、提示文字始终在。
③粘贴链接现在真的能「添加」：原来只 actDlcView+fetchDlc（等于只是打开看一眼），
不会登记进切换条，粘完就没了。现在会去重后 push 进 DLC_LIST、置 DLC_USER_ADDED、
清空输入框、并触发名字预取，于是新收藏集会作为标签出现且支持右键复制。
标签栏显示条件也从「>1 个」放宽为「>1 个 或 用户手动添加过」，保证添加后一定有反馈。
④复制改成三级回退：clipboard.writeText → execCommand → 弹框自动全选让用户 Ctrl+C。
实测 blob: 页里 execCommand('copy') 直接返回 false，所以必须有第三级兜底。
真机实测（headless Chrome + CDP）：3 个链接依次粘贴 → chip 数 3；右键菜单正确弹出；
点击复制后状态栏显示「收藏集链接已复制」；禁用 clipboard 后兜底框出现且文本已全选。

### v5.12.2

【修「紧凑模式依旧在动」——CSS columns 是平衡列布局，会整列重排】
常规模式（Grid）已在 v5.12.1 修好；紧凑模式仍是老问题，根因不同：
紧凑模式原本是 display:block + columns:var(--cols)（CSS 多列）。
实测（真机 CDP）：column-count=4，只改**一张卡**的高度，同列后面 3 张立刻位移；
因为 CSS columns 是「平衡列」布局 —— 内容一变，浏览器就把卡片在列之间重新分配。
修法：紧凑模式改用与常规同一套固定列骨架（.ccol），外观保持不变：
· 仍是 2px 缝隙、无边框、无圆角、贴紧排列（实测 gap=2px / borderRadius=0px）；
· 只是把「浏览器自动分配」换成「首次插入定列 + 永不移动」。
renderCards 相应支持双布局：紧凑模式建 N 个 .ccol 并把卡片放进最少的列；
常规模式仍是 display:grid，卡片直接 append（Grid 自动排），两种模式共用同一份卡片节点。
实测（真机，24 张卡，宽松）：过滤翻转 4 张 → 移动 0/24；追加 8 张 → 移动 0/24；复活 → 移动 0/24。
两种模式视觉对照：classic display=grid gap=12px radius=10px；compact display=flex gap=2px radius=0px。

### v5.12.1

【撤回 v5.12.0 的布局重做，恢复原视觉；只保留"不再自己乱动"的最小改动】
用户指出：v5.12.0 擅自把 Grid 换成 flex 固定列 + 锁死卡片高度，这是重做布局，不是修 bug，
而且引入了新问题。已完整回退到 v5.11.9 的布局与视觉（.cardgrid 仍是 display:grid 行优先）。
现在整个 CSS 只比 v5.11.9 多一条 .card.gone（隐身占位），其余一模一样。
保留的三处行为修复（都不碰布局/视觉）：
① filterSig 移除 cfg.imgClassOn —— 它会被后台图片分类扫描异步改写，一改写就等同"用户改了过滤条件"，
导致 SHOWN_IDS 清空、整墙重新判定、卡片成批消失/出现。这是"时不时整片动一下"的隐藏触发源。
② 条件变化时不再 resetShowOrder() —— 原来条件一变就全员重新发号，整片卡片重新流动；
现在序号只增不减，只有用户主动点刷新才清空（见 doRefresh）。
③ 数据"只是长大了"时不再清 data-lsig —— 单UP页每翻一页/每补一批都 push 完整快照，
旧 id 全在 ⇒ 不重排。原来是无条件清，等于每批推送都整墙重排一次。
④ 卡片不再 remove()，改为 class='gone' 隐身占位 —— 实测：删 3 张卡会让同列后面 27 张全部上移 392px，
这是"整列一直在向上爬"的真正元凶。占位后同列其它卡一动不动，复活也只是去掉 class。
真机复测（headless Chrome + CDP，40 张真实结构卡片）：
cardgrid display = grid（原布局）；第一排 g0/g1/g2/g3 恒在 y=216、x=14/196/378/560；
A. 4 张卡过滤隐身 → 其它卡移动 0/40；B. 复活 → 移动 0/40。

### v5.11.9

【修「卡片点「图文」进入的单UP页一直 已抓 0 条」——结构性根因】
现象：在卡片上点「图文」，新页顶部一直「正在抓取… 已抓 0 条」，转圈不停，永远没内容。
根因：卡片上的「图文」按钮跑在**内层聚合页**（blob: 页）里，流程是
window.open('', wn) 先开具名空白窗 → 再让 B站主页按窗口名导航它。
于是新开的「UP图文」页的 opener 指向的是**父聚合页**，不是 B站主页。而旧代码三处都假设 opener == B站主页：
① 内层发 biliAggAuthorFetch → 发给了父聚合页（它没有这个处理器）→ 永远没人回应 → 0 条；
② 内层接收侧 `if(!window.opener||e.source!==window.opener)return` → B站主页推来的真数据被整批丢掉；
③ 主页 isOurAgg(e.source) 只认 aggWins 直系 → 孙窗口发来的请求直接忽略。
从主页 tab 直接打开的单UP页没有这个问题（opener 就是 B站主页），所以只有「卡片进」这条路坏 —— 与用户描述一致。
修法：不再假设 opener 是谁，改为 **opener 链**：
· 内层建 HOST_CHAIN（opener → opener.opener → … 最多 5 级），sendHost() 沿链逐级发送，任何一个祖先处理即可；
· 接收侧校验从「必须等于 opener」放宽为「必须在链上」（isAncestor），外部页面拿不到这些窗口引用，安全性不变；
· 主页 isOurAgg 增加「孙窗口」识别：source.opener === 我们开的某个聚合页（或其再上一层）。
另加固：requestAuthorFetch() 带 6 次退避重试（0/120/400/900/1800/3000ms），
不再因为初始化时 opener 尚未就绪就静默跳过；初始化三步各自 try 包裹，任一步失败都不会阻断「发请求」这条生命线。

### v5.11.8

【v5.11.7 只修了一半：瀑布流视图漏了，现在两条视图统一】
v5.11.7 的粘性过滤 / 稳定顺序只作用在卡片墙（renderCards + applyPost + SHOW_SEQ），
而瀑布流走的是另一条路径：buildImages() 自己 forEach(ALL) + drop(p) 现算。
后果：切到瀑布流，图片依然会在详情补全过程中被抽走 / 重排（那里根本没有粘性规则）。
修法：buildImages() 改为直接消费 visiblePosts() —— 卡片墙与瀑布流
**共用同一个过滤入口、同一套粘性规则、同一套首次出现顺序**，从此不存在两套语义。
同时确认不受影响的：收藏集视图（#dlcgrid / renderDlc）是独立数据源，一次性画完、
不参与详情补全，所以它本来就没有这个问题，无需改动。

### v5.11.7

【修「卡片墙第一排的卡片一直在眼前晃、不停留」】
结论先说：排布方向（左→右、上→下）本来是对的，是 Grid 行优先 + 三处抖动源叠加造成的错觉。
三个根因，逐条修：
①**【顺序被打乱】**单UP页/主 feed 的详情是逐条补全的，而 onlyPic / hideNoTitle / minCmt 这些规则
恰好依赖只有详情才有的字段。于是继续补全时某条帖从「该过滤」翻成「该显示」，它带着自己的 opus id
落在列表中间，旧代码按全新顺序 insertBefore → **它前面所有卡后移一格**，第一排整排换脸。
修：新增 SHOW_SEQ —— 每条图文只发一次「首次上墙序号」，renderCards 一律按它排，新卡只能拿更大号
→ 只能出现在队尾，永远插不进第一排。只有用户主动改过滤/搜索/列数/视图/排序时才重置。
②**【卡片被整张重建】**postSig 变化 → applyPost 整卡 el.innerHTML = … → 所有 <img> 被销毁重建，
已解码的图退回空白再重新下载，屏幕上一圈图在闪。
修：applyPost 拆成 buildPostSkeleton（只建一次）+ 原地打补丁：标题/正文/点赞/按钮逐项比对，
图片 URL 列表没变就绝不碰 <img> 节点。
③**【「展开全文」按钮增删改高度】**原来按溢出情况增删 .more 节点，节点一增删卡片就变高，
整行高度跟着变、下面整体下移。修：节点常驻，只用 hidden/display 切换。
附带修：apply() 区分「数据长大了」与「数据整批换了」—— 旧快照 id 全在 ⇒ 只是长大，不重排；
restoreAnchor 的抖动阈值 2px → 8px（首屏补全期每帧 2~3px 的微小位移不再被放大成小幅滚动）；
bindImgClicks 改事件委托 + 按 data-id 取帖（原来用 data-post 下标，可见列表一变就会打开别人的图）。

### v5.11.6

【用户要求：收藏集 / UP 图文出错误时一律静默，只打控制台，不弹窗、不跳转、不切视图】
改法：①新增统一日志器 lg(scope,msg,extra) —— 失败一律 console.error('[B站图文聚合器]['+scope+'] …', {诊断})，成功进度走 console.debug（console 里可关 Info 级）；
②外层（B站页面侧）：fetchBatch 翻页失败、fetchAuthorAll 风控/中断、biliAggDlcFetch 参数闸/接口失败/请求异常、收藏集发现（列表翻页失败、详情核实失败、40条预算用完仍未找到）、下载链接不合法/失败、点赞/评论/回复失败 → 全部只打日志；
③内层（聚合页）：删掉 alert('请允许弹出窗口后重试')，改成 console.error + 返回 null；
biliAggStatus 里的错误文案不再写进顶部状态栏，只进控制台；
④失败不再切换视图：只有「用户自己点了 UP收藏集/收藏集」且确实拿到结果才 actDlcView(true)；失败一律保持当前图文视图，不把用户拽走、也不把空态/诊断面板塞进 #dlcgrid。
注：「收藏集打不开」这类终态信息仍保留在既有 UI 上（chip 红点 + title 悬停 + 空态文字），不做 alert/跳转。

### v5.11.5

【按用户要求把两个入口彻底统一】用户指出：动态卡片UP名旁的「图文」与UP空间统计栏的「图文」，**指向的是同一个页面、同一套设置，不该有行为差异**。核对确认：openSpaceAuthorFromTab 只有1个定义、2处调用，blob hash 格式相同、SCOPED 相同、filter_su 配置相同（实测写入 cols2/onlyPic true/suMaxPages 77 与 cols8/false/1 两套，UP图文页 UI 全部读到 SU 那套）。**真正差异只有一个：查找收藏集时依赖了「打开时所在的B站页面」** —— space 页 DOM 天然只含该UP内容所以扫得准，动态页 DOM 混着别人的所以跳过或找错。修法：Discover 分支不再调用 dlcPageMid()、不再按 location.hostname 分支；只要内层带来 wantMid（总是带），就按「缓存(mid精确) → B站API按mid翻列表扫详情 → DOM补充(仍需归属校验)」统一路径走。DOM 从「主路径」降级为「最后的补充」，且认不出归属时不再采信。另把清单合并抽成 mergeDlcList()，biliAggDlcList 与 biliAggDlcDiscoverResult 共用，避免后者覆盖掉已回填的真名。校验（文本断言 10/10）：Discover 分支已无 dlcPageMid / location.hostname 引用；以 wantMid 为权威；API 兜底按 wantMid 翻列表；openSpaceAuthorFromTab 仅1定义2调用；FKEY 按 SCOPED 切换。

### v5.11.4

【修「浏览图文时突然跳进收藏集 + 已有收藏集突然消失」】两个都是 v5.10.6 修漏的同类问题：①biliAggDlcProgress 加了 DLC_USER_OPEN 守卫，但**同类的 biliAggDlcDiscoverResult 漏了** —— 它依然无条件 actDlcView(true)。场景：用户点「UP收藏集」→ 等回执期间点「返回图文」(flag 复位) → 回执此时到达 → 又把他拽回收藏集页；或网络慢时回执很久才到，用户早在正常浏览图文了。现在该回执也判 DLC_USER_OPEN：不在等就只静默记下，不抢视图。②biliAggDlcList 原来无条件 DLC_LIST=d.list，外层推送**空数组**时会把用户已看到的收藏集清空 → 「之前有，现在没了」。现在：空推送直接忽略；非空推送按 actId **合并**（保留已回填的名字/isOwn/红点状态）。实测：推3个→chip正常；推空→仍保持3个；浏览时收到延迟回执→dlcview 保持 false；主动点击→正常进入(true)。

### v5.11.3

【修「同一UP的图文页，从个人空间进能扫出几十个收藏集，从动态页进只有1个」——根因是收藏集发现被一个**无关的过滤开关**控制】needFullEnrich() 原来只看 hideNoTitle/minCmtOn：开了才全量补详情→才能扫出所有收藏集；从个人空间那次恰好开着过滤所以多，从动态页没开所以只补首屏8条。两个入口本应完全一样。修法三条：①needFullEnrich() 对单UP页（SCOPED）**无条件返回 true** —— 收藏集发现是这页的核心能力，不该受过滤设置影响；②候选判定放宽：原来只认 content 首行关键词，但列表 content 只是首行摘要、收藏集链接常在中段 → 现在「关键词命中 / 正文>60字 / 有图且有正文」三重都进候选（关键词的排最前）；③补全顺序改为「首屏 → 候选帖 → 其余」，并用 SU_EAGER+MAX_LINK_SCAN(60) 封顶，避免 1051 条全补必然触发的 -352 风控。另实测确认：两套配置（bili_opus_agg_filter / _su）隔离本身是好的——写入 cols=2/onlyPic=true/suMaxPages=77 与 cols=8/onlyPic=false/suMaxPages=1 两套，UP图文页 UI 全部读到 SU 那套（2/true/77/111），没有串用主feed配置。实测（20条帖子，收藏集只在第18-20条、过滤开关全关）：详情请求20次全覆盖，找到3个收藏集，证明不再依赖设置。

### v5.11.2

按用户要求改为「别人的收藏集也列出，但要标注」——v5.11.1 的做法是「归属不符就跳过」，虽然不会串味但也会漏掉用户想看的（动态页上关注的多个UP的收藏集）。现在：①新增 dlcListAll(mid)：本UP的在前、其他UP的在后，每条带 ownerMid 与 isOwn 标记；②pushDlcList / biliAggDlcDiscover 都改用全量清单；③chip 渲染区分：本UP的实线正常显示，其他UP的加「（来自 UP xxx）」后缀 + other 类（虚线描边、降低不透明度），title 里写明「不是当前UP的收藏集」；④dlcListOf 让每条记录带上 mid，便于追溯归属。实测：缓存 2 个本UP + 1 个别人的 → dlcListAll 返回 3 条（自己的排前，isOwn 正确），chip 显示「收藏集 113550」「收藏集 113551」「收藏集 112673（来自 UP 671538942）」，other 类只作用于第 3 个。

### v5.11.1

【修「动态页扫到别人的收藏集」——这才是两入口差异的真根因】用户问得很准：两条入口调的是同一个 openSpaceAuthorFromTab、同一个 blob hash、同一套内层逻辑，为什么行为不同？差别不在打开聚合页，而在**点『UP收藏集』后外层扫 DOM**那一步：旧代码 querySelectorAll('a[href]') 找到第一个带 act_id+lottery_id 的就返回，**完全不校验它属于哪个 UP**。UP 个人空间页面只有该 UP 的内容 → 扫到的恰好是对的；动态页是关注的所有 UP → 扫到的可能是别人的（用户截图里 act_id=113550&lottery_id=0 就是扫到了残缺脏链接）。修法：①逐条候选都用 midFromCardOf() 校验归属，ownerMid≠wantMid 直接跳过；认不出归属时，只有在「当前页就是该UP的 space 页」才敢用（动态页认不出就不用，宁可报找不到也不给错的）；②补 lottery_id>0 有效性检查，过滤脏链接。实测（3张卡：别人的/目标UP的/脏链接）：owner 全部识别正确，缓存只写入 2 条有效记录且归属于各自 mid，脏链接被排除。

### v5.11.0

【修「从动态页进入找不到收藏集，从个人空间进入却正常」】根因在 dlcPageMid()：它写的是 if(location.hostname!=='space.bilibili.com') return '' —— **动态页 t.bilibili.com 上恒返回空串**，于是 cacheDlcLinks 扫到的收藏集链接只能靠 href 里的 vmid 定归属，而 B站收藏集链接通常不带 vmid → mid 为空 → 记录被丢弃或永远匹配不上。space 页有 /{mid} 路径所以正常。修法：新增 midFromCardOf()，从收藏集链接所在的**卡片DOM**向上反查 UP mid（优先 [biliscope-userid]，其次卡片内 space.bilibili.com/<mid> 链接）；cacheDlcLinks 的 mid 解析改为「链接 vmid → 页面 mid → 卡片反查」三级。实测（真实动态页结构）：act 113550 正确归属 401315430（星瞳）、act 112673 归属 671538942（黎歌），两条缓存 mid 均非空。

### v5.10.9

【修「多个收藏集全叫同一个名字、分不清」】用户截图里三个 chip 全显示「星瞳」。根因：chip 的 name 取自 fromName，而 fromName 存的是**UP 名**（feed.name 传下来的），不是收藏集名；且真实名只有「点开过那个收藏集」后才会回填当前那一个，其余永远停在 UP 名。修法：①chip 标签改为「名字 · actId」或「收藏集 actId」（绝不拿UP名冒充），actId 后缀保证同名也能区分；②新增 prefetchDlcNames()，进入收藏集视图时把没名字的条目串行拉一遍（间隔300ms防风控），拉到即回填；③新增 biliAggDlcNameFetch/biliAggDlcNameResult 消息对，外层只取 data.name 静默回传，不渲染视图不报诊断。实测（真实消息路径）：三个收藏集 chip 显示为「星瞳 · 101926」「星瞳 · 114991」「星瞳 · 112673」，互不相同、均带 actId。

### v5.10.8

【修「部分卡片始终没有图文标记」的真根因】v5.10.7 只解决了 DOM 复用，但用户刷新后仍有卡片没标记。实测发现选择器 .bili-dyn-title__text[biliscope-userid] 要求 mid 与文字**在同一节点**，而 B站至少有 4 种结构：①属性在 __text 上（命中）②属性在父级 .bili-dyn-title 上（漏）③无属性（漏）④mid 只在祖先 <a href="//space.bilibili.com/NNN"> 里（漏）。实测 4 张卡只匹配到 1 张。新增 resolveMidOf()：按「自身属性 → 向上4层祖先属性 → 向上4层祖先 a[href] 里的 space.bilibili.com/<mid>」三级解析；选择器放宽为 .bili-dyn-title__text 与 .bili-dyn-title（后者若含 __text 则跳过避免重复插）。实测覆盖率 1/4 → 3/4（第4种无任何mid来源，真实页面不存在）。

### v5.10.7

【修「动态页图文标记不持久」】用户截图里有的卡片有「图文」按钮、有的没有。根因：原来用 nameEl.setAttribute('data-opus-done','1') 当「已注入」标记，而B站动态列表是**虚拟滚动+DOM节点复用**——同一个 .bili-dyn-title__text 节点会被回收去显示另一个UP，但 data-opus-done 留在节点上不清，新UP一进来就被挡掉，按钮永远插不进去。另外这个属性还有个隐患：即使按钮后来被B站移除，属性还在，永远不再补。改为不看属性、看**实际按钮**：紧邻的 [data-agg-opus-btn] 存在且 data-agg-mid===当前mid 才跳过；mid 不符说明节点被复用→删旧建新；没有就插入。点击时也重新读 nameEl 的 biliscope-userid，避免闭包拿到复用前的旧值。实测：节点从 mid=222 复用成 333 后，按钮的 data-agg-mid 同步变成 333，不再残留旧值。

### v5.10.6

【修「收藏集串到别的UP」+「滚动时自己跳收藏集」】①串味根因：biliAggDlcDiscover 的缓存查询里有一条 if(!hit)hit=vals.find(v=>v.pair) —— 「按 mid 找不到就随便拿一条」，于是打开 A 的图文页会显示 B 的收藏集（截图 #only=401315430 星瞳 → 显示「朝歌夕替」）。删掉该兜底，严格按 mid 匹配；同时 onDlcFound/saveDlcCache 拒绝空 mid（无归属不入库，否则空 key 桶会被任何查询撞上）。②滚动跳转根因：biliAggDlcProgress 处理里无条件 actDlcView(true)，后台进度一来就把视图强行切走，用户正常滚动图文就被反复拽进收藏集页。改为只有用户主动点过（DLC_USER_OPEN）才切，backToPosts 时复位。③新增一次性脏缓存清理 purgeDlcCacheOnce()：清掉 mid 为空 / lottery_id=0 / 超7天的历史记录（老版本积压的脏数据会持续污染查询）。实测：脏缓存被正确清除、正常记录保留；查星瞳只返回她自己的收藏集、查无收藏集的UP返回空；模拟后台进度消息不再切视图。单测 5/5。

### v5.10.5

【修「没有收藏集的UP点进去也弹诊断面板 + 面板不显示链接」】用户贴出请求是 act_id=100002&lottery_id=0。根因：lottery_id=0 是**脏链接**（真实收藏集一定 >0），但三层校验全都没查数值——①内层 dlcPairOf、②外层 dlcPairFromDetail（API兜底扫描）、③外层 biliAggDlcFetch 参数闸；脏参数一路送到接口，接口返回 item_list:[]（code:0），于是被误判成「收藏集存在但没有卡片」。三处全部加上「必须 > 0」校验，DLC hash 解析同样处理。另按用户要求：诊断面板新增**收藏集链接行**——用 act_id/lottery_id 拼出真实的 h5/mall/digital-card/home 链接，可点击打开、可「复制链接」，并保留原接口地址行便于对比。实测：lottery_id=0 时不再弹面板（提示"未找到收藏集链接"）；有效链接(114991/114992)时链接行正确显示且可复制。

### v5.10.4

【修「从动态页进UP个人图文，已抓 0 条」】根因：单UP页抓取只调 opus/feed/space，而这个接口**对部分UP返回 code:0 但 items:[]**（实测 mid 348970383 空、671538942 正常20条）——它只覆盖"被B站判定为图文"的动态，全是纯图片/转发/视频的UP就是空的，表现为「已抓 0 条 · 已到底」。修法：第一页拿到空结果且还没抓到任何帖子时，自动回落到 feed/space（全部动态）重试一次。**关键配套**：两个接口的 item 结构完全不同——opus/feed/space 是扁平壳{opus_id,content,cover}，feed/space 是完整 item{id_str,type,modules}，所以兜底分支必须改用 parseOpusItem 解析（用错解析器会因找不到 opus_id 得到 id='' 而被全部丢弃，又是 0 条）。实测：主接口空 → 自动回落 → 抓到 3 条，标题正确。

### v5.10.3

统计栏「图文」两项小改（用户要求）——①**下面那行「聚合」改成「?」**；②**补 hover 变蓝效果**：原来只设 box.style.color，但 label/value 各自带内联 color（由 alignStatStyle 抄自相邻项），内联色优先于父级继承，父级变色被子元素完全盖住 → 鼠标放上去毫无反应。改为 hover 时**直接给两个子元素上色**（rgb(0,174,236)），并把过渡放在子元素上；原始色记在 dataset.origColor 里，mouseleave 时还原。实测 hover 前后 label/value 从 rgb(148,153,160)/rgb(227,229,231) 变为 rgb(0,174,236)，文字为「图文」/「?」。

### v5.10.2

space 页「图文」入口从 tab 栏挪到统计栏、放在「关注数」左边（用户要求）。根因：原来插在 tab 栏紧挨「投稿」，且 makeTabClone 是 cloneNode 激活态的「投稿」，视觉上像投稿被选中（用户报「点图文会选中投稿」）。现在改为在统计栏自建节点（并非克隆，天然没有激活态）：findStatItem() 按文字「关注数」定位并向上走到完整统计项外壳（命中内层 span 时要沿父链上溯，否则会把 label 拆开），makeStatEntry() 直接建「图文 / 聚合」两行结构，alignStatStyle() 抄相邻项的字号/颜色/高度保证视觉一致。实测：图文项位于 header-info 内、left 20 < 关注数 84、tab 栏无插入、投稿激活态未受影响。

### v5.10.1

【找到并修掉「有标题却显示（无标题图文）」的最底层根因】用户贴了真实 opus(1263239784036302854) 证明标题明明存在。深挖发现两个结构性错误：①**item.modules 有两种格式**——feed/all 是对象 {module_author:{...}}，opus/detail 是数组 [{module_type,module_author},...]；旧代码一律 item.modules.module_author，遇到数组恒为 undefined → author/dynamic/major 全空 → **标题、正文、图片、UP名全部丢失**。加 pickMod() 取值器抹平两种格式（数组遍历找 key，对象直接取），并把 mods 包成带 getter 的对象保持后续代码不变。②标题其实在**独立的顶层 module_title**，不在 major.opus 下（实测 major 是 {}）；改为 moduleTitle > opus.title > article.title 优先级。③isOpus 判定加上 module_title/paraNodes/module_content 三个条件，否则纯 module_content 结构的帖会被直接丢成 null。实测（6 条真实结构数据）：3 条有标题正确显示「晚安(￣o￣) . z Z」等，3 条无标题显示占位符；开 hideNoTitle 后 6→3、占位符 0 个。

### v5.9.9

【补齐 v5.9.8 的两个缺口】①**旧缓存兼容**：v5.9.8 给 post 打了 src 标记，但本地缓存里 v5.9.8 之前抓的数据没有这个字段，p.src===undefined 会落到「单UP页」分支、仍要求 enriched → 过滤依旧失效（这正是用户「升了还是不行」的原因）。fieldTrust 改为「无 src 也按主 feed 处理」，且主 feed 从来不写共享缓存、单UP页 SCOPED 本就不写，所以这个容错是安全的。②**缓存 key 升级** v6→v7（CFG.DATA_KEY 与内层 KEY 同步），强制重抓一次带 src 标记的新数据，避免新旧混用。实测 5/5：旧数据有标题→保留、旧数据无标题→判 noTitle、新主feed 无标题→判 noTitle、新单UP 未补全→放行不误杀。

### v5.9.8

【修「动态图文页（主 feed）无标题过滤完全不生效」】用户切到主聚合页后依旧过滤不了。根因：fieldTrust 里写的是「title 可信 ⇔ p.enriched」，而**主 feed 从来不做详情补全**（enrichOne 只在单UP页 fetchAuthorAll 里调用），enriched 恒为 false → title 永远不可信 → hideNoTitle 永不触发。而主 feed 的 title 直接来自 opus.title/article.title，字段缺失就是真空，本来就该可信。修法：给 post 打 src 标记（parseOpusItem→'main'，parseOpusSpaceItem→'su'），主 feed 直接信任 title，单UP页仍要求补全。实测单测 7/7：主feed有标题→保留、主feed无标题→判 noTitle、单UP已补全有/无标题→正确、单UP未补全→放行不误杀。（注：曾尝试「用正文首行当标题」，实测会让真正无标题的帖也被判为有标题而保留，与需求相反，已放弃。）

### v5.9.7

【修「投稿视频类动态永远被判无标题」】根因：enrichFromDetail 只读 module_title，而 DYNAMIC_TYPE_AV（视频投稿）的标题在 **module_dynamic.major.archive.title** —— 用户截图里卡片头写着「黎歌Neeko投稿视频」正是这类，所以 title 恒空、被 hideNoTitle 误判。改为按 major.archive → major.opus → major.article → major.pgc → major.live_rcmd 顺序回落取标题，两者都空才算真·无标题。顺带把 major.archive.cover 补进 pics，避免视频卡被「只看带图」当成无图帖删掉。实测：构造真实结构的 AV 详情，title 正确提取为「黎歌NeekoPersonal Collection 典藏卡展示」、封面 1 张、judge 不判 noTitle；普通图文（module_title 有值）标题仍正确，5/5 通过。

### v5.9.6

收藏集切换条三处改动（用户要求）——①**去掉「选中项置顶」排序**：原来 renderDlcChips 会把当前收藏集排到第一位，导致顺序随点击乱跳；改为严格保持 DLC_LIST 的发现顺序；②选中只做**视觉高亮**（粉底+粉边+内发光 box-shadow），不改变位置、不撑高行；③加载失败的收藏集在名字末尾点一个**红点**（6px 圆点，绝对不参与换行），同时 chip 描边变红，鼠标悬停显示失败原因（接口 -404 / 没有卡片 / 请求失败 / 参数不对）。错误状态存 DLC_BAD（actId→原因），切走再回来仍保留，**只有加载成功才清除**。实测：5 个 chip（3 好 2 坏）顺序恒定、选中项原地高亮、坏的两个各带红点、好的无红点、点回好后红点清空、顺序全程不变。

### v5.9.5

【修「仍然无法过滤无标题」】根因有两个，缺一不可：①**队列上限**：SU_DETAIL_MAX=40 是「积压上限」，却当成了「总量拒绝」——单UP页要补 60+ 条时，超出 40 的部分被 detEnqueue 直接返回 false、永不补全，于是 title 恒空、judge 跳过它们；放宽到 600（速率仍由 CONC=3/GAP=40ms 控制）；②**补全时机**：原来只补首屏 8 条（SU_EAGER），其余靠滚动懒补，用户不滚就永远没 title。新增 needFullEnrich()（hideNoTitle||minCmtOn 为真），置位时外层 eagerCount=posts.length 全量补，并新增 biliAggSuEnrichAll 消息让「勾选规则的瞬间」就把已抓到的未补全帖补一遍（分批 6 条、每批重推）。实测：单UP页开启「隐藏无标题」60→13，剩余 13 张全部显示真标题（占位符 0），抽样「下班！！！」「午安啊～～」「今晚抽」均正确。附：v5.9.4 曾试图用列表 content 首行当 title 预判，实测 60 条 content 全非空、与真 title 无对应关系，已回退。

### v5.9.2

①新增「按评论筛」（与「按点赞筛」完全对称，阈值输入框 mincmt/minCmt，判定码 minCmt，统计文案「低于评论数」）；②【修用户报的「UP图文动态一些过滤失效」】根因：单UP页的 B 档文本规则整段写成 if(p.enriched){...}，未补全详情的帖一律放行，而单UP页大量帖永远补不到详情（风控/懒补未滚到）→ 这些帖绕过「隐藏无标题/无内容/纯链接/纯预告」全部规则，所以勾了隐藏无标题仍看到「（无标题图文）」。改为按「字段可信度」判定（fieldTrust）：title/comment 只有详情才有真值才参与判定，text 只要有正文就参与 → 未补全的帖照样能按正文被判掉，且不会像历史上那样误杀整页（「已抓84条显示0条」）。实测：开启隐藏无标题从 0 条过滤变为过滤 31 条；按评论筛「最少1条」60→36、「最少99999」仅剩未补全帖（符合设计）。

### v5.9.1

收藏集打不开时给出可读诊断（用户："该收藏集没有卡片能不能展示更多的信息啊？我想知道它是这个链接是错误的还是怎么样的"）。原来外层只回一个 err 字符串，界面永远只说「该收藏集没有卡片」，分不清「链接错/接口拒/真没卡」。现在：①外层把 请求URL/HTTP code/message/ttl/data 字段/item_list 长度/接口回的 lottery_id/原始响应(截断1500字) 全回传；②内层新增诊断面板，按 6 个阶段(param/request/api/no-data/empty-list/ok) 给出「结论+原因+针对性提示」，并列出全部证据行；③【关键线索】接口回的 lottery_id 与请求值不一致时高亮告警（多半是复制链接时串了另一个收藏集的参数）；④常见错误码给了人话解释(-404 不存在/-352,-799 风控/-101 未登录)；⑤原始响应可折叠查看，另有「复制诊断信息」「重试」两个按钮；⑥修面板被 #dlcgrid 的 grid 挤成 180px 宽导致逐字竖排的布局 bug。

### v5.8.7

「UP图文 · xxx」scope 标签补 hover 反馈（用户报：鼠标放 UP收藏集 上背景会变，放图文上不变）。根因：.scope 只有 cursor:pointer 没有 :hover 规则，而旁边的 .godlc 有 .godlc:hover{background:var(--accent);color:var(--on-accent)}。补 .scope:hover 用同一组变量，并加 display:inline-block + transition 让过渡和收藏集一致。实测 hover 后计算样式完全相同：bg rgb(251,114,153) / color rgb(255,255,255)。

### v5.8.6

视频音量/静音持久化（用户报：退出重进声音变回原样）——根因是 dlcVideoPaint() 每次都 stage.innerHTML 重建 <video>，新元素一律浏览器默认(volume=1/muted=false)，改过的音量自然丢了。而且视频有**两处**创建点（dlcVideoPaint 和 dlcViewerPaint 的 showVid 分支），只改一处会漏。修法：cfg 新增 vidVolume(0~100 整数)/vidMuted，两处创建点都立刻 applyVideoPrefs()（必须在 play() 之前设，否则先出声再静音很吵）+ bindVideoPrefs()；监听 volumechange 回写内存、400ms 防抖落盘（拖动音量条会高频触发，直接 saveCfg 会写上百次）。设置页新增「视频声音」块（音量滑杆 + 静音勾选），与播放器内拖动双向同步。

### v5.8.5

看图遮罩可调（用户要求：默认 20%，视频/图片分开给滑杆）——①#cover（图文/收藏集看图）与 #dlv（收藏集视频）原来共用 --scrim(.95) 或写死 rgba(0,0,0,.5)，现在拆成 --viewer-scrim / --video-scrim 两个独立变量，默认都 20%；②设置页新增「看图遮罩」区块，图片、视频各一根 0~100 滑杆，拖动即时生效（oninput 只改 CSS 变量不重绘，onchange 才落盘）；③首帧 applyScrim() 就设好，不用打开面板；④百分比存成交量数值（imgScrim/vidScrim），滑杆直接用不用换算。

### v5.8.4

修「切下一张时上一张快速放大到左上角」（用户描述：时有时无，靠运气复现）。根因：#bigimg 是 position:absolute;left:0;top:0，openBig 先清空 width/height → 图片立刻按 natural 尺寸（收藏集原图 1242×1863，比视口还大）渲染并锚在左上角，要等 onload→baseFit()+placeImage() 才缩回居中。命中缓存时 onload 同步触发（一帧内补齐，看不出）；未命中时这一帧被画出来 → 就是"放大到左上角"。**这正是"时有时无"的来源：取决于新图在不在缓存里**。修法：清空尺寸的同时 visibility:hidden + 挪到 -9999px，等 baseFit()+强制 reflow+placeImage() 完成才显示；closeBig 复位 visibility/left/top。A/B 实测：修复前 80 个异常可见帧，修复后 0。 —— v5.8.2 我只是"照着图文页又写了一份看起来一样的 #dlv"，用户一眼看出不一样（像≠是）。这次改为直接复用：静态卡点击直接调 openDlcBig()（v5.7.1 就写好的 BIG_SRC 机制，走同一个 #cover、同一份 toggleZoom/drag/wheel/stepBig/keydown），#dlv 降级为「只播视频」。判断依据：收藏集看图时 document.querySelector('#cover').classList.contains('show') 必须为 true，且 #dlv 必须为 false。

### v5.8.2

收藏集查看器与图文那套对齐 + 视频退出/进度条/遮罩修（用户四点）——①静态图交互改成和图文 #cover 完全一致：点图片=放大/还原（原来错误地做成"关闭"，和图文页表现相反），点空白=退出，另补拖动平移 + 滚轮缩放，手感同一套；②点视频外区域就能退出（原来必须点右上角×）：根因是 .isvideo 下 video 设了 width/height:100% 把 stage 吃满，压根没有"视频外"可点；③视频按画面大小自适应（等比缩到可用区域，不铺满），进度条长度跟着视频宽度走，不再横跨整屏；④遮罩从全不透明改为 rgba(0,0,0,.5) 即 50% 黑屏。——用户："当我觉得够了，我就点击暂停就不会进行接下来的抓取动作"。暂停必须真的掐断三条链路（缺一条就还在偷偷跑）：①内层滚动懒补 lazyPump + lazySchedule；②内层自动补水位 requestMore；③外层翻页 fetchAuthorAll / 详情调度 DetailPump / 收藏集线索核实，靠 postMessage biliAggPause 把 EXT_PAUSED 置位。外层三个循环用 while(extPaused()) await sleep(500) 原地等待而不是 break —— 恢复后从同一 offset/同一队列接着跑，不丢进度、不重启一轮。按钮只在「还能继续抓」时露出（loading/enriching/lazy/busy/未到底），抓完自动隐藏。实测：暂停期间 6 秒内 list +0、detail +0；点继续后 detail +12 接着抓。

### v5.8.0

收藏集观看体验改版（用户五点要求）——①视频改全屏播放：不再往卡片里塞 <video>，图片和视频共用一层 #dlv 全屏查看器（图片居中可缩放/拖动/左右切；视频铺满带原生控制条；点画面外或点图片本身或 Esc 退出；点视频画面=播放/暂停）——13 张卡永远是 0 个 video 元素，不预载视频流；②下载收成一个「下载 ▾」按钮，点开弹菜单把选项讲清楚：原图·无遮挡（画质最高无水印）/ 原图·带水印（官方水印版，同一张图）/ 视频·无遮挡（适合观看剪辑）/ 视频·带水印（官方水印版，未压缩码率文件更大），每项带一句说明 + 起「下载」键；③文案按用户要求改：不写「水印图」，写「带水印」；④【重要】删掉假的「画质 0/1/2」——实测三档 orderid 指向同一个文件（Content-Range 总长逐字节一致，如 22775212 / 26769144），是假选项，留着只会误导；⑤顺带修：video_list 与 video_list_download 有时并不对应（有的卡只有其中一者），菜单按实际存在的项生成，不做假设。

### v5.7.1

修两个实测 bug：①「收藏集→图文→再点UP收藏集」显示"该收藏集没有卡片"——根因是 backToPosts() 里清空了 DLC_LIST（那是本UP收藏集清单，与视图开关无关），再点时清单已空只能走查找流程、回了个缓存空壳；改为保留清单，且每次重开都重新拉卡面（因为返回时清了 #dlcgrid，不重拉就是空白），并优先回到上次看的那个。②收藏集里点图片/视频没反应——点击委托原来只认 button；现在点图片走大图查看器（复用图文页那套，新增 BIG_SRC 外部图集数据源，缩放/拖动/左右切/键盘全白拿，关闭时还原数据源），点视频交给原生控件。实测：切回再进仍 13 卡、点图进查看器 naturalW=1242、放大 scale=2.37、下一张正常、关闭后 BIG_SRC 还原。——①【列表只翻一遍】抓历史图文和找收藏集链接合并：fetchAuthorAll 翻列表时顺手用 content 关键词标记候选帖，翻完交给同一个详情调度器核实，不再"一个抓图文一个翻列表"各跑一遍（实测列表请求 4 次，点收藏集时 0 次）；②【详情统一调度 + 缓存】新增 DetailPump：单UP页首屏补全/滚动懒补/收藏集核实共享同一队列，并发 3、启动间隔 40ms、单轮上限 40 条、连续失败熔断 60s；结果进 DETAIL_CACHE（内存+localStorage，400 条上限，6 小时过期），同一 opus 只请求一次（实测重复请求 0，之前有 7 条重复）；③修 gap(200ms) > 单请求耗时(86ms) 导致并发永远是 1 的隐藏 bug；④【多个收藏集】外层按 mid 维护 DLC_BY_MID 登记表、内层新增收藏集切换条（chips，单个时自动隐藏），卡片「收藏集」按钮改为就地切换不新开窗口；⑤状态栏 spinner 文本 bug 修复。实测：60 条图文 60 次详情（每条恰好一次）、点收藏集 0 新增请求、切收藏集正确切换 13↔3 张卡。

### v5.6.1

修「兜底翻页够不到」：实测用户这条动态在 UP 图文列表的【第 2 页 index 17】，而 v5.6.0 的 API 兜底只扫第 1 页 15 条，必然漏。改法：①翻最多 6 页列表（只花列表请求）；②列表项的 content 摘要里就带关键词（实测目标含「收藏集/典藏卡/网页链接」，60 条只有 6 条命中）——先查这 6 条再查其余，实测目标排第 0 位，1 次详情即命中；③详情预算 15→40，间隔 220→240ms；④等待窗口 4s→15s，且外层还在查时不再弹失败文案；⑤查找进度实时回传状态栏（"正在翻列表第 N 页…"）；⑥顺手修单UP页状态栏把 spinner 显示成 "<span class=spin>" 文本的遗留 bug。实测：3 秒命中，详情请求 82→13 次。

### v5.6.0

【根因修复·收藏集始终看不到内容】三处致命问题一起改：①收藏集URL其实在 opus/detail 的 module_content.paragraphs[].text.nodes[].rich.jump_url 里（此前只看了 desc 的 null 就断定"API里没有"，错判八版）——单UP页的帖走 parseOpusSpaceItem+enrichFromDetail，两处都没填过 webLinks，所以卡片「收藏集」按钮和 header 按钮永远找不到链接；现在详情补全时递归抽出所有 jump_url/orig_text 写进 webLinks，并把「是否已知收藏集」加进 postSig（不进签名则节点按签名复用，按钮补不出来）。②外层 biliAggDlcDiscover 回执里写了 OPENER_ORIGIN，而该变量只声明在内层模板字符串中，外层根本不存在 → 每次都抛 ReferenceError 被 catch 吞掉 → 内层等 1.5 秒只能亮输入框，这就是「点UP收藏集没反应」的真因；改用 e.origin。③查找顺序改为「本页数据→opener DOM/缓存→API详情扫描(最多15条)」，等待窗口 4 秒，缓存按 mid 分组（原来取 keys[0] 会拿到别人的收藏集）。

### v5.5.9

「UP收藏集」链接发现加缓存——B站动态列表是虚拟滚动，滚出视口的<a>会被移除导致扫不到。新增cacheDlcLinks()每1.5秒扫B站页面DOM里的收藏集链接(act_id+lottery_id)存localStorage(按act_id去重、不覆盖已有)；点按钮时优先读缓存再扫当前DOM。按用户思路"读页面时顺手扫链接，匹配就存进收藏集"。

### v5.5.8

「UP收藏集」按钮改为自动从B站页面DOM发现收藏集链接——收藏集URL只存在于浏览器渲染后的<a href="…digital-card/home?…act_id=X&lottery_id=Y">里，API正文只有"网页链接"文字(实测)。点按钮→外层space页扫DOM所有a[href]找act_id+lottery_id→回传actId→当前聚合页内切收藏集标签(不新开浏览器标签页，按用户要求)。找不到退回输入框。

### v5.5.7

①scope标签去掉「只看」字样(改「UP图文 · <名字>」)；②收藏集视图里点顶部「UP图文」标签也能切回图文(与「返回图文」按钮共用backToPosts)；③修「投稿999+图文」挤一起(tab间距bug复发)——alignTabGap原用徽标999+做参照量出≈0间距，改固定margin-left=20px兜底。

### v5.5.6

修收藏集视图「返回图文」按钮失效——原实现改location.href的hash，但blob页hash已是#only=...时设成同值不触发重载，actDlcView隐藏的#grid/.bar永远恢复不了。改为直接调actDlcView(false)恢复视图+清空卡片+replaceState清掉#dlc=防止刷新又回收藏集。

### v5.5.5

修粘贴收藏集链接报"链接无效"——parseDlcUrl 改用纯正则抠 id/lottery_id，对首尾空白/换行/&amp;转义免疫，new URL 作兜底；报错文案带"实际读到的内容"便于定位。实测正则对5种粘贴变体全部正确解析。

### v5.5.4

修 HTTP 412 抓取中断——GM_xmlhttpRequest 分支补带 document.cookie(登录态)；fetchAuthorAll 遇风控(412/-352/-799)退避重试2次(2s/5s)再放弃；错误信息带响应体前60字便于诊断。实测该接口免登录也200，412多为短时频繁请求触发的临时限流，提示稍等再试。

### v5.5.3

header「UP收藏集」按钮改为单UP页始终显示——v5.5.2虽加了按钮但默认display:none、只有成功提取到收藏集链接才显示，而链接提取未实测成功导致按钮永远看不见。现在SCOPED页必显(主页隐藏)；点击时自动找到就进收藏集，找不到就进视图并亮出输入框让用户粘贴链接，不再只提示什么都不做。

### v5.5.2

①单UP页恢复显示排序条(之前被display:none隐藏)，且「时间」模式在visiblePosts里按pubTs倒序真正生效；②header「UP图文」标签旁加「UP收藏集」按钮，从本页动态里的收藏集传送门直达收藏集视图；③修复收藏集按钮不出现——webLinks提取扩大到所有富文本节点的URL字段(link/url/jump_url/web_url/biz_src/orig_text/text/href)+正文文本正则捞URL+additional附加卡递归收URL；dlcLinkOf放宽为同时有id/act_id与lottery_id即认(不强制type=dlc)。

### v5.5.1

修回归：v5.4.7安全审计把内层所有 opener.postMessage 目标源写死 t.bilibili.com，导致从 space.bilibili.com 动态卡片打开的单UP页抓取请求被浏览器丢弃(目标源不匹配)→一直0条。改用 OPENER_ORIGIN(动态读 opener.location.origin，blob页继承创建者域)，15处全覆盖。另修 spinner 显示成 <span class=spin></span> 文本的bug(setStatus用textContent收到HTML)——新增 setStatusHtml 供5处spinner调用，SCOPED_NAME做esc防XSS。

### v5.5.0

新增收藏集视图——动态正文里的收藏集传送门(type=dlc链接)解析出act_id/lottery_id，卡片上加「收藏集」按钮打开独立视图，展示该收藏集全部卡片：静态卡显示图片(无水印/带水印)，动态卡内联video播放3档画质并可选档下载。图片/视频下载走外层fetch→blob代理(带bilibili/hdslb/bilivideo/akamaized白名单)。API: x/vas/dlc_act/lottery_home_detail，实测「歌予梦恋」13卡全有图有视频。

### v5.4.8

设置页「导出配置」按钮配色跟随主题——之前粉底白字在浅色主题下与周围白底按钮格格不入，改为 var(--card)底色+var(--accent)描边文字，hover用var(--accent-soft)，深浅主题都协调。

### v5.4.7

安全审计：①双层message监听器加来源校验(外层只认aggWins自己开的窗口、内层只认opener)，堵住恶意窗口诱导抓数据/注入假数据；②biliAggOpen的URL白名单限bilibili.com，杜绝钓鱼链接；③11处发给opener的postMessage目标源由'*'改为https://t.bilibili.com；④备份导出只含配置不含图文数据缓存/浏览历史。网络请求仍只连B站API。

### v5.4.6

源头修复工具栏误收起(举一反三)——v5.4.5只锁了切tab/展开fab，点筛选按钮仍触发。改为在 onHdrScroll 检测文档高度突变(>24px即布局刚变化)时忽略本次滚动，一次覆盖所有改高度操作(筛选展开/切tab/render/展开全文/改列数/视图切换)；并在#hdr上加点击委托统一刷新800ms冻结窗，不再逐个操作点补锁。真实连续滚动(高度不变)照常收起，测试验证无误伤。

### v5.4.5

修「手动展开工具栏后从设置/作者切回过滤，工具栏瞬间收起」——切tab时各pane高度差异巨大(过滤页内容多)，切换引发浏览器自动滚动被 onHdrScroll 当成用户向下滚、downAcc累加触发hdrHide。加 HDR.holdUntil 冻结窗：切tab/手动展开后800ms内只跟踪滚动位置不累计收起量。单向bug(只有切回过滤触发)根因即此。

### v5.4.4

①动态卡片UP名与「图文」按钮间距加大(6→12px)；②补上设置页「页间延迟/最多翻」输入框的初始化填充(syncPanel之前漏了导致空)；③修备份导入/重置——blob页里location.reload会让blob URL失效白屏，改为不刷新、提示用户关页重开；导出改用隐藏a.download并给出拦截提示。

### v5.4.3

按用户提供的真实DOM修正动态卡片「图文」按钮注入——卡片是普通div.bili-dyn-item(非web component)，UP名是 span.bili-dyn-title__text[biliscope-userid]，mid直接读该属性(v5.4.2猜的选择器没命中)。

### v5.4.2

动态页 t.bilibili.com 每条动态卡片的UP名后注入「图文」小按钮，点击直达该UP的单UP图文聚合页(带筛选/大图)。穿透 bili-dyn-item 的 shadowRoot 找作者链接取mid，data标记防重复，每900ms重扫适配SPA。

### v5.4.1

粉色圆按钮改为只在 www.bilibili.com 首页出现——t.bilibili.com(已有tab入口)、space.bilibili.com(有页内tab)、www子页面(视频/分区等)一律不再注入。另：默认设置调整——过滤项除onlyPic全关、关键词留空、外层批4页/内层5页、waterHigh5.5/maxBuffer7.0、suMaxPages=0无限制。

### v5.4.0

设置标签页新增「配置备份」——导出/导入/重置。导出把全部 localStorage 键(主/单UP配置、主题、作者名单快照、图片分类与比例缓存、数据缓存)打包成 .json 下载；导入校验 app 标记后全量写回并刷新；重置只清本页配置不动图文数据。跨浏览器/设备迁移设置。

### v5.3.11

右下角粉色圆形「图文」按钮保持原样，只把位置向上挪到顶部分区栏「社区中心」那一行（右侧），不再改成导航栏tab。

### v5.3.4

修「图文」与前面「投稿 277」贴太近——数字徽标后面没有 gap，克隆项直接插在徽标后就紧贴数字。新增 tabGap() 量相邻原生 tab 的实际间距，给克隆项设等值的 margin-left，与其它 tab 等距。

### v5.3.3

修「图文」跟着「投稿」一起变蓝、共用下划线——cloneNode 把模板的激活态 class(on/active/selected 等)、aria-selected、下划线节点全复制过来了。克隆后剥离所有激活标记与下划线 span、清掉内联激活色、显式 aria-selected=false，hover 只轻微变淡不用主题蓝；图文是独立入口，视觉上不再像投稿的一部分。

### v5.3.2

修两个偶发问题：①头部收起后顶部留大片空白——.hdr.hid 只用 transform 移走视觉，sticky 元素仍占文档流；收起改 position:fixed 脱离文档流，内容自然上移。②「投稿 23」被插成「投稿 图文 23」——真实页面数字徽标是 tab 的后续兄弟节点而非内部子元素，插入前用 afterBadges() 跳过连续徽标兄弟再插，投稿和数字作为整体不被拆开。

### v5.3.1

页内入口融入 tab 栏——v5.3.0 自己造的 button 把「投稿 999+」劈成「投稿 | 图文聚合 | 999+」且没有B站tab的图标/结构/激活态。改成克隆完整 tab 项(整块 cloneNode)后只换图片图标+文字「图文」、清掉数字徽标，class/样式/间距全继承，徽标跟着原 tab 不分离。两个入口名字统一改为「图文」，浮动圆按钮也去掉「聚合」两字。

### v5.3.0

新增两个页内入口：①动态页 t.bilibili.com 的 tab 栏「专栏」右边插入「图文聚」按钮，点开关注图文聚合页；②UP 空间页 space.bilibili.com/{mid} 的「投稿」与「合集和系列」之间插入「图文聚合」按钮，点开该UP全部历史图文单页。@match 增加 space.bilibili.com/*。B站是 SPA，tab 会被路由重建，用 setInterval 持续检测，按钮被移除就重插；tab 用文字匹配 + 位置/尺寸过滤定位（避开正文和弹层）。

### v5.2.2

发布到 GitHub（ZhiShuide77/bilibili-opus-aggregator）：脚本头 @author/@license/@namespace 换成 GitHub 账号与 MIT 协议链接，README/LICENSE 同步署名。功能无改动。

### v5.2.1

①瀑布流图注UP名在浅色主题下看不见——遮罩 --grad-info 两种主题都刻意保持深色,而 .pic .info 没设 color 继承 var(--fg)（浅色下是深灰#1f2329）,深字压深底;改成固定用现成的 --on-scrim 浅白,hover 的 UP 名也从 --accent（浅色深粉压深底对比度不够）改成 --on-scrim。②主题文案「白天/夜间」统一改「浅色/深色」。③主题不再两个页面各存一份——原来 cfg.theme 存在各自的 FKEY（UP页是 _su）,动态页切了UP页不变;抽成全局单一来源 bili_opus_agg_theme,head 早期脚本与 applyTheme/按钮都读它,老用户首次打开自动迁移固化。

### v5.2.0

新增白天主题（顶栏太阳/月亮图标一键切换，存 cfg.theme，UP图文页与动态图文页各存一份）。做法：把散落的 41 处硬编码颜色全部收敛成 CSS token（:root 定义深色基准，html[data-theme="light"] 整组覆盖），命名按用途而非颜色（--on-accent/--hairline/--scrim/--fill-soft）。浅色配色不是凭感觉挑的，是**按 WCAG AA 求解**的：B站品牌粉 #fb7299 在白底上只有 2.64 对比度，直接沿用等于文字看不清；浅色主题改用 #d53971（白字在其上 4.51、它作文字于白底 4.51，双向达标），状态色同理（绿 #278652 / 黄 #8a6100 / 红 #c83b2d / 蓝 #0a6f96）。发丝线与填充色从「白透明」翻成「黑透明」；大图遮罩刻意保持深色（看图是暗房场景）。另在 <head> 加一段早期脚本先读 localStorage 定 data-theme，否则主脚本在 body 末尾才跑，浅色用户会看到「先黑一下再变白」。还设了 color-scheme，让原生控件（input/range/滚动条/复选框）跟着变白。

### v5.1.0

加载参数默认值改为 一次拉3页 / 补到5屏 / 低于4.5屏补（含 6 处 fallback 同步）；性能优化——归因实验发现 syncMore 独占重渲染 86% 成本（每卡「读clientHeight→写临时样式→读scrollHeight→还原」读写交替强制同步布局，400卡=800+次 layout thrashing）。改为 ①溢出结果按 id+卡宽+正文长度 缓存，数据未变直接命中零测量；②未命中的批量测，读写分趟，强制布局从 2N 降到 2；③改列数/窗口尺寸时整体失效。实测 400 条：首次渲染 413→102ms，无变化重渲染 286→35ms（8倍），488ms 长任务消失；按钮显隐判定 4 轮（首次/缓存/宽卡/窄卡）与 clamped 真值 100% 一致。

### v5.0.3

紧凑模式卡片边界不清——旧写法是 column-gap:0 + 卡片透明无边框，只靠相邻选择器 .card+card 的 border-top 画一条 5% 白的线。两个问题：①5% 白叠在深色底上几乎看不见；②相邻选择器匹配的是 DOM 顺序不是视觉位置，columns 分栏后左右并排的两张卡往往不是 DOM 相邻，所以横向根本没有界线。改成发丝线网格：容器铺一层分隔色 rgba(255,255,255,.16)，卡片之间留 2px 缝（列间 column-gap、行间 margin-bottom），缝里透出的就是分隔线；卡片本身给实色底 var(--card)。实测横竖缝隙均为 2px、分隔色 (50,52,56) 与卡片底 (22,24,28) 差 28 肉眼可辨；常规模式不受影响（仍是 grid+12px gap）。注意分隔色不能太暗：rgba .10 只有差 13，看不见。
@match        https://t.bilibili.com/*
@match        https://www.bilibili.com/*

---

> 更早的更新记录（v2.9.7 ~ v5.0.2 共 41 条）见同目录《交接文档-B站图文聚合器.md》，含每版的根因、实测数据与踩坑编号。此处只保留最新三版，避免文件头过长。
