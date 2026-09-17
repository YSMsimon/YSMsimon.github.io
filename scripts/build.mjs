import { mkdir, readdir, readFile, writeFile, cp, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import MarkdownIt from 'markdown-it';
import matter from 'gray-matter';

const root = fileURLToPath(new URL('../', import.meta.url));
const markdown = new MarkdownIt({ html: false, linkify: true });
const escape = markdown.utils.escapeHtml;
const text = {
  en: { blog: 'Blog', home: 'Back to home', heading: 'Build notes & research', all: 'All posts', empty: 'No posts yet.', soon: 'Build notes and research will appear here.', draft: 'Draft preview · not published', minutes: 'min read', series: 'In this series', tags: 'Topics' },
  zh: { blog: '博客', home: '返回主页', heading: '构建记录与研究', all: '全部文章', empty: '暂无文章。', soon: '构建记录与研究文章会出现在这里。', draft: '草稿预览 · 尚未发布', minutes: '分钟阅读', series: '本系列', tags: '主题' }
};
const listingUrl = lang => lang === 'zh' ? '/blog/zh/' : '/blog/';
const tagUrl = (lang, tag) => `${listingUrl(lang)}tags/${encodeURIComponent(tag.toLowerCase().replace(/\s+/g, '-'))}/`;
const postUrl = post => `/blog/${post.slug}/`;
const languageNav = (lang, alternate) => `<nav class="languages" aria-label="${lang === 'zh' ? '语言' : 'Language'}"><span aria-current="page" lang="${lang === 'zh' ? 'zh-CN' : 'en'}">${lang === 'zh' ? '中文' : 'English'}</span>${alternate ? `<a href="${escape(alternate)}" lang="${lang === 'zh' ? 'en' : 'zh-CN'}" hreflang="${lang === 'zh' ? 'en' : 'zh-CN'}">${lang === 'zh' ? 'English' : '中文'}</a>` : ''}</nav>`;
const tagsHtml = post => `<div class="tags">${post.tags.map(tag => `<a class="tag" href="${tagUrl(post.lang, tag)}">${escape(tag)}</a>`).join('')}</div>`;
const metaHtml = post => `<div class="meta"><time datetime="${post.date}">${post.date}</time><span>${post.readingTime} ${text[post.lang].minutes}</span>${post.series ? `<span>${escape(post.series)} · ${post.seriesOrder}</span>` : ''}</div>`;

export function parsePost(filename, source) {
  const slug = filename.replace(/\.md$/, '');
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new Error(`${filename}: use a lowercase hyphenated filename`);
  const { data, content } = matter(source);
  for (const key of ['title', 'summary']) {
    if (typeof data[key] !== 'string' || !data[key].trim()) throw new Error(`${filename}: missing ${key}`);
  }
  const date = data.date;
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date) {
    throw new Error(`${filename}: date must be a quoted, valid YYYY-MM-DD`);
  }
  if (typeof data.draft !== 'boolean') throw new Error(`${filename}: draft must be true or false`);
  const lang = data.lang ?? 'en';
  if (!['en', 'zh'].includes(lang)) throw new Error(`${filename}: unsupported lang`);
  const tags = data.tags ?? [];
  if (!Array.isArray(tags) || tags.some(t => typeof t !== 'string' || !/^[A-Za-z0-9]+(?:[ -][A-Za-z0-9]+)*$/.test(t))) throw new Error(`${filename}: invalid tags`);
  if (data.translation_key !== undefined && (typeof data.translation_key !== 'string' || !/^[a-z0-9-]+$/.test(data.translation_key))) throw new Error(`${filename}: invalid translation_key`);
  if (data.series !== undefined && (typeof data.series !== 'string' || !data.series.trim() || !Number.isInteger(data.series_order) || data.series_order < 1)) throw new Error(`${filename}: series requires a positive series_order`);
  const chinese = (content.match(/[\u3400-\u9fff]/g) || []).length;
  const words = (content.replace(/[\u3400-\u9fff]/g, '').match(/\b\w+\b/g) || []).length;
  return { slug, title: data.title, summary: data.summary, date, draft: data.draft, lang,
    tags: [...new Set(tags)], translationKey: data.translation_key, series: data.series, seriesOrder: data.series_order,
    readingTime: Math.max(1, Math.ceil(chinese / 350 + words / 220)),
    html: markdown.render(content).replace(/<table>/g, `<div class="table-scroll" tabindex="0" role="region" aria-label="${lang === 'zh' ? '数据表格' : 'Table'}"><table>`).replace(/<\/table>/g, '</table></div>') };
}

