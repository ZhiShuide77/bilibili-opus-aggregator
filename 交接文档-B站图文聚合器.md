# 交接文档：B站图文聚合器（油猴脚本）

> 面向接手 AI。当前版本 **v5.2.0**，交付文件 `bilibili-opus-aggregator.user.js`（约 3656 行，单文件）。
> **文件头 `@changelog` 只保留最新 3 版**，更早的完整历史在本文档第 4 节（按版本分小节）。升版时新增一条、删掉最旧一条。  
> 最后更新：2026-11-30。用户此前已反复迭代 30+ 版，文档记录了所有踩过的坑，务必先读第 3、4 节再动手。



---

## 1. 这个项目是什么

一个油猴（Tampermonkey/UserScript）脚本。装在 B 站后，右下角出现粉色圆形按钮「图文聚合」，点击后**新开一个独立标签页**，把当前账号关注的 UP 主发的**图文动态**聚集成一个图片瀑布流/卡片墙，支持筛选、大图浏览、点赞、评论、跳转原图文和 UP 主页。

- `@match`： `https://t.bilibili.com/*` 和 `https://www.bilibili.com/*`
- `@grant`：`GM_addStyle`、`GM_xmlhttpRequest`；`@connect api.bilibili.com`
- 使用方式：油猴仪表盘编辑脚本 → 整体替换保存 → 刷新 B 站 → 点右下角粉色按钮开新页。
- **版本号必须四处同步**：文件头 `@version`、`<h1>` 旁的 `<span class="ver">`、`@changelog`（新增一行）、文件末尾的 `console.log`。漏一处就会出现「页面显示旧版本但行为是新版本」的误判。

---

## 2. 架构：两层 + 消息桥（最关键）

脚本分成**两层**，理解这点才能改对任何东西：

```
【外层】B 站主页 (t.bilibili.com, https 正常页面, 有登录 cookie)
  ├─ 抓 feed API、过滤数据
  ├─ GM_xmlhttpRequest 调 API（带 cookie / csrf）
  ├─ window.open(blobURL) 打开独立页，存 aggWin
  └─ 监听 message，代理 点赞/评论/发评论/打开原图文
                  ↕  postMessage（双向）
【内层】独立聚合页 (STANDALONE_HTML, blob:https://t.bilibili.com/...)
  ├─ 一段完整的 <style>+ HTML + <script> 文本，写在 JS 模板字符串里
  ├─ 渲染瀑布流/卡片、大图查看器、评论抽屉
  └─ 所有需要 cookie/API 的操作都发 message 给 opener
```

**为什么这么设计**：`blob:` 页面里 `window.open` / `<a target=_blank>` 会被浏览器拦成 `about:blank` 或无反应；而且 blob 页读不到 B 站 cookie。所以必须让正常 https 的 B 站主页做"代理"。

**数据传输**：主页 `notify()` 里 `localStorage.setItem(DATA_KEY, ...)` 同时 `postMessage`；独立页收到 `biliAggData` 后 `apply()` 渲染，并每 2 秒轮询 localStorage 兜底（防丢消息）。缓存 key 现在 `bili_opus_agg_data_v6`，**新增数据字段时必须升 key 强制重抓**，否则旧缓存缺字段会出错。

### 消息协议（两侧要一一对应）

| 方向  | type                             | 载荷                    | 用途                    |
| --- | -------------------------------- | --------------------- | --------------------- |
| 内→外 | `biliAggRefresh` / `biliAggMore` | —                     | 刷新 / 加载更多             |
| 外→内 | `biliAggStatus`                  | `{text}`              | 状态栏文案                 |
| 外→内 | `biliAggData`                    | `{posts,done,noMore}` | 数据批次                  |
| 内→外 | `biliAggOpen`                    | `{url}`               | 由主页 window.open 打开原图文 |
| 内→外 | `biliAggLike`                    | `{id,up}` up:1赞/2取消   | 点赞                    |
| 外→内 | `biliAggLikeResult`              | `{ok,err,...}`        | 失败时内层 render() 回滚     |
| 内→外 | `biliAggComments`                | `{oid,ctype}`         | 读评论                   |
| 外→内 | `biliAggCommentsResult`          | `{ok,replies}`        | 评论列表                  |
| 内→外 | `biliAggReply`                   | `{oid,ctype,message}` | 发评论                   |
| 外→内 | `biliAggReplyResult`             | `{ok,err}`            | 发送结果                  |

主页侧统一用 `notify2(type, payload)` 回消息（内部 `aggWin.postMessage`）。

---

## 3. 踩过的坑（血泪史，改代码前必读）

这些是用户逐条截图逼出来的真 bug，不要重复踩：

