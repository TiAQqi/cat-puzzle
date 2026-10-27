from pathlib import Path
p=Path('work/preview.html')
s=p.read_text().replace("board:boards[13],level:13,cats:new Set(boards[13].givens)","board:boards[Number(new URLSearchParams(location.search).get('level')||13)],level:Number(new URLSearchParams(location.search).get('level')||13),cats:new Set(boards[Number(new URLSearchParams(location.search).get('level')||13)].givens)")
p.write_text(s)
