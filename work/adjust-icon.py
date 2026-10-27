from pathlib import Path
import re, base64
p = Path(r'D:\woooooooooooooooork\cat-puzzle\work\app-icon.svg')
s = p.read_text()
b = base64.b64encode(Path(r'D:\woooooooooooooooork\cat-puzzle\work\app-icon-face.png').read_bytes()).decode()
replacement = '<image mask="url(#faceMask)" x="182" y="80" width="660" height="578" xlink:href="data:image/png;base64,' + b + '"/>'
s, n = re.subn(r'<image mask="url\(#faceMask\)"[^>]+/>', lambda m: replacement, s)
print(n)
p.write_text(s)
