import cv2,numpy as np,json,os
from faces import *
OVR=json.load(open('overrides.json')) if os.path.exists('overrides.json') else {}
def blush_near(im,box,eyes):
  x0,y0,x1,y1=box
  ex0=max(0,x0-75);ex1=min(512,x1+75);ey0=max(0,y0-15);ey1=min(512,y1+45)
  reg=im[ey0:ey1,ex0:ex1].astype(int)
  a=reg[:,:,3];q=(reg[:,:,:3]//12)
  key=q[:,:,0]*10000+q[:,:,1]*100+q[:,:,2]
  lum=reg[:,:,:3].mean(2)
  vals,cnt=np.unique(key[(a>200)&(lum>70)],return_counts=True)
  major=set(vals[np.argsort(-cnt)[:1]])
  out=[]
  for v in vals:
    if v in major: continue
    msk=((key==v)&(a>200)).astype(np.uint8)
    if msk.sum()<150: continue
    msk=cv2.morphologyEx(msk,cv2.MORPH_CLOSE,np.ones((3,3),np.uint8))
    n,l,st,cen=cv2.connectedComponentsWithStats(msk,8)
    for i in range(1,n):
      x,y,w,h,ar=st[i]
      if not(150<ar<4000 and 1.1<w/max(h,1)<3.4 and h>=10): continue
      if x==0 or y==0 or x+w>=reg.shape[1] or y+h>=reg.shape[0]: continue
      if ar/(w*h)<0.62: continue
      b,g,r=[reg[:,:,k][l==i].mean() for k in range(3)]
      if not((r>200 and r-g>25 and r>=b-10) or min(r,g,b)>198): continue
      cx=cen[i][0]+ex0;cy=cen[i][1]+ey0
      if eyes[0][0]+12<cx<eyes[1][0]-12: continue
      if cy<min(e[1] for e in eyes)-12: continue
      out.append([int(x+ex0),int(y+ey0),int(x+ex0+w),int(y+ey0+h)])
  return out
res={}
for f in fs:
  n=os.path.basename(f);im=load(f);lab,C=comps(im)
  o=OVR.get(n)
  if o=='none': res[n]=[];continue
  faces=[]
  if isinstance(o,list):   # manual boxes
    for bx in o:
      cs=[c for c in C if bx[0]<=c['cx']<=bx[2] and bx[1]<=c['cy']<=bx[3]]
      ecs=sorted(cs,key=lambda c:c['cy'])
      faces.append(dict(box=bx,comps=[c['i'] for c in cs],eyes=[[bx[0]+ (bx[2]-bx[0])*0.2,bx[1]+(bx[3]-bx[1])*.35],[bx[0]+(bx[2]-bx[0])*0.8,bx[1]+(bx[3]-bx[1])*.35]],manual=True))
  else:
    for sc,p,q,m in find_faces(C):
      cs=[p,q,m]
      bx=[min(c['x'] for c in cs),min(c['y'] for c in cs),max(c['x']+c['w'] for c in cs),max(c['y']+c['h'] for c in cs)]
      # brows / extra bits just above eyes
      for c in C:
        if c in cs: continue
        if bx[0]-8<=c['cx']<=bx[2]+8 and bx[1]-40<=c['cy']<=bx[3]+4 and c['a']<1200 and c['w']<60:
          ci=(lab==c['i']).astype(np.uint8);cn,_=cv2.findContours(ci,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)
          filled=sum(cv2.contourArea(x) for x in cn)
          if filled>c['a']*1.8: continue   # ring = fruit/leaf outline, not a brow
          cs.append(c)
      bx=[min(c['x'] for c in cs),min(c['y'] for c in cs),max(c['x']+c['w'] for c in cs),max(c['y']+c['h'] for c in cs)]
      faces.append(dict(box=bx,comps=[c['i'] for c in cs],eyes=[[p['cx'],p['cy']],[q['cx'],q['cy']]],mouth=[m['cx'],m['cy']],score=round(sc,2)))
  ex=OVR.get(n+'@extra')
  if ex:
    for bx in ex:
      cs=[c for c in C if bx[0]<=c['cx']<=bx[2] and bx[1]<=c['cy']<=bx[3]]
      faces.append(dict(box=bx,comps=[c['i'] for c in cs],eyes=[[bx[0]+(bx[2]-bx[0])*0.15,bx[1]+(bx[3]-bx[1])*.3],[bx[0]+(bx[2]-bx[0])*0.85,bx[1]+(bx[3]-bx[1])*.3]],manual=True))
  for fc in faces:
    fc['blush']=blush_near(im,fc['box'],fc['eyes'])
  if faces and OVR.get(n+'@blush'): faces[0]['blush']+=OVR[n+'@blush']
  res[n]=faces
json.dump(res,open('faces2.json','w'),indent=0)
print('noface:',[k for k,v in res.items() if not v]);print('multi:',[(k,len(v)) for k,v in res.items() if len(v)>1])
