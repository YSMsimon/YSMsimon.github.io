import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { build, parsePost } from './build.mjs';

const source = (date = '2026-09-13', draft = false) => `---\ntitle: "Test <title>"\ndate: "${date}"\nsummary: "A summary"\ndraft: ${draft}\n---\n## Heading\n\n[Link](https://example.com)\n\n![Image](../../static/img/test.png)\n\n- One\n\n> Quote\n\n\`\`\`js\nconst x = '<tag>';\n\`\`\`\n\n| A | B |\n| --- | --- |\n| 1 | 2 |\n`;

test('metadata validation and Markdown rendering', () => {
  for (const date of ['2026-02-30', 'bad', '2026-13-01']) assert.throws(() => parsePost('test.md', source(date)), /date/);
  assert.throws(() => parsePost('test.md', source().replace('title:', 'other:')), /title/);
  assert.throws(() => parsePost('test.md', source().replace('summary:', 'other:')), /summary/);
  assert.throws(() => parsePost('test.md', source().replace('draft: false', 'draft: no')), /draft/);
  const post = parsePost('test.md', source());
  for (const fragment of ['<h2>', '<a href=', '<img src=', '<ul>', '<blockquote>', '<pre>', '&lt;tag&gt;', 'table-scroll']) assert.ok(post.html.includes(fragment), fragment);
});

test('build sorts posts, excludes drafts, emits links and handles empty state', async () => {
  const tmp = await mkdtemp(path.join(os.tmpdir(), 'simon-blog-test-'));
  try {
    await mkdir(path.join(tmp, 'content/posts'), { recursive: true });
    await mkdir(path.join(tmp, 'static'));
    await writeFile(path.join(tmp, 'index.html'), '<p>Home</p>');
    const outputDir = path.join(tmp, 'dist');
    await writeFile(path.join(tmp, 'content/posts/draft.md'), source('2026-09-13', true));
    await build({ sourceDir: tmp, outputDir });
    assert.match(await readFile(path.join(outputDir, '404.html'), 'utf8'), /Page not found/);
    assert.match(await readFile(path.join(outputDir, '_headers'), 'utf8'), /Cache-Control: no-cache/);
    assert.match(await readFile(path.join(outputDir, 'blog/index.html'), 'utf8'), /No posts yet/);
    for (const [slug, date] of [['older', '2026-08-01'], ['newer', '2026-09-01']]) await writeFile(path.join(tmp, `content/posts/${slug}.md`), source(date));
    const posts = await build({ sourceDir: tmp, outputDir });
    assert.deepEqual(posts.map(p => p.slug), ['newer', 'older']);
    assert.deepEqual((await readdir(path.join(outputDir, 'blog'))).sort(), ['index.html', 'newer', 'older']);
    const listing = await readFile(path.join(outputDir, 'blog/index.html'), 'utf8');
    assert.ok(listing.indexOf('./newer/') < listing.indexOf('./older/'));
    assert.match(listing, /Test &lt;title&gt;/);
    const article = await readFile(path.join(outputDir, 'blog/newer/index.html'), 'utf8');
    assert.match(article, /\.\.\/\.\.\/static\/img\/simon-avatar.png/);
    assert.match(article, /href="\.\.\/"/);
  } finally { await rm(tmp, { recursive: true, force: true }); }
});
