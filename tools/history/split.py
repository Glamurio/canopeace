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
anch.pop('cypress_7160172',None)
anch.update(new);json.dump(anch,open('out/face-anchors.json','w'),indent=1)
print(new)
