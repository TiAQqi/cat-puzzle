from pathlib import Path
p=Path('work/preview.html')
s=p.read_text()
s=s.replace("if(params.has('place')){","if(params.has('clear'))previewState.clearFx={rows:[0],cols:[boards[13].solution[0]],at:Date.now()-220};if(params.has('place')){")
p.write_text(s)
