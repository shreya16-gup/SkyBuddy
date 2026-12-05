from PIL import Image,ImageDraw
from pathlib import Path
import random,math
p=Path(__file__).resolve().parents[1]/'client/public/pixel'
for name in ['sunny','cloudy','rainy','foggy','night','snowy','stormy','sunset']:
 im=Image.open(p/(name+'.png')).resize((640,360),Image.Resampling.NEAREST);d=ImageDraw.Draw(im);r=random.Random(83);night=name in ('night','stormy'); snow=name=='snowy'
 # Layered distant pine forest, textured meadow and foreground wildflowers.
 for x in range(-10,650,7):
  y=268+int(12*math.sin(x/65))+r.randrange(-5,6);h=r.randrange(9,30);c=('#354b68' if night else '#75999a' if snow else '#557f70');d.rectangle((x,y-h,x+2,y),fill=c)
  for j in range(3):
   yy=y-h+j*h//4;ww=2+j*3;d.polygon([(x+1,yy),(x-ww,yy+h//2),(x+ww,yy+h//2)],fill=c)
 for _ in range(3200):
  x=r.randrange(640);y=r.randrange(286,360);base=im.getpixel((x,y));delta=r.choice([-16,-9,9,18]);c=tuple(max(0,min(255,v+delta)) for v in base[:3]);d.line((x,y,x+r.randrange(1,5),y),fill=c)
 for _ in range(170):
  x=r.randrange(640);y=r.randrange(300,360);h=r.randrange(2,8);d.line((x,y,x+1,y-h),fill='#567d59' if not night else '#59796c');c=r.choice(['#f3b5d4','#ffe3a0','#f7e8ed','#b8b5ee']);d.rectangle((x-1,y-h-1,x+2,y-h),fill=c)
 for x in [18,615]:
  y=350;h=95 if x==18 else 78;d.rectangle((x-3,y-h//2,x+4,y),fill='#66574e' if not night else '#39434e');
  for j in range(5):
   yy=y-h+j*12;ww=7+j*5;d.polygon([(x,yy),(x-ww,yy+28),(x+ww,yy+28)],fill=('#385d58' if night else '#497e64'));d.line((x-ww+3,yy+26,x,yy+4),fill=('#547c76' if night else '#75a477'),width=2)
 im.save(p/(name+'.png'))
for name,petal in [('sage','#81b87a'),('marigold','#f6aa38'),('bluebell','#8589d9'),('chamomile','#fff4df')]:
 im=Image.new('RGBA',(32,32));d=ImageDraw.Draw(im);d.rectangle((15,9,17,29),fill='#4d875d');d.polygon([(15,24),(6,18),(6,23),(15,27)],fill='#83b878');d.polygon([(17,20),(25,14),(25,19),(17,23)],fill='#72a86e')
 if name=='sage':
  for x,y in [(10,8),(18,4),(20,12)]:d.ellipse((x-4,y-3,x+4,y+5),fill=petal,outline='#4d875d')
 elif name=='bluebell':
  for x,y in [(9,8),(21,12),(15,3)]:d.polygon([(x-3,y),(x+3,y),(x+5,y+8),(x-5,y+8)],fill=petal,outline='#58568d')
 else:
  for x,y in [(10,10),(16,5),(22,10),(16,15)]:d.ellipse((x-5,y-5,x+5,y+5),fill=petal,outline='#bd884e' if name=='marigold' else '#c8b9a6')
  d.rectangle((13,8,19,14),fill='#e9ad42')
 im.save(p/(name+'.png'))
