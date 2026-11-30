# B站图文聚合器

> 油猴脚本：把关注 UP 主的**图文动态**聚合成一面卡片墙，支持大图查看、点赞、评论，以及一套分层过滤系统（硬广 / 软推打标 / 充电 / 无内容 / 纯链接 / 作者黑白名单 / 关键词正则 / 图片内容分类）。

**作者**：zhishui · [GitHub: ZhiShuide77](https://github.com/ZhiShuide77)
**协议**：[MIT](./LICENSE) — Copyright (c) 2026 ZhiShuide77

---

## 安装

1. 浏览器装 [Tampermonkey](https://www.tampermonkey.net/)（或 Violentmonkey）
2. 打开油猴仪表盘 → 添加新脚本 → 把 [`bilibili-opus-aggregator.user.js`](./bilibili-opus-aggregator.user.js) 全部内容粘进去 → 保存
3. 刷新 B 站任意页面（`t.bilibili.com` 或 `www.bilibili.com`）
4. 点右下角粉色圆形按钮，会新开一个聚合页

首次打开需要你的 B 站登录态（脚本用当前页面 cookie 调接口）。

---

## 功能概览

- **两种视图**：卡片墙 / 图片瀑布流，随时切换
- **两种排序**：出现顺序（新内容追加末尾，滚动稳定）/ 时间倒序
- **两种卡片样式**：常规 / 紧凑
- **单 UP 图文页**：点卡片上的「图文」按钮，新开聚合页只显示该 UP 的全部历史图文（走 B 站「全部图文」专用接口）
- **主题**：深色 / 浅色切换，两个页面同步
- **过滤**：硬广 / 软推标记 / 充电 / 无内容 / 纯链接 / 关键词正则 / 图片分类 / 作者黑白名单
- **互动**：大图查看、点赞、读评论 / 发评论、跳原图文 / UP 主页

---

## 文件

| 文件 | 说明 |
|---|---|
| `bilibili-opus-aggregator.user.js` | 油猴脚本本体（单文件，直接粘进油猴） |
| `交接文档-B站图文聚合器.md` | 完整交接文档：架构、消息协议、每版根因与踩坑记录 |
| `LICENSE` | MIT 开源协议 |

---

## 协议

[MIT License](./LICENSE) © 2026 ZhiShuide77
