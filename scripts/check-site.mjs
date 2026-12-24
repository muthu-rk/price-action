import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { Script } from 'node:vm';

const root = new URL('../tutorial/pages/', import.meta.url);
const pages = new Map();
const assets = new Set(["course.js","market.js","rules.js","replay.js","films.js"]);
const videos = new Set();
for (const file of readdirSync(root, { withFileTypes: true })) {
  if (file.isDirectory() && file.name === 'videos') {
    for (const item of readdirSync(new URL('videos/', root), {withFileTypes:true})) {
      const path = 'videos/' + item.name;
      assert(item.isFile() && /^[a-z0-9-]+\.(mp4|jpg)$/.test(item.name),
        'Unexpected video asset: ' + path);
      assert(statSync(new URL(path, root)).size > 0, 'Empty asset: ' + path);
      videos.add(path);
    }
    continue;
  }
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
const films = new Set();
const referenced = new Set();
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
  for (const [tag] of html.matchAll(/<video\b[^>]*>/gi)) {
    if (name === lessons[0]) films.add(tag);
    assert(html.includes('src="films.js"'), name + ' needs video controls');
    const attrs = Object.fromEntries([...tag.matchAll(/([\w-]+)="([^"]+)"/g)].map(m => m.slice(1)));
    assert.equal(attrs.preload, 'none', 'Keep chapter videos on demand');
    assert.equal(attrs.src, attrs['data-dark']);
    for (const variant of ['data-dark','data-light']) {
      const file = attrs[variant];
      assert(file && file.endsWith('.mp4'), 'Missing video variant in ' + name);
      for (const path of [file, file.replace(/\.mp4$/, '.jpg')]) {
        assert(videos.has(path), 'Missing video asset: ' + path);
        referenced.add(path);
      }
    }
    assert.equal(attrs.poster, attrs.src.replace(/\.mp4$/, '.jpg'));
  }
  for (const [, href] of html.matchAll(/<a\s[^>]*?\bhref=["']([^"']+)["']/gi)) {
    if (href.startsWith('https://')) continue;
    const [target, section] = href.split('#');
    const doc = pages.get(target || name);
    assert(doc && (!section || doc.includes('id="' + section + '"')), name + ' has broken link ' + href);
    links++;
  }
}
assert.equal(films.size, 3, 'Expected three Chapter 1 films');
assert.deepEqual(videos, referenced, 'Remove unreferenced video assets');
console.log('Checked ' + pages.size + ' pages, scripts, ' + links + ' local links and ' + videos.size + ' video assets.');