1. **图片提取空数组短路**：抓取图片时必须遍历多个字段（`major.opus`/`draw`/`article` + 正文 `rich_text_nodes`），早期只取一个字段导致大量图文无图。
2. **"隐藏无标题"误判**：标题只能取真正的 `opus.title`/`article.title`，**不能用正文兜底**，否则无标题动态被当成有标题，过滤失效。
3. **链接打不开 = 缺协议头（折腾最久）**：B 站 `jump_url` 返回 `//www.bilibili.com/opus/{真opusID}` 这种**协议相对地址**。在普通网页会自动补 `https:`，但在 `blob:` 页里变成无效地址 → 打开就是空白页。修复：统一 `absUrl()` 把 `//` 补成 `https:`。**jump_url 带的是真 opus ID，比用动态 ID 拼 `t.bilibili.com/{id}` 更准，优先用它。**
4. **点赞/评论必须由主页代理**：blob 页没有 cookie，内层不能自己 fetch B 站 API。csrf 从主页 `document.cookie` 的 `bili_jct` 读。
5. **卡片"展开全文瞬间收回"**：展开状态原先只存在 DOM class 上，自动加载/轮询触发 `render()` 重建 DOM 就丢了。修复：状态存 JS 变量 `expanded[postId]`，渲染时按状态输出 class/文字。
6. **评论抽屉滚轮穿透到背景图文**：打开评论时给 body 加 `locked`，列表加 `overscroll-behavior:contain`，滚轮 `stopPropagation`。
7. **大图放大后一拖就还原**：拖完松手浏览器会补发 `click`，被当成"点图片"触发 `toggleZoom` 还原。修复：`dragMoved` 标志，移动 >3px 就忽略随后的 click。
8. **大图模式要还原 B 站交互**：点缩略图打开=适应视口；点图片本身=在适应/放大(原图尺寸)间切换；点遮罩=关闭；放大后可拖动平移；滚轮缩放；左右按钮/方向键切图。
9. **卡片下方大片空白**：CSS Grid 默认 `align-items:stretch` 让同行卡片等高（被高竖图撑高）+ `.card min-height:300px` + `.ft margin-top:auto` 沉底。修复：`align-items:start`、去 min-height、ft 改 `margin-top:10px`。
10. **两视图列数**：瀑布流用 `column-count`，卡片视图用 `grid-template-columns`，两者共用同一滑块 `cfg.cols`；`applyView()` 不再隐藏列数滑块。
11. **卡片视图左右切换失效**：点卡片图时不能把 `IMG` 覆盖成单张。要用该图所在卡片的**整组图**装填 `IMG`，并记住点了第几张（`data-post` / `data-pi`）。
12. **死套 1:1 九宫格 = 裁掉主体 / 卡片被拉爆**（v2.9.7 的坑）：`aspect-ratio:1` 对横图裁上下、对长竖图裁中间，用户贴图否决。v2.9.8 改成按真实宽高比自适应（见 4.3），**别再改回固定 1:1**。
13. **图片比例拿不到 → 先渲染再跳版**：B 站 URL 后缀 `@1280w_720h_1c` 里带宽高，用 `guessAR()` 先估比例做占位，`onload` 后用 `naturalWidth/Height` 校正。没有这一步，低网速下卡片会先塌成一排再猛跳。
14. **内层模板里的正则反斜杠**：`STANDALONE_HTML` 是模板字符串，正则里写单个 `\\d` 会被外层吃掉变成 `d`。正确写法是源文件里写 `\\d`（双反斜杠），参见 `guessAR()` 与 `split(/[\\n,，…]/)` 的既有写法。
15. **整块 innerHTML 重建 = 加载一闪一闪**（v2.9.8 的坑）：每次轮询/自动加载都重跑 `render()`，所有 `<img>` 都成新节点，重新解码 + 重新进 lazy 队列 + 重播淡入 → 屏幕闪。v3.0.0 改成按 `data-id` 复用节点、`postSig()` 签名比对，内容没变就零 DOM 操作。**不要再写成 `grid.innerHTML = ...`**。
16. **`--cols` 变量串味**：`.cardgrid` 用 `--cols` 存卡片列数，`.imgs` 若也用同名变量取图片列数会继承父级值（9 图莫名变 4 列）。图片列数必须用独立的 `--ic`。
17. **单图不限高会把整列撑开**：9:16 长竖图在 3 列布局下能撑到 700px+。v3.0.0 给 `.single .cell` 加 `aspect-ratio:max(var(--ar),.78)` + `max-height:320px`，超出中心裁切。
18. **比例缓存要落盘**：只存内存时刷新页面第一帧全靠 URL 后缀估，估不准就会在第二帧跳一下。v3.0.0 把 `naturalWidth/Height` 写进 localStorage `bili_opus_ar_v1`（误差 <8% 不写），下次打开第一帧就是准的。
19. **Grid 卡片墙必然给短卡留白**（v3.0.x 的坑）：`.cardgrid{display:grid}` 下同一行卡片会被最高的那张撑成等高，`align-items:start` 只对齐内容不改行高，所以「只有两张图的短卡」下面永远一大片空白。卡片墙必须用 `columns`（列瀑布），每张卡 `break-inside:avoid` 按自身高度紧凑排。
20. **图片区用「几列 + 平均分配」会产生半格空洞**：5 张、7 张这种除不尽的张数，按 3 列排会剩半行。改用 12 栏网格按张数显式分配 span（4+4+4 / 6+6 / 4+4+4+3+3+3+3），每一行都排满。首图跨满整行时记得 `aspect-ratio:calc(var(--ar) * 2)`，否则一张正方形铺满卡宽就是一块巨大方块。
21. **「展开全文」点了没反应 = 重写渲染时漏了事件绑定**（v3.0.0 的坑）：`applyPost()` 里照样输出 `<span class="more">`，但旧的 `forEach(... '.more')` 绑定在重写 `renderCards` 时被删掉了，按钮纯装饰。修法：在 `.cardgrid` 上做**事件委托**（`data-more` 节点标记去重，换视图重建容器会自动重绑），不要每张卡单独绑。**以后凡是重写渲染函数，务必核对：more / img / like / cmt / goauthor / goopus 这 6 类交互是否都还有绑定。**
22. **`-webkit-line-clamp` 下测不出溢出**：钳制生效时 `scrollHeight === clientHeight`，`scrollHeight > clientHeight` 永远为 false，所以按它判定「要不要显示展开全文」必然全灭。正确做法：临时把 `-webkit-line-clamp` 设成 `unset`、`display:block`、`max-height` 钉成原高度，量一次 `scrollHeight`，再原样还原（同步执行，浏览器不绘制中间态，不闪）。
23. **按字数猜要不要折叠不准**：CSS 是 5 行 clamp，95 个汉字在窄卡里正好卡在临界（实测 99px 未溢出），100 字却溢出。现在按钮由真实溢出决定：渲染时超 90 字先出一个兜底按钮，`syncMore()` 再按实测结果补/删。
24. **`/分享图片/` 不能当「无内容」规则**（v3.1.0 踩）：这是 B 站默认分享文案，大量**正常图文**也带这句，放进 RE_FILLER 会把好内容一起藏掉。无内容只能靠「拖更/结束啦」这类明确告别语判定。
25. **纯链接占比要算链接字符，不是非链接字符**：第一版写成了 `stripped.length/total`，语义正好反了，导致所有带链接的正常图文被判「刷屏」，反而真正只有两条链接的没拦住。正确是 `links.join('').length / total`，且再加一个「剥掉链接后剩不到 12 字」的双重闸门。
26. **软推必须和硬广分开**：把「求三连/感谢粉丝/珍藏馆」塞进 RE_HARD 会让「正文完全正常、只是在结尾提了一句三连」的动态整条消失。正确做法是 RE_SOFT 独立命中后**只打标不删**。
27. **「支持正则」不能只写 `match(/^\/(.+)\/([a-z]*)$/)`**（v3.1.0 的坑）：先按分隔符把整段关键词切分、再对每个 token 试正则 —— 结果 `/109,209/` 被逗号切成 `/109` 和 `209/` 两条废 token，`-/现货/` 的 `-` 也被丢给下一条。改成 `kwSplit()` 手写字符扫描器：遇到 `/` 就整段吃到未转义的 `/` 为止（同时吸掉后面的 flags），遇到 `-` 或 `!` 紧跟 `/` 时把前缀一起吸进同一个 token。**任何允许用户输入正则的功能都必须用扫描器切分，不能先按分隔符切。**
28. **模板字符串里做正则应使用 `String.fromCharCode(92)`**：内层 JS 住在 `STANDALONE_HTML` 模板里，每层反斜杠都会被吃一次。`d` 到内层变成 `d`，转义斜杠会塌成 `//`。手写扫描器里凡是需要判断「反斜杠」的地方，一律 `var BS=String.fromCharCode(92)` 然后比较 `c===BS`，比数反斜杠可靠得多（本轮反复踩了 4 次才绕开）。
29. **两套排版不要写两份渲染逻辑**（v3.2.0 的做法）：想保留旧版卡片的观感，正确做法是共用同一份 DOM、用 `<html data-card-style>` + 一组 CSS 覆盖去改尺寸，而不是维护两套 `renderCards`。后者一旦分叉，之后每个修复都要改两遍，必然走样。
30. **紧凑样式里 `aspect-ratio` 必须 `!important`**：常规样式给 `.cell` 定了 `aspect-ratio:var(--ar)`，不压过它，固定高度根本不生效（图片仍按比例撑高）。同理容器查询里的降列规则也带 `!important`，紧凑模式必须用同优先级反制，否则窄卡会被降成 2 列，「固定 3 列小图」的特点就没了。
31. **给「同一功能两套方案」命名时，别按实现猜，按用户直觉**（v3.2.0 翻车现场）：我把「按原图比例自适应」叫常规、把「v2.9 固定尺寸」叫紧凑，用户当场指出搞反了。用户的心智模型是：**v2.9 那套规矩整齐的叫「常规」，后来那套流式的叫「紧凑」**。这类命名一定要先问，或者用中性词（「固定尺寸 / 比例自适应」）避免歧义。
32. **改已有配置字段的语义，必须带版本号迁移**（v3.2.1）：两版都有 `compact` 这个值但含义相反，光看值分不清新旧。正确做法是加 `styleVer`，只在 `styleVer` 缺失时映射一次再写死。我第一次写成「只要有 cardStyle 且没有迁移标记就翻」，结果把新格式的 compact 也翻了 —— 测试页配 compact 却渲染成 classic，排查了半天。
33. **分隔符判定不能用反斜杠拼字符**（v3.3.0 修的老 bug）：`kwSplit` 里原本写 `ch===BS+'n'` 判断换行，但 `BS+'n'` 得到的是**两个字面字符 `\` 和 `n`**，不是换行符。结果：换行分隔的多个关键词被当成一个整体拼进一条正则，`神车\n零食` 变成一个 token，屏蔽完全失效。正确写法是 `ch.charCodeAt(0)===10`。这个 bug 从 v3.1.1 就存在，之前测试只用了逗号/顿号分隔所以没暴露 —— **测试用例要覆盖所有分隔符**。
34. **白名单和「只看」是两回事**（借鉴 bilibili-cleaner 时才想清）：`authorOnly`（只看）是**白名单式过滤**——不在名单里就丢；`authorWhite`（免过滤）是**豁免**——在名单里就放行、绕过所有规则。两者语义相反，UI 上必须分开放，不能合并成一个「白名单」概念。
35. **「样式切换」只改了一层 = 看不出来**（v3.2.x~v3.3.0 的坑）：我改样式时只动了图片尺寸（固定 150px vs 比例自适应），但卡片列表一直是 `columns` 瀑布，所以两种样式**看起来都是紧挨**，用户直接说「常规应该是带间距的卡片网格」。教训：**用户说的「样式」通常指整体观感（布局+间距+边框），不是单一维度**。改样式前先问清是列表布局还是图片排版，或者干脆两个都给。
36. **分隔符越多 ≠ 越好用**：关键词最初按 `,，;；、` 和空格切，导致想屏蔽「神车,补贴」这种连写只能拆成两词。用户明确要求「换行分隔」。**一行一条是配置类输入框的默认正确解**（和 .gitignore、hosts 一样），除非内容本身必然含换行。
37. **重写 CSS 段落时容易误删「看起来无关」的规则**（v3.4.0 → v3.4.1 的坑）：改卡片样式时整段替换图片区 CSS，连带把 `.card .ft`（底栏 flex 布局）一起删了，结果点赞/评论/时间挤成一团。
   **教训：整段替换 CSS 前先 grep 一遍这段里有哪些选择器，逐条确认归属；替换后对每个「应该还在」的组件截图核对。** 底栏这种结构（`flex` + `gap` + `margin-left:auto` 靠右）尤其容易因缺一条规则整体塌掉。
38. **「位置跳动」有三个互相独立的根因**（v3.5.0）：排序时机（逐页推未排序数据）、节点重建（瀑布流全量 innerHTML）、元素高度后置（img height:auto 导致加载前 0 高）。三者表象一模一样，但**只修一个不会好**。排查顺序：数据顺序 → 节点是否重建 → 高度是否加载后才有。
39. **占位比例不要复用夹紧过的值**：卡片用 clampAr 把比例夹到 [0.62,2] 是为了排版稳定，但瀑布流的**占位**必须用 rawAR 的真实比例 —— 夹紧后加载完还要再撑一次，照样跳。同一个数据，两种用途，两个函数，别图省事合并。
40. **「预加载」不能只加阈值，还要加「自续」**（v3.6.0）：把触发点提前只是第一步；如果每批回来只补一次、之后要靠用户再滚一次，空窗依然存在。必须**数据到达即判断、不够就续抓（链式）**，并用缓冲上限刹车防无限抓取。
41. **固定阈值 × 可变产出 = 必然错配**（v3.7.0）：`剩1.6屏触发` 和「一批能出几屏」之间没有数值关系，过滤一严就不够。正确的抽象是**目标水位**（补到 N 屏停手）+ **回滞**（LOW/HIGH 之间留死区防抖）+ **硬上限**（超 M 屏不抓）。判据只看「现在还差多少屏」，才能对过滤规则/列数/卡片样式自适应。
42. **B站 feed 接口没有 `page_size` 参数**：每页固定约 20 条，不可配。「一批的条数」只能靠 `batchPages × 20` 估算，别指望精确控制。
43. **「按时间排序」和「位置稳定」在数学上互斥**（v3.8.0 的最终结论）：只要新数据的时间戳比已显示的老，倒序排列就必然把它插到中间，已渲染的卡片就得下移。前面 v3.5.0 修排序时机、v3.6/v3.7 修预加载，都只是让「跳」变得不那么频繁，**治不了根**。根治只有一条路：**不重排，只追加** —— 代价是放弃严格时间序。所以最终做成可切换，默认 append。
44. **排序要放在「持有完整数据」的那一层**：我们的数据在外层聚合、内层只渲染，所以 `sortPosts` 必须在外层，`ORDER_MODE` 也就在外层。内层切换模式要 `postMessage` 通知出去，且打开页面时要先从 localStorage 预读，否则首屏会用错策略。
45. **CSS `columns` 不能用来做会变高度的瀑布流**（v3.9.0）：它是**平衡列**布局，任何一张图高度变化都会让浏览器重新分配所有图片的列 —— 表现为「整列换位」。真正稳定的做法是**手写分列**（固定 N 个列容器，每张图首次插入时选最矮的列并永久固定）。
46. **「图片加载完修正高度」是抖动的经典来源**：v3.5.0 我为了让比例更准，在 `img.onload` 里回写 `--ar`，结果每次加载都触发一次重排。正确做法：**高度在插入时按预估比例一次性钉死**，加载完只更新缓存，绝不动当前 DOM 的高度。估错就让 `object-fit:cover` 裁掉。
47. **`appendChild` 对已有节点是「移动」不是「保留」**：我第一版把节点全摘下来再按序插回，本想精确还原顺序，实际是全部移动到末尾，反而打乱。**节点复用必须是纯增量：已存在的完全不碰。**
48. **给图片分类绝不能改 DOM 尺寸**（v4.0.0）：分类结果只写缓存，不碰 `height` / `aspect-ratio`。一旦顺手「顺便把占位高度修正得更准」，就会触发瀑布流重排 —— v3.9.0 刚修好的问题会立刻复发。
49. **canvas 读跨域图必须 `crossOrigin`**：现有卡片上的 `<img>` 都没设，直接拿来 `drawImage` 会污染 canvas，`getImageData` 抛 SecurityError。必须**另建 Image 对象**单独加载（走浏览器缓存，不重复下载）。
50. **图片分类要用缩略图**：实测 2000×3000 解码 3.8ms、128×128 仅 0.2ms，**差 19 倍**。用 `@128w_128h_1c`。但只对 `hdslb.com` 加后缀，其他域会 404。
51. **一个容器承担两种布局时，切换必须清理干净**（v4.0.1）：`#grid` 在瀑布流用 `.mgrid{display:flex}`、在卡片视图用默认 block。切回卡片时我最初只清了 `columnCount`，忘了 `mgrid` 类和残留的 `.mcol`，结果 `.cardgrid` 被当成 flex item 压成一条竖线。**凡是一个 DOM 节点被两种视图复用，切走时必须清三类东西：class、子节点、JS 缓存状态。**
52. **重写渲染函数时，事件委托最容易整段丢失**（v3.9.0 → v4.1.0）：我重写瀑布流 masonry 时，把 click 委托那段代码整块覆盖掉了，结果点图完全没反应。**重写渲染函数后必须核对交互清单**：jump / pic / more / like / cmt / goauthor / goopus，每一类都要能点。
53. **同一个 <img> 反复挂 onload 会互相覆盖**（v4.1.0）：切换大图时新旧回调都在队列里，缓存命中时 load 同步触发，两次 baseFit 用不同 naturalWidth 打架 → 视觉闪回原图。解法：**每次换 src 前先摘旧回调 + 单调 token 丢弃过期回调**。token 变量必须声明在函数之前（`++undefined` = NaN）。
54. **「到底了」不能是终态**（v4.2.0）：`feed.hasMore=false` 之后如果永远直接 return，用户就再也拿不到新内容。B站 feed 的 offset 是游标，服务端持续在产生新动态 —— 必须**允许重新探测**（重置 offset + 时间间隔保护）。
55. **修了「能刷新」还要修「看得见」**：append 模式下刷新拉到的新内容会追加到末尾，用户翻不到。**刷新时必须强制按时间排序 + 回到顶部**，两个缺一不可。这是「修了 bug 但用户仍说没修好」的典型。
56. **内层的设置要同步给真正执行的那一层**：`batchPages` 在面板改，但真正发请求的是**外层**，`CFG.batchPages` 才是生效点。必须 `postMessage` 同步过去，否则改了没反应。
57. **设置面板按「使用频率」分组，不按「实现模块」**（v4.3.0）：9 个分组平铺会把面板撑到一屏放不下。按用户心智拆标签页 —— 调得勤的（过滤）、偶尔维护的（作者名单）、一次配好的（加载设置）各占一页，过滤页立刻从 9 行降到 6 行。
58. **「单独查看某一个 UP」要切断三条泄漏路径**（v4.6.0）：①数据推送（主页主 feed 会灌进来）②翻页请求（单UP页发 more 会让主页去抓主 feed）③作者过滤（他正好在黑名单就全空）。**只做「我按 mid 抓了数据」是不够的**，还要保证数据不被别处污染、请求不发错地方、过滤不误伤。
59. **opus_id 不是雪花 ID，别去算它的时间**（v4.8.0 更正，此前这条写反了）：实测 `1276397682639765509 >> 32 = 297184494`，换算出来是 **1979 年** —— 「高 32 位 = Unix 秒」这个假设根本不成立，我上一版照它实现，导致时间全空、排序失效。真实发布时间只能取 `opus/detail` 的 `module_author.pub_ts`。opus_id 唯一可靠的用途是**排序**（单调递增发号），而且必须 `BigInt` 比大小：19 位数字超过 2^53，`Number` 会丢精度、`>>` 位运算直接错。
60. **事件绑到了会被重排的旧节点**（v2.9.8 遗留）：`bindImgClicks` 用 `data-click` 去重，节点复用后依然有效；若将来改成重建节点，记得重新绑。
61. **接口"给了字段"不等于"给了数据"**（v4.8.0）：`opus/feed/space` 的 item 里有 `cover`、有 `pub_time`，看着齐全 —— 实测 `pub_time` 是**空串**、`author` 是 **null**、`cover` 永远只有 1 张。判断字段可用性必须真实抓包看值，不能只看 key 存在。用户报"三张图只显示一张"就是这里。
62. **逐条查详情的接口，请求量必须跟"用户看了多少"挂钩**（v4.8.0）：一进来把 60 条全打满 → 整个会话被 `-352` 风控，**连列表接口都跟着挂**（会话级，不是接口级）。正解：首屏只补 8 条 + `IntersectionObserver` 滚到哪张补哪张 + 连续失败熔断 + 60s 冷却。
63. **懒加载会让数组长度变化，键里带下标就会引发大规模重排**（v4.8.0）：瀑布流节点键原本是 `url|下标`，某条图文从 1 图补成 9 图后，它后面所有图片的下标整体位移 → 键全变 → 老节点被删、在新列重建 → v3.9.0 修好的"整列换位"原地复发。键只用 URL（重复时加 `#n`）。
64. **状态标记要用赋值，不要用累积 OR**（v4.8.0）：`if(d.risk)SU.riskStop=true` 让风控冷却恢复后 tail 永远停在"已暂停"。改成 `SU.riskStop=!!d.risk`。
65. **快照对比要分清"读旧值"和"写新值"的时机**（v4.8.0）：算"刷新后新增几条"时，如果在 `done` 里先写新快照再读来对比，就是自己跟自己比，diff 恒为 0。规则：**loading 时读旧快照，done 时只写不读**。加去重键（"同一轮只读一次"）反而会让下一轮漏读。
66. **混合内容**：`opus/detail` 返回的图片是 `http://i0.hdslb.com/...`，而聚合页是 https 源下的 `blob:` 页 —— Chrome 直接拦掉，症状是"数据拿到了但图不显示"。统一 `httpsUrl()` 升级。
67. **一个页面承担两种语义时，另一套控件要显式关掉**（v4.8.0）：UP图文页的排序切换（出现/时间）在外层恒按 id 倒序的实现下毫无区别，留着会让人以为能切出不同顺序；而且它 `postMessage` 会改掉动态图文主页的排序策略。隐藏控件 + `if(SCOPED)return` 两处都要做。
68. **重试机制必须有「无条件回执」**（v4.8.1）：`if (ok) { 回话 }` 是全失败时静默，内层永远等不到反馈。失败、冷却中、看门狗超时，三种情况都要回话，否则任何依赖回执的调度器都会卡死。
69. **不要在两层各做一套退避**（v4.8.1）：外层已有全局 `riskUntil`（唯一知道真实冷却时间的人），内层又自己搞 per-id 退避（5~60s）。两套计时器互相抵消：兜底定时器把 id 塞回队列，flush 又按未到期全过滤掉，永远发不出去。调度只留一处，另一处只发请求。
70. **永久标记是死锁温床**（v4.8.1）：`unobserve` + `el.__obs=1` + `lazyAsked>=2` 三个"一次失败就再也不试"的标记叠在一起，风控一过也不会自己恢复。改成幂等集合（`lazyVis` 只记"看过"）+ 现算状态（`lazyTargets()`），再加看门狗兜底。
71. **降级要按字段来源分档，不要整段关掉规则**（v4.8.1）：v4.6.1 为了修「0 条」把 SCOPED 下 4 条规则硬编码关掉，结果面板上一半开关按了没反应。正解是看「这个字段列表接口有没有」：有 → 立即生效；只在 detail 里 → `if(p.enriched)` 前置后再生效。既不误杀也不阉割功能。
72. **不要用 read(limit) 拿全文再 write 整体写回**（v4.8.1 实踩两次）：read 默认 2000 行，要改的代码在 2900+ 行，直接截断成 625 行。恢复靠 gitea `raw/commit/<sha>`（远端 md5 与本地一致）。正解：替换文本写成块文件 + Node 脚本按 `indexOf` 区间替换，失败即 ABORT 不落盘。
73. **同类控件的默认态要一致**（v4.9.0）：`.jump` 默认 `opacity:0`、`.kbadge` 默认 `.72` 常驻，用户看成「一个会隐藏、一个只变灰」的 bug。加新角标先 grep 同区域已有元素的默认态照抄。
74. **透明层仍然拦截点击**（v4.9.0）：`.info{opacity:0}` 照样挡住底下的图片点击。凡是「hover 才出现的覆盖层」都要 `pointer-events:none`，再给真正可点的子元素 `pointer-events:auto`。
75. **写了 `cursor:pointer` 就必须有处理器**（v4.9.0，第五次踩）：卡片 `.goauthor` 有 pointer + hover 变色但没绑定，点了没反应。加完样式 grep `cursor:pointer` 逐个核对。
76. **harness 拼 `</script>` 漏左尖括号**（v4.9.0）：写成 `'+SL+'script>'`，浏览器把主脚本一起吞进第一个 `<script>`，症状是「页面渲染正常但数据永远不进来」。先查 `document.scripts.length` 再怀疑业务逻辑。
77. **重复 `var` 声明静默覆盖，不报错**（v5.0.0 发现）：内层有两处 `var MAX_CHAIN`（16 和 12），后者生效，导致实际一直是 12、与 changelog 记的 16 不符，从 v3.7.0 错到现在。整段追加/替换代码前先 grep 变量名是否已存在；这类 bug 语法检查和运行都不报错，只能靠比对「文档说的值 vs 实际生效的值」。
78. **收起头部用 sticky+translateY，不要用 fixed**（v5.0.0）：`fixed` 脱离文档流，收起瞬间整页内容上跳，与一路修「跳动」的方向相反；sticky+translateY 不动文档流，实测图片视口坐标前后完全一致。
79. **「点外面收起」不要用全屏遮罩**（v5.0.0）：`#fabmask{position:fixed;inset:0}` 会吞掉卡片点击、大图、右键菜单。改用 document 捕获阶段监听 + `contains()` 判断。
80. **手动展开必须加锁标记**（v5.0.0）：没有 `HDR.manual`，展开动作本身带来的位置变化会被滚动判定立刻收回去，表现为「点了没反应」。解锁要靠用户再次明显向下滚（阈值翻倍）。
81. **harness 里 `</script>` 缺左尖括号，本会话第三次踩**（v5.0.0）：症状固定是「页面渲染正常、CSS 都在，但数据永远不进来」，`document.scripts.length` 只有 1。**写注入脚本后第一件事就是跑 `console.log(page.match(/<script/g).length)` 对一下开闭标签数量**。
82. **同一功能不要给两条入口**（v5.0.1）：向上滚自动展开 + 点按钮展开并存时，按钮永远轮不到被点，且自动弹出破坏沉浸感。做「自动」前先想它会不会吃掉手动入口的存在意义。
83. **删功能要连常量一起删**（v5.0.1）：去掉向上展开分支后 `HDR_UP`/`upAcc` 成了没人读的死变量，留着会误导后续维护者。
84. **`@name` 不能改**（v5.0.2）：Tampermonkey 用 `@name` + `@namespace` 作脚本唯一标识，改了会被当成新脚本重复安装，用户会觉得"配置丢了"。要改显示名只改 `<title>`/`document.title`。
85. **相邻选择器匹配 DOM 顺序，不匹配视觉位置**（v5.0.3）：`.card + .card{border-top}` 在 columns 多列下只能画「同列内」的分隔，左右并排的卡片不是 DOM 相邻，横向没有界线。多列布局画格子线要用「容器铺底色 + 子项留 gap」。
86. **半透明分隔色要先算实际 RGB 差再定 alpha**（v5.0.3）：`rgba(255,255,255,.05)` 叠 `#0b0c0e` 上只比卡片底亮 1，等于没画。深色主题至少差 20+ 亮度才看得见。
87. **1px 线在 1x 屏会被抗锯齿吃掉亮度**（v5.0.3）：发丝线用 2px 更稳。
88. **注释里不要出现反引号**（v5.0.3）：内层 CSS 写在模板字符串里，注释中的反引号会直接终止模板字符串，报 `Unexpected token`。
89. **计时方式会掩盖真相**（v5.1.0）：`await setTimeout(900)` 测渲染，60/120/400 条全得 905ms —— 测的是等待时长。渲染成本要用**双 rAF**。
90. **读写交替是同步布局头号杀手**（v5.1.0）：`overflowing()` 每卡读→写→读→还原，400 卡触发 800+ 次强制布局，独占重渲染 86%。批量操作要「所有读集中一趟、所有写集中一趟」。
91. **归因实验要设「禁用后反而更慢」的对照组**（v5.1.0）：禁用非热点项后耗时上升（页面噪声），正好证明其成本可忽略，比单点计时可信。
92. **同一参数散落多处 fallback 是「改了没生效」的常见来源**（v5.1.0）：`batchPages` 有 7 处默认值。改默认值必须全 grep 同步。
93. **缓存 key 要带上会让结果失效的维度**（v5.1.0）：溢出判定取决于「卡宽+正文长度」，key 带上这两项，改列数自然不命中；再配整体失效防条目堆积。
94. **git 历史比记忆可靠**（v5.1.0）：归档 changelog 条数连算错两次（38/41），最后用 `git show <sha>:… | grep "@changelog 更早"` 逐 commit 核对才锁定 40。累计计数类断言去查权威源，别靠推算。
95. **主题要收敛成 token 再覆盖，不要逐条写 `[data-theme]` 规则**（v5.2.0）：41 处硬编码颜色逐条覆盖必漏，漏一处就是「白底黑块」。语义命名（`--on-accent`/`--hairline`/`--scrim`）比颜色名好维护。
96. **浅色主题配色必须算对比度**（v5.2.0）：品牌粉 `#fb7299` 在白底只有 2.64。用 HSL 保色相、沿明度二分求「双向 ≥4.5」的解。
97. **透明叠加色换主题要翻方向**（v5.2.0）：深色用白透明提亮，浅色必须改黑透明压暗，否则完全看不见。
98. **主题必须在 `<head>` 定**（v5.2.0）：主脚本在 body 末尾跑，浏览器已画过一帧 → 「先黑一下再变白」。早期脚本的配置键要跟主脚本的 SCOPED 判定一致。
99. **别忘了 `color-scheme`**（v5.2.0）：不设则原生控件和浏览器滚动条在浅色主题下仍是深色。
100. **测试脚本抽内层 JS 要取最后一个 `<script>`**（v5.2.0）：加了 head 早期脚本后，`html.match(/<script>([\s\S]*?)<\/script>/)` 抓到的是早期脚本（546 字节），单测报「miss var RE_HARD」。改用 `lastIndexOf('<script>')`。

