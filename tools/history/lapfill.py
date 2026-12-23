import cv2,numpy as np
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
