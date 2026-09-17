# Simon's personal site

线上主页：https://shimeng-dnx.pages.dev/  
博客：https://shimeng-dnx.pages.dev/blog/

Cloudflare Pages 项目名为 `shimeng`；平台分配的网址带 `-dnx` 后缀。

## 本地预览

```sh
npm ci
npm run build
npm run preview
```

打开 http://localhost:8009/，博客在 `/blog/`。编辑后重新运行构建并刷新。
`dist/` 是完整静态站点。本项目使用 Cloudflare Pages，主页和博客由同一个 Pages 项目提供。

## 自动发布

源码位于私有仓库 `YSMsimon/YSMsimon.github.io`。Cloudflare Pages 的 GitHub 集成监听 `main`，安装依赖后执行 `npm test && npm run build`，发布 `dist/`。
生产分支为 `main`，其他分支可能生成 Pages 预览，但不会替换生产网站。构建和部署日志可在 Cloudflare Pages 控制台查看。
GitHub 集成只授权这个仓库，无需配置 API 密钥。草稿不会出现在生成的网站中。
原 Cloud Run 服务暂作备用，工作流 `Deploy Cloud Run backup manually` 仅手动运行；推送不再触发 Google Cloud 构建。

```sh
git add content/posts/
git commit -m "Publish a new post"
git push origin main
```

文章的 `draft: false` 才会公开。私有仓库不影响网站访客访问。

## GitHub 贡献动画

使用与 Troy 相同的 `Platane/snk/svg-only@v3`，数据来自 `YSMsimon` 的 GitHub 贡献日历。GitHub Actions 每天 06:17 UTC 生成浅色和深色 SVG，提交到 `static/svg/`，由 Cloudflare Pages 自动发布；也可手动运行 `Update GitHub contribution snake`。
网页通过本站加载 SVG，无需访问私有仓库或暴露 GitHub token。主题切换同步更换动画配色。它是每日快照，不是实时贡献统计。

## 写文章

### 双语文章与待确认预览

第一篇保存在 `content/posts/fresh-oracle-price-en.md` 和 `fresh-oracle-price-zh.md`，两者已获作者授权发布，设为 `draft: false`。测试证据包位于 `static/downloads/`，仅含两份 JSON 和说明，不含实验源码。

```sh
npm run build:drafts
npm run preview:drafts
```

本地预览：http://127.0.0.1:8010/blog/fresh-oracle-price-zh/ 。通过页首 English / 中文链接切换。`dist-preview/` 与部署用 `dist/` 分离；预览只包含带 `translation_key` 的草稿（旧示例模板不会显示），并带 noindex 标记。不要部署 `dist-preview/`；noindex 不是访问控制。服务器仅监听本机。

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
文章互链使用 `[标题](../other-post/)`。不要提交私密草稿到公开仓库，草稿隐藏只作用于构建产物。

```sh
npm test
```

## Google Cloud Run 部署

项目：`glaz-506303`；区域：`us-central1`；独立服务：`simon-personal-site`。
镜像仓库和所需 API 已初始化。下面的命令仅更新个人网站：

```sh
npm ci
npm test
SITE_TAG=$(date -u +%Y%m%dT%H%M%SZ)
SITE_IMAGE="us-central1-docker.pkg.dev/glaz-506303/simon-personal-site/site:$SITE_TAG"
gcloud builds submit --project=glaz-506303 --tag="$SITE_IMAGE" .
gcloud run deploy simon-personal-site --project=glaz-506303 --region=us-central1 --image="$SITE_IMAGE" --port=8080 --allow-unauthenticated --ingress=all --cpu=1 --memory=512Mi --min=0 --max=2 --cpu-throttling --service-account=simon-site-runtime@glaz-506303.iam.gserviceaccount.com
gcloud run services describe simon-personal-site --project=glaz-506303 --region=us-central1 --format='value(status.url)'
```

构建容器运行测试并生成静态文件；运行容器只包含 Nginx 和 `dist/`，不包含文章源文件或开发依赖。
HTML 使用 `no-cache` 重新验证；静态资源缓存 5 分钟。修改文章后重新部署，草稿不输出。
服务可缩容到零，构建、镜像存储和网络等费用仍适用。当前没有自定义域名或负载均衡器。

### 检查日志与回滚

```sh
gcloud run services logs read simon-personal-site --project=glaz-506303 --region=us-central1 --limit=50
gcloud run revisions list --service=simon-personal-site --project=glaz-506303 --region=us-central1
```

后续版本出现问题时，将 `PREVIOUS_REVISION` 替换成列表中已验证的旧版本：

```sh
gcloud run services update-traffic simon-personal-site --project=glaz-506303 --region=us-central1 --to-revisions=PREVIOUS_REVISION=100
```

首次部署没有旧版本可回滚。购买域名后可在同一服务前配置 HTTPS 负载均衡器和证书；路径不变，相关费用另计。