function page(title, description, body, prefix, lang = 'en', alternate = null, preview = false) {
  const t = text[lang];
  return `<!doctype html>
<html lang="${lang === 'zh' ? 'zh-CN' : 'en'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
${preview ? '<meta name="robots" content="noindex, nofollow">' : ''}
${alternate ? `<link rel="alternate" hreflang="${lang === 'zh' ? 'en' : 'zh-CN'}" href="${escape(alternate)}">` : ''}
<script src="${prefix}static/js/theme.js"></script>
<title>${escape(title)} — Simon Yang</title><meta name="description" content="${escape(description)}">
<link rel="icon" type="image/png" href="${prefix}static/img/simon-avatar.png">
<link rel="stylesheet" href="${prefix}static/css/root.css"><link rel="stylesheet" href="${prefix}static/css/blog.css">
</head><body><a class="skip-link" href="#main">${lang === 'zh' ? '跳至正文' : 'Skip to content'}</a><div class="shell"><header><a class="identity" href="${listingUrl(lang)}" aria-label="Simon Yang ${t.blog}"><img src="${prefix}static/img/simon-avatar.png" alt="Simon Yang" width="44" height="44"><span>${t.blog}</span></a><div class="header-links">${languageNav(lang, alternate)}<a href="${prefix}">${t.home}</a></div></header>
<main id="main">${preview ? `<p class="draft-notice">${t.draft}</p>` : ''}${body}</main><footer>Simon Yang</footer></div></body></html>`;
}