**调试铁律**：内层 JS 写在模板字符串里，直接 `node --check` 外层不会检查内层语法。用下面这段提取双层校验（历史每版都靠它）：

```js
const fs=require('fs');
const src=fs.readFileSync('bilibili-opus-aggregator.user.js','utf8');
const html=eval(src.match(/const STANDALONE_HTML = (`[\s\S]*?`);\s*\n\s*let aggWin/)[1]);
const js=html.match(/<script>([\s\S]*?)<\/script>/)[1];
fs.writeFileSync('_i.js', js);
// 然后 node --check 外层 + node --check _i.js
```

注意内层字符串里 `\n` 是正常的 JS 转义，不要误当成坏字符。

---

## 4. 当前功能与实现要点（v2.9.7 现状）

### 4.1 外层（B 站主页部分）

- `FEED_API = https://api.bilibili.com/x/polymer/web-dynamic/v1/feed/all`，`FEATURES='itemOpusStyle,opusBigCover,onlyfansVote,decorationCard'`  
  （`features` 必须是这个全集，否则新版 API 不返回 DYNAMIC_TYPE_DRAW 的文本内容）。
- `fetchBatch(onProgress, reset)` 分页抓 `batchPages=5` 页/批，`delayMs=400` 防风控；去重靠 `feed.seen`。
- `parseOpusItem(item)` 产出字段：`id/name/mid/face/pubText/pubTs/title/text/pics/picCount/like/comment/liked/commentId/commentType/url`。  
  |  |  |  
  | --- | --- |
- 点赞：`POST https://api.bilibili.com/x/dynamic/feed/dyn/thumb?csrf={bili_jct}`，JSON body `{dyn_id_str: 动态id, up:1|2, spmid, from_spmid}`。
- 读评论：`GET https://api.bilibili.com/x/v2/reply/main?type=11&oid={commentId}&mode=3&next=0&ps=20`。
- 发评论：`POST https://api.bilibili.com/x/v2/reply/add`，form `{type:11, oid, message, plat:1, csrf}`。
- csrf 读不到（未登录）时回 `未登录或读不到 csrf`，内层会提示。

### 4.2 内层（独立聚合页）

- `<div class="wrap">` 顶部工具条：列数滑块 + 「选择视图：瀑布流/卡片」+ **「样式 常规/紧凑」分段按钮**（见 4.5）+ 刷新/加载更多/关闭。
- 其下是**折叠式筛选面板**（v3.1.0，见 4.4）：搜索框 + 「筛选 N ▾」+ 内容/推广/屏蔽作者/只看作者/关键词/阈值五组 + 拦截统计。
- **瀑布流视图**：`grid.style.columnCount = cfg.cols`，每张 `.pic` 显示图 + 作者信息，点图进大图。
- **卡片视图**（用户目前主要用这个，v3.0.0 自适应 + 节点复用见 4.3）：
  > 图片容器由「裸 `<img>`」改为「`<span class="cell">` 按比例占位 + 内部绝对定位 img」；卡片按 `data-id` 复用节点，**别再整块 innerHTML 重建**。改动前先读 4.3 与第 3 节踩坑记录。
  - 顶栏 `.hd`：可点头像/名字 → `space.bilibili.com/{mid}`；名字右边「图文」按钮 → `space.bilibili.com/{mid}/upload/opus`。
  - 标题 `<h3><a href=p.url target=_blank>` → 点标题打开原图文（**已删掉"打开原图文"按钮，点标题即可**）。
  - 正文 `.body` + `.more`（展开全文，状态存 `expanded[p.id]`）。**按钮显隐由真实溢出决定**（`syncMore()` 实测），**点击走 `.cardgrid` 上的事件委托**（`bindMore()`）。v3.0.0 曾漏掉绑定导致按钮点了没反应，v3.0.2 修复 —— 重写渲染函数时务必核对交互绑定清单。
  - 图片 `.imgs`（见 4.3）。**排版有两套可切换**：常规（比例自适应）/ 紧凑（v2.9 经典固定尺寸），见 4.5。
  - 底栏 `.ft`：点赞 SVG、评论 SVG …… 时间（靠右）。**顺序固定，时间在最右。**
  - 点赞图标：B 站风格大拇指内联 SVG `ICON_LIKE`/`ICON_LIKED`（未赞灰描边/已赞蓝色 `#00aee8` + `likepop` 弹跳），评论图标 `ICON_CMT`。
- **大图查看器**：`#cover` 遮罩 + `#bigimg` + 左右 `.nav` + `.cap`（说明栏 + 打开原图文/复制）。点图放大/还原、点遮罩关闭、拖动、滚轮缩放。
- **评论抽屉**：`#cmtbox` 右侧滑出，`#cmtlist` 列表，`#cmtinput`+`#cmtsend` 发评论（回车或点发送）。

### 4.3 图片排版（v3.0.2 自适应 + 节点复用，别再改回死九宫格）

历史教训链：v2.9.7「一律 aspect-ratio:1」→ 裁掉主体、卡片被拉爆；v2.9.8「onload 后按真实比例二次重排」→ 加载过程屏幕一闪一闪。**v3.0.0 的原则只有一条：几何只在渲染那一刻算一次，之后永远不动。**

**DOM 结构**

```html
<div class="card" data-id="{动态id}" data-sig="{渲染签名}">
  <div class="imgs g3|g2|g9|g56|single" style="--ar:1.4123">
    <span class="cell"><img src=... loading="lazy" data-post="0" data-pi="0"></span>
  </div>
</div>
```

**渲染流程（这是不闪的核心）**

1. `renderCards()` 先按 `data-id` 把已有卡片节点收集起来，**一个都不销毁**。
2. 每张卡片比 `data-sig`（`postSig()`：id/标题长度/正文长度/图片数/时间/UP名）。
   - 签名没变 → 只原地改点赞数、评论数、`data-pi`、`data-post`，**图片节点原封不动**（不重新解码、不重新进 lazy 队列）。
   - 签名变了 → 只有这一张重新 `innerHTML`。
3. 顺序没变 → **零 DOM 操作**（不是 appendChild 重挂）；顺序变了才逐张 `insertBefore`，多余卡片才 remove。
4. 点赞数/评论数这类高频变化**故意不进签名**，否则点个赞就整卡重建、屏幕闪一下。

**比例怎么来（一次定死）**

`guessAR(u)` 的取值优先级：`ARC` 缓存（`localStorage: bili_opus_ar_v1`，key 是去掉 `@后缀` 的 URL）→ URL 后缀 `@1280w_720h_1c` 解析 → 兜底（单图 1.28 / 多图 1）。

图片 `onload` 时只做一件事：把真实比例写进 `ARC`（误差 <8% 不写），**不碰任何盒模型**。所以新图第一帧可能估得不准，但第二帧不会跳；缓存过的老图第一帧就是准的。

`cardAR(list, single)`：单图用自己的比例；多图用**几何平均**再夹到 `[0.62, 2.0]`，整卡统一 → 每行等高、没有参差和留白。

**盒子规则（v3.0.1：12 栏满行网格 + 列瀑布）**

图片区不再按「几列」来算，而是 12 栏网格按张数分配每格跨几栏，**每一行都排满、不留半格空洞**：

| 张数 | 跨栏 | 效果 |
|---|---|---|
| 2 | 6+6 | 两列等高 |
| 3 | 4+4+4 | 一排三张 |
| 4 | 6+6 / 6+6 | 2×2 |
| 5 | 4+4+4 / 6+6 | 3 + 2 |
| 6 | 4×3 / 4×3 | 3×2 紧凑，不会拉成长条 |
| 7 | 4+4+4 / 3+3+3+3 | 3 + 4 |
| 8 | 3×4 / 3×4 | 4 + 4 |
| 9 | 4×3 / 4×3 / 4×3 | 3×3 |

卡片容器宽 < 340px（容器查询）时统一降到两列：3/5/7 张这种奇数，让**首图跨满整行**（`grid-column:span 12`，同时 `aspect-ratio:calc(var(--ar) * 2)` 等比放大，否则一张正方形铺满卡宽就是一块巨大方块）。9 张不降列，3×3 刚好。

单图：`aspect-ratio:max(var(--ar),.78)` + `max-height:320px` → 最高不超过 1.28 倍卡宽，长竖图/超宽全景都被框住。

**卡片列表是列瀑布（`columns`），不是 CSS Grid** —— 这是本轮修「短卡片下方一大片空白」的关键。Grid 会让同一行卡片被最高那张撑成等高（`align-items:start` 只对齐内容、不改行高），短卡下面必然留白。改成 `columns:var(--cols,4)` + `.card{break-inside:avoid}` 后，每张卡按自身高度紧凑排布。

**关键 CSS**

```css
/* 卡片列表：列瀑布，短卡不再被同行最高卡撑出空白 */
.cardgrid{columns:var(--cols,4);column-gap:12px;display:block}
.card{break-inside:avoid;-webkit-column-break-inside:avoid;margin:0 0 12px;display:block}
.card{container-type:inline-size}
/* 图片区：12 栏满行网格 */
.card .imgs{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:4px;margin-top:10px;align-items:start}
.card .imgs .cell{position:relative;display:block;overflow:hidden;border-radius:5px;background:#0e1013;aspect-ratio:var(--ar,1);grid-column:span 4}
.card .imgs .cell img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;cursor:zoom-in;border-radius:inherit}
.card .imgs .cell:hover img{transform:scale(1.03)}
.card .imgs .cell::after{... inset 1px 描边，白6% ...}
.card .imgs.n2 .cell{grid-column:span 6}
.card .imgs.n4 .cell{grid-column:span 6}
.card .imgs.n5 .cell:nth-child(n+4){grid-column:span 6}
.card .imgs.n7 .cell:nth-child(n+4){grid-column:span 3}
.card .imgs.n8 .cell{grid-column:span 3}
.card .imgs.single{display:block}
.card .imgs.single .cell{width:100%;max-height:320px;aspect-ratio:max(var(--ar,1),.78)}
/* 容器查询必须写在这组规则之后，否则被上面的默认值覆盖 */
@container (max-width:340px){
  .card .imgs .cell{grid-column:span 6}
  .card .imgs.n3 .cell:first-child,
  .card .imgs.n5 .cell:first-child,
  .card .imgs.n7 .cell:first-child{grid-column:span 12;aspect-ratio:calc(var(--ar) * 2)}
  .card .imgs.n9 .cell{grid-column:span 4}
}
```

渲染处：`gcls = 1张 ? 'single' : ('n' + imgs.length)`，图片数量直接决定类名，CSS 全权负责布局，**JS 不再算任何像素**。

变量注意：不要再用 `--cols` 给图片区取列数（父级 `.cardgrid` 的同名变量会继承下来串味，踩过 9 图变 4 列）。现在图片区全是显式 `span`，没有变量。

### 4.9 加载参数总表（改批次看这里）

**一条最重要的事实**：请求里**没有 `page_size` 参数**，B 站这个 feed 接口每页固定约 **20 条**，我们无法声明每页多少条。所以「一批」的条数 = `20 × batchPages`，而每页条数不可控。

| 位置 | 变量 | 默认值 | 作用 | 改了会影响什么 |
|---|---|---|---|---|
| 外层 `CFG`（约 36 行） | `batchPages` | **2** | 一批抓几页（约 40 条） | 唯一该动的批次参数 |
| 外层 `CFG` | `delayMs` | 300 | 页间休眠 | 调小易触发风控 |
| 内层 | `WATER_HIGH` | 3.0 | **目标水位**：缓冲补到 3 屏停手 | 越大越激进 |
| 内层 | `WATER_LOW` | 2.2 | 低水位：低于它才补（回滞 0.8 屏防抖） | 太接近 HIGH 会频繁触发 |
| 内层 | `MAX_BUFFER` | 6.0 | **硬上限**：超 6 屏绝不主动抓 | 省流量 |
| 内层 | `MAX_CHAIN` | 16 | 单轮链式补取最大批数 | 防死循环兜底 |

**改批次只需要动 `batchPages` 一处**。水位那边会自动适应 —— 这是 v3.7.0 的核心改进。

---

### 4.17 单UP聚合页：五个必须同时修的点（v4.6.0）

**目标**：卡片上「图文」按钮 → 新开一个聚合页，**只显示该 UP 主**的图文（对应 B站 `space.bilibili.com/{mid}/upload/opus`）。

实现已经存在（v4.5.4~4.5.7），但**五点没做全**，用户反馈「没有完全实现目标」。逐个说：

| # | 问题 | 后果 | 修法 |
|---|---|---|---|
| 1 | 内层不校验数据来源 | 主页主 feed 的任何推送都会灌进单UP页 → **串味**（页里冒出别人的内容） | 推送带 `scope: mid`，内层 `if(SCOPED && d.scope!==SCOPED) return` |
| 2 | 单UP页仍会发 `biliAggMore` | 主页去抓**主 feed**，又把全站内容拉进来 | `requestMore()` 开头判 `SCOPED` 直接 return；滚动监听也跳过 |
| 3 | 等全部抓完才推一次 | UP 图文多时要空白十几秒，用户以为没反应 | 每页抓完就 `push(false)`，最后一页才 `push(true,true)` |
| 4 | 把整个 `opus_id` 当 `pubTs` | opus_id 有 19 位，超 Number 安全精度 → 排序错乱；时间显示空白 | 雪花 ID 取**高 32 位**= Unix 秒，用 BigInt 防精度丢失 |
| 5 | 仍套用作者黑名单/只看作者 | 若该 UP 正好在黑名单里 → **整页空白** | `judge()` 里 `if(!SCOPED){...作者过滤...}` |

**最隐蔽的是第 5 点**：用户根本想不到「我看不了这个UP，是因为我把他拉黑了」。而单UP页的场景下，作者过滤本就毫无意义 —— 整页都是他。

**opus_id 怎么换算时间**

```js
function opusIdToTs(id){
  const n = BigInt(String(id).replace(/\D/g,''));
  const sec = Number(n >> 32n);          // 高 32 位 = Unix 秒
  if (sec > 1420070400 && sec < 4102444800) return sec;   // 2015~2100 合理性校验
  return 0;
}
```

必须用 `BigInt` —— `Number` 在 2^53 之后丢精度，`>>` 位运算更是直接错。

**作用域传递**：走 URL hash（`#only=<mid>&name=<名字>`），不走 localStorage —— 因为 blob 页与主页共享 localStorage，写进去会污染原聚合页的配置和数据。内层初始化时读一次 hash。

**验证结果**（CDP 注入 hash 后测试）：

| 检查项 | 结果 |
|---|---|
| `#scope` 标签 | 「只看 ZGL蛇语者」 |
| `#more` 禁用 | true |
| 推送 scope=999999 的数据 | **卡片数 0**（正确忽略） |
| 推送 scope=104 的数据（该UP在黑名单里） | **卡片数 1**（正确显示） |

---

### 4.16 面板整合为三标签页（v4.3.0）

**问题**：v4.2.0 之后面板有 9 个分组平铺（内容/推广/图片分类/屏蔽作者/只看作者/免过滤/关键词/加载/阈值），截图里已经挤到一屏放不下。

**方案**：按「用户心智」而不是「实现模块」分组，拆成三个标签页：

| 标签 | 内容 | 徽标 |
|---|---|---|
| **过滤** | 内容 / 推广 / 图片分类 / 阈值 / 关键词 | 生效规则数 |
| **作者** | 屏蔽 / 只看 / 免过滤 | 三个名单总条数 |
| **设置** | 加载策略（一次拉几页 / 水位 / 自动刷新） | 无 |

**为什么这么分**：

- 过滤页是**天天要调**的（关键词、开关）
- 作者页是**偶尔维护**的（名单会越积越多，但不需要常看）
- 设置页是**一次配好基本不动**的

分开后过滤页只剩 5 组、6 行高，一屏能看完。

**实现要点**

```html
<div class="ptabs">
  <button class="ptab on" data-tab="filter">过滤<b id="tabF">0</b></button>
  <button class="ptab" data-tab="author">作者<b id="tabA">0</b></button>
  <button class="ptab" data-tab="io">设置</button>
</div>
<div class="ptabpane" data-pane="filter"> ... </div>
<div class="ptabpane" data-pane="author" hidden> ... </div>
<div class="ptabpane" data-pane="io" hidden> ... </div>
```

1. **当前页存 `cfg.panelTab`**，刷新后保持 —— 用户下次打开还在原页。
2. **徽标为空时隐藏**：用 `[data-z="1"]{display:none}`，避免显示「0」占位。
3. **`syncPanel()` 也要同步标签页状态**：面板可能因其他原因重渲染，不重放会退回第一页。
4. 用 `hidden` 属性而不是 `display:none` 内联样式 —— 语义更明确，也便于测试断言。

**顺带的文案精简**：

| 原文案 | 精简后 |
|---|---|
| 隐藏无内容<em>拖更/结束/分享图片</em> | 隐藏无内容<em>拖更/结束</em> |
| 充电/付费专属 | 充电/付费 |
| 隐藏纯色<em>色卡/纯色封面</em> | 纯色 |
| 软推打标<em>求三连/自推,只标记不删</em> | 软推打标<em>只标不删</em> |
| 启用关键词过滤<em>关掉则忽略下面词表</em> | 启用<em>关掉则忽略词表</em> |

标题里保留核心词，把解释性文字砍到 4 字以内——em 标签本来就小，写长了反而看不清。

---

### 4.15 加载策略可配置 + 「不自动刷新」的根因（v4.2.0）

**用户反馈**：「现在不会自动刷新了，一直没有新的内容添加进来」。

**根因**：外层 `fetchBatch()` 里，`feed.hasMore` 一旦被设为 `false` 就**永久锁死**：

