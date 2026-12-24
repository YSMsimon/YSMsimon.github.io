# Simon's personal site

线上主页：https://ysmsimon.github.io/  
博客：https://ysmsimon.github.io/blog/

由 GitHub Pages 托管（2026-12-23 起，取代 Cloudflare Pages）。

## 本地预览

```sh
npm ci
npm run build
npm run preview
```

打开 http://localhost:8009/，博客在 `/blog/`。编辑后重新运行构建并刷新。
`dist/` 是完整静态站点，主页和博客一起发布。

## 自动发布

源码位于公开仓库 `YSMsimon/YSMsimon.github.io`。推送到 `main` 后，工作流 `Deploy to GitHub Pages`（`.github/workflows/pages.yml`）执行 `npm ci`、`npm test` 和 `npm run build`，再把 `dist/` 发布到 GitHub Pages。构建和部署日志在仓库的 Actions 页面。
草稿不会出现在生成的网站中，但仓库是公开的：未发布的草稿文件要写进 `.gitignore`，只留在本地。

```sh
git add content/posts/
git commit -m "Publish a new post"
git push origin main
```

文章的 `draft: false` 才会出现在网站上。

## GitHub 贡献动画

使用与 Troy 相同的 `Platane/snk/svg-only@v3`，数据来自 `YSMsimon` 的 GitHub 贡献日历。GitHub Actions 每天 06:17 UTC 生成浅色和深色 SVG，提交到 `static/svg/`，随下一次 GitHub Pages 部署发布；也可手动运行 `Update GitHub contribution snake`。
网页通过本站加载 SVG，无需暴露 GitHub token。主题切换同步更换动画配色。它是每日快照，不是实时贡献统计。

## 写文章

### 双语文章与待确认预览

第一篇（`fresh-oracle-price-en.md` / `fresh-oracle-price-zh.md`）已下线：英文版于 2026-09-27 删除，中文版于 2026-10-30 删除。测试证据包仍在 `static/downloads/`，仅含两份 JSON 和说明，不含实验源码。

```sh
npm run build:drafts
npm run preview:drafts
```

本地预览：http://127.0.0.1:8010/blog/ 。通过页首 English / 中文链接切换。`dist-preview/` 与部署用 `dist/` 分离；预览只包含带 `translation_key` 的草稿（旧示例模板不会显示），并带 noindex 标记。不要部署 `dist-preview/`；noindex 不是访问控制。服务器仅监听本机。

中英版本用相同 `translation_key` 关联，分别设 `lang: en` / `lang: zh`。标签如 `tags: [DeFi, Oracles, Build Notes]`，系列用 `series: "DeFi Risk Lab"` 和 `series_order: 1`。标签名目前使用英文，作为两种语言共享的主题标识。缺失或未发布的译文不显示切换链接。正文不要重复一级标题，页面会从 title 生成。

英文列表 `/blog/`，中文列表 `/blog/zh/`，标签页位于各自列表下的 `tags/<tag>/`。阅读时间按中英文文本量估算。系列目录自动收录同语言、同系列的已输出文章，后续增加文章不必改模板。

后续新文章仍默认草稿；作者确认前不要改为 `draft: false` 或推送部署。英文版与中文版应一起审核。

在 `content/posts/` 新建 `my-first-post.md`。文件名使用小写英文字母、数字和连字符，生成地址 `/blog/my-first-post/`。

```yaml
---
title: "文章标题"
date: "2026-09-13"
summary: "一句话摘要。"
draft: true
---
```

在元数据后写 Markdown 正文，完成后将 `draft` 改成 `false` 再构建。
所有元数据必填；日期使用带引号的真实 `YYYY-MM-DD` 日期。
草稿不会生成页面或出现在列表。日期仅用于排序，不自动定时发布。

支持标题、列表、引用、链接、图片、围栏代码块和表格；原始 HTML 不执行。
图片放在 `static/img/`，正文使用 `![说明](../../static/img/文件名.png)`。
文章互链使用 `[标题](../other-post/)`。仓库已公开：草稿隐藏只作用于构建产物，未发布的草稿不要提交，把文件名加入 `.gitignore`。

```sh
npm test
```
