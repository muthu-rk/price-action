import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { Script } from 'node:vm';

const root = new URL('../tutorial/pages/', import.meta.url);
const pages = new Map();
const assets = new Set(["course.js","market.js","rules.js","replay.js"]);
for (const file of readdirSync(root, { withFileTypes: true })) {
  if (file.isFile() && assets.has(file.name)) {
    new Script(readFileSync(new URL(file.name, root), 'utf8'), {filename: file.name});
    continue;
  }
  assert(file.isFile() && /^(?:index|replay|\d\d-[a-z0-9-]+)\.html$/.test(file.name),
    'Unexpected file in the published directory: ' + file.name);
  pages.set(file.name, readFileSync(new URL(file.name, root), 'utf8'));
}
assert(pages.has('index.html'), 'Missing course index');
const index = pages.get('index.html');
const lessons = [...pages.keys()].filter(name => /^\d/.test(name)).sort();
assert(lessons.length > 0, 'Missing chapters');
let links = 0;
for (const [i, name] of lessons.entries()) {
  assert(name.startsWith(String(i + 1).padStart(2, '0') + '-'), 'Check numbering for ' + name);
  assert(index.includes('href="' + name + '"'), 'Missing from index: ' + name);
  const html = pages.get(name);
  for (const marker of ['class="goals"', 'id="recap"', 'id="questions"', 'href="index.html"']) {
    assert(html.includes(marker), name + ' needs ' + marker);
  }
}
for (const [name, html] of pages) {
  assert(!/file:\/\/|\/Users\/|localhost:|data:image\//i.test(html),
    'Check local paths, embedded images or remote scripts in ' + name);
  for (const [, src] of html.matchAll(/<script[^>]+src=["']([^"']+)["']/gi)) {
    assert(assets.has(src), 'Unexpected script source ' + src);
    readFileSync(new URL(src, root));
  }
  assert(html.includes('src="course.js"'), name + ' needs progress tracking');
  const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)];
  assert(scripts.length, 'Missing interactivity in ' + name);
  for (const [, js] of scripts) new Script(js, { filename: name });
  for (const [, href] of html.matchAll(/<a\s[^>]*?\bhref=["']([^"']+)["']/gi)) {
    if (href.startsWith('https://')) continue;
    const [target, section] = href.split('#');
    const doc = pages.get(target || name);
    assert(doc && (!section || doc.includes('id="' + section + '"')), name + ' has broken link ' + href);
    links++;
  }
}
console.log('Checked ' + pages.size + ' pages, inline script syntax and ' + links + ' local links.');
