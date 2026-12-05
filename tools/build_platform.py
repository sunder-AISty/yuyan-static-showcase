"""Generate a platform-compatible static directory without modifying dist."""
from pathlib import Path
import html
import json
import zipfile

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'dist'
TARGET = ROOT / 'platform-dist'
VIDEO_BASE = 'https://sunder-aisty.github.io/yuyan-static-showcase/'
ALLOWED = {'html','htm','css','js','mjs','json','xml','png','jpg','jpeg','gif','svg','ico','webp','woff','woff2','ttf','otf','eot','wasm','map'}

def main():
    TARGET.mkdir(exist_ok=True)
    files = {}
    videos = []
    converted = []
    for path in SOURCE.rglob('*'):
        if not path.is_file():
            continue
        name = path.relative_to(SOURCE).as_posix()
        if path.suffix.lower() == '.mp4':
            videos.append(name)
            continue
        if path.suffix.lower() == '.txt':
            converted.append(name)
            name = name[:-4] + '.html'
            body = html.escape(path.read_text(encoding='utf-8-sig'))
            files[name] = ('<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
                           '<title>域眼 · 原项目说明</title><style>body{max-width:960px;margin:32px auto;padding:0 20px;font:16px/1.7 sans-serif}pre{white-space:pre-wrap;overflow-wrap:anywhere}</style>'
                           '<h1>原项目来源与说明</h1><pre>' + body + '</pre></html>').encode('utf-8')
            continue
        assert path.suffix.lower().lstrip('.') in ALLOWED, name
        files[name] = path.read_bytes()
    raw = files['static-data.js'].decode('utf-8-sig')
    data = json.loads(raw.removeprefix('window.YUYAN_STATIC = ').rstrip().removesuffix(';'))
    for group in ('examples', 'records'):
        for item in data[group]:
            for key in ('original', 'result', 'thumbnail'):
                value = item.get(key)
                if value and value.lower().endswith('.mp4'):
                    assert value in videos
                    item[key] = VIDEO_BASE + value
    files['static-data.js'] = ('window.YUYAN_STATIC = ' + json.dumps(data, ensure_ascii=False) + ';').encode('utf-8')
    files['assets/examples.json'] = json.dumps(data['examples'], ensure_ascii=False, indent=2).encode('utf-8')
    page = files['index.html'].decode('utf-8-sig')
    for name in converted:
        page = page.replace(name, name[:-4]+'.html')
    page = page.replace('<footer>', '<footer>平台兼容版：图片和历史数据随包保存；视频通过 GitHub Pages 加载，播放需要网络。<br>')
    files['index.html'] = page.encode('utf-8')
    script = files['app.js'].decode('utf-8-sig')
    script = script.replace("download.textContent = mode === 'result' ? '下载历史结果' : '下载原始素材';", """download.textContent = mode === 'result' ? '下载历史结果' : '下载原始素材';
  if (selected.kind === 'video') {
    download.removeAttribute('download'); download.target = '_blank'; download.rel = 'noopener';
    download.textContent = mode === 'result' ? '打开历史结果视频' : '打开原始视频';
  } else { download.removeAttribute('target'); download.removeAttribute('rel'); }""")
    script = script.replace("a.download = src.split('/').pop(); a.className = 'download';", """a.download = src.split('/').pop(); a.className = 'download';
  if (item.kind === 'video') { a.removeAttribute('download'); a.target = '_blank'; a.rel = 'noopener'; a.textContent = '打开视频'; }""")
    files['app.js'] = script.encode('utf-8')
    for group in ('examples', 'records'):
        for item in data[group]:
            for key in ('original','result','thumbnail'):
                value = item.get(key)
                if value and not value.startswith('https://'):
                    assert value in files, value
    assert all(Path(n).suffix.lstrip('.').lower() in ALLOWED for n in files)
    # Refuse stale forbidden files instead of silently deleting user files.
    unexpected = [p for p in TARGET.rglob('*') if p.is_file() and p.relative_to(TARGET).as_posix() not in files]
    assert not unexpected, unexpected
    for name, content in files.items():
        path = TARGET / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(content)
    archive = ROOT.parent / '域眼_星罗兼容版_视频外链.zip'
    with zipfile.ZipFile(archive, 'w', zipfile.ZIP_DEFLATED) as z:
        for name, content in files.items():
            z.writestr(name, content)
    with zipfile.ZipFile(archive) as z:
        assert z.testzip() is None
    print(json.dumps({'archive':str(archive), 'bytes':archive.stat().st_size, 'packaged_files':len(files), 'external_videos':len(videos), 'converted_txt':len(converted), 'history_records':len(data['records']), 'examples':len(data['examples']), 'checks':'extensions, local references and ZIP integrity passed'},ensure_ascii=False))

if __name__ == '__main__':
    main()
