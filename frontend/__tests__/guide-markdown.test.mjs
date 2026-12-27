import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { parseGuideBlocks, parseInlineTokens } from '../lib/guideMarkdown.ts';
import { matchRelatedGuidesForArticle } from '../lib/relatedServices.ts';

const FRONTEND_ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

test('parseGuideBlocks preserves numbered and bullet list continuity across blank lines and parses tables', () => {
  const md = [
    '## Steps',
    '',
    '1. First check',
    '',
    '2. Second check',
    '',
    '3. Third check',
    '',
    '| Symptom | Check |',
    '| --- | --- |',
    '| No power | Inspect `DC` LED |',
    '',
    '> Keep data backed up first.',
  ].join('\n');

  const blocks = parseGuideBlocks(md);
  assert.equal(blocks[0].kind, 'h2');
  assert.equal(blocks[1].kind, 'ol');
  assert.deepEqual(blocks[1].items, ['First check', 'Second check', 'Third check']);
  assert.equal(blocks[2].kind, 'table');
  assert.deepEqual(blocks[2].headers, ['Symptom', 'Check']);
  assert.deepEqual(blocks[2].rows, [['No power', 'Inspect `DC` LED']]);
  assert.equal(blocks[3].kind, 'blockquote');
});

test('parseInlineTokens handles bold, code, and safe links while ignoring unsafe protocols', () => {
  const tokens = parseInlineTokens('Use **SSD** with `chkdsk` or [services](/services) and [bad](javascript:alert(1)).');
  assert.ok(tokens.some((t) => t.kind === 'strong' && t.value === 'SSD'));
  assert.ok(tokens.some((t) => t.kind === 'code' && t.value === 'chkdsk'));
  assert.ok(tokens.some((t) => t.kind === 'link' && t.href === '/services'));
  assert.ok(!tokens.some((t) => t.kind === 'link' && t.href.includes('javascript:')));
});

test('matchRelatedGuidesForArticle ranks related published guides and excludes current or hidden posts', () => {
  const base = { content: 'text', status: 'PUBLISHED', author: 'Team', createdAt: '2026-12-01', excerpt: '', seoTitle: '', seoDescription: '', image: '' };
  const current = { ...base, _id: '1', title: 'Boot Guide', slug: 'boot', contentType: 'troubleshooting', tags: ['laptop-repair', 'boot-failure'] };
  const match = { ...base, _id: '2', title: 'Power Guide', slug: 'power', contentType: 'troubleshooting', tags: ['laptop-repair', 'no-power'] };
  const hidden = { ...base, _id: '3', title: 'Hidden', slug: 'hidden', navVisible: false, tags: ['laptop-repair'] };
  const draft = { ...base, _id: '4', title: 'Draft', slug: 'draft', status: 'DRAFT', tags: ['laptop-repair'] };
  const other = { ...base, _id: '5', title: 'MacBook', slug: 'mac', contentType: 'knowledge_base', tags: ['macbook'] };

  const ranked = matchRelatedGuidesForArticle([current, other, hidden, draft, match], current, 3);
  assert.deepEqual(ranked.map((b) => b.slug), ['power', 'mac']);
});

test('Blog archive and article views omit visible hashtags and result counts while keeping editorial structure', () => {
  const archive = fs.readFileSync(path.join(FRONTEND_ROOT, 'components/public/BlogArchiveView.tsx'), 'utf-8');
  const header = fs.readFileSync(path.join(FRONTEND_ROOT, 'components/public/BlogArticleHeader.tsx'), 'utf-8');
  const articlePage = fs.readFileSync(path.join(FRONTEND_ROOT, 'app/blog/[slug]/page.tsx'), 'utf-8');

  assert.ok(!archive.includes('#${'), 'BlogArchiveView must not render visible hashtags');
  assert.ok(!archive.includes('Showing {filtered.length}'), 'BlogArchiveView must not show visible result counts');
  assert.ok(archive.includes('aria-live="polite"'), 'BlogArchiveView must preserve accessible live region');
  assert.ok(!header.includes('#${'), 'BlogArticleHeader must not render visible hashtags');
  assert.ok(header.includes('blog.updatedAt'), 'BlogArticleHeader must preserve updated date');
  assert.ok(articlePage.includes('RelatedGuidesSection'), 'BlogPostPage must render related guides');
});
