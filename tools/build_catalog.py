import json,re,numpy as np
from PIL import Image
exec(open('species2.py').read())
anch=json.load(open('out/face-anchors.json'));idle=json.load(open('out/idle-meta.json'))
B=['forest','orchard','swamp','desert','savannah','zen','alpine','tropical']
import os,cv2
wa=json.load(open('out_w/face-anchors.json')); wmeta=json.load(open('out_w/idle-meta.json')) if os.path.exists('out_w/idle-meta.json') else {}
wmist=json.load(open('out_w/mist.json')) if os.path.exists('out_w/mist.json') else {}
ICONDIR={'biome-icon','event-icon','season-icon','ui-icon','decor','weather-icon','status-icon'}
def base_x(k):
  a=np.array(Image.open(f'out/bodies/{k}.png'))[:,:,3]>40
  ys=np.nonzero(a.any(1))[0];y1=ys.max();y0=ys.min();band=a[max(y0,int(y1-(y1-y0)*0.08)):y1+1]
  xs=np.nonzero(band.any(0))[0];return round(float((xs.min()+xs.max())/2),1)
def mist_anchor(k,faces):
  # a spot well inside the crown, away from the face and the trunk: mistletoe hangs there cleanly
  a=(np.array(Image.open(f'out/bodies/{k}.png'))[:,:,3]>200).astype(np.uint8)
  ys,xs=np.nonzero(a); y0,y1=ys.min(),ys.max()
  m=a.copy(); m[int(y0+(y1-y0)*0.62):]=0
  for f in faces:
    r=f['eyeSpan']*0.75; yy,xx=np.mgrid[0:a.shape[0],0:a.shape[1]]; m[((xx-f['cx'])/1.25)**2+((yy-f['cy'])/0.9)**2<r*r]=0
  d=cv2.distanceTransform(m,cv2.DIST_L2,5)
  y,x=np.unravel_index(np.argmax(d),d.shape)
  return [int(x),int(y),round(float(d[y,x]),1)]
def nocolon(t):  # player-facing text: no colons
  return re.sub(r':\s+(\w)',lambda m:'. '+m.group(1).upper(),t)
RAR={'common':'common','pioneer':'uncommon','shade':'uncommon','alone':'uncommon','host':'rare','water':'rare','rare':'legendary'}
PRICE=dict(common=100,uncommon=300,rare=600,legendary=1000)   # a sap drop is worth a tenth of this
out=[]
for k,v in list(S.items())+list(OTHER.items()):
  role,name,sci,biome,size,leaf,native,blurb=v
  if k in SHRUB: role='shrub'
  e=dict(id=k,role=role,name=name,sci=sci,biome=biome,size=size,leaf=leaf,native=native,blurb=nocolon(blurb),
    faces=[{kk:f[kk] for kk in ('cx','cy','eyeSpan')} for f in anch[k]],idle=idle[k],bbox=list(Image.open(f'out/bodies/{k}.png').getbbox()),baseX=base_x(k),
    src=k.rsplit('_',1)[0] if k.endswith(('_a','_b')) else k,dir='icons' if role in ICONDIR else 'trees',art=True)
  if k in TEMP: e['temp']=list(TEMP[k])
  if role in ('entity','shrub'):
    if sci.split()[0] in CONIFER_GENERA: e['cone']=True
    if k in FRUIT: e['fruit']=FRUIT[k]
  if k in FACE_ADD and not e['faces']:
    e['faces']=[dict(FACE_ADD[k])]; by=e['bbox'][3]; e['idle']['faceOffsetB']=[[0,round((by-FACE_ADD[k]['cy'])*0.028,1)]]
  if k in FACE_TWEAK and e.get('faces'):
    tw=FACE_TWEAK[k]
    for f in e['faces']: f['cy']+=tw['dy']; f['eyeSpan']*=tw['scale']
  if role=='weed': e['dir']='weeds'
  if role in ('entity','shrub') and k not in NO_MISTLETOE: e['mist']=mist_anchor(k,e['faces'])
  if leaf=='deciduous' and k in wa and k in wmeta and k not in WINTER_SKIP:
    e['winter']=dict(faces=[{kk:f[kk] for kk in ('cx','cy','eyeSpan')} for f in wa[k]],faceOffsetB=wmeta[k]['faceOffsetB'],mist=wmist.get(k))
  if k in CERT: e['certainty']=CERT[k]; e['certaintyWhy']=WHY.get(k,'named by the file')
  if k in ECO:
    e['eco']=ECO[k]; t=ECO[k]
    e['rarity']='legendary' if t.startswith('age:') else 'rare' if t.startswith('near:') else RAR.get(t,'common')
    if k in RARE_OVR: e['rarity']=RARE_OVR[k]
  if k in ALT: e['alt']=ALT[k]
  if k in FALL: e['fall']=FALL[k]
  if k in KIND: e['kind']=KIND[k]
  out.append(e)
for b,lst in WANT.items():
  for n,s in lst:
    out.append(dict(id='want:'+re.sub(r'[^a-z0-9]+','-',n.lower()).strip('-'),role='wanted' if b!='shrubs' else 'wanted-shrub',name=n,sci=s,biome=b if b!='shrubs' else 'any',art=False))
mult=dict(forest=1,orchard=1.6,swamp=2,desert=2.2,savannah=2.6,zen=3.2,alpine=4,tropical=5)
for b in B:
  es=sorted([e for e in out if e['role'] in('entity','shrub') and e['biome']==b],key=lambda e:(e['size'],e['name']))
  for i,e in enumerate(es): e['price']=PRICE[e.get('rarity','common')]; e['rank']=i
json.dump(out,open('catalog.json','w'),indent=1)
from collections import Counter
print(len(out),Counter(e.get('rarity') for e in out if e.get('rarity')))
print([e['blurb'] for e in out if ':' in e.get('blurb','')])
