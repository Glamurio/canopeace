# tree7: three leaf arcs in the crown read as a second, sleeping face. Take them out.
import cv2,numpy as np
from lapfill import laplace_fill
p='out/bodies/tree7.png'; im=cv2.imread(p,cv2.IMREAD_UNCHANGED)
d=((im[:,:,:3].astype(int).mean(2)<110)&(im[:,:,3]>100)).astype(np.uint8)
n,l,st,c=cv2.connectedComponentsWithStats(d,8); h=np.zeros(d.shape,np.uint8)
for i in range(1,n):
  if any(abs(c[i][0]-x)<45 and abs(c[i][1]-y)<30 for x,y in((159,226),(374,212),(300,277))) and st[i,4]<2500: h[l==i]=1
h=cv2.dilate(h,np.ones((7,7),np.uint8)).astype(bool); a=im[:,:,3]>10
cv2.imwrite(p,laplace_fill(im,h&a,a&~h&~d.astype(bool)))