export async function build({ sourceDir = root, outputDir = path.join(sourceDir, 'dist'), includeDrafts = false } = {}) {
  if (includeDrafts && path.resolve(outputDir) === path.resolve(sourceDir, 'dist')) throw new Error('Draft previews must use a separate output directory');
  const postsDir = path.join(sourceDir, 'content/posts');
  const posts = [];
  for (const filename of (await readdir(postsDir)).filter(name => name.endsWith('.md'))) {
    const post = parsePost(filename, await readFile(path.join(postsDir, filename), 'utf8'));
    if (!post.draft || includeDrafts && post.translationKey) posts.push(post);
  }
  const translationIds = new Set();
  for (const post of posts.filter(p => p.translationKey)) {
    const id = `${post.translationKey}:${post.lang}`;
    if (translationIds.has(id)) throw new Error(`Duplicate translation: ${id}`);
    translationIds.add(id);
  }
  posts.sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));
  await rm(outputDir, { recursive: true, force: true });
  await mkdir(path.join(outputDir, 'blog'), { recursive: true });
  await cp(path.join(sourceDir, 'static'), path.join(outputDir, 'static'), { recursive: true });
  // Unpublished evidence must not leak through the normal production build.
  const previewDownloads = path.join(sourceDir, 'content/preview-downloads');
  if (includeDrafts && existsSync(previewDownloads)) {
    await cp(previewDownloads, path.join(outputDir, 'downloads'), { recursive: true });
  }
  await cp(path.join(sourceDir, 'index.html'), path.join(outputDir, 'index.html'));
  await writeFile(path.join(outputDir, '.nojekyll'), '');
  // A root 404 page prevents Pages from treating this multi-page site as an SPA.
  await writeFile(path.join(outputDir, '404.html'), page('Page not found', 'This page does not exist.', '<h1>Page not found</h1><p><a href="/">Return to home</a></p>', '/'));
  await writeFile(path.join(outputDir, '_headers'), '/*\n  Cache-Control: no-cache\n/static/*\n  Cache-Control: public, max-age=300\n');
  for (const lang of ['en', 'zh']) {
    const t = text[lang], localized = posts.filter(p => p.lang === lang);
    const tags = [...new Set(localized.flatMap(p => p.tags))].sort();
    const otherLang = lang === 'en' ? 'zh' : 'en';
    for (const tag of [null, ...tags]) {
      const url = tag ? tagUrl(lang, tag) : listingUrl(lang);
      const selected = tag ? localized.filter(p => p.tags.includes(tag)) : localized;
      const listing = selected.length ? selected.map(post => `<article class="card">${metaHtml(post)}<h2><a href="${!tag && lang === 'en' ? `./${post.slug}/` : postUrl(post)}">${escape(post.title)}</a></h2><p>${escape(post.summary)}</p>${tagsHtml(post)}</article>`).join('\n') : `<section class="card empty"><h2>${t.empty}</h2><p>${t.soon}</p></section>`;
      const filters = `<nav class="tags filters" aria-label="${t.tags}"><a class="tag" ${!tag ? 'aria-current="page"' : ''} href="${listingUrl(lang)}">${t.all}</a>${tags.map(v => `<a class="tag" ${v === tag ? 'aria-current="page"' : ''} href="${tagUrl(lang, v)}">${escape(v)}</a>`).join('')}</nav>`;
      const alternate = tag && posts.some(p => p.lang === otherLang && p.tags.includes(tag)) ? tagUrl(otherLang, tag) : listingUrl(otherLang);
      const dir = path.join(outputDir, url);
      await mkdir(dir, { recursive: true });
      await writeFile(path.join(dir, 'index.html'), page(tag || t.blog, t.heading, `<h1>${tag ? escape(tag) : t.heading}</h1>${filters}<div class="posts">${listing}</div>`, '../'.repeat(url.split('/').filter(Boolean).length), lang, alternate, includeDrafts));
    }
  }
  for (const post of posts) {
    await mkdir(path.join(outputDir, 'blog', post.slug), { recursive: true });
    const t = text[post.lang];
    const counterpart = post.translationKey && posts.find(p => p.translationKey === post.translationKey && p.lang !== post.lang);
    const series = post.series ? posts.filter(p => p.lang === post.lang && p.series === post.series).sort((a,b) => a.seriesOrder-b.seriesOrder) : [];
    const seriesNav = series.length ? `<nav class="series" aria-label="${t.series}"><h2>${t.series}: ${escape(post.series)}</h2><ol>${series.map(p => `<li value="${p.seriesOrder}">${p.slug === post.slug ? `<span aria-current="page">${escape(p.title)}</span>` : `<a href="${postUrl(p)}">${escape(p.title)}</a>`}</li>`).join('')}</ol></nav>` : '';
    const body = `<a class="back" href="${post.lang === 'en' ? '../' : listingUrl(post.lang)}">← ${t.all}</a><article class="card prose"><h1>${escape(post.title)}</h1>${metaHtml(post)}${tagsHtml(post)}<p class="standfirst">${escape(post.summary)}</p><div class="article-body">${post.html}</div>${seriesNav}</article>`;
    await writeFile(path.join(outputDir, 'blog', post.slug, 'index.html'), page(post.title, post.summary, body, '../../', post.lang, counterpart ? postUrl(counterpart) : null, includeDrafts));
  }
  return posts;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const preview = process.argv.includes('--drafts');
  build(preview ? { includeDrafts: true, outputDir: path.join(root, 'dist-preview') } : {}).then(posts => console.log(`Built ${preview ? 'dist-preview (LOCAL DRAFTS)' : 'dist'}/ with ${posts.length} article versions.`)).catch(error => { console.error(error.message); process.exitCode = 1; });
}
