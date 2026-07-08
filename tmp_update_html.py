from pathlib import Path
import re

files = [
    Path('index.html'),
    Path('netlify-upload/index.html'),
]

for html_path in files:
    text = html_path.read_text(encoding='utf-8')
    text = text.replace('resources/css/app.css?v=20260705-02', 'resources/css/app.css?v=20260707-02')
    text = re.sub(
        r'<script id="module-sources" type="application/json">.*?</script>',
        '<script type="module" src="resources/js/app.js"></script>',
        text,
        flags=re.S,
    )
    html_path.write_text(text, encoding='utf-8')
    print(f'updated {html_path}')
