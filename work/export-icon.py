from pathlib import Path
from PIL import Image
import shutil
src = Path(r'D:\woooooooooooooooork\cat-puzzle\work\app-icon-v5.png')
out = Path(r'C:\Users\TianXuFeng\Documents\Codex\2026-09-28\x-2\outputs')
out.mkdir(parents=True, exist_ok=True)
im = Image.open(src).convert('RGBA')
im.save(out / 'miaolege-icon-1024.png', optimize=True)
im.resize((256,256), Image.Resampling.LANCZOS).save(out / 'miaolege-icon-256.png', optimize=True)
im.resize((128,128), Image.Resampling.LANCZOS).save(out / 'miaolege-icon-128.png', optimize=True)
shutil.copy2(r'D:\woooooooooooooooork\cat-puzzle\work\app-icon.svg', out / 'miaolege-icon.svg')
shutil.copy2(out / 'miaolege-icon-1024.png', r'D:\woooooooooooooooork\cat-puzzle\assets\app-icon.png')
print([(p.name,p.stat().st_size) for p in out.glob('miaolege-icon*')])