```js
// 旧代码：一旦到底，永远直接 return
if (!feed.hasMore) { onProgress('已经没有更多动态了', ..., true); return; }
```

而 B站 feed 的 `offset` 是游标，翻到底后服务端还会持续产生新动态 —— 但我们再也不问了。表现就是「不会刷新」。

**修法：允许重新探测**

```js
if (!feed.hasMore) {
  var since = Date.now() - (feed.lastEndAt||0);
  // 「加载更多」且距上次到底不足 1 分钟 → 直接返回（省流量）
  if (!reset && since < CFG.retryGapMs) { ...return; }
  // 否则重置游标，从最新重新探测
  feed.hasMore = true; feed.offset = '';
}
```

关键配套两件事，否则**修了也白修**：

1. **刷新时必须强制按时间排序**。append 模式下新拉到的内容会被追加到**末尾**，用户根本翻不到，体感还是「没刷新」。所以 `sortPosts(i===0 && reset)` 在 reset 时强制排。
2. **刷新后回到顶部**。`isRefreshRound` 标记 + `window.scrollTo(0,0)`，否则用户停在原位看不到顶部新内容。

**可配置项**（面板「加载」组）

| 项 | cfg 键 | 默认 | 范围 | 说明 |
|---|---|---|---|---|
| 一次拉几页 | `batchPages` | 2 | 1~10 | 接口每页约 20 条，所以 2 页 ≈ 40 条 |
| 补到几屏停 | `waterHigh` | 3.0 | 1~12 | 目标水位 |
| 低于几屏补 | `waterLow` | 2.2 | 0.5~12 | 回滞起点 |
| 自动刷新 | `autoRefreshMin` | 0 | 0~180 | 分钟，0=关闭 |

**`batchPages` 改了要通知外层**：实际发请求的是外层，内层通过 `postMessage({type:'biliAggLoadCfg'})` 同步，`CFG.batchPages` 才是真生效的地方。

**自动刷新定时器**：

```js
setInterval(function(){
  if(busy||!window.opener)return;
  if(document.hidden)return;        // 后台跳过，省流量
  doRefresh();
}, Math.max(60000, m*60000));
```

**统一刷新入口** `doRefresh()`：刷新按钮和定时器都走它，内部置 `isRefreshRound=true`，用于刷新后回顶部。

---

### 4.14 大图查看器与分类标签（v4.1.0）

**修复一：瀑布流点图无反应**

v3.9.0 重写瀑布流渲染时，把 click 事件委托**整个删掉了**（重写时覆盖了那段代码）。补回后要点：

```js
if(!grid.getAttribute('data-picbound')){
  grid.addEventListener('click',function(e){
    var jp=upTo(e.target,'jump');      // 先判 jump（跳原图文）
    if(jp){ e.stopPropagation(); ...goPost(); return; }
    var pic=upTo(e.target,'pic');       // 再判 pic（开大图）
    if(pic){ e.stopPropagation(); openBig(i); }
  });
}
```

两个细节：**委托只挂一次**（用 `data-picbound` 标记），**必须 `stopPropagation`**（否则冒泡到 document 上的右键菜单关闭逻辑）。

**修复二：切下一张时闪回原图**

根因：旧代码每次 `openBig` 都往**同一个** `<img id=bigimg>` 上挂 `onload`。切换张数时：

1. 新 src 命中浏览器缓存 → load 可能**同步**触发
2. 上一张的 load 回调可能还在队列里
3. 两次 `baseFit()` 用不同的 `naturalWidth` 互相覆盖 → 视觉上闪回

修法：**每次 openBig 先摘掉旧回调，并用单调递增的 token 丢弃过期回调**：

```js
var bigToken=0;                        // 声明必须在函数之前
function openBig(i){
  bi.onload=null; bi.onerror=null;     // 摘旧回调
  var token=++bigToken;
  var apply=function(){
    if(token!==bigToken)return;        // 过期回调直接丢弃
    if(!bi.naturalWidth)return;
    baseFit(); placeImage();
  };
  bi.onload=apply; bi.src=o.u;
  if(bi.complete&&bi.naturalWidth)apply();
}
```

**注意** `bigToken` 必须声明在 `openBig` **之前**。写在后面虽会提升，但初值是 `undefined`，`++undefined` 得到 `NaN`，token 比较永远失效。

**分类标签**

瀑布流图片右下角、**jump 图标左侧**，20px 圆形，与 jump 同一套风格：

| 类别 | 形状 |
|---|---|
| 纯色 | 实心方块 |
| 文字截图 | 横线四条 |
| 疑似人像 | 圆头 + 肩线 |
| 插画 | 五角星 |
| 其他 | 圆圈 + i |

**为什么用图标不用文字**：不遮挡画面、多语言无关、20px 就能辨认。完整类名放 `title` 属性，悬停显示。

**关键：分类完成时只补画标签，不 render**：

```js
if((cfg.hideKinds||[]).length){ render(); }   // 开了隐藏才需要重排
else { repaintBadges(); }                      // 否则只补标签，绝不动布局
```

调 `render()` 会让瀑布流重新走一遍列分配，有重排风险。

---

### 4.13 图片内容分类（v4.0.0，方案 A：纯像素规则）

**调研与实测数据见** `调研-图片内容分类方案.md`（含与 face-api 的 500 倍性能对比）。

**五个类别**

| 类别 | 代号 | 判据（决策树顺序） | 置信度 |
|---|---|---|---|
| 纯色/极简 | `solid` | 量化色数<12 且 主导色>0.55 且 亮度std<0.08 | 0.9 |
| 文字截图 | `text` | 行投影翻转≥6 且（边缘适中/低饱和/高二值度 任取2） | 0.6~0.9 |
| 人像 | `person` | 肤色占比 0.10~0.55 且 有边缘且有亮度变化 | 0.55 |
| 二次元插画 | `illust` | 色数<300 / 边缘>0.30 / 饱和>0.35 / std>0.12，四项取三 | 0.6 |
| **其他** | `other` | 以上都不匹配（**识别不出的都归这里**） | 0.3 |

**七个特征**（48×48 缩略图，全部一次遍历算出）

| 特征 | 含义 | 关键作用 |
|---|---|---|
| `unique` | 5bit/通道量化后的色数 | 区分平涂 vs 照片 |
| `domRatio` | 最高频颜色占比 | 纯色判定 |
| `stdL` | 亮度标准差 | 纯色 / 插画 |
| `meanS` | 平均饱和度 | 文字截图（低）/ 插画（高） |
| `edge` | Sobel 边缘密度 | 文字 / 插画 |
| `flips` | 行投影方向翻转次数 | **文字的最强信号**（行间空白带造成规律峰谷） |
| `biRatio` | 二值化 8×8 块占比 | 文字（黑白分明） |
| `skinRatio` | YCbCr 肤色像素占比 | 人像 |

**四条实现铁律**

1. **必须用缩略图 URL**：`@128w_128h_1c`。实测解码成本：2000×3000 要 3.8ms，128×128 只要 0.2ms，**差 19 倍**。注意只对 `hdslb.com` 加后缀，其他域会 404。
2. **必须 `crossOrigin='anonymous'`**：B站图床返回 `Access-Control-Allow-Origin: *`，加了才能 `getImageData`，否则 canvas 被污染抛 SecurityError。
3. **异步分批**：`requestIdleCallback` 每批 4 张（约 4ms），跑完让出主线程。**绝不能在一次 render 里同步扫完**。
4. **分类绝不改 DOM 尺寸**：结果只写 localStorage。改了尺寸会触发瀑布流重排（v3.9.0 刚修好的问题）。

**缓存结构**

```js
localStorage['bili_opus_img_class_v2'] = {
  '<URL去@后缀>': { kind:'text', conf:0.9, v:2, f:{u:25,d:0.15,s:0,e:0.371,fl:25,b:0,sk:0} }
}
```

key 用 `arKey()`（`split('@')[0]`），和宽高比缓存一致。`v` 是算法版本号，改算法时递增即自动重算。

**过滤语义**：一条图文里**所有已分类的图都被隐藏**，才丢弃这条。理由：

- 未分类的图**保守视为保留**（宁可先显示，不能凭空吞掉）
- 多图动态里只要有一张值得看，整条就该留

**实测结果**（5 张合成测试图）：

| 图 | 分类 | 关键特征 |
|---|---|---|
| 纯色 | `solid`(0.9) | u=1, d=1.0 |
| 纯色+渐变 | `other`(0.3) | d=0.35（渐变不算纯色，合理） |
| 文字截图 | `text`(0.9) | **fl=25**（行投影最典型）, e=0.371 |
| 人像色块 | `person`(0.55) | sk=0.22, d=0.75 |
| 普通图 | `other`(0.3) | — |

勾选「隐藏纯色 + 隐藏文字截图」后：**5 张 → 3 张**，过滤统计显示「图片分类 2」。

**待标定**：阈值是初值，需按真实 feed 跑一批看分布再调。调整入口集中在 `classify()` 一个函数里。

---

### 4.12 瀑布流为什么必须手写 masonry（v3.9.0）

**用户原话**：「瀑布流以一个包的方式排序，第一张加载出来了、后面几张没出来，后面的追加上来，突然那几张又加载好，就蹲在另一张屁股后面，之前的图片又被打乱」。

**根因有两层，第二层是我自己埋的**

| # | 问题 | 说明 |
|---|---|---|
| 1 | CSS `columns` 是**平衡列**布局 | 浏览器尽量让每列等高。**任何一张图高度变化，就重新分配所有图片的列** —— 这不是 bug，是 columns 的设计目标 |
| 2 | v3.5.0 我加的「图片加载完把真实比例写回 `--ar`」 | 高度一变 → columns 重新平衡 → 整列换位。**我自己制造的抖动源** |

**解决方案：手写分列 masonry**

```html
<div id=grid class=mgrid>
  <div class=mcol>  <!-- 固定 N 列 -->
    <div class=pic data-k=... data-col=0>
      <div class=ph style="height:240px">  <!-- 高度一次性钉死 -->
        <img ...>
      </div>
    </div>
  </div>
  ...
</div>
```

**三条铁律**

1. **列归属只在首次插入时决定**：选当前最矮的列（`Q.heights` 累计），之后写进 `data-col` 永不改。
2. **高度一次性钉死**：`h = colW / 预估比例`，写成 inline `px`。图片加载完**只更新 ARC 缓存，绝不改 `--ar` 或 height**。比例估错就让 `object-fit:cover` 裁掉，视觉可接受，换来绝对稳定。
3. **已存在的节点一律不碰**：不摘、不移动、不重排。只有新 `key` 才 append。删除靠末尾统一 `remove()`。

**第 3 条踩过的坑**：第一版写成了「先把所有节点摘到 map，再按顺序插回」，结果 `appendChild` 对已有子节点是**移动到末尾**，反而把顺序打乱了。正确做法是**纯增量**。

**实测验证**（注入 4 条 `pubTs=1000` 的新数据）：

| 指标 | 结果 |
|---|---|
| 旧图数量 → 新总数 | 14 → 18 |
| **旧图位置移动数** | **0** |

**切换视图必须清理目录结构（v4.0.1 的坑）**：`#grid` 在两种视图下承担不同角色 ——`.mgrid{display:flex}` 用于瀑布流，`display:block` 用于卡片。切到卡片时**必须清三样**：`mgrid` 类、`innerHTML`（残留的 .mcol）、`__q` 布局状态。漏任何一个都会让 `.cardgrid` 被当成 flex item 压成一条竖线。

**与卡片视图的一致性**：`orderMode` 的 append/time 对瀑布流同样生效 —— 外层数据顺序决定 `IMG` 顺序，内层只在**新 key** 到来时分配列，所以 append 模式下天然满足「谁先出现谁在前」。

---

### 4.11 排序模式：出现顺序 vs 时间排序（v3.8.0）

**背景**：即便修了排序时机、节点复用、比例占位，只要「按时间倒序」这个策略还在，新抓到的**旧动态**就会插到已显示卡片的中间 —— 位置必然跳。这不是 bug，是策略的固有代价。

**解法**：把策略做成可选，默认「出现顺序」。

| 模式 | 属性值 | 行为 | 代价 |
|---|---|---|---|
| **出现顺序**（默认） | `append` | 首批按时间排一次（首屏最新在前）；之后每批**直接追加到末尾，永不重排** | 时间不再严格倒序，可能新旧交错 |
| 时间排序 | `time` | 每次都按 `pubTs` 倒序 | 新抓到的旧动态会插到中间，位置跳 |

**实现要点**

排序在**外层** `fetchBatch()` 里（数据在那边聚合），内层只负责渲染：

```js
let ORDER_MODE = 'append';
function sortPosts(force) {
  // 追加模式下不重排；首批（force=true）例外，保证首屏最新在前
  if (ORDER_MODE === 'append' && !force) return;
  feed.posts.sort((a,b) => (b.pubTs||0) - (a.pubTs||0) || idCompare(a,b));
}

// 逐页：首批强制排，其余按模式
sortPosts(i === 0 && reset);
```

内层通过 `postMessage` 同步（`biliAggOrderMode`），打开聚合页前从 localStorage 预读一次，避免首屏用错策略。

**关键约束：内层不能有二次排序**。`visiblePosts()` 只做过滤，保持数组原序；卡片渲染的节点复用以 `data-id` 为键，顺序比对用 `wantIds` vs `curIds`，只在**顺序真变了**时才 `insertBefore`。

**实测验证**（注入 3 条`pubTs=1000` 的极早数据，append 模式）：

| 指标 | 结果 |
|---|---|
| `prefixSame`（原 9 张卡顺序是否不变） | **true** |
| `kept`（原节点是否保留） | **9 / 9** |
| `newAtEnd`（新数据是否在末尾） | **true** |

对比 time 模式：同样的数据会插到第 1 位，后面 9 张全部下移 —— 这就是用户看到的「跳来跳去」。

**取舍建议**：

- 只想安稳地往下刷 → **出现顺序**（默认）
- 想严格按时间线回顾、能接受位置变化 → **时间排序**

---

### 4.10 水位模型（v3.7.0）为什么比固定阈值好

**旧模型（v3.6.0）的问题**

用 `PRELOAD_SCREENS=1.6` 当**触发阈值**：剩不到 1.6 屏就抓一次。但 1.6 和「一批能出几屏」之间**没有数值关系**。

真实场景推演：

- 2 页 ≈ 40 条原始动态
- 开着硬广+充电+纯预告过滤 → 约剩 15~25 条
- 4 列卡片视图 → 一屏约 4~8 张卡
- 所以一批约 **3~5 屏**

正常情况下够。但**过滤很严时**（再开隐藏无内容+纯链接+一堆关键词），40 条可能只剩 5 条 = **不到一屏**。这时抓一次仍见底，加载指示器连续转，体验更差。

**新模型：目标水位 + 刹车**

```js
var WATER_HIGH = 3.0;    // 目标水位：补到 3 屏就停手
var WATER_LOW  = 2.2;    // 低水位：低于它才重新开始补（0.8 屏回滞，防抖）
var MAX_BUFFER = 6.0;    // 硬上限：缓冲已超 6 屏就不再主动抓（省流量）
var MAX_CHAIN  = 16;     // 单轮链式补取上限（防死循环兜底）

function shouldFill(){
  var r=remainScreens();
  return r<WATER_LOW && r<MAX_BUFFER;
}
```

链式补取在 `apply()` 的 `done` 分支：

```js
if(!noMore){
  autoFilled++;
  var water=remainScreens();
  if(autoFilled<MAX_CHAIN && water<WATER_HIGH && water<MAX_BUFFER){
    var delay = water<0.5 ? 0 : 120;   // 不到半屏时零延迟续抓
    setTimeout(function(){ if(!busy && !noMore) requestMore(); }, delay);
  }else{ autoFilled=0; }
}
```

**判据的差别**：旧模型问「刚才这批够不够」，新模型问「现在缓冲还差多少」。后者不关心数据从哪来、过滤多严，所以**改过滤规则、改列数、改卡片样式，都不需要重新调参**。

**回滞（hysteresis）的作用**：`WATER_LOW(2.2)` 与 `WATER_HIGH(3.0)` 之间的 0.8 屏是死区。没有它的话，缓冲在 3.0 附近抖动会导致反复请求（抓一批超了→停→渲染完又降回去→再抓）。

**实测**（注入假 opener 记录 postMessage 时机）：

| 场景 | 结果 |
|---|---|
| 初始缓冲 1.66 屏（< 2.2） | 立即触发 1 次 |
| 注入一批仍不够一屏 | **自动再触发 1 次**（链式生效，无需用户滚动） |
| 滚到 0.4 屏时 | 因 busy 中不重复触发，符合预期 |

---

### 4.8 预加载提前量（v3.6.0，参数已被 4.9/4.10 取代）

用户反馈「内容看完了才开始更新，预加载没有提前量」。查下来是**触发阈值太晚 + 回包太慢 + 只补一次**三个问题。

**改动前后对照**

| | 旧 (v3.5.0-) | 新 (v3.6.0) |
|---|---|---|
| 触发条件 | 距底部 800px（约 0.8 屏） | **剩余不足 1.6 屏** |
| 批大小 | 5 页 × 400ms ≈ 2 秒/批 | **2 页 × 300ms ≈ 0.6 秒/批** |
| 补足方式 | 每批结束只补一次首屏 | **链式预取**，不够就接着抓（上限 12 批） |
| 刹车 | 无 | 缓冲 > 4 屏即停（省流量） |
| 触发源 | 只有 scroll | scroll + resize + 数据到达 |

**关键实现**（内层）：

