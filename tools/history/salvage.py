import numpy as np,cv2
from PIL import Image
import cv2
import os
src='out/bodies_pre_salvage.png'
if not os.path.exists(src):
  import shutil;shutil.copy('out/bodies/savannah_5855077.png',src)
im=np.array(Image.open(src))
out=im.copy()
out[365:]=0                       # grass block
n,l,st,_=cv2.connectedComponentsWithStats((out[:,:,3]>0).astype(np.uint8),8)
big=np.argmax(st[1:,4])+1
out[(l!=big)&(l>0)]=0             # tufts (now detached)
# trunk keeps its side outlines; close the bottom with a rounded black cap (drawn 4x for AA)
S=4;cap=np.zeros((512*S,512*S),np.uint8)
cv2.rectangle(cap,(316*S,358*S),(418*S,382*S),255,-1)
cap=cv2.resize(cap,(512,512),interpolation=cv2.INTER_AREA)
# round the two bottom corners
mask=np.zeros((512*S,512*S),np.uint8);r=9*S
cv2.rectangle(mask,(316*S,0),(418*S,382*S-r),255,-1);cv2.rectangle(mask,(316*S+r,0),(418*S-r,382*S),255,-1)
cv2.circle(mask,(316*S+r,382*S-r),r,255,-1);cv2.circle(mask,(418*S-r,382*S-r),r,255,-1)
mask=cv2.resize(mask,(512,512),interpolation=cv2.INTER_AREA)
band=np.zeros((512,512),bool);band[364:383,310:425]=True
al=(mask.astype(float)/255)
out[band,:3]=0;out[band,3]=(al[band]*255).astype(np.uint8)
# blend the original trunk pixels above the cap
Image.fromarray(out).save('out/bodies/savannah_5855077.png')
