import cv2,numpy as np,json,os
from faces import fs,load
res=json.load(open('faces2.json'))
os.makedirs('out/bodies',exist_ok=True);os.makedirs('out/faces',exist_ok=True)
K3=np.ones((3,3),np.uint8)
def laplace_fill(im,hole,known_ok,win_pad=14):
  """fill hole pixels with flat colours whose region boundaries are harmonically interpolated"""
  out=im.copy()
  n,lab,st,_=cv2.connectedComponentsWithStats(hole.astype(np.uint8),8)
  for i in range(1,n):
    x,y,w,h,_=st[i];x0=max(0,x-win_pad);y0=max(0,y-win_pad);x1=min(512,x+w+win_pad);y1=min(512,y+h+win_pad)
    H=(lab[y0:y1,x0:x1]==i);Kn=known_ok[y0:y1,x0:x1]&~H
    ring=cv2.dilate(H.astype(np.uint8),K3,iterations=6).astype(bool)&Kn
    if ring.sum()==0: continue
    rgb=im[y0:y1,x0:x1,:3].astype(np.int32)
    key=(rgb[:,:,0]//6)*10000+(rgb[:,:,1]//6)*100+(rgb[:,:,2]//6)
    vals,cnt=np.unique(key[ring],return_counts=True);order=np.argsort(-cnt)
    labs=[];tot=0
    for j in order:
      labs.append(vals[j]);tot+=cnt[j]
      if tot>0.96*cnt.sum() or len(labs)>=5: break
    cols=[np.median(rgb[(key==v)&Kn],0) for v in labs]
    # known pixels -> nearest label colour
    kc=rgb[Kn];d=np.stack([np.abs(kc-c).sum(1) for c in cols],1);kl=np.argmin(d,1)
    L=len(cols);W=np.zeros((L,)+H.shape,np.float32)
    for c in range(L):
      t=np.zeros(H.shape,np.float32);t[Kn]=(kl==c);W[c]=t
    free=H.copy()
    # Jacobi relaxation on hole pixels (non-known & non-hole stay fixed at 0 = outline/transparent)
    for _ in range(600):
      P=np.pad(W,((0,0),(1,1),(1,1)),mode='edge')
      avg=(P[:,:-2,1:-1]+P[:,2:,1:-1]+P[:,1:-1,:-2]+P[:,1:-1,2:])/4
      W[:,free]=avg[:,free]
    hl=np.argmax(W,0)
    C=np.array(cols,np.float32)
    full=rgb.astype(np.float32)
    full[H]=C[hl[H]]
    # 1px AA: average 3x3 over the hole only
    blur=cv2.blur(full,(3,3))
    edge=H&(cv2.dilate(hl.astype(np.uint8),K3)!=cv2.erode(hl.astype(np.uint8),K3))
    full[edge]=blur[edge]
    sub=out[y0:y1,x0:x1];sub[H,:3]=np.clip(full[H],0,255).astype(np.uint8)
  return out
anchors={}
for f in fs:
  n=os.path.basename(f);stem=os.path.splitext(n)[0];im=load(f)
  a=im[:,:,3];rgb=im[:,:,:3].astype(int);lum=rgb.mean(2);mx=rgb.max(2)
  dark=((lum<70)&(a>128)).astype(np.uint8)
  nn,lab,st,_=cv2.connectedComponentsWithStats(dark,8)
  big=np.argmax(st[1:,4])+1;outline=(lab==big)
  near_all=cv2.dilate(outline.astype(np.uint8),K3,iterations=2)>0
  mask=np.zeros((512,512),np.uint8);faces=[]
  for k,fc in enumerate(res[n]):
    m=np.zeros_like(mask)
    for i in fc['comps']:
      cn,_=cv2.findContours((lab==i).astype(np.uint8),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE);cv2.drawContours(m,cn,-1,1,-1)
    m=cv2.dilate(m,K3,iterations=3)
    for (x0,y0,x1,y1) in fc['blush']:
      x0-=6;y0-=6;x1+=6;y1+=6
      sub=rgb[y0:y1,x0:x1];ring=np.concatenate([sub[0],sub[-1],sub[:,0],sub[:,-1]])
      v,c=np.unique((ring//8).reshape(-1,3),axis=0,return_counts=True);bgc=v[np.argmax(c)]*8+4
      odd=(np.abs(sub-bgc).sum(2)>60)&(sub.mean(2)>150)&(sub.max(2)>200)
      col=np.median(sub[odd],0) if odd.sum()>20 else np.median(sub.reshape(-1,3),0)
      bm=np.zeros_like(mask);bm[y0:y1,x0:x1]=(np.abs(sub-col).sum(2)<70)|odd
      m|=cv2.dilate(bm,K3,iterations=2)
    m[outline]=0;m[a<128]=0
    mask|=m
    ys,xs=np.nonzero(m);bx=[int(xs.min()),int(ys.min()),int(xs.max())+1,int(ys.max())+1]
    e=fc['eyes'];cx=(e[0][0]+e[1][0])/2;cy=(e[0][1]+e[1][1])/2
    crop=im[bx[1]:bx[3],bx[0]:bx[2]].copy();crop[:,:,3]=np.where(m[bx[1]:bx[3],bx[0]:bx[2]]>0,crop[:,:,3],0)
    cv2.imwrite(f'out/faces/{stem}__{k}.png',crop)
    faces.append(dict(cx=round(cx,1),cy=round(cy,1),eyeSpan=round(e[1][0]-e[0][0],1),box=bx))
  body=im.copy()
  if mask.any():
    E=(mask>0)&near_all&(lum<150)      # outline AA pixels inside the mask: keep, re-tint later
    hole=(mask>0)&~E
    known=(a>200)&(mx>=60)&~(mask>0)
    body=laplace_fill(im,hole,known)
    if E.any():
      # re-tint: outline AA that blended with face colour -> blend with new fill
      fill=body[:,:,:3].astype(float)
      blur=cv2.blur(np.where(hole[:,:,None],fill,0),(7,7));wt=cv2.blur(hole.astype(float),(7,7))
      nb=blur/np.maximum(wt[:,:,None],1e-3)
      t=np.clip(lum/ max(lum[hole].max() if hole.any() else 255,1),0,1)[:,:,None]
      body[E,:3]=np.clip(nb[E]*t[E],0,255).astype(np.uint8)
  if f.endswith('.webp'):
    body[:,:,3]=np.where(body[:,:,3]<16,0,body[:,:,3]); body[body[:,:,3]==0]=0
  cv2.imwrite(f'out/bodies/{stem}.png',body)
  anchors[stem]=faces
json.dump(anchors,open('out/face-anchors.json','w'),indent=1)
