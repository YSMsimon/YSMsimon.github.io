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
    assert.deepEqual((await readdir(path.join(outputDir, 'blog'))).sort(), ['index.html', 'newer', 'older', 'zh']);
    const listing = await readFile(path.join(outputDir, 'blog/index.html'), 'utf8');
    assert.ok(listing.indexOf('./newer/') < listing.indexOf('./older/'));
    assert.match(listing, /Test &lt;title&gt;/);
    const article = await readFile(path.join(outputDir, 'blog/newer/index.html'), 'utf8');
    assert.match(article, /\.\.\/\.\.\/static\/img\/simon-avatar.png/);
    assert.match(article, /href="\.\.\/"/);
  } finally { await rm(tmp, { recursive: true, force: true }); }
});

const bilingual = (lang, draft = false) => source('2026-09-16', draft).replace('draft:', `lang: ${lang}\ntranslation_key: first-note\ntags: [DeFi, Oracles, Build Notes]\nseries: DeFi Risk Lab\nseries_order: 1\ndraft:`);

test('validates multilingual metadata and estimates reading time', () => {
  const post = parsePost('first-zh.md', bilingual('zh'));
  assert.equal(post.lang, 'zh');
  assert.equal(post.translationKey, 'first-note');
  assert.deepEqual(post.tags, ['DeFi', 'Oracles', 'Build Notes']);
  assert.ok(post.readingTime >= 1);
  assert.throws(() => parsePost('first.md', bilingual('fr')), /lang/);
  assert.throws(() => parsePost('first.md', bilingual('en').replace('series_order: 1', 'series_order: 0')), /series/);
  assert.throws(() => parsePost('first.md', bilingual('en').replace('[DeFi, Oracles, Build Notes]', '["../bad"]')), /tags/);
});

test('localized routes, reciprocal switches, tag filters, and draft isolation', async () => {
  const tmp = await mkdtemp(path.join(os.tmpdir(), 'simon-i18n-test-'));
  try {
    await mkdir(path.join(tmp, 'content/posts'), {recursive:true});
    await mkdir(path.join(tmp, 'static'));
    await writeFile(path.join(tmp, 'index.html'), 'Home');
    await mkdir(path.join(tmp, 'content/preview-downloads'), {recursive:true});
    await writeFile(path.join(tmp, 'content/preview-downloads/evidence.json'), '{"test":true}');
    for (const lang of ['en', 'zh']) await writeFile(path.join(tmp, `content/posts/first-${lang}.md`), bilingual(lang, true));
    await assert.rejects(build({sourceDir:tmp, includeDrafts:true}), /separate output/);
    await build({sourceDir:tmp});
    await assert.rejects(readFile(path.join(tmp, 'dist/downloads/evidence.json')), /ENOENT/);
    assert.deepEqual((await readdir(path.join(tmp, 'dist/blog'))).sort(), ['index.html', 'zh']);
    await build({sourceDir:tmp, outputDir:path.join(tmp,'preview'), includeDrafts:true});
    assert.equal(await readFile(path.join(tmp, 'preview/downloads/evidence.json'), 'utf8'), '{"test":true}');
    for (const lang of ['en', 'zh']) {
      const other = lang === 'en' ? 'zh' : 'en';
      const html = await readFile(path.join(tmp, `preview/blog/first-${lang}/index.html`), 'utf8');
      assert.ok(html.includes(`lang="${lang === 'zh' ? 'zh-CN' : 'en'}"`));
      assert.ok(html.includes(`href="/blog/first-${other}/"`));
      assert.match(html, /noindex, nofollow/);
      assert.match(html, /DeFi Risk Lab/);
      assert.match(html, /aria-current="page"/);
      assert.equal((html.match(/<h1>/g) || []).length, 1);
      const prefix = lang === 'zh' ? 'blog/zh' : 'blog';
      const tag = await readFile(path.join(tmp, `preview/${prefix}/tags/oracles/index.html`), 'utf8');
      assert.ok(tag.includes(`href="/blog/first-${lang}/"`));
      assert.ok(!tag.includes(`href="/blog/first-${other}/"`));
    }
    // A published translation must not expose the URL/title of its draft counterpart.
    await writeFile(path.join(tmp, 'content/posts/first-en.md'), bilingual('en'));
    await build({sourceDir:tmp});
    const published = await readFile(path.join(tmp, 'dist/blog/first-en/index.html'), 'utf8');
    assert.ok(!published.includes('/blog/first-zh/'));
    assert.ok(!published.includes('noindex'));
    await assert.rejects(readFile(path.join(tmp, 'dist/blog/first-zh/index.html')), /ENOENT/);
    await writeFile(path.join(tmp, 'content/posts/duplicate.md'), bilingual('en'));
    await assert.rejects(build({sourceDir:tmp}), /Duplicate translation/);
  } finally { await rm(tmp, {recursive:true, force:true}); }
});
