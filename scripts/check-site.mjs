import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { Script } from 'node:vm';

const root = new URL('../tutorial/pages/', import.meta.url);
const pages = new Map();
const assets = new Set(["course.js","market.js","rules.js","replay.js","films.js"]);
const videos = new Set();
// Finder writes these ignored metadata files when a lesson or video folder is opened.
const isFinderMetadata = entry => entry.isFile() && entry.name === '.DS_Store';
for (const file of readdirSync(root, { withFileTypes: true })) {
  if (isFinderMetadata(file)) continue;
  if (file.isDirectory() && file.name === 'videos') {
    for (const item of readdirSync(new URL('videos/', root), {withFileTypes:true})) {
      if (isFinderMetadata(item)) continue;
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
  if (file.isFile() && file.name === 'films.css') continue;
  assert(file.isFile() && /^(?:index|replay|\d\d-[a-z0-9-]+)\.html$/.test(file.name),
    'Unexpected file in the published directory: ' + file.name);
  pages.set(file.name, readFileSync(new URL(file.name, root), 'utf8'));
}
assert(pages.has('index.html'), 'Missing course index');
const index = pages.get('index.html');
const lessons = [...pages.keys()].filter(name => /^\d/.test(name)).sort();
const filmPages = [...lessons, 'replay.html'];
const counts = [3, 2, 2, 2, 2, 2, 3, 3, 2, 2, 1];
assert.equal(filmPages.length, counts.length, 'Check the chapter and video counts');
assert(index.includes('24 videos'), 'Check the video total on the course index');
assert(readFileSync(new URL('films.css', root), 'utf8').includes('.film video'), 'Missing player styles');
let links = 0;
const referenced = new Set();
let episode = 0;
for (const [i, name] of filmPages.entries()) {
  const html = pages.get(name);
  assert(html, 'Missing page: ' + name);
  const count = counts[i];
  const label = count === 1 ? '1 video' : count + ' videos';
  const card = index.split('<a class="card" href="' + name + '">')[1]?.split('</a>')[0];
  assert(card?.includes('<small>' + label + '</small>'), 'Check video count on index for ' + name);
  assert.equal(html.match(/<script src="films\.js">/g)?.length, 1, 'Check player script in ' + name);
  if (i) assert(html.includes('href="films.css"'), 'Missing player styles in ' + name);
  const films = [...html.matchAll(/<figure class="film" id="video-(\d+)">([\s\S]*?)<\/figure>/g)];
  assert.equal(films.length, count, 'Check film count in ' + name);
  assert.equal(html.match(/<video\b/g)?.length, count, 'Unexpected video in ' + name);
  const intro = i < lessons.length ? html.split('id="videos"')[1]?.split('</section>')[0] : html.split('id="chart"')[0];
  for (const [, id, film] of films) {
    assert.equal(Number(id), ++episode, 'Check film order in ' + name);
    assert(intro?.includes('href="#video-' + id + '"'), 'Missing introductory link to video ' + id);
    assert(film.includes('id="title-' + id + '"'), 'Missing title for video ' + id);
    const tag = film.match(/<video\b[^>]*>/)?.[0];
    assert(tag && /\bcontrols\b/.test(tag) && /\bplaysinline\b/.test(tag), 'Check controls for video ' + id);
    assert(!/\bautoplay\b/.test(tag), 'Keep playback optional for video ' + id);
    const attrs = Object.fromEntries([...tag.matchAll(/([\w-]+)="([^"]+)"/g)].map(m => m.slice(1)));
    assert.equal(attrs['aria-labelledby'], 'title-' + id);
    assert.equal(attrs.preload, 'none', 'Keep chapter videos on demand');
    assert.equal(attrs.poster, attrs.src.replace(/\.mp4$/, '.jpg'));
    const files = [attrs.src];
    if (i === 0) {
      assert.equal(attrs['data-dark'], attrs.src);
      assert.equal(attrs['data-light'], attrs.src.replace(/\.mp4$/, '-light.mp4'));
      files.push(attrs['data-light']);
    } else {
      assert(!('data-dark' in attrs || 'data-light' in attrs), 'Use one source for video ' + id);
    }
    for (const file of files) {
      assert(/^videos\/[a-z0-9-]+\.mp4$/.test(file), 'Invalid video source: ' + file);
      assert(!referenced.has(file), 'Duplicate film: ' + file);
      referenced.add(file);
      referenced.add(file.replace(/\.mp4$/, '.jpg'));
    }
    const duration = Number(film.match(/datetime="PT(\d+)S"/)?.[1]);
    const scenes = [...film.matchAll(/data-seek="([\d.]+)"[^>]*>[^<]+<\/button><p>(.*?)<\/p>/gs)];
    assert(scenes.length, 'Missing scene links for video ' + id);
    assert.equal(scenes.length, film.match(/class="passage"/g)?.length, 'Check scene links for video ' + id);
    let end = 0;
    for (const [, seek, passage] of scenes) {
      const cues = [...passage.matchAll(/data-cue="([\d.]+) ([\d.]+)">[^<]+<\/span>/g)];
      assert.equal(cues.length, passage.match(/<span\b/g)?.length, 'Check captions for video ' + id);
      assert(cues.length && Number(seek) >= end && Number(seek) <= Number(cues[0][1]),
        'Check scene link at ' + seek + ' for video ' + id);
      for (const [, a, b] of cues) {
        assert(Number(a) >= end && Number(a) < Number(b) && Number(b) <= duration,
          'Check caption timing at ' + a + ' for video ' + id);
        end = Number(b);
      }
    }
  }
}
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
for (const path of referenced) assert(videos.has(path), 'Missing video asset: ' + path);
assert.deepEqual(videos, referenced, 'Remove unreferenced video assets');
console.log('Checked ' + pages.size + ' pages, scripts, ' + links + ' local links, ' + episode + ' films and ' + videos.size + ' video assets.');
