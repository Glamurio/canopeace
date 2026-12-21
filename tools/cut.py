import cv2,numpy as np,json,os
from faces import fs,load,comps
res=json.load(open('faces2.json'))
os.makedirs('out/bodies',exist_ok=True);os.makedirs('out/faces',exist_ok=True)
anchors={}
K3=np.ones((3,3),np.uint8)
for f in fs:
  n=os.path.basename(f);stem=os.path.splitext(n)[0];im=load(f)
  a=im[:,:,3];lum=im[:,:,:3].astype(int).mean(2)
  dark=((lum<70)&(a>128)).astype(np.uint8)
  nn,lab,st,_=cv2.connectedComponentsWithStats(dark,8)
  big=np.argmax(st[1:,4])+1
  outline=(lab==big)
  mask=np.zeros((512,512),np.uint8);faces=[]
  near_all=cv2.dilate(outline.astype(np.uint8),K3,iterations=2)>0
  for k,fc in enumerate(res[n]):
    m=np.zeros_like(mask)
    for i in fc['comps']:
      ci=(lab==i).astype(np.uint8)
      cnts,_=cv2.findContours(ci,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)
      cv2.drawContours(m,cnts,-1,1,-1)
    m=cv2.dilate(m,K3,iterations=3)
    for (x0,y0,x1,y1) in fc['blush']:
      x0-=3;y0-=3;x1+=3;y1+=3
      sub=im[y0:y1,x0:x1,:3].astype(int)
      cc=im[(y0+y1)//2-2:(y0+y1)//2+3,(x0+x1)//2-2:(x0+x1)//2+3,:3].reshape(-1,3).astype(int)
      col=np.median(cc,0)
      diff=(np.abs(sub-col).sum(2)<60).astype(np.uint8)
      n2,l2,st2,_=cv2.connectedComponentsWithStats(diff,8)
      if n2>1:
        k2=np.argmax(st2[1:,4])+1; diff=(l2==k2)
      bm=np.zeros_like(mask);bm[y0:y1,x0:x1]=diff
      bm=cv2.dilate(bm,K3,iterations=2)
      m|=bm
    near=cv2.dilate(outline.astype(np.uint8),K3,iterations=2)>0
    m[outline]=0; m[a<128]=0
    mask|=m
    ys,xs=np.nonzero(m)
    bx=[int(xs.min()),int(ys.min()),int(xs.max())+1,int(ys.max())+1]
    e=fc['eyes'];cx=(e[0][0]+e[1][0])/2;cy=(e[0][1]+e[1][1])/2;span=e[1][0]-e[0][0]
    crop=im[bx[1]:bx[3],bx[0]:bx[2]].copy();crop[:,:,3]=np.where(m[bx[1]:bx[3],bx[0]:bx[2]]>0,crop[:,:,3],0)
    cv2.imwrite(f'out/faces/{stem}__{k}.png',crop)
    faces.append(dict(cx=round(cx,1),cy=round(cy,1),eyeSpan=round(span,1),box=bx,blush=len(fc['blush'])>0))
  body=im.copy()
  if mask.any():
    src=((mask>0)|(a<200)|(lum<110)).astype(np.uint8)  # zeros = opaque unmasked = colour sources
    _,labels=cv2.distanceTransformWithLabels(src,cv2.DIST_L2,cv2.DIST_MASK_PRECISE,labelType=cv2.DIST_LABEL_PIXEL)
    zs=np.argwhere(src==0)
    ys,xs=np.nonzero(mask)
    L=labels[ys,xs]-1
    body[ys,xs,:3]=im[zs[L,0],zs[L,1],:3]
    E=(mask>0)&near_all&(lum<150)
    light=(mask>0)&~E&(lum>150)
    if E.any() and light.any():
      Lref=np.median(lum[light])
      t=np.clip(lum[E]/Lref,0,1)[:,None]
      body[E,:3]=(body[E,:3].astype(float)*t).astype(np.uint8)
  if '/mine/' in f:
    body[:,:,3]=np.where(body[:,:,3]<16,0,body[:,:,3]); body[body[:,:,3]==0]=0
  cv2.imwrite(f'out/bodies/{stem}.png',body)
  anchors[stem]=faces
json.dump(anchors,open('out/face-anchors.json','w'),indent=1)
