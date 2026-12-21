# Leafless winter bodies for deciduous trees: keep the trunk (and the branches joined to it),
# re-stroke a 10 px outline around what is left, and move the face onto the trunk.
import cv2,numpy as np,json,os,sys
K=lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,2*r+1))
anch=json.load(open('out/face-anchors.json'))
MIST={}
os.makedirs('out_w/bodies',exist_ok=True)
def winter(stem):
  im=cv2.imread(f'out/bodies/{stem}.png',cv2.IMREAD_UNCHANGED)
  a=im[:,:,3]>200; lum=im[:,:,:3].astype(int).mean(2); dark=(lum<70)&(im[:,:,3]>40); col=a&~dark
  hsv=cv2.cvtColor(im[:,:,:3],cv2.COLOR_BGR2HSV).astype(int)
  ys,xs=np.nonzero(im[:,:,3]>20); y0,y1=ys.min(),ys.max()
  # trunk palette from the colour at the very bottom (the trunk base)
  base=col.copy(); base[:y1-int((y1-y0)*0.10)]=False
  if base.sum()<30: base=col.copy(); base[:y1-int((y1-y0)*0.2)]=False
  hb=hsv[base]; hm=np.median(hb[:,0]); sm=np.median(hb[:,1])
  dh=np.minimum(np.abs(hsv[:,:,0]-hm),180-np.abs(hsv[:,:,0]-hm))
  trunkc=col&(dh<=9)&(np.abs(hsv[:,:,1]-sm)<95)
  # grow from the base: accept trunk-coloured pieces that touch what is accepted (through one outline width)
  n,lab,st,_=cv2.connectedComponentsWithStats(trunkc.astype(np.uint8),8)
  acc=np.zeros(n,bool); acc[np.unique(lab[base&trunkc])]=True; acc[0]=False
  for _ in range(12):
    reach=cv2.dilate(np.isin(lab,np.nonzero(acc)[0]).astype(np.uint8),K(8)).astype(bool)
    new=np.unique(lab[reach&trunkc]); new=new[(new>0)]
    new=[i for i in new if st[i,4]>=60 and not acc[i]]
    if not new: break
    acc[new]=True
  keep=np.isin(lab,np.nonzero(acc)[0])
  keep=cv2.morphologyEx(keep.astype(np.uint8),cv2.MORPH_CLOSE,K(3)).astype(bool)&col
  sil=cv2.dilate(keep.astype(np.uint8),K(10)).astype(bool)&(im[:,:,3]>20)
  sil=cv2.morphologyEx(sil.astype(np.uint8),cv2.MORPH_OPEN,K(4)).astype(bool)
  # ---- bare twigs drawn from every trunk top, in the art's own style (flat fill + 10 px outline)
  O=10
  basecol=np.median(im[base&trunkc][:,:3],0)
  fol=(im[:,:,3]>20)&~sil
  fy,fx=np.nonzero(fol) if fol.sum()>500 else np.nonzero(im[:,:,3]>20)
  ctop=fy.min(); ccx=(fx.min()+fx.max())/2; chw=max(40,(fx.max()-fx.min())/2)
  tips=[]
  cols=np.nonzero(keep.any(0))[0]
  tprof={x:np.argmax(keep[:,x]) for x in cols}
  # contiguous column runs = separate tops (arms)
  runs=np.split(cols,np.nonzero(np.diff(cols)>3)[0]+1)
  for r in runs:
    if len(r)<8: continue
    t=np.array([tprof[x] for x in r]); m=t.min()
    # local minima within 20 px of this run's top
    cand=[i for i in range(len(r)) if t[i]<=m+22 and t[i]==t[max(0,i-18):i+19].min()]
    sel=[]
    for i in cand:
      if all(abs(r[i]-r[j])>40 for j in sel): sel.append(i)
    for i in sel[:3]: tips.append((float(r[i]),float(t[i])))
  segs=[]
  def width_at(x,y):
    row=keep[min(int(y)+14,keep.shape[0]-1)]; xs=np.nonzero(row)[0]
    if not len(xs): return 16
    xs=xs[np.abs(xs-x)<80]; return (xs.max()-xs.min()) if len(xs) else 16
  rng=np.random.default_rng(abs(hash(stem))%2**32)
  for (x,y) in tips:
    if y-ctop<45: continue
    wa=width_at(x,y); single=len(tips)==1
    wb=float(np.clip(wa*(0.38 if single else 0.72),11,34))
    lean=np.clip((x-ccx)/chw,-1,1)*0.85
    dirs=[(lean-0.7,x-wa*0.18),(lean+0.7,x+wa*0.18)] if single else [(lean,x)]
    for d0,bx in dirs:
      L=float(np.clip(0.40*(y-ctop),26,105))
      a=-np.pi/2+d0
      # keep everything on the canvas
      for _ in range(8):
        x1,y1=bx+np.cos(a)*L,y+np.sin(a)*L
        if 28<x1<im.shape[1]-28 and y1>24: break
        L*=0.8
      segs.append(((bx,y+14),(x1,y1),wb,wb*0.66))
      for s_ in (-1,1):
        b=a+s_*(0.62+rng.uniform(-0.12,0.12)); l2=L*0.42
        ex,ey=x1+np.cos(b)*l2,y1+np.sin(b)*l2
        if not(24<ex<im.shape[1]-24 and ey>20): l2*=0.5; ex,ey=x1+np.cos(b)*l2,y1+np.sin(b)*l2
        segs.append(((x1,y1),(ex,ey),wb*0.6,wb*0.4))
  import cairocffi as cairo
  Hh,Ww=im.shape[:2]
  def draw(extra,color):
    surf=cairo.ImageSurface(cairo.FORMAT_ARGB32,Ww,Hh); c=cairo.Context(surf)
    c.set_source_rgb(*color); c.set_line_cap(cairo.LINE_CAP_ROUND)
    for (p,q,w0,w1) in segs:
      n=8
      for k in range(n):
        t0=k/n;t1=(k+1)/n
        c.set_line_width((w0+(w1-w0)*(t0+t1)/2)+2*extra)
        c.move_to(p[0]+(q[0]-p[0])*t0,p[1]+(q[1]-p[1])*t0); c.line_to(p[0]+(q[0]-p[0])*t1,p[1]+(q[1]-p[1])*t1); c.stroke()
    buf=np.frombuffer(surf.get_data(),np.uint8).reshape(Hh,Ww,4).copy()
    return buf[:,:,3]
  tw_out=draw(O,(0,0,0)); tw_fill=draw(0,(0,0,0))
  out=np.zeros_like(im)
  ao=tw_out>0; out[ao]=(0,0,0,0); out[ao,3]=tw_out[ao]
  sil_al=np.zeros(im.shape[:2],np.uint8)
  out[sil]=(0,0,0,255)
  out[keep]=im[keep]
  # inner dark details (bark lines) that sit inside the trunk stay as they were
  inner=dark&sil&~cv2.dilate((~sil).astype(np.uint8),K(5)).astype(bool)
  out[inner]=im[inner]
  # soft edge around the trunk
  al=cv2.GaussianBlur(sil.astype(np.float32),(3,3),0); edge=(al>0)&~sil
  out[edge,3]=np.maximum(out[edge,3],(al[edge]*255).astype(np.uint8))
  # twig fill on top (merges into the trunk at the joint)
  fa=tw_fill.astype(np.float32)/255
  for ch in range(3): out[:,:,ch]=(out[:,:,ch]*(1-fa)+basecol[ch]*fa).astype(np.uint8)
  out[:,:,3]=np.maximum(out[:,:,3],tw_fill)
  # face: biggest inscribed spot in the upper trunk
  faces=[]
  for fc in anch.get(stem,[])[:1]:
    d=cv2.distanceTransform(keep.astype(np.uint8),cv2.DIST_L2,5)
    yk=np.nonzero(keep)[0]; top=yk.min(); bot=yk.max()
    d2=d.copy(); d2[int(top+(bot-top)*0.75):]=0
    y,x=np.unravel_index(np.argmax(d2),d2.shape); r=d2[y,x]
    span=float(min(fc['eyeSpan'],max(44,(r-11)*2)))
    faces.append(dict(cx=float(x),cy=float(y-2),eyeSpan=span,box=fc['box']))
  cv2.imwrite(f'out_w/bodies/{stem}.png',out)
  MIST[stem]=[int(segs[0][1][0]),int(segs[0][1][1]+6),14] if segs else None
  return faces
if __name__=='__main__':
  ids=sys.argv[1:]
  A={}
  for s in ids: A[s]=winter(s)
  old=json.load(open('out_w/face-anchors.json')) if os.path.exists('out_w/face-anchors.json') and len(ids)<20 else {}
  old.update(A); json.dump(old,open('out_w/face-anchors.json','w'),indent=1)
  json.dump(MIST,open('out_w/mist.json','w'))
