import { mkdir, readdir, readFile, writeFile, cp, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import MarkdownIt from 'markdown-it';
import matter from 'gray-matter';

const root = fileURLToPath(new URL('../', import.meta.url));
const markdown = new MarkdownIt({ html: false, linkify: true });
const escape = markdown.utils.escapeHtml;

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
  return { slug, title: data.title, summary: data.summary, date, draft: data.draft,
    html: markdown.render(content).replace(/<table>/g, '<div class="table-scroll" tabindex="0" role="region" aria-label="Table"><table>').replace(/<\/table>/g, '</table></div>') };
}

function page(title, description, body, prefix) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<script src="${prefix}static/js/theme.js"></script>
<title>${escape(title)} — Simon Yang</title><meta name="description" content="${escape(description)}">
<link rel="icon" type="image/png" href="${prefix}static/img/simon-avatar.png">
<link rel="stylesheet" href="${prefix}static/css/root.css"><link rel="stylesheet" href="${prefix}static/css/blog.css">
</head><body><div class="shell"><header><a class="identity" href="${prefix}" aria-label="Simon Yang home"><img src="${prefix}static/img/simon-avatar.png" alt="Simon Yang" width="44" height="44"><span>Blog</span></a><a href="${prefix}">Back to home</a></header>
<main>${body}</main><footer>Simon Yang</footer></div></body></html>`;
}

export async function build({ sourceDir = root, outputDir = path.join(root, 'dist') } = {}) {
  const postsDir = path.join(sourceDir, 'content/posts');
  const posts = [];
  for (const filename of (await readdir(postsDir)).filter(name => name.endsWith('.md'))) {
    const post = parsePost(filename, await readFile(path.join(postsDir, filename), 'utf8'));
    if (!post.draft) posts.push(post);
  }
  posts.sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));
  await rm(outputDir, { recursive: true, force: true });
  await mkdir(path.join(outputDir, 'blog'), { recursive: true });
  await cp(path.join(sourceDir, 'static'), path.join(outputDir, 'static'), { recursive: true });
  await cp(path.join(sourceDir, 'index.html'), path.join(outputDir, 'index.html'));
  await writeFile(path.join(outputDir, '.nojekyll'), '');
  // A root 404 page prevents Pages from treating this multi-page site as an SPA.
  await writeFile(path.join(outputDir, '404.html'), page('Page not found', 'This page does not exist.', '<h1>Page not found</h1><p><a href="/">Return to home</a></p>', '/'));
  await writeFile(path.join(outputDir, '_headers'), '/*\n  Cache-Control: no-cache\n/static/*\n  Cache-Control: public, max-age=300\n');
  const listing = posts.length ? posts.map(post => `<article class="card"><time datetime="${post.date}">${post.date}</time><h2><a href="./${post.slug}/">${escape(post.title)}</a></h2><p>${escape(post.summary)}</p></article>`).join('\n') : '<section class="card empty"><h2>No posts yet.</h2><p>Build notes and research will appear here.</p></section>';
  await writeFile(path.join(outputDir, 'blog/index.html'), page('Blog', 'Build notes and research by Simon Yang.', `<h1>Build notes &amp; research</h1><div class="posts">${listing}</div>`, '../'));
  for (const post of posts) {
    await mkdir(path.join(outputDir, 'blog', post.slug), { recursive: true });
    const body = `<a class="back" href="../">← All posts</a><article class="card prose"><h1>${escape(post.title)}</h1><time datetime="${post.date}">${post.date}</time><div class="article-body">${post.html}</div></article>`;
    await writeFile(path.join(outputDir, 'blog', post.slug, 'index.html'), page(post.title, post.summary, body, '../../'));
  }
  return posts;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  build().then(posts => console.log(`Built dist/ with ${posts.length} published posts.`)).catch(error => { console.error(error.message); process.exitCode = 1; });
}
