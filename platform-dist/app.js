"use strict";
const $ = id => document.getElementById(id);
const dataset = window.YUYAN_STATIC;
const scenes = {tower: {name: '高塔烟火', description: '原始素材与已保存的烟火识别结果'}, fishery: {name: '渔政垂钓', description: '原始素材与已保存的垂钓识别结果'}};
const translations = {person: '人员', 'fishing rod': '鱼竿', fire: '明火', smoke: '烟雾', burned_area: '过火区域', fishing: '垂钓'};
let scene = 'tower', selected = null, mode = 'original', offset = 0;
const records = dataset.records.map(r => ({...r, title: r.filename, thumbnail: r.kind === 'image' ? r.result : null, saved: true}));
const catalog = [...records, ...dataset.examples];
function text(tag, value) { const e = document.createElement(tag); e.textContent = value; return e; }
function pauseAll() { document.querySelectorAll('video').forEach(v => v.pause()); }
function show(which) {
  if (!selected) return;
  mode = which === 'result' && selected.result ? 'result' : 'original';
  const src = mode === 'result' ? selected.result : selected.original;
  const img = $('preview-image'), video = $('preview-video');
  video.pause(); video.removeAttribute('src'); video.load();
  img.hidden = selected.kind === 'video'; video.hidden = selected.kind !== 'video';
  if (selected.kind === 'video') { video.src = src; video.load(); } else { img.src = src; img.alt = selected.title; }
  $('empty-view').hidden = true; $('media-view').hidden = false;
  $('show-original').disabled = false;
  $('show-result').disabled = !selected.result;
  $('show-original').setAttribute('aria-pressed', String(mode === 'original'));
  $('show-result').setAttribute('aria-pressed', String(mode === 'result'));
  $('result-title').textContent = mode === 'result' ? '历史识别结果（只读）' : '原始画面';
  $('result-subtitle').textContent = selected.title;
  $('result-note').textContent = selected.saved ? '结果随原项目包保存，本页面未执行新的推理。视频计数是原记录跨帧累计框数，不是独立目标数。' : '此素材没有关联的历史结果，仅展示原始画面。';
  const entries = Object.entries(selected.counts || {});
  $('metadata').replaceChildren(...(entries.length ? entries.map(([k,v]) => text('span', `${translations[k] || k}：${v}（原记录）`)) : [text('span', '未提供检出计数；不据此推断未检出目标')]));
  const download = $('download-result');
  download.hidden = false; download.href = src; download.download = src.split('/').pop();
  download.textContent = mode === 'result' ? '下载历史结果' : '下载原始素材';
  if (selected.kind === 'video') {
    download.removeAttribute('download'); download.target = '_blank'; download.rel = 'noopener';
    download.textContent = mode === 'result' ? '打开历史结果视频' : '打开原始视频';
  } else { download.removeAttribute('target'); download.removeAttribute('rel'); }
  const events = (selected.events || []).filter(e => Number.isFinite(e.seconds));
  $('events').hidden = selected.kind !== 'video' || !events.length;
  $('event-list').replaceChildren(...events.map(e => {
    const b = text('button', `${e.seconds.toFixed(2)}秒 · ${translations[e.label] || e.label}`);
    b.type = 'button'; b.onclick = () => {
      const seek = () => { if (Number.isFinite(video.duration)) video.currentTime = Math.min(e.seconds, video.duration); };
      if (video.readyState >= 1) seek(); else video.addEventListener('loadedmetadata', seek, {once:true});
    }; return b;
  }));
}
function choose(item) { selected = item; show(item.result ? 'result' : 'original'); }
function addCards() {
  const items = catalog.filter(x => x.scene === scene);
  $('example-list').append(...items.slice(offset, offset+12).map(item => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'example';
    if (item.thumbnail) { const im = document.createElement('img'); im.src = item.thumbnail; im.alt = ''; im.loading = 'lazy'; b.append(im); }
    const copy = document.createElement('span');
    copy.append(text('strong', item.title), text('small', item.saved ? '已保存历史结果' : (item.kind === 'video' ? '原始视频 · 无关联结果' : '原图 · 无关联结果')));
    b.append(copy); b.onclick = () => { choose(item); $('workspace').scrollIntoView({behavior:'smooth'}); }; return b;
  }));
  offset = Math.min(offset+12, items.length);
  $('example-count').textContent = `已显示 ${offset} / ${items.length} 项`;
  $('more-examples').hidden = offset >= items.length;
}
function historyMedia(item, label, src) {
  const f = document.createElement('figure'); const c = text('figcaption', label);
  const a = text('a','下载'); a.href = src; a.download = src.split('/').pop(); a.className = 'download';
  if (item.kind === 'video') { a.removeAttribute('download'); a.target = '_blank'; a.rel = 'noopener'; a.textContent = '打开视频'; } c.append(a);
  const m = document.createElement(item.kind === 'video' ? 'video' : 'img'); m.src = src;
  if (item.kind === 'video') { m.controls = true; m.playsInline = true; m.preload = 'metadata'; } else { m.alt = label; m.loading = 'lazy'; }
  f.append(c,m); return f;
}
function historyView() {
  $('history-status').textContent = `共 ${records.length} 条包内历史记录（只读，未经本次重新推理）`;
  $('history-list').replaceChildren(...records.map(item => {
    const row = document.createElement('details'); row.className = 'history-entry';
    const summary = document.createElement('summary'); summary.append(text('strong',item.title),text('small',scenes[item.scene].name+' · 历史结果'));
    row.append(summary); let built = false;
    row.addEventListener('toggle', () => {
      if (!row.open) { row.querySelectorAll('video').forEach(v => v.pause()); return; }
      if (built) return; built = true;
      const pair = document.createElement('div'); pair.className = 'history-pair';
      pair.append(historyMedia(item,'原始画面',item.original),historyMedia(item,'历史识别结果',item.result)); row.append(pair);
    }); return row;
  }));
}
function route() {
  pauseAll(); const hash = location.hash.slice(1); const page = hash === 'history' || scenes[hash] ? hash : 'tower';
  document.querySelectorAll('[data-page]').forEach(a => { if (a.dataset.page === page) a.setAttribute('aria-current','page'); else a.removeAttribute('aria-current'); });
  $('workspace-page').hidden = page === 'history'; $('history-page').hidden = page !== 'history';
  document.title = `${page === 'history' ? '历史结果' : scenes[page].name} · 域眼静态展示`;
  if (page === 'history') { historyView(); return; }
  scene = page; $('work-title').textContent = scenes[scene].name; $('work-description').textContent = scenes[scene].description;
  $('model-pill').textContent = '静态成果展示'; offset = 0; $('example-list').replaceChildren(); addCards();
  const item = catalog.find(x => x.scene === scene); if (item) choose(item);
}
$('service-state').textContent = '静态历史成果 · 无实时推理';
$('show-original').onclick = () => show('original'); $('show-result').onclick = () => show('result');
$('more-examples').onclick = addCards;
$('preview-image').onerror = () => { $('result-note').textContent = '图片资源加载失败，请检查打包路径。'; };
$('preview-video').onerror = () => { $('result-note').textContent = '视频无法加载或浏览器不支持该编码，可下载查看。'; };
window.addEventListener('hashchange', route); route();
