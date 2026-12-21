import cv2,numpy as np,glob,os,json
A=os.environ.get('ASSETS','/home/claude/work/assets2/')
fs=sorted(glob.glob(A+'trees/*.png'))+sorted(glob.glob(A+'trees/*.webp'))+sorted(glob.glob(A+'icons/*.png'))+sorted(glob.glob(A+'weeds/*.png'))+sorted(glob.glob(A+'tools/*.png'))
def load(f):
  im=cv2.imread(f,cv2.IMREAD_UNCHANGED)
  if im.shape[0]!=512: im=cv2.resize(im,(512,512),interpolation=cv2.INTER_AREA)
  return im
def comps(im):
  a=im[:,:,3];lum=im[:,:,:3].astype(int).mean(2)
  dark=((lum<70)&(a>128)).astype(np.uint8)
  n,lab,st,cen=cv2.connectedComponentsWithStats(dark,8)
  big=np.argmax(st[1:,4])+1
  C=[]
  for i in range(1,n):
    if i==big: continue
    x,y,w,h,ar=st[i]
    if 40<=ar<=4000 and w<110 and h<80: C.append(dict(i=int(i),x=int(x),y=int(y),w=int(w),h=int(h),a=int(ar),cx=float(cen[i][0]),cy=float(cen[i][1])))
  return lab,C
def score_face(p,q,m):
  dx=q['cx']-p['cx'];dy=abs(q['cy']-p['cy'])
  r=max(p['a'],q['a'])/min(p['a'],q['a'])
  mx=(p['cx']+q['cx'])/2;my=(p['cy']+q['cy'])/2
  sc=min(r,3)/2+dy/10+abs(m['cx']-mx)/10+abs(dx-120)/300
  same=lambda u,v: abs(u['a']-v['a'])<0.15*u['a'] and abs(u['w']-v['w'])<4 and abs(u['h']-v['h'])<4
  if same(p,m) and same(q,m): sc+=1
  return sc
def find_faces(C):
  faces=[];used=set()
  for _ in range(3):
    best=None
    for p in C:
      if p['i'] in used: continue
      for q in C:
        if q['i'] in used or q['cx']<=p['cx']: continue
        dx=q['cx']-p['cx'];dy=abs(q['cy']-p['cy'])
        if not(35<dx<230 and dy<16): continue
        if abs(p['h']-q['h'])>14 or max(p['a'],q['a'])/min(p['a'],q['a'])>3: continue
        mx=(p['cx']+q['cx'])/2;my=(p['cy']+q['cy'])/2
        for m in C:
          if m['i'] in used or m is p or m is q: continue
          if abs(m['cx']-mx)>dx*0.18 or not(-4<m['cy']-my<70) or m['w']>dx*1.1: continue
          sc=score_face(p,q,m)
          if best is None or sc<best[0]: best=(sc,p,q,m)
    if not best or (faces and best[0]>0.9): break
    faces.append(best);used|={best[1]['i'],best[2]['i'],best[3]['i']}
  return faces