```js
var PRELOAD_SCREENS=1.6;   // 还剩不到这么多屏就开始抓
var MAX_BUFFER_SCREENS=4;  // 缓冲超过这么多屏就不再主动预取
function remainScreens(){
  var d=document.documentElement;
  return (d.scrollHeight-(d.scrollTop+d.clientHeight))/Math.max(1,d.clientHeight);
}
window.addEventListener('scroll',function(){
  if(busy||noMore||!window.opener)return;
  if(Date.now()-scrollTick<300)return; scrollTick=Date.now();
  if(remainScreens()<PRELOAD_SCREENS)requestMore();
},{passive:true});
```

**链式预取**（写在 `apply()` 的 `done` 分支里）—— 这是最容易被忽略的一环：

```js
if(!noMore){
  autoFilled++;
  if(autoFilled<MAX_CHAIN&&(needFill()||remainScreens()<PRELOAD_SCREENS)){
    setTimeout(function(){if(!busy&&!noMore)requestMore();},120);
  }
}
```

旧逻辑每批回来只补一次「首屏不满」的情况，用户滑到底后**必须再滚一次**才会发下一次请求 —— 那一下滚动之前就是空窗。现在数据一到就自己判断、自己续，用户感觉不到断档。

**为什么用「屏数」而不是「像素」**：屏幕高度差异大（笔记本 700px vs 大屏 1300px），写死 800px 在小屏是 1.1 屏、大屏只有 0.6 屏，提前量不一致。按屏数算才是稳定的体感。

**验证方法**：注入假 `window.opener` 记录 `postMessage` 时机，逐步滚动并手动派发 `scroll` 事件（headless 下 `window.scrollTo` 不触发 scroll），打印每次请求时的剩余屏数。实测在 **1.5 屏**时触发。

---

### 4.7 加载时位置跳动的三个根因（v3.5.0 全修）

用户反馈「加载时位置变来变去，是在排序吗」。查下来是**三个独立原因叠加**，卡片和瀑布流都有：

**① 外层：逐页推送未排序数据**

`fetchBatch()` 每抓完一页就 `onProgress(...feed.posts.slice()...)` 推给内层，但排序写在循环**之后**。于是内层先按「B站返回顺序」铺一遍（页内有序、跨页不保证，还混着置顶位），抓完才整体洗牌 → 肉眼看到的现象就是「先摆好再重排」。

修法：`sortPosts()` 提取成函数，**每页写完就排**，并在同秒发布时用 `id` 做兜底比较，保证同一批数据每次排出来的顺序一致（否则二次渲染时同位卡片会互换）。

**② 瀑布流：全量 `innerHTML` 重建**

卡片那边 v3.0.0 就做了节点复用，但瀑布流一直是 `grid.innerHTML=IMG.map(...)`。每次数据更新 = 所有 `<img>` 变新节点 → 重新解码、重新进 lazy 队列 → 位置抖 + 闪。

修法：按**图片 URL** 复用 `.pic` 节点（`data-k`），用 `insertBefore` 逐个就位，事件改委托（`data-picbound` 标记，只挂一次）。实测增量更新后 14 个节点全部保留、高度不变。

**③ 瀑布流图片：高度从 0 长出来**

`.pic img{height:auto}` 意味着图片没加载完时高度是 **0**，加载完瞬间撑开，把下面所有图片顶下去。这是「图片自己变位置」最常见的原因。

修法：外层套 `.ph{aspect-ratio:var(--ar,1)}` 预占位，img 绝对定位填满。占位比例用 **`rawAR()`（不夹紧的真实比例）**，不用卡片的 `clampAr()` —— 占位必须尽量贴近真实，夹紧后加载完还要再撑一次。

**④ 附加：视口锚点**

即使前面都修好，新数据插到顶部时，用户正在看的内容仍会被推下去。所以 `apply()` 里加了 `captureAnchor()` / `restoreAnchor()`：记下「第一个露出视口的卡片 id + 它的 top 偏移」，渲染后按差值 `window.scrollBy` 补回来。

**注意**：`fromCache` 为真时（首次读缓存）不做锚点还原，否则会莫名滚动。

**排查这类问题的顺序**：先看是不是「数据顺序变了」（排序时机）→ 再看是不是「节点被重建了」（`innerHTML`）→ 最后看「元素高度是不是加载后才有」（比例占位）。三者表象都是「位置跳」，但改法完全不同。

---

### 4.6 借鉴 bilibili-cleaner 的四处改进（v3.3.0）

参考对象：**bilibili 页面净化大师 v4.1.9**（festoney8，MIT，13500 行）。它的过滤抽象比我们成熟，借鉴了这四点。

**① 关键词合并成单条正则**（原版在 `KeywordFilter.buildRegExp()`）

把所有屏蔽词拼成 `a|b|c` 一条正则，只编译一次。收益：每条图文从 N 次 `indexOf` 降到 1 次 `test`。

两个细节值得记住：

- **普通词必须字面转义**：用户写 `1[0-9]{2}` 是想找这串字符，不是当正则用。转义表见 `escRe()`。
- **flag 用 `ius`**：忽略大小写 + Unicode + 点匹配换行，比只加 `i` 符合「屏蔽词」的直觉。
- 带反向引用的正则不能合并（`|` 会改变分组编号），单独编译。

**② 白名单是「免过滤」而非「只看这些」**

这是原版最重要的设计区分，我们之前只有「只看作者」（白名单式过滤），缺了「钉死这个 UP」。现在 `cfg.authorWhite` 在 `judge()` 最前面直接 `return null`，**绕过后面所有规则，包括作者黑名单**。

加白名单时自动从黑名单移除，两个列表互斥 —— 避免出现「既黑又白」的玄学状态。

**③ 右键快捷操作**（原版用 `contextMenuHandler`）

原版靠油猴的 `GM_registerMenuCommand` 加右键菜单。我们在 blob 页里没法用原生菜单，改成**自绘 div 菜单**：`openCtx()` / `closeCtx()`，贴边自动翻转，点外部/Esc/滚动都关闭。

菜单项：屏蔽此 UP / 免过滤 / 只看 / 复制链接 / 打开原图文。

**④ 全量 + 增量两种检查模式**（原版 `checkFull()` / `checkIncr()`）

原版用 DOM 属性 `filterSign` 标记已检查过的节点，增量模式只处理新节点。**我们没有照搬**，因为我们走的是「数据层判定 → 虚拟列表」而非「DOM 扫描」，每次 render 重算一遍全量反而更简单可靠（数据量级是几百条，不是几千 DOM 节点）。

**没有借鉴的部分（以及原因）**

| 原版特性 | 不采用的原因 |
|---|---|
| Vue 3 + Pinia 状态管理 | 我们单文件油猴脚本，引 Vue 要 100KB+ 且要改构建链，收益不值 |
| `filterSign` DOM 标记 | 上面说的，我们是数据层过滤，不需要 |
| 300+ 功能细项 | 我们是「图文聚合器」单一场景，不是全站净化器 |
| Fetch 钩子改接口响应 | 我们直接消费 feed API 数据，不需要拦截 |

**如果以后要加新规则，先看原版有没有对应实现**：它把过滤抽象成了 `BooleanFilter` / `KeywordFilter` / `NumberMinFilter` / `StringFilter` 四个基类，规则 = 基类 + selector 函数。这个模式可以直接套。

---

### 4.5 卡片样式切换（v3.4.0 重定义：差异在「列表布局」，不只是图片尺寸）

**位置：顶栏「选择视图」右侧的分段按钮** `样式 [常规|紧凑]`。默认**常规**。存 localStorage `cfg.cardStyle`，刷新保持。

| 样式 | 属性值 | **列表层** | **图片层** |
|---|---|---|---|
| **常规**（默认） | `classic` | **CSS Grid 网格**：卡片是独立格子，12px 间距 + 独立边框圆角 | v2.9 固定尺寸：单图 150px、多图 84px 缩略、整体限高 180px、窄卡不降列 |
| **紧凑** | `compact` | **columns 瀑布紧挨**：无间距、无边框、直角，只留极细横线分隔 | 按原图比例自适应，gap 2px 近乎无缝 |

> **必须同时改两层**：v3.2.x 只在图片层做了区分（固定尺寸 vs 比例自适应），列表层始终是 `columns`，所以两种样式**看起来都紧挨**，用户当场指出「常规应该是带间距的卡片网格」。v3.4.0 把 `.cardgrid` 基础态改成 Grid，紧凑模式再用 CSS 覆盖回 columns。

**实测对照（4 列、同一批数据）**：

| | 常规 classic | 紧凑 compact |
|---|---|---|
| 卡片间距 | 12px，各自独立边框 | 0，仅 1px 细分隔线 |
| 单图高度 | **恒 150px** | 239 ~ 320px（随图变） |
| 多图缩略 | **84px**，封顶 180px | 按比例，可到 211px |
| 单图卡片总高 | **恒 302px** | 302 ~ 472px（不齐） |

**实现方式（关键，别改错）**：切换**不改 DOM**，只改 `<html data-card-style='classic|compact'>`，全部由 CSS 覆盖实现。

```css
/* 基础态 = 常规：Grid 网格 */
.cardgrid{display:grid;grid-template-columns:repeat(var(--cols,4),minmax(0,1fr));gap:12px;align-items:start}
.card{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:14px}

/* 紧凑：覆盖回瀑布紧挨 */
html[data-card-style="compact"] .cardgrid{display:block;columns:var(--cols,4);column-gap:0}
html[data-card-style="compact"] .card{
  break-inside:avoid;margin:0;border:none;border-radius:0;background:transparent;padding:5px 5px 9px}
html[data-card-style="compact"] .card + .card{border-top:1px solid rgba(255,255,255,.05)}
```

**三个必须知道的点**：

1. **`applyCardStyle()` 必须在首帧调用**（`bindPanel()` 之前），否则先按另一种渲染一帧再跳。
2. **切换时不要调 `render()`**。两套共用同一份 DOM，换样式零延迟、不重建节点、不重新解码图片。
3. **`aspect-ratio` 与容器查询都要 `!important` 反制**：常规给 `.cell` 定了 `aspect-ratio:var(--ar)`，固定高度必须压过它；容器查询的降列规则也带 `!important`，常规模式要同优先级打回（否则窄卡降成 2 列，失去「固定 3 列小图」）。

**配置迁移**：`styleVer` 记录命名版本。v3.2.0 用 `normal/compact`（含义与现在相反），迁移逻辑只在 `styleVer<2` 时映射一次再写死 —— **不能只看值判断新旧，两版都有 compact 但含义相反**。
html[data-card-style="classic"] .card .imgs.single .cell{width:100%;height:150px;max-height:150px}
html[data-card-style="classic"] .card .imgs:not(.single){min-height:84px;max-height:180px;overflow:hidden}
```

三个必须知道的点：

1. **`applyCardStyle()` 必须在首帧调用**（`bindPanel()` 之前），否则会先按另一套渲染一帧再跳，视觉上闪一下。
2. **切换时不要调 `render()`**。两套样式共用同一份 DOM（`.cell` 始终存在，只是不再按 `--ar` 撑高），所以换样式零延迟、不重建节点、不重新解码图片。调 `render()` 反而会因为签名变化触发重建。
3. **`aspect-ratio` 必须用 `!important` 覆盖**。`classic` 模式要把比例换成固定高度就必须压过 `aspect-ratio:var(--ar)`。同理容器查询里的降列规则带 `!important`，`classic` 模式要用同优先级反制（否则窄卡会降成 2 列，失去「固定 3 列小图」的特点）。

**配置迁移（改语义时必须做）**：`loadCfg()` 里判断 `(o.styleVer||0)<2` 才做映射，映射完写死 `styleVer=2`。
**不能只靠 `cardStyle==='compact'` 判断新旧** —— 新旧两版都有 `compact` 这个值但含义相反，必须有版本号才分得清（这个坑当场踩了：测试页配 `compact` 被迁移逻辑翻成了 `classic`）。

**加第三套样式怎么做**：照 `html[data-card-style="xxx"]` 前缀写一组覆盖，在面板加一个 radio（value 同名），`normStyle()` 白名单里放行即可。不要复制一套渲染逻辑。

---
---

**已废弃、别再引入的东西**

- `img{opacity:0}` + `.ok{opacity:1}` 加载淡入 —— 每次重渲染都重播一遍淡入，就是「一闪一闪」的元凶之一。
- `.cell::before` 同图高斯模糊底衬 —— 每张图多一次大图解码，滚动掉帧。
- `layoutImgs()` / `gridAutoRows` + `grid-row:span` 那套 JS 算像素 —— 图片一 load 就重排，必然抖。
- 整块 `innerHTML = ...` 重建卡片列表 —— 所有图片重新解码、滚动位置丢、点赞闪。

**改这块的注意事项**

- 切换卡片样式走 `applyCardStyle()`（改 `<html>` 属性），**不要走 `render()`**，否则会触发节点重建、闪一下，还白丢图片解码缓存。
- 签名 `postSig()` 里**只放会改变 DOM 结构的字段**。往里面加点赞数 = 每次点赞整卡重建。
- 复用节点时记得同步 `data-pi`（底栏）和 `data-post`（图片），否则过滤后点图进大图会定位到错的图文。
- **重写渲染函数后的交互核对清单**（v3.0.0 就栽在这）：more / img / like / cmt / goauthor / goopus，六类都要有绑定。建议一律用事件委托挂在 `.cardgrid` 上，节点复用后就永远不用重绑。
- `bindMore()` 用 `data-more` 节点标记去重：换视图会重建 `.cardgrid`，标记随之消失 → 自动重绑；**别改成模块级布尔**，那样切回卡片视图后委托就丢了（踩过）。
- 内层模板字符串里正则要写双反斜杠（外层模板会吃反斜杠），参见 `guessAR()`。
- 改完务必跑第 3 节的双层语法检查。

### 4.4 过滤系统（v3.1.0 重做，读这节再动过滤）

**为什么重做**：v3.0.x 只有 6 个布尔 + 一个关键词框，全部挤在 `drop(p)` 一个函数里返回 true/false。用真实样本（11 条 OCR 文本）跑过，命中率 2/11 —— 只认得「神车/捡漏」这类硬广，对 UP 主软推、拖更告示、纯链接刷屏完全失明。

**三层判定（`judge(p)` 返回原因码，null 表示保留）**

| 层 | 规则 | 原因码 |
|---|---|---|
| 1 结构化 | 作者黑名单 / 白名单 | `author` / `authorOnly` |
| 1 结构化 | 充电专属话术 | `charge` |
| 1 结构化 | 官方话题标签（`p.tags` 命中 推广/广告/商单/品牌合作） | `adTag` |
| 1 结构化 | 商品/直播/UPOWER 卡片（`p.addTypes`） | `adCard` |
| 2 文本 | 硬广话术（`RE_HARD`） | `ad` |
| 2 文本 | 无内容（`RE_FILLER`：拖更/结束） | `filler` |
| 2 文本 | 纯链接刷屏（链接占比 >45% 且剥掉链接后剩不到 12 字） | `linkOnly` |
| 3 其他 | 无图 / 无标题 / 纯预告 / 低于赞数 | `noPic/noTitle/preview/minLike` |
| 3 其他 | 关键词命中 | `kw` |

**软推不删，只打标**。`softHit(p)` 独立于 `judge()`，命中 `RE_SOFT`（求三连/感谢粉丝/珍藏馆/粉丝群…）时卡片显示「含推广语」角标。理由：一条正文正常的动态只因结尾提了三连就被整条删掉，损失信息；用户要的是「知道这是推广」，不是「看不见」。

**关键词语法（v3.4.0：只按换行分隔）**

**一行一个条目。只有换行是分隔符**（CR / LF / CRLF 都认）。行内的逗号、顿号、空格**都属于这个词本身**，不会被拆开。

| 写法 | 含义 | 例子 |
|---|---|---|
| `神车` | 子串匹配，忽略大小写 | 命中「李宁棉服神车」 |
| `/正则/flags` | 正则，省略 flags 默认 `ius` | `/109\|209/`、`/1[0-9]{2}元?/` |
| `-词` 或 `!词` | **排除**：命中就整条放行 | `-抽奖` |
| `-/正则/` | 正则形式的排除 | `-/现货/` |

**为什么改成只按换行**：早期按 `, ， ; ； 、` 和空格切分，用户想屏蔽「神车,补贴」这种连写就只能拆成两个词，语义跑偏；而且「屏蔽词」和「分隔符」两个概念容易混。现在一行一个，想屏蔽什么就照原样打一行。

**总开关**：面板「关键词过滤」组有独立的**启用**勾选（`cfg.kwOn`，默认开）。关掉后词表原样保留但不生效，提示行会标注「当前已关闭」。想临时停用不必清空词表。

**优先级**：排除优先。任意排除词命中 → 这条不管有没有命中过滤词都保留。

**非法正则**不崩，会被跳过并在面板下方标黄「⚠ N 条正则写法有误，已忽略：…」。正常时显示「共 N 行（过滤 X · 放过 Y）」。

**实现**：`kwSplit()` 手写字符扫描器 —— 遇到 `/` 就整段吃到未转义的 `/` 为止（连同 flags），只剩换行当分隔符。**不能用先 split 再解析正则的思路**，那样正则内部的逗号会被切断（v3.1.0 的 bug）。

**性能**：所有条目合并成一条 `a|b|c` 正则（借鉴 bilibili-cleaner），只编译一次；普通词自动做字面转义，带反向引用的正则单独编译。
**结构化字段来源**（外层 `parseOpusItem`）

| 字段 | 来源 | 用途 |
|---|---|---|
| `dynType` | `item.type` 去掉前缀 | 区分 DRAW/WORD/ARTICLE |
| `tags` | `mods.module_tag` 的 text 去 # | 官方推广话题 |
| `addTypes` | 递归遍历 `dynamic.additional` 的 type | 商品/直播/UGC 卡片 |
| `linkCount` | 正文里 http(s) 链接条数 | 辅助判定 |

老缓存（v6）没有这些字段，内层全部有 `&&` 兜底，不会报错，只是少了结构化判定能力 —— 想生效就刷新重抓。

**UI：折叠面板**

顶部 `搜索` + `筛选 N ▾` 按钮，N = 当前生效的规则数（>0 高亮）。展开后五组：内容 / 推广 / 屏蔽作者 / 只看作者 / 关键词 / 阈值，底部一行是拦截统计（保留 X / 总数 + 各原因码条数）。

**作者操作入口**：卡片头部 hover 出现 `✕`（拉黑）与 `⊕`（只看）；面板里以 chip 形式列出，点 chip 上的 × 移除。走 `.cardgrid` 的事件委托，不需要重绑。

**`postSig()` 必须包含作者状态**：拉黑/只看/软推标记变化时要让这张卡重建，否则按钮图标不翻。当前签名已含 `blk/onl/sf` 三个位。

**配置**：全部存在 localStorage `bili_opus_agg_filter`，改即存。字段见内层 `DEF`：

```js
onlyPic, hideNoTitle, filler, linkOnly,   // 内容
ad, softMark, charge, preview,            // 推广
keywords,                                 // 关键词（支持 -排除 / /正则/）
authorBlock[], authorOnly[],              // 作者 mid 列表
minLikeOn, minLike,                       // 阈值
panelOpen, cols, view                     // 界面状态
```

**新增字段怎么加**：`Object.assign({}, DEF, JSON.parse(旧配置))` 会自动补默认值，老用户不会爆。但**别改已有字段的语义**，否则老配置含义会漂。

**改过滤的注意事项**

- 规则要分组归位：硬广进 `RE_HARD`、软推进 `RE_SOFT`（只打标）、无内容进 `RE_FILLER`。**不要把软推塞进 RE_HARD**，会把正常内容一起杀掉。
- `RE_FILLER` 里**不要放 `/分享图片/`** —— 这是 B 站默认分享文案，大量正常图文也带，会误伤（踩过）。
- 纯链接判定算的是「链接字符数 / 总字符数」，不是「非链接字符数 / 总字符数」（写反过一次，导致所有带链接的正常图文被判刷屏）。
- 新增开关记得同步：`DEF` → `panelActiveCount()` 的数组 → 面板 HTML 的 `data-f` → `REASON_TXT`。漏一个就会出现「开了没反应」或「统计里显示英文码」。
- 改完跑内层单测脚本（见第 3 节双层检查之后的 `_unit.js` 思路：把 `RE_*` 到 `drop` 那段抠出来 eval，喂固定样本断言原因码）。

---

---

### 4.17b 单UP页「抓到了却一条都不显示」——过滤降级与字段兼容（v4.6.1）

v4.6.0 修完那五点后仍然空白。用户现象：**单UP页显示「已抓 84 条」但网格里 0 张卡**。

**根因**：`opus/feed/space` 接口返回的条目**没有 title 字段**（图文本来就没标题）。用户面板里开着「隐藏无标题」→ `judge()` 把 84 条全判成 `noTitle` 丢掉。同理「只看带图」「无内容」「纯链接」「预览」「点赞阈值」这些规则对单UP页也毫无意义：**你点进来就是要看这个UP的全部图文**，任何一条"少个字段"的规则都会把整页清空。

**修法一：单UP页过滤降级**（user.js:1035 起的 `if(SCOPED){...}` 分支，位于 `judge()` 最前面）

只保留四条**真噪音**规则，其余一律跳过：

| 保留 | 为什么 |
|---|---|
| `charge` 充电/付费专属 | 单UP页也照样是垃圾内容 |
| `ad` 硬广（`RE_HARD`） | 带货文案与"看谁的图文"无关 |
| `kw` 关键词 | 用户自己填的，意图明确 |
| `hideKinds` 图片分类 | 用户主动勾的，纯视觉噪音 |

跳过的：`onlyPic`、`hideNoTitle`、`filler`、`linkOnly`、`preview`、`minLike`、`authorBlock`、`authorOnly`（作者名单在单UP页恒无意义）。

**修法二：`parseOpusSpaceItem` 字段能取就取**（user.js:333 附近）

接口字段名在多个版本间漂移，写死一个键就会全空：

```js
// 图片：pics / images / draw 三种容器都试，元素可以是字符串，也可以是 {url|src|cover|orig.url}
// 再退化到条目自身的 cover / cover_url
// 标题：title → opus_title（多数为空，属正常）
// 正文：content → summary → desc
// 点赞：stat.like  评论：commentType=12
```

**实测验证**（`_verify_su.js`，headless Chrome + CDP，端口 8901/9335）

做法：正则抽出 `STANDALONE_HTML` → 起本地 http 服务（`_img/` 提供图片）→ 在首个 `<script>` 前注入 localStorage 配置（`onlyPic:true` + `hideNoTitle:true`，即用户的失败配置）和假 `window.opener`（收 `__msgs`）→ CDP `Page.navigate` 到带 hash 的 URL（`file://` 下 Chrome 不认 hash，必须走 http）→ `window.postMessage({type:'biliAggData', posts, scope})`。

