from PIL import Image,ImageDraw
import random,math
from pathlib import Path
p=Path(__file__).resolve().parents[1] / 'client/public/pixel';p.mkdir(parents=True,exist_ok=True)
# original pixel landscapes, low resolution deliberately retained
palettes={'sunny':('#72b9ef','#e1f4ff','#fff6d5','#709ec1','#537f88','#8fbc58','#4c8b49'),'cloudy':('#a5b6e0','#f6d6e7','#f4e5f0','#8d9cc9','#687d9f','#9ab77a','#648e68'),'rainy':('#536e9b','#a4c4d4','#a9bdcf','#687c9a','#405c76','#608e79','#346b65'),'foggy':('#a4b8c4','#e8e7df','#e5e8e5','#b1c3c7','#8da8a7','#a3bca0','#72988a'),'night':('#242650','#735d9c','#a99cc9','#514e83','#343c66','#526b65','#304e50'),'snowy':('#91b7dc','#f5dce9','#fff7fa','#9caed0','#778cb3','#e4edf6','#b3c9df'),'stormy':('#333b65','#8a83a9','#727c9c','#555d80','#3d4868','#59786c','#344f54'),'sunset':('#a16bb3','#ffc18d','#f8a4b4','#7774a7','#505d87','#8da76a','#496e58')}
def rgb(s):return tuple(bytes.fromhex(s[1:]))
for k,colors in palettes.items():
 r=random.Random(24);w,h=320,180;im=Image.new('RGB',(w,h));d=ImageDraw.Draw(im);a,b,c,m,n,g,f=colors
 for y in range(h):
  t=min(1,(y//3*3)/115);d.line((0,y,w,y),fill=tuple(round(x*(1-t)+z*t) for x,z in zip(rgb(a),rgb(b))))
 if k=='night':
  for _ in range(85):
   x,y=r.randrange(w),r.randrange(83);d.point((x,y),fill='#fff2cf')
  d.ellipse((247,13,268,34),fill='#fff0bb');d.ellipse((254,10,272,29),fill=a)
 elif k in ('sunny','sunset'):d.ellipse((239,22 if k=='sunny' else 62,263,46 if k=='sunny' else 86),fill='#ffe58d')
 for _ in range(12):
  x,y=r.randrange(-25,310),r.randrange(10,67)
  for j in range(5):
   xx=x+j*7;yy=y+r.randrange(-4,5);d.rectangle((xx,yy,xx+12,yy+5),fill=c)
 for col,base,amp in [(m,111,36),(n,126,23),(g,145,13),(f,164,8)]:
  pts=[(x,round(base+amp*(.48*math.sin(x/23)+.33*math.sin(x/11+base)+.19*math.sin(x/5)))) for x in range(0,w+2,2)];d.polygon(pts+[(w,h),(0,h)],fill=col)
 for _ in range(90):
  x,y=r.randrange(w),r.randrange(148,h);d.line((x,y,x,y-2),fill=g)
  if r.random()<.45:d.point((x,y-3),fill=r.choice(['#f8b9d6','#ffe3a1','#f9e9f2']))
 if k in ('rainy','stormy','snowy'):
  for _ in range(160):
   x,y=r.randrange(w),r.randrange(h);d.line((x,y,x-(1 if k!='snowy' else 0),y+(3 if k!='snowy' else 0)),fill='#c8d9e9')
 im.save(p/(k+'.png'))
# pixel icons using crisp stepped geometry, original assets
for name in ['sun','moon','cloud','cloud-sun','cloud-rain','cloud-drizzle','cloud-lightning','cloud-fog','snowflake','umbrella','droplets','sparkles','shirt','footprints','coffee','flower','compass','map','pin','quest','logo']:
 im=Image.new('RGBA',(32,32));d=ImageDraw.Draw(im);o='#58486f'
 def poly(points,fill):d.polygon(points,fill=fill,outline=o,width=1)
 def sun(x=16,y=16):
  d.rectangle((x-1,y-13,x+1,y-10),fill='#e5a54e');d.rectangle((x-1,y+10,x+1,y+13),fill='#e5a54e');d.rectangle((x-13,y-1,x-10,y+1),fill='#e5a54e');d.rectangle((x+10,y-1,x+13,y+1),fill='#e5a54e');poly([(x-4,y-8),(x+4,y-8),(x+8,y-4),(x+8,y+4),(x+4,y+8),(x-4,y+8),(x-8,y+4),(x-8,y-4)],'#ffdc76')
 def cloud(y=0,pink=False):
  poly([(2,19+y),(2,15+y),(6,15+y),(6,11+y),(10,11+y),(10,7+y),(18,7+y),(18,11+y),(23,11+y),(23,15+y),(28,15+y),(28,23+y),(24,26+y),(6,26+y),(2,23+y)],'#f4bddd' if pink else '#f4f5ff');d.rectangle((6,23+y,24,24+y),fill='#a6bce5')
 if name=='sun':sun()
 elif name=='moon':poly([(15,3),(10,5),(5,11),(5,21),(11,27),(22,27),(28,21),(20,21),(14,15),(14,8),(18,3)],'#ffe2a0')
 elif name in ('logo','cloud-sun'):sun(20,13);cloud(2,name=='logo');d.rectangle((10,20,11,21),fill=o);d.rectangle((19,20,20,21),fill=o)
 elif name.startswith('cloud'):
  cloud(-3)
  if name in ('cloud-rain','cloud-drizzle'): 
   for x in (8,16,24):d.line((x,25,x-2,29),fill='#579ed7',width=2)
  if name=='cloud-lightning':poly([(15,20),(22,20),(18,25),(22,25),(13,31),(15,25),(11,25)],'#ffd35e')
  if name=='cloud-fog':d.rectangle((3,25,28,26),fill='#a5b8cb');d.rectangle((8,29,25,30),fill='#a5b8cb')
 elif name=='umbrella':poly([(2,15),(2,11),(6,7),(11,4),(20,4),(26,8),(29,15),(22,13),(16,15),(9,13)],'#ef9ec5');d.line((16,15,16,27,20,27,20,24),fill=o,width=2)
 elif name=='shirt':poly([(10,5),(14,8),(18,8),(22,5),(30,12),(25,18),(22,15),(22,28),(10,28),(10,15),(7,18),(2,12)],'#9ed6ad')
 elif name=='flower':d.rectangle((15,14,17,29),fill='#4f9b69');d.rectangle((9,22,15,25),fill='#78bd76');d.rectangle((17,19,23,22),fill='#78bd76');
 elif name=='droplets':poly([(16,3),(23,14),(26,20),(23,27),(18,29),(11,27),(7,20),(10,13)],'#79c9ed');d.rectangle((11,17,13,22),fill='#e0f8ff')
 elif name=='sparkles':poly([(16,2),(20,11),(29,16),(20,20),(16,29),(12,20),(3,16),(12,11)],'#ffda78')
 elif name=='snowflake':
  for a in range(0,360,60):d.line((16,16,16+int(12*math.cos(math.radians(a))),16+int(12*math.sin(math.radians(a)))),fill='#75b6e2',width=3)
 elif name=='footprints':
  for x,y in [(9,7),(21,16)]:d.rectangle((x-3,y,x+3,y+10),fill='#bd936f',outline=o);d.rectangle((x-2,y+12,x+2,y+15),fill='#bd936f')
 elif name=='coffee':poly([(5,10),(23,10),(23,26),(5,26)],'#e7b58a');d.rectangle((23,13,29,21),outline=o,width=2);d.rectangle((7,12,21,14),fill='#8c5948')
 elif name=='pin':poly([(10,3),(22,3),(27,9),(27,17),(16,30),(5,17),(5,9)],'#ee91aa');d.rectangle((12,9,20,17),fill='#fff1e8')
 elif name in ('map','quest'):poly([(4,5),(12,7),(20,4),(28,6),(28,27),(20,25),(12,28),(4,26)],'#f6d99a');d.line((9,12,23,12),fill=o);d.line((9,17,23,17),fill=o);d.line((9,22,18,22),fill=o)
 else:poly([(10,3),(22,3),(29,10),(29,22),(22,29),(10,29),(3,22),(3,10)],'#a9d8ef');poly([(21,8),(18,19),(10,24),(13,13)],'#ee9eae')
 if name=='flower':
  for x,y in [(10,9),(16,5),(22,9),(16,15)]:d.rectangle((x-4,y-4,x+4,y+4),fill='#efa9c8',outline=o)
  d.rectangle((13,8,19,14),fill='#ffdb76')
 im.save(p/(name+'.png'))
