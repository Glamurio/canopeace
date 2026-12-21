# Mimosa: teal trunk -> the pack's two-tone trunk brown (#e4996d light / #d9864f shade), outline untouched
import numpy as np,cv2
from PIL import Image
p='out/bodies/flower_2595920.png'
im=np.array(Image.open(p)).astype(np.int32);rgb=im[:,:,:3];a=im[:,:,3]
hsv=cv2.cvtColor(rgb.astype(np.uint8),cv2.COLOR_RGB2HSV).astype(np.int32)
teal=(hsv[:,:,0]>=70)&(hsv[:,:,0]<=105)&(hsv[:,:,1]>60)&(a>0)
v=hsv[:,:,2].astype(float)
vals=v[teal];thr=np.median(vals)
LIGHT=np.array([228,153,109]);DARK=np.array([217,134,79])
# keep anti-aliased edge blends proportional: scale target by v/vref
out=rgb.copy().astype(float)
for m,c in ((teal&(v>=thr),LIGHT),(teal&(v<thr),DARK)):
  ref=np.median(v[m]) if m.any() else 255
  out[m]=np.clip(c[None,:]*(v[m]/ref)[:,None],0,255)
im[:,:,:3]=out.astype(np.int32)
Image.fromarray(im.astype(np.uint8)).save(p)
print('recoloured px',teal.sum())