| 场景 | 配置 | 结果 |
|---|---|---|
| A 单UP页 `#only=104&name=测试UP` | onlyPic+hideNoTitle 全开 | 5 条推入 → **显示 4 条**（仅「神车/现货速发/到手价」硬广被丢） |
| B 普通聚合页 | 同一份配置（对照组） | **显示 1 条** —— 证明降级只在单UP页生效，没顺手把普通页的过滤也废掉 |
| C 单UP页 + scope 不匹配（推 999） | — | **0 条** —— `d.scope` 校验仍有效 |

A 的首卡文本：`测试UP / 图文 /（无标题图文）/ 正常内容 1 / 5 / 0 / 3天前` —— 无标题卡片正常渲染并标了「（无标题图文）」。

**版本号这次是四处同步**：`@version`(4) → `<span class="ver">`(752) → `@changelog`(8) → 末尾 `console.log`(2836)。

---

---

### 4.18 UP图文页：两级抓取、尾部状态、配置隔离（v4.7.0~v4.8.0）

「UP 图文」= 卡片点「图文」新开的那个单UP聚合页（`#only=<mid>`）。这一节三个主题都是它的。

#### ① 多图只显示一张的真因：列表接口根本没有多图

2026-11-30 用真实账号在 `space.bilibili.com/294262027/upload/opus` 抓包实测：

```
opus/feed/space 每条 item 的全部字段：
  jump_url, opus_id, content(首行摘要), badge(null), author(null),
  cover(单张 {url,width,height}), stat({view:"",like:"129"} 字符串), pub_time(空串)
```

**多图、真实标题、发布时间、评论数、评论 oid 一个都不在列表里。** 20 条实测有 11 条是多图，之前全部只显示 1 张。

真实数据在 `opus/detail?id=<opus_id>`：

| 要的 | 在 detail 的哪里 |
|---|---|
| 全部原图（带宽高） | `module_content.paragraphs[i].pic.pics[]`（`para_type===2` 的段落） |
| 发布时间 | `module_author.pub_ts`（秒）+ `pub_time`（「编辑于 …」文案） |
| 标题 | `module_title.text` |
| 评论数 | `module_stat.comment.count` |
| 评论区定位 | `basic.comment_id_str`（oid）+ `basic.comment_type`（=11） |
| UP 名/头像 | `module_author.name` / `.face` |

所以 `fetchAuthorAll` 改成**两级**：列表先铺壳（实测 78ms 出画面），再逐条补详情。

#### ② 详情只能串行、且必须少打 —— 风控实测

| 打法 | 结果 |
|---|---|
| 串行 8 条（间隔 300ms） | 623ms 全成功 |
| 串行 20 条（间隔 300ms） | **20/20 成功**，均 86ms/条，共 7.7s |
| 一口气打 60 条 | 前 6 条成功后 **整个会话被 -352**，连 `feed/space`、`feed/all` 都跟着吃 -352 |

结论与实现：

- 并发 **1**（`SU_CONC`），首屏只主动补 **8** 条（`SU_EAGER`），其余**滚到哪张补哪张**
- 熔断：连续 2 条失败即停，`riskUntil = now + 60s`，冷却期内不再硬闯
- 懒补走 `IntersectionObserver`（`rootMargin:'400px'`）→ `biliAggSuEnrich{mid,ids}` → 外层 `enrichIds` → 补完把整份 posts 推回（内层按 id 复用节点，不闪）
- `lazyAsked` 记次数，同一张卡最多要 2 次，不纠缠

#### ③ 懒补会引爆一个 v3.9.0 的老雷：瀑布流节点键

节点键原本是 `url + '|' + IMG下标`。懒补让某条图文从 1 张图变 9 张 → 它后面所有图片的**下标整体位移** → 键全变 → 老节点被 `live[k].remove()` 删掉、在别的列重建 → **v3.9.0 修好的「整列换位」原地复发**。

改成**只用 URL 做键**（同 URL 重复时加 `#n` 兜底）。实测：a1 从 1 图补成 9 图后，原有 4 张图的 `left,top` 一个都没变（`p0@14,160 / p6@14,455 / p4@401,160 / p5@788,160` 前后完全一致），总数 4→12。

顺带：`data-u` 单独存真实 URL 给分类标签用（`data-k` 可能带 `#n` 后缀）。

#### ④ 尾部状态条（tail）：把「有没有加载完」写在列表最底下

顶栏那行滚到底就看不见了，所以列表末尾常驻 `#tail`，状态由外层 `biliAggSu` 消息驱动：

| state | tail 文案 |
|---|---|
| `loading` | ⟳ 正在抓取该UP的全部历史图文 · 第 2/40 页 · 已抓 40 条（当前显示 2 条） |
| `enriching` | ⟳ 列表已抓完，正在补全图片与发布时间 · 8/8 条 |
| `done` | ✓ 该UP全部图文已加载完 · 共 143 条（过滤后显示 2 条）· 较上次刷新 +10 条 · 详情已补 8/40（多图与时间随滚动继续补全）· 最后更新 2小时前（2026-11-30 15:14）· 上次抓完 2026-11-30 17:45 |
| `error` | ⚠ 抓取中断：接口返回 -352 风控 · 已抓 240 条（第 12/40 页）· 点顶栏「刷新」可重试 |
| `lazy` | 不改主状态，只更新「详情已补 X/N」计数（风控恢复时 `SU.riskStop=!!d.risk` 必须**赋值**不能累积 OR） |

**「刷新后有没有新东西」怎么算**：`localStorage['bili_opus_agg_su_seen'] = {mid:{n,ts,at}}`。
语义只有两条，写复杂就会错：
1. 收到 `loading` → 读旧快照进 `SU.prevN/prevAt`（幂等，别加去重键，加了会漏读下一轮）
2. 收到 `done` → 只写新快照，**绝不回头改 prevN**

否则就是「自己跟自己比」，diff 恒为 0（实测踩过两次）。

#### ⑤ UP图文页的过滤/作者/设置是**独立一份**

`FKEY = SCOPED ? 'bili_opus_agg_filter_su' : 'bili_opus_agg_filter'`。黑名单、关键词、卡片样式、加载参数各调各的。

配套要处理的三处泄漏（少一处就会出现「在这页改了，另一页莫名其妙变了」）：

1. `applyOrderMode()` 里 `if(SCOPED)return` —— 排序模式发生在外层 `sortPosts()`，UP图文页发过去会改掉动态图文主页的排序
2. `syncLoadCfg()` 里 `batchPages:SCOPED?undefined:…` —— UP图文页走 `fetchAuthorAll`，跟「一次拉几页」无关
3. UP图文页隐藏 `#orderSeg` —— 外层 `fetchAuthorAll` 恒按 opus_id 倒序，「出现/时间」对它没有区别，留着误导

设置页也按页面类型分区：UP图文页显示「页间延迟 / 最多翻几页」（`cfg.suDelay` / `cfg.suMaxPages`，经 `SU_CFG[mid]` 只作用于该 mid），动态图文页显示水位三项。

#### ⑥ 顺手修的两个老错

- **opus_id 不是雪花 ID**：上一版按「高 32 位 = Unix 秒」换算，实测 `1276397682639765509 >> 32 = 297184494`（1979 年），被合理性校验判成 0 → 时间全空、排序失效。改成 `byIdDesc()` 用 **BigInt 比 id 大小**（opus_id 单调递增），真实时间等 detail 补。
- **评论 oid/type 写死错**：上一版 `oid=opus_id, type=12` 实测 **-404**；真实是 `oid=basic.comment_id_str, type=11`，实测 code=0 拿到 3 条回复。
- **详情图片是 http**：`opus/detail` 返回 `http://i0.hdslb.com/…`，聚合页是 https 源下的 blob 页 → 混合内容被 Chrome 拦掉。新增 `httpsUrl()` 统一升级（列表 cover 同样处理）。

#### 实测汇总（真实账号，2026-11-30）

```
fetchAuthorAll(mid, {maxPages:2, delay:400})：
  total_ms=4967  列表 40 条 / 详情补 8 条（其中 5 条多图）
  picsSeq=2,6,9,4,1,3,1,1,1,1,1,1     ← 前 8 条已补，后面仍是列表给的 1 张
  descOk=true（BigInt 比 id）  latest=1796022894
  oid=417274378 type=11  https=true（无 http 图片）
```

#### 改这块的注意事项

1. **不要把 `SU_EAGER` 调大**，也别把 `SU_CONC` 调到 >1。实测 60 条就打满风控，而且 -352 是**会话级**的，连列表接口一起挂。
2. **瀑布流节点键不要加下标**（见 ③）。任何「懒补会改变某条 posts 的 pics 数组长度」的改动，都要重新验证老节点位置不变。
3. `renderTail()` 里不要现读 `loadSeen()` 算 diff，必须用 `SU.prevN`。
4. 内层 `observeLazy()` 两条渲染路径都要挂（卡片在 `render()` 的 cards 分支 return 前，瀑布流在函数末尾）—— 漏挂过一次，症状是「瀑布流永远不补详情」。
5. 内层 `data-id` 是懒补的唯一寻址；瀑布流的 `.pic` 原本只有 `data-i`，要在 `observeLazy()` 里现补 `data-id`。
6. 新增「UP图文页专属」设置项时，记得同时改 `SU_CFG[mid]` 与 `syncLoadCfg()` 的 `scope` 字段，别写回全局 `CFG`。

---

---

### 4.19 v4.8.1：懒补死锁与「开关有一半不工作」

用户实测两个反馈，根因都是 v4.8.0 我自己留下的。

#### ① tail 数字停住不动 = 四重永久封死叠加

用户截图：`详情已补 14/66` 停了很久不动。查下来是**四处**共同造成的闭环，缺一个都不会卡死：

| # | 位置 | 封死方式 |
|---|---|---|
| 1 | 外层 `enrichIds` | `if (ok) { …回话… }` —— **全失败时一条消息都不发**，内层收不到任何反馈 |
| 2 | 内层 IntersectionObserver | 回调里立刻 `unobserve(el)` —— 该节点再也不进队列 |
| 3 | 内层 `el.__obs=1` | 永久标记，重新 `observeLazy()` 也不会再观察 |
| 4 | 内层 `lazyAsked[id]>=2` | 问满两次就永久放弃这个 id |

还有一对**互相抵消的计时器**：兜底定时器 3.5s 把 id 塞回队列，`lazyFlush` 又按 per-id 退避（5~60s）把它们全过滤掉 → 永远发不出去。

**重写成单一泵**（`_blk_pump.txt` 那套）：

- 没有任何 per-id 永久状态；`lazyVis` 只是「看过哪些」的集合，补没补由 `lazyTargets()` 现算
- `lazyPending` 一个在途闸；回执回来就 `lazySchedule(LAZY_GAP)` 发下一批
- 风控时**按外层给的 `waitMs` 等**，等完继续（外层是唯一知道冷却到什么时候的人）
- 外层回执改成**无条件发**：全失败、冷却中都要回话
- 15s **看门狗**：万一消息丢了（页面挂起/跨窗口丢包），自己放开闸门重发

`lazyTargets()` 先给「正在看的」，再补「还没补的」——所以用户不滚动也能推进到底。

实测（`_verify_pump.js`）：

| 场景 | 结果 |
|---|---|
| 回执全丢（opener 什么都不回） | 请求数 1s 时 1 次 → 18s 时 **2 次**（看门狗生效，不再卡死） |
| 风控 → 冷却 → 恢复 | tail 从「已暂停（风控）… 待补全」自动变成「详情已全部补全 · 最后更新 3小时前（2026-11-30 15:14）」，12/12 补全 |
| 真实 B站（`_real_pump.js`） | eager 8/40 → 四轮各 +6，remaining 26→20→14→8，**零风控**；40 条里 19 条多图 |

#### ② 面板开关有一半不工作 = v4.6.1 降级过头

v4.6.1 为了修「已抓84条显示0条」，在 `judge()` 顶部给 SCOPED 整段只留 4 条规则，把「隐藏无标题 / 无内容 / 纯链接 / 纯预告」**硬编码关掉**了。用户勾了当然没反应。

正确做法是**分两档**，判据是「这个字段列表接口有没有」：

| 档 | 规则 | 依据 |
|---|---|---|
| A · 立即生效 | 充电 / 硬广 / 关键词 / **点赞阈值** / 图片分类 | 正文有 `content` 首行、点赞有 `stat.like`、图片有 `cover` |
| B · 只对已补全条目生效 | 隐藏无标题 / 无内容 / 纯链接 / 纯预告 | `title` 只在 detail 里；未补全时恒为空串，照常判定会**把整页误杀成 0 条** |

