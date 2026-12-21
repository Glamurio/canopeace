import numpy as np,cv2,json
from PIL import Image
K3=np.ones((3,3),np.uint8)
def save(arr,name): Image.fromarray(arr).save(f'out/bodies/{name}.png')
def recenter(arr,mask):
  """place masked part into a fresh 512 canvas: same scale, horizontally centred, same baseline"""
  out=np.zeros_like(arr);ys,xs=np.nonzero(mask);x0,x1=xs.min(),xs.max()
  dx=int(round(256-(x0+x1)/2));src=arr.copy();src[~mask]=0
  M=np.float32([[1,0,dx],[0,1,0]]);out=cv2.warpAffine(src,M,(512,512),flags=cv2.INTER_NEAREST,borderValue=(0,0,0,0))
  return out,dx
anch=json.load(open('out/face-anchors.json'))
new={}
# ---- cypress: two separate components ----
im=np.array(Image.open('out/bodies/cypress_7160172.png'))
n,l,st,_=cv2.connectedComponentsWithStats((im[:,:,3]>0).astype(np.uint8),8)
parts=sorted(range(1,n),key=lambda i:st[i,0])
for k,i in enumerate(parts):
  out,dx=recenter(im,l==i);nm=f'cypress_7160172_{"ab"[k]}';save(out,nm)
  fc=[dict(f,cx=f['cx']+dx) for f in anch['cypress_7160172'] if st[i,0]<=f['cx']<=st[i,0]+st[i,2]]
  new[nm]=fc
# ---- pine pair: orange (front) + green (back, partly occluded) ----
im=np.array(Image.open('out/bodies/pine_5415075.png'));A=im[:,:,3];rgb=im[:,:,:3].astype(int);lum=rgb.mean(2)
nonblack=((lum>80)&(A>128)).astype(np.uint8)
def flood(seeds):
  m=np.zeros((514,514),np.uint8)
  for s_ in seeds: cv2.floodFill(nonblack.copy(),m,s_,1,flags=8|(255<<8)|cv2.FLOODFILL_MASK_ONLY)
  m=(m[1:-1,1:-1]>0).astype(np.uint8);cn,_=cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)
  f=np.zeros_like(m);cv2.drawContours(f,cn,-1,1,-1);return f.astype(bool)
ofill=flood([(120,300),(60,330),(140,470),(230,330)])
gfill=flood([(300,200),(250,150),(400,250),(330,430)])
# berries (red blobs incl. their outline) -> owner by which fill they overlap most when dilated
red=((rgb[:,:,0]>220)&(rgb[:,:,1]<140)&(A>128)).astype(np.uint8)
n,l,st,_=cv2.connectedComponentsWithStats(red,8)
for i in range(1,n):
  if st[i,4]>1500: continue   # trunks, not berries
  b=cv2.dilate((l==i).astype(np.uint8),K3,iterations=10).astype(bool)&(A>0)
  cx=st[i,0]+st[i,2]/2;cy=st[i,1]+st[i,3]/2
  (ofill if (cx<240 and cy>150) else gfill)[b]=True
ofill&=~gfill|ofill  # orange wins where it is in front
orange=cv2.dilate(ofill.astype(np.uint8),K3,iterations=9).astype(bool)&(A>0)&(ofill|(lum<100))
out,dx=recenter(im,orange);save(out,'pine_5415075_a')
new['pine_5415075_a']=[dict(f,cx=f['cx']+dx) for f in anch['pine_5415075'] if f['cx']<200]
# green: right half as drawn; left half = visible green fill, else mirrored right half
gs=cv2.dilate(gfill.astype(np.uint8),K3,iterations=9).astype(bool)&(A>0)&~cv2.dilate(ofill.astype(np.uint8),K3,iterations=1).astype(bool)
ys,xs=np.nonzero(gs);top=ys.min();ax=xs[ys<top+6].mean()
DARK=np.array([151,185,92]);LIGHT=np.array([169,199,100])
bx=[];by=[]
for y in range(top+10,380):
  row=rgb[y];ins=np.nonzero(gfill[y]&(np.arange(512)<ax))[0]
  li=[x for x in ins if np.abs(row[x]-LIGHT).sum()<20];di=[x for x in ins if np.abs(row[x]-DARK).sum()<20]
  if li and di and min(li)>min(di): bx.append(min(li));by.append(y)
p=np.polyfit(by,bx,2)
G=np.zeros_like(im)
near_or=cv2.dilate(orange.astype(np.uint8),K3,iterations=14).astype(bool)
X=np.arange(512)
for y in range(512):
  right=(X>=ax)&gs[y];G[y,right]=im[y,right]
  left=X<ax
  xs_=np.clip(np.round(2*ax-X).astype(int),0,511)
  mir=np.where((gs[y,xs_]&(xs_>=ax))[:,None],im[y,xs_],0)
  vis=gfill[y]&~ofill[y]&left
  for x in np.nonzero(left)[0]:
    if gs[y,x] and not orange[y,x] and (y<150 or (x>ax-60 and not near_or[y,x])): G[y,x]=im[y,x]
    elif mir[x,3]>0:
      c=mir[x].copy();cc=c[:3].astype(int)
      if np.abs(cc-LIGHT).sum()<40 or np.abs(cc-DARK).sum()<40: c[:3]=DARK if x<np.polyval(p,y) else LIGHT
      G[y,x]=c
out,dx=recenter(G,G[:,:,3]>0);save(out,'pine_5415075_b')
new['pine_5415075_b']=[dict(f,cx=f['cx']+dx) for f in anch['pine_5415075'] if f['cx']>=200]
for k in ('cypress_7160172','pine_5415075'): anch.pop(k)
anch.update(new);json.dump(anch,open('out/face-anchors.json','w'),indent=1)
print(new)
