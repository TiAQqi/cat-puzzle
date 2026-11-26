"""Build small transparent Canvas sprite sheets from the supplied cat poses."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
import math

ROOT=Path(__file__).resolve().parents[1]
ASSETS=ROOT/'assets'
SOURCES=ROOT/'scripts'/'assets'
IDLE=Image.open(ASSETS/'cat-idle.png').convert('RGBA')
HAPPY=Image.open(ASSETS/'cat-happy.png').convert('RGBA')
BLINK=Image.open(SOURCES/'cat-blink-source.png').convert('RGBA').resize(IDLE.size,Image.Resampling.LANCZOS)
EARLY=Image.open(SOURCES/'cat-early-source.png').convert('RGBA').resize(IDLE.size,Image.Resampling.LANCZOS)
MID=Image.open(SOURCES/'cat-mid-source.png').convert('RGBA').resize(IDLE.size,Image.Resampling.LANCZOS)
FW,FH=256,384

eye_mask=Image.new('L',IDLE.size,0)
d=ImageDraw.Draw(eye_mask)
w,h=IDLE.size
d.ellipse((w*.28,h*.225,w*.54,h*.38),fill=255)
d.ellipse((w*.55,h*.215,w*.80,h*.37),fill=255)
eye_mask=eye_mask.filter(ImageFilter.GaussianBlur(w*.012))

def pose(source,scale=1,dy=0,blink=0):
    if blink:
        mask=eye_mask.point(lambda value: round(value*blink))
        source=Image.composite(BLINK,source,mask)
        source.putalpha(IDLE.getchannel('A'))
    image=Image.new('RGBA',(FW,FH))
    sw,sh=round(FW*scale),round(FH*scale)
    sprite=source.resize((sw,sh),Image.Resampling.LANCZOS)
    image.alpha_composite(sprite,((FW-sw)//2,(FH-sh)//2+dy))
    return image

def sheet(frames,columns,path):
    rows=math.ceil(len(frames)/columns)
    atlas=Image.new('RGBA',(columns*FW,rows*FH))
    for i,frame in enumerate(frames):atlas.alpha_composite(frame,((i%columns)*FW,(i//columns)*FH))
    atlas.quantize(colors=192,method=Image.Quantize.FASTOCTREE).save(path,optimize=True)

idle_frames=[]
for i in range(16):
    blink={10:.42,11:1,12:.42}.get(i,0)
    idle_frames.append(pose(IDLE,blink=blink))
sheet(idle_frames,4,ASSETS/'cat-idle-sheet.png')

happy_frames=[]
for source,scale,dy in [
    (IDLE,1,0),(EARLY,.98,2),(EARLY,1,0),
    (MID,1,-2),(MID,1.02,-7),
    (HAPPY,1.02,-12),(HAPPY,1.05,-17),(HAPPY,1.03,-12),
    (HAPPY,1.01,-5),(HAPPY,1,0),(HAPPY,1,0),(HAPPY,1,0)
]:
    happy_frames.append(pose(source,scale,dy))
sheet(happy_frames,4,ASSETS/'cat-happy-sheet.png')

face_sheet=Image.new('RGBA',(4*128,3*116))
for i,frame in enumerate(happy_frames):
    face=frame.crop((41,12,224,178)).resize((128,116),Image.Resampling.LANCZOS)
    face_sheet.alpha_composite(face,((i%4)*128,(i//4)*116))
face_sheet.quantize(colors=192,method=Image.Quantize.FASTOCTREE).save(ASSETS/'cat-face-sheet.png',optimize=True)

HAPPY.crop((82,24,448,355)).resize((256,232),Image.Resampling.LANCZOS).save(ASSETS/'cat-face-happy.png',optimize=True)
for name in ('cat-idle-sheet.png','cat-happy-sheet.png','cat-face-sheet.png','cat-face-happy.png'):
    path=ASSETS/name
    print(name,path.stat().st_size)