B 档必须带 `if(p.enriched)` 前置：这正是 v4.6.1 那次翻车的根因，不能因为「开关要能用」就退回原样。

实测（6 条混合数据：3 已补全含 1 无标题 1 拖更 + 3 未补全）：
默认 6 → 勾「隐藏无标题」**5**（未补全的 3 条不受影响）→ 再勾「隐藏无内容」**4**。

#### ③ 顺带：`无时间信息` → `待补全`

eager 全失败时 `done` 里算出的 `latestTs=0`，后来 lazy 补出了真实时间但没人重推，tail 就永远显示「无时间信息」。现在**每条 lazy 回执都带 `latestTs`**，内层 `if(d.latestTs)SU.latestTs=…` 会刷新；措辞也从「无时间信息」改成「待补全」（更准确，不是没有，是还没补到）。

#### 打补丁踩的坑（值得记）

批量改这份脚本时，**不要用 `read(limit:N)` 拿全文再 `write` 整体写回** —— read 默认 2000 行，要改的代码在 2900+ 行，直接把文件截断成 625 行。两次都靠 gitea 远端 `raw/commit/<sha>` 拉回来才恢复（远端 md5 与本地一致，所以恢复是可靠的）。

正确做法：把替换文本写成独立块文件（`_blk_*.txt`），再用一个 Node 脚本做 `indexOf` 区间替换，替换失败就 **ABORT 不落盘**。另外 `String.raw` 写补丁脚本时注意：补丁内容里若含 `'lazy'` 这类引号，手写极易丢引号（这次就丢了 `'lazy'` 的收尾引号，症状是内层语法检查报 `Invalid regular expression flags` 之类的怪错）。

**双层语法检查必须每次都跑**：`node --check 主文件 && node _extract.js && node --check _i.js`。外层通过不代表内层通过。

---

---

### 4.20 瀑布流角标显隐与跳转（v4.9.0）

用户三个要求，其中第一个暴露了一类很典型的不一致。

#### ① 「过滤图标只是变灰，不像打开原图文那样会藏起来」

不是 bug，是**两套默认值不一致**：

```css
.pic .jump   { opacity:0 }   .pic:hover .jump   { opacity:1 }   /* 默认全隐藏 */
.pic .kbadge { opacity:.72 } .pic:hover .kbadge { opacity:1 }   /* 默认常驻，hover 只是更亮 */
```

同类元素（都在图片右下角、同一套圆形风格）却用了不同显隐策略，视觉上就是「一个会消失、一个只变灰」。现在 `jump / kbadge / goop` 三个角标统一：**默认 `opacity:0`，hover 图片才出现**。

排布从右往左：`jump(right:6, 24px)` → `kbadge(right:36, 20px)` → `goop(right:62, 20px)`。

> 加同类控件时先去看已有同类控件的默认态怎么写，别自己定一套。

#### ② UP 名可点跳主页 + 一个连带的点击穿透问题

`.info` 层（名字 + 时间那条渐变遮罩）原本整层都可点，会把「点图片开大图」吃掉。做法：

- `.info{pointer-events:none}` —— 整层穿透
- `.info .auname{pointer-events:auto}` —— 只有名字可点
- 名字与时间拆成两个节点：`.auname`（可点，跳 `space.bilibili.com/<mid>`）+ `.pubsep`（「 · 2天前」，纯文本）

不拆的话「整行都可点」会让人误以为时间也能点。

#### ③ 「该UP的图文」图标

`.goop`（文档造型 SVG，和 jump 的 ↗ 区分开），语义与卡片视图 `.goopus` 一致：新开该UP图文聚合页。

跳转逻辑抽成两个公共函数，卡片与瀑布流共用：

```js
openAuthorAgg(mid, name)   // 具名空白窗 + biliAggOpenAuthor（必须在真实点击手势里开窗）
goAuthor(mid)              // <a target=_blank> 开 UP 主页
```

**旧节点就地补齐**：`upgradePicNode(el)` 给本次改动前创建的 `.pic` 补 `.goop` 和 `.auname/.pubsep`。只**加子节点**，不动盒子尺寸与列归属，所以不会触发 v3.9.0 修掉的「整列换位」。

#### ④ 又发现一个漏绑：卡片视图 `.goauthor`

它有 `cursor:pointer` + hover 变粉色的样式，**但没有任何点击处理器** —— 点头像/名字本来就不跳。这是第五个「有样式没绑定」的组件（前四个：`.more`、瀑布流 click 委托、`biliAggSuEnrich` 观察器、`.goopus` 语义错）。

**规律**：凡是写了 `cursor:pointer` 或 `:hover` 变色/下划线的元素，必须有对应处理器。加完样式就顺手 grep 一遍 `cursor:pointer`，逐个确认有绑定。

#### 实测

| 检查 | 结果 |
|---|---|
| idle 三图标 opacity | jump 0 / kbadge 0 / goop 0 |
| hover 三图标 opacity | jump 1 / kbadge 1 / goop 1 |
| 点 `.goop` | 发出 `biliAggOpenAuthor 294262027/奔流映画`，`window.open('', 'biliAggAuthor_294262027')` 在手势内 |
| 点 `.auname` | 打开 `https://space.bilibili.com/294262027/` |
| 点 `.ph`（图片本体） | 进大图 `coverShown:true`（没被角标抢走） |
| 点卡片 `.goauthor` / `.goopus` | 分别开主页 / 发聚合页消息，回归通过 |
| 懒补与瀑布流稳定 | 老 4 张图位置不变，`详情已补 8/40` 正常 |

![hover 三图标](<C:\Users\Administrator\WorkBuddy\spaces\2026_11_21_23-21-51\_预览\v482_icons_hover.png>)
---

---

### 4.21 头部自动收起 + 左上角浮动按钮（v5.0.0）

用户反馈：顶栏和筛选栏「往下滚动的时候会消失」，希望消失时在窗口左上角留一个半透明按钮，点它可以展开。

#### 结构

`#hdr` 包住 `.top`（顶栏）+ `.bar`（搜索/筛选面板）：

```html
<div class="wrap">
  <div class="hdr" id="hdr">   <!-- position:sticky; top:0 -->
    <div class="top">…</div>
    <div class="bar">…</div>
  </div>
  <div class="status" id="status">…</div>
  <div id="grid"></div>
</div>
<button id="fab">…</button>     <!-- position:fixed; left:12px; top:12px -->
```

#### 为什么用 sticky 而不是 fixed

`position:sticky` + `transform:translateY(-100%)` 收起，**不脱离文档流**，所以内容位置纹丝不动。
实测：同一滚动位置下，收起前后第一张图片的**视口坐标完全一致**（`-740 → -740`），`gridDocTop` 恒为 160。

用 `fixed` 就得手动补偿 `.wrap` 的左右内边距和高度占位，还会让内容在收起瞬间整体上跳 —— 与 v3.x 一路修「跳动」的方向相反。

负 margin 抵消 `.wrap` 内边距，收起时头部贴住窗口边缘更整齐：

```css
.hdr{position:sticky;top:0;z-index:900;margin:-12px -14px 0;padding:12px 14px 0;
  background:var(--bg);transition:transform .18s ease,opacity .18s ease}
.hdr.hid{transform:translateY(calc(-100% - 4px));opacity:0;pointer-events:none}
```

#### 判定规则（三条）

```js
HDR_START=120;  // 滚过这么高才允许收起（首屏没必要收）
HDR_DOWN=48;    // 连续向下多少像素 → 收起
HDR_UP=28;      // 连续向上多少像素 → 展开
```

- 向下累计过阈值 → `hdrHide()`
- 向上累计过阈值 → `hdrShow(false)`
- `y < HDR_START` → 无条件展开（回到顶部附近必须可见）

**「手动展开要锁住」**（`HDR.manual`）是必须的：没有它，点按钮展开后，展开动作本身带来的滚动位置变化会立刻被判定收回去 —— 表现为「点了没反应」。锁住后向下滚的阈值翻倍（`HDR_DOWN*2`），滚得足够多了才恢复自动收起。

#### 「点外面收起」不能用全屏遮罩

第一版写了 `#fabmask{position:fixed;inset:0}`，立刻发现问题：遮罩会**吞掉卡片点击、大图、右键菜单**（它们都在遮罩之下）。

改成 document 捕获阶段监听 + `contains` 判断：

```js
document.addEventListener('click',function(ev){
  if(!(HDR.manual&&!HDR.hidden))return;
  if(hdr.contains(ev.target))return;
  if(fab.contains(ev.target))return;
  hdrHide();
},true);
```

实测：点 `#grid` → 收起；点 `#hdr` 内部 → 保持展开。

#### 浮动按钮

`position:fixed` 左上角，34px 圆形，`rgba(22,24,28,.72)` + `backdrop-filter:blur(6px)`，默认 `opacity:0;pointer-events:none`，收起状态才加 `.on`（`opacity:.72`，hover 变 1 并染主题色）。图标用「滑块」造型（三条线 + 三个圆点），语义是"展开工具栏"。

#### 顺带清掉一个 v3.7.0 就存在的遗留 bug

内层有两份重复声明：

```js
var MAX_CHAIN = 16;   // 2889 行（v3.7.0 水位模型定的）
...
var MAX_CHAIN = 12;   // 3171 行（v3.6.0 时代的残留，一直没删）
```

`var` 重复声明后者生效 → **实际一直是 12**，和 changelog 里写的 16 不符。同一段里 `autoFilled`、`needFill()`、`setStatus()` 也各定义了两遍，`needFill()` 早已无人调用（水位模型改用 `remainScreens()/shouldFill()`）。

已删重复块，`MAX_CHAIN` 现在只有一处定义。**教训**：整段替换/追加代码时，先 grep 目标变量名是否已存在；重复 `var` 声明不会报错，只会静默覆盖，是最难发现的一类 bug。

#### 实测

| 检查 | 结果 |
|---|---|
| 顶部初始 | `hid:false, fabOn:false` |
| 向下滚 400/430 | `hid:true, fabOn:true, fabOpacity:0.72`，`hdrTop:-126` |
| 向上滚到 380 | 立即展开 `hid:false` |
| 点浮动按钮 | 展开（`hid:false`） |
| 锁定后小幅向下 30px | **不收起**（阈值翻倍生效） |
| 锁定后向下 170px | 收起，恢复自动模式 |
| 点头部外面 | 收起 |
| 点头部里面 | 保持展开 |
| 回到 y<120 | 强制可见 |
| 收起时内容跳动 | 图片视口 top `-740 → -740`，`gridDocTop` 恒 160，**零跳动** |

![收起后只剩左上角按钮](<C:\Users\Administrator\WorkBuddy\spaces\2026_11_21_23-21-51\_预览\v500_2_collapsed.png>)

#### 文件头更新日志已精简

`@changelog` 从 **38 条压到 3 条**（v5.0.0 / v4.9.0 / v4.8.1），后面加一行指引：

```js
// @changelog 更早的更新记录（v2.9.7 ~ v4.8.0 共 36 条）见同目录《交接文档-B站图文聚合器.md》，
//              含每版的根因、实测数据与踩坑编号。此处只保留最新三版，避免文件头过长。
```

**以后每次升版**：新增一条 `@changelog`，同时把最旧的那条删掉，始终保持 3 条；完整历史一律写进本交接文档。

---

---

### 4.22 取消「向上滚自动展开」+ 按钮移到右上角（v5.0.1）

用户反馈两点，第二点其实是在纠正第一版的设计判断：

> 当我鼠标滚轮向上抬的时候，它会显现出来，这时候就不够沉浸感……那我要左上角半透明按钮干嘛呢？那没用了呀。把按钮移到右边。

**这个批评是对的。** v5.0.0 同时给了两条展开路径（向上滚自动展开 + 点按钮展开），两条都在，按钮就成了摆设；而且「想往回看一点就弹出一大块 UI」恰恰破坏了沉浸感。

#### 改动

1. **展开只有一个入口**：点浮动按钮。删掉 `onHdrScroll` 里的向上展开分支，连带删掉不再使用的 `HDR_UP` 常量和 `HDR.upAcc` 字段（不留死代码）。
2. **按钮从左上角移到右上角**：`#fab{position:fixed;right:12px;top:12px}`。左上角是页面标题/版本区，右上角是空白角落，更符合「收起后画面全沉浸、角落留一个入口」的直觉。

保留的两条仍然合理：

- `y < HDR_START(120)` 回到顶部附近 → 强制可见（本来就该看到头部）
- `HDR.manual` 锁 → 点按钮展开后，要向下滚够 `HDR_DOWN*2` 才恢复自动收起（否则点完立刻缩回去）

#### 实测（`_expr_hdr3.js` / `_shot_hdr2.js`）

| 场景 | 结果 |
|---|---|
| 向下滚 760 | `hid:true, fabOn:true, fabRight:12`（按钮在右上角） |
| **向上滚 760→500→200（累计 560px）** | `hid:true` **始终不弹出** ← 核心改动 |
| 点按钮 | `hid:false` 展开 |
| 展开后向上滚 500→200 | 保持展开（不收起） |
| 展开后小幅向下 60px | 保持展开（manual 锁） |
| 展开后大幅向下 340px | 收起，恢复自动 |
| 回到 y=60 | 强制可见 |
| 点头部外面 / 点头部内 | 收起 / 保持 |

![收起后右上角按钮，向上滚仍保持沉浸](<C:\Users\Administrator\WorkBuddy\spaces\2026_11_21_23-21-51\_预览\v501_3_scrollup_still_hidden.png>)

---

---

### 4.23 标签页标题缩短（v5.0.2）

用户截图：浏览器标签显示成「B站图文聚合 · 图片瀑布」被截断了。标签宽度有限，长标题尾部必然丢失。

| 页面 | 原 | 现 |
|---|---|---|
| 主聚合页 | `B站图文聚合 · 图片瀑布流` | **`动态图文`** |
| UP图文页 | `UP图文 · <全名>` | `UP图文 · <名字>`，超 8 字截断加 `…` |

UP图文页的截断在 `document.title` 赋值处做，**页内 `#scope` 徽标仍显示全名**（那里空间充足，需要完整信息）：

```js
var nm=SCOPED_NAME||'只看该UP';
var short=nm.length>8?nm.slice(0,8)+'…':nm;
document.title='UP图文 · '+short;
```

实测：短名 `UP图文 · 奔流映画`；长名 `UP图文 · 一个很长很长很长…`（页内徽标仍是全名）。

#### 一个不要动的地方

**`@name` 保持 `B站图文聚合器 - 图片瀑布流版` 不变。** Tampermonkey 用 `@name`（配合 `@namespace`）作为脚本唯一标识，改了它会被当成**另一个新脚本**，导致仪表盘里出现两份重复安装、旧配置看着像"丢了"。要改显示名只能改 `<title>` / `document.title`，不能改 `@name`。

---

---

### 4.24 紧凑模式卡片边界（v5.0.3）

用户反馈：紧凑模式下卡片之间界限不明显。

#### 旧写法为什么不行

```css
html[data-card-style="compact"] .cardgrid{ column-gap:0 }
html[data-card-style="compact"] .card{ background:transparent; border:none }
html[data-card-style="compact"] .card + .card{ border-top:1px solid rgba(255,255,255,.05) }
```

两个独立问题：

1. **5% 白叠在 `#0b0c0e` 上只有 (23,24,26)**，与卡片底 `#16181c`(22,24,28) 差 1 —— 等于没画。
2. **更致命：`.card + .card` 匹配的是 DOM 顺序，不是视觉位置。** `columns` 分栏后，屏幕上左右并排的两张卡往往不是 DOM 相邻关系，所以**横向根本没有界线** —— 这正是用户看到的「界限不明显」。

#### 发丝线网格

容器铺一层分隔色，卡片之间留缝，缝里透出的就是线：

```css
html[data-card-style="compact"] .cardgrid{
  display:block;columns:var(--cols,4);column-gap:2px;gap:2px;
  background:rgba(255,255,255,.16)}          /* 分隔色 */
html[data-card-style="compact"] .card{
  break-inside:avoid;
  margin:0 0 2px;border:none;border-radius:0;
  background:var(--card);                     /* 卡片必须给实色底，否则透出分隔色 */
  padding:5px 5px 9px}
```

横竖都有清晰 2px 界线，同时保持「紧挨、无圆角、无重边框」的紧凑观感。

#### 分隔色亮度要算，不能凭感觉

| alpha | 叠 `#0b0c0e` 后 | 与卡片底 (22,24,28) 的差 | 观感 |
|---|---|---|---|
| .05 | (23,24,26) | 1 | 看不见（旧值） |
| .10 | (35,37,41) | 13 | 仍很勉强 |
| **.16** | **(50,52,56)** | **28** | 肉眼可辨 ← 采用 |

缝隙宽度也从 1px 放到 2px：1px 在 1x 屏上会被抗锯齿吃掉一半亮度。

#### 实测（`_verify_gap.js`）

| 项 | 紧凑 | 常规（对照） |
|---|---|---|
| `display` | block（columns） | grid |
| `columnGap` | 2px | 12px |
| 容器底色 | `rgba(255,255,255,.16)` | 透明 |
| 卡片底 | `rgb(22,24,28)` 实色 | 同 |
| 横向缝隙集合 | **[2]** | —（间距足够大） |
| 纵向缝隙集合 | **[2]** | — |
| 卡片边框/圆角 | 0px / 0px | 1px / 10px |

常规模式完全不受影响（发丝线规则带 `[data-card-style="compact"]` 前缀）。

![紧凑模式发丝线边界](<C:\Users\Administrator\WorkBuddy\spaces\2026_11_21_23-21-51\_预览\v503_compact_hairline.png>)
---

---

### 4.25 性能测试与 syncMore 优化（v5.1.0）

用户要求：改完默认值后做一轮性能测试，看这套脚本吃多少资源、还有没有提效空间。

#### 默认值（本次改）

| 参数 | 旧 | 新 |
|---|---|---|
| 一次拉几页 `batchPages` | 2 | **3** |
| 补到几屏停 `waterHigh` | 3.0 | **5.0** |
| 低于几屏补 `waterLow` | 2.2 | **4.5** |
| 硬上限 `maxBuffer` | 6.0 | 6.0（未动） |

⚠️ 改的时候发现这类参数散在 **7 处**：外层 `CFG.batchPages`、内层 `DEF`、面板回填 fallback（`||2`/`||3`/`||2.2`）、水位函数 fallback（`WATER_HIGH()` 等）、`syncLoadCfg` 的 clamp fallback。**只改 DEF 会出现「面板显示新值、行为还是旧值」**。已全部同步，改值时务必一起 grep `batchPages||` / `waterHigh||` / `waterLow||`。

#### 测试方法（先测量，不凭猜）

headless Chrome + CDP，400 条合成数据（1520 张图，混合 1/2/3/4/9 图），双 rAF 计时（`postMessage → message 回调同步 render → 两帧后 = 已绘制`）。

> 中途踩坑：第一版用 `await setTimeout(900)` 计时，把真实成本完全掩盖（测出来 60/120/400 条都是 905ms，一眼假）。改成双 rAF 才拿到真数。

#### 归因实验：逐项禁用渲染环节对比

`_attrib.js` 用 7 个变体页面（把 `syncMore`/`learnImgs`/`syncHi`/`bindActs`/`bindImgClicks`/`bindMore` 分别替换成空操作），同一套测量脚本各跑一遍：

```
variant            first   reuse   deltaReuse
baseline           491.8   364.6        0.0
noSyncMore         249.0    50.0     -314.6   ← 独占 86%
noLearnImgs        709.6   496.7     +132.1
noSyncHi           615.1   512.9     +148.3
noBindActs         714.9   433.7      +69.1
noBindImg          672.2   469.4     +104.8
noBindMore         732.4   434.7      +70.1
```

禁用 `syncMore` 降 315ms，其余禁用后反而「更慢」（页面间噪声，说明它们成本可忽略）—— 热点唯一。

**根因**：`overflowing()` 每卡「读 clientHeight → 写临时样式 → 读 scrollHeight → 还原」，读写交替强制同步布局，400 卡 = 800+ 次 layout thrashing。

#### 优化：缓存 + 分趟读写

1. `moreCache[id + 卡宽 + 正文长度]` → 数据没变（复用路径）直接命中，**零测量**
2. 未命中的批量测：所有读集中一趟、所有写集中一趟，强制布局从 2N 降到 2
3. 改列数 / resize 时 `invalidateMoreCache()` 整体作废（防条目无限堆积）

#### 优化效果（400 条 / 1520 图）

| 指标 | 优化前 | 优化后 | 变化 |
|---|---|---|---|
| 首次渲染 | 413.5ms | **102.2ms** | **4.0×** |
| 数据未变重渲染 | 286.3ms | **34.9ms** | **8.2×** |
| 最长任务 | 488ms | 159ms | 卡顿消失 |
| 200 条渲染 | 108.3ms | 44.8ms | 2.4× |
| 60 条（首屏） | 55.8ms | 48.9ms | 略降 |

**功能正确性回归**（`_measure_more.js`）：短/中/长/超长 4 种正文 × 4 轮（首次 / 走缓存 / cols=1 宽卡 / cols=8 窄卡），`hasMore` 与真实 `clamped` **100% 一致，0 处错配**。宽窄卡切换后判定正确翻转（宽卡长文不再溢出→按钮消失；窄卡中文中等文本反而溢出→按钮出现），证明缓存 key 里的卡宽确实起作用。

#### 当前资源画像（优化后）

| 维度 | 实测值 | 评价 |
|---|---|---|
| 脚本体积 | 158 KB（单文件） | 无外部依赖，可接受 |
| JS 堆 | 3.5 MB / 400 条 | **很轻** |
| DOM 节点 | 12,029（约 30/卡） | 400 条规模没问题 |
| 图片元素 | 1,520，其中已解码 127 | `loading=lazy` 生效，只解码视口附近 |
| 视口内图片 | 33 张 | 解码压力集中在可见区 |
| 数据体积 | 400 条 ≈ 203 KB | localStorage 5MB 上限内安全 |
| `JSON.parse` 203KB | 0.23ms | 便宜 |
| `setItem` 203KB | 0.19ms | 便宜 |
| 轮询一次成本 | 0.26ms | **2s 轮询完全不是瓶颈**（此前怀疑它，实测排除） |
| 改列数全量重排 | 150ms | 低频操作，可接受 |
| 滚动帧率 | p50 28ms / p95 37ms / max 42ms | 见下 |
| 图片分类扫描 | 4.85ms/张（含解码+读像素） | 1520 张全扫 ≈ 7.4s，靠 `requestIdleCallback` 分批摊掉 |

#### 剩余可优化空间（按性价比排序，**均未做**）

1. **滚动帧率 p50 28ms**（目标 16.7ms）—— headless 无 GPU 合成，真机会更好。若要再压，方向是卡片虚拟化（只渲染视口±N 张）。但 400 条时 DOM 12k 节点、堆 3.5MB 都不算重，**虚拟化会破坏刚修好的「节点复用不闪」和「老图片永不移动」两条铁律，不建议做**。
2. **`learnImgs`/`syncHi`/`bindActs`/`bindImgClicks` 合计约 50ms** —— 归因实验里噪声级，优化收益低于风险。
3. **图片分类 4.85ms/张** —— 已经用 `@128w_128h_1c` 缩略图（比原图快 19 倍）。若嫌慢，可把 `imgClassOn` 默认关掉，或只对可视区扫描。
4. **改列数 150ms** —— 用户手动操作，非自动路径，不值得优化。

**结论：当前架构在 400 条规模下健康，没有必须继续优化的项。** 真正值得警惕的是数据量继续涨（>1000 条）时 DOM 与图片解码的压力，那时再考虑虚拟化或分页渲染。
---

---

### 4.26 白天主题（v5.2.0）

原来只有夜间配色。加一套 light，顶栏一个图标按钮切换，存 `cfg.theme`（UP图文页与动态图文页各存一份，沿用 4.21 的配置隔离）。

#### 做法：先收敛 token，再覆盖 token

散在 CSS 里的硬编码颜色有 **41 处**（`rgba(255,255,255,.16)`、`#0e1013`、`color:#fff` …）。
直接给它们写 `html[data-theme=light]` 覆盖规则会有两个问题：漏一处就出现「白底黑块」，而且以后加样式还得记两套。

所以先把颜色**收敛成语义 token**，深色作为 `:root` 基准值，浅色只在 `html[data-theme="light"]` 里整组覆盖：

```css
:root{
  --bg:#0b0c0e;--card:#16181c;--fg:#e8eaed;--mut:#8b929c;--line:#2a2d33;
  --accent:#fb7299;--on-accent:#fff;
  --accent-soft:rgba(251,114,153,.14);--accent-line:rgba(251,114,153,.30);
  --info:#4ec7f0;--info-soft:rgba(0,174,232,.14);--like:#00aee8;
  --ok:#7ec98a;--warn:#ffb454;--err:#f2a2a2;--danger:#ff7b8a;--danger-bg:#d9455c;
  --imgbg:#0e1013;
  --scrim:rgba(0,0,0,.95);--scrim-mid:rgba(0,0,0,.65);--grad-info:linear-gradient(transparent,rgba(0,0,0,.85));
  --hairline:rgba(255,255,255,.16);--fill-soft:rgba(255,255,255,.06);--divider:rgba(255,255,255,.12);
  --shadow:rgba(0,0,0,.45);--fab-bg:rgba(22,24,28,.72);
  --color-scheme:dark
}
```

**命名按「用途」不按「颜色」**：`--on-accent`（品牌色底上的文字）、`--hairline`（紧凑模式发丝线）、`--scrim`（大图遮罩）。换主题时不用记「哪个 rgba 该翻成什么」。

#### 浅色配色是求解出来的，不是挑的

先算 WCAG 对比度，发现凭感觉挑的颜色大面积不达标：

```
FAIL accent文字/bg 2.46   FAIL 白字/accent底 2.64
FAIL 点赞蓝/card 2.55     FAIL done绿/card 3.41
FAIL warn黄/card 3.25     FAIL danger红/card 4.24
```

B站品牌粉 `#fb7299` 在白底上只有 **2.64** —— 直接沿用等于文字看不清。

用 HSL 保持色相与饱和度、沿明度轴二分求解，找**双向都达标**（白字在其上 ≥4.5，且它作文字于白底 ≥4.5）的最浅值：

| 角色 | 深色 | 浅色 | 双向对比度 |
|---|---|---|---|
| accent | `#fb7299` | **`#d53971`** | 4.51 / 4.51 |
| info/like | `#4ec7f0`/`#00aee8` | `#0a6f96`/`#0a7fa8` | ≥4.5 |
| ok | `#7ec98a` | `#278652` | 4.55 |
| warn | `#ffb454` | `#8a6100` | ≥4.5 |
| err/danger | `#f2a2a2`/`#ff7b8a` | `#c83b2d`/`#d42c46` | 5.10 / 4.94 |
| fg / mut / line | `#e8eaed`/`#8b929c`/`#2a2d33` | `#1f2329`/`#666d78`/`#dcdfe4` | 15.78 / 5.22 |

「透明叠加色」方向也要翻：深色用 `rgba(255,255,255,.16)`（白透明提亮），浅色必须用 `rgba(0,0,0,.16)`（黑透明压暗）。发丝线在浅色下算过：叠 `#f2f3f5` 得 ≈207，与卡片白底 255 差 48，比深色下的 28 更明显。

**刻意不翻的两处**：
- 大图遮罩 `--scrim`、图片上的角标底 —— 看图是暗房场景，浅色遮罩反而看不清图片本身
- 外层悬浮按钮的粉色阴影 —— 它在 B站页面上，不受聚合页主题控制

#### 两个必须处理的连带问题

**① 首帧闪烁**：主脚本在 `<body>` 末尾才执行 `applyTheme()`，那时浏览器已经用默认深色画过一帧 → 浅色用户看到「先黑一下再变白」。
解法：在 `<head>` 里加一段极小的早期脚本，只读 localStorage 设 `data-theme`：

```js
(function(){
  var scoped=/[?#&]only=/.test(location.hash);
  var raw=localStorage.getItem(scoped?'bili_opus_agg_filter_su':'bili_opus_agg_filter');
  var t='dark';
  if(raw){var c=JSON.parse(raw);if(c&&c.theme==='light')t='light';}
  document.documentElement.setAttribute('data-theme',t);
})();
```

配置键要和主脚本的 SCOPED 判定一致（UP图文页用 `_su` 那份），否则两个页面互相读错。

**② `color-scheme`**：不设的话浅色主题下原生控件（`input`/`range`/复选框/浏览器滚动条）仍是深色，非常割裂。

```css
html{color-scheme:var(--color-scheme)}   /* dark / light */
::-webkit-scrollbar-thumb{background:var(--scroll-thumb)}
```

#### 入口

顶栏「列数」滑块右侧一个图标按钮（`#themebtn`）：深色态显示太阳、浅色态显示月亮 —— 图标表示「点下去会变成什么」。显隐纯 CSS 按 `html[data-theme]` 控制，不需要 JS 同步。

#### 实测

| 检查 | 结果 |
|---|---|
| 浅色 token 生效 | bodyBg `rgb(242,243,245)`、cardBg 纯白、fg `rgb(31,35,41)`、accent `rgb(213,57,113)` |
| `color-scheme` | light 页 `light`、dark 页 `dark` |
| 图标切换 | 深色显示太阳、浅色显示月亮（`display` 正确互斥） |
| 点击切换 | 全部 token 即时翻转，`cfg.theme='light'` 已存 |
| 持久化（3 种） | 存 light → 首帧即浅色；存 dark → 深色；没存过 → 默认深色 |
| 浅色 + 紧凑 | 发丝线 `rgba(0,0,0,.16)` 正确翻转 |
| 深色回归 | 所有色值与改动前完全一致 |
| 性能 | 400 条复用渲染 35/33ms（与 v5.1.0 一致，无退化）；DOM +7 节点 = 主题按钮 |
| 过滤单测 | 9/9；more 按钮判定 4 轮全一致 |

![浅色主题](<C:\Users\Administrator\WorkBuddy\spaces\2026_11_21_23-21-51\_预览\v520_light.png>)
![浅色紧凑](<C:\Users\Administrator\WorkBuddy\spaces\2026_11_21_23-21-51\_预览\v520_light_compact.png>)

#### 加第三套主题（如跟随系统）怎么做

1. `normTheme` 允许新值，`:root` 不动，新增 `html[data-theme="xxx"]` 覆盖块
2. 早期脚本与 `applyTheme` 两处都要认新值
3. 检查 `--scrim` 类「刻意不翻」的 token 是否需要例外
4. 跟随系统：`matchMedia('(prefers-color-scheme: dark)')` + 监听 `change`，但要把「用户手动选过」和「跟随」区分存（`cfg.theme='auto'|'dark'|'light'`），否则用户手动选完会被系统偏好覆盖
---

## 5. 用户偏好与沟通方式（重要）

- 用户中文、直接、不耐烦重复解释；喜欢**直接定位根因并一次改到位**，反感"补丁摞补丁"。
- 用户会贴截图指问题；**截图就是最有效的现场信息**。
- 关于"去 B 站现场看"：当前工具（computer-use）只能操作**隔离虚拟桌面**，看不到用户主桌面的 Chrome 登录态/油猴/blob 页；内置浏览器也不是用户 Chrome。**不要再尝试接管桌面/虚拟桌面去"看现场"**，用户已明确表示不满。直接按截图 + B 站标准规则改代码即可。
- 每次改完：升版本号（三处 + console.log）、写 `@changelog`、跑双层语法检查、用 `present_files` 交付，并在回复里说明"刷新 + 版本号"和更新是否需要重抓数据。
- **大功能先出方案再动手**：用户明确要求「先调研现有结构、列方案和优先级给我确认再动手」。做过一次（v3.1.0 过滤系统），流程是：读代码 → 用真实样本测现有命中率 → 列分层设计 → 标 P0/P1/P2 → 列出「不建议做的」→ 等确认。以后碰到重构级改动照这个来。

---

## 6. 已知待办 / 可改进点（未做，非 bug）

- 评论列表只加载第一页（20 条），无分页/加载更多。
- 大图 `#cap` 里仍有"打开原图文"，走 `goPost`（a.click 方式）；卡片上已删，两处行为不统一，若要统一需注意。
- 点赞/评论依赖 B 站主页标签页保持打开；关掉主页后独立页这些功能失效（会提示需在 B 站页面打开）。
- 瀑布流视图没有卡片视图那样的作者/点赞/评论交互栏（只有大图说明栏）。
- 缓存 key 已到 v6，再新增字段记得升 v7。
- 布局可调点（都集中在一处，别推翻结构）：单图 `clampAr` 的 `[0.78,4]` 与 `max-height:320px`；多图几何平均后夹 `[0.62,2.0]`；12 栏 span 分配表（2→6+6、5→4+4+4/6+6、7→4+4+4/3+3+3+3 等）；容器查询断点 `340px`。用户真实 feed 嫌高/嫌密只调这几个数。
- 已废弃：`.imgs.flow`（v2.9.8 的「卡内小瀑布」过渡方案）与 `layoutImgs()` / `gridAutoRows` 那套 JS 算像素的布局，v3.0.1 起全部由 12 栏 span + 容器查询接管。改样式时别把它们捡回来。
- 卡片墙是 `columns` 列瀑布，列序是**竖向填充**（先填满第一列再第二列）。这与阅读序不同，但避免了 Grid 给短卡留白；若以后要严格横向阅读序，得换 JS masonry（注意别破坏 v3 的节点复用零抖动）。
- `ARC` 比例缓存存在 localStorage `bili_opus_ar_v1`，key 是去掉 `@后缀` 的 URL；B 站换图/CDN 换域后缓存自然失效，不需要手动清。
- 大图查看器仍直接用原图 URL，没有复用 `ARC` 里已经算好的比例做预占位，切图时会有一次尺寸跳动。
- 过滤的可调点：`RE_HARD` / `RE_SOFT` / `RE_FILLER` 三个正则数组、`AD_TAGS` / `AD_ADD_TYPES` 两组结构化匹配、纯链接阈值（`ratio>0.45 && strippedLen<12`）。真实 feed 误杀/漏杀只动这几个。
- 过滤只作用于「本次渲染前的内存数据」，不改缓存。想重新筛历史数据直接切开关即可，不用重抓。
- 关键词的正则**在面板里直接写就生效**（v3.1.1 起，不用改源码）：`/正则/i` 屏蔽、`-/正则/` 排除。写错会在面板下方标黄提示，不会静默失效。
- 关键词不支持跨行正则（`
` 是被当分隔符的），要匹配换行请用 `[\s\S]` 这类写法。同理 `/` 内部想表示字面斜杠要写 `\/`。
- 采样问题已敞口：v3.1.0 的规则是用 11 条 OCR 文本 + 合成数据调的，样本量小。后续如果用户反馈「把 XX 误杀了」，优先加 `-排除` 关键词，而不是改正则（正则改动会波及全部内容）。
- 想做但没做的（按价值排序）：① 同作者连发去重（防刷屏，需按 mid 分组取最新）；② 卡片上显示「命中哪条规则」的 hover 提示（便于排查误杀）；③ 按 pubTs 时间范围筛选；④ 过滤规则导入/导出（换设备要重配）。
