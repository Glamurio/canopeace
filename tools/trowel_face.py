# Trowel cursor: body turned so the blade points top-left, but the face pasted back upright.
import cv2,numpy as np,faces
from PIL import Image
from lapfill import laplace_fill
K=lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,2*r+1))
src=cv2.imread('assets2/tools/trowel.png',cv2.IMREAD_UNCHANGED)
lab,C=faces.comps(src)
from scipy.ndimage import binary_fill_holes
facem=np.isin(lab,[2,4])|binary_fill_holes(lab==3)
hsv=cv2.cvtColor(src[:,:,:3],cv2.COLOR_BGR2HSV)
pink=((hsv[:,:,0]>=160)|(hsv[:,:,0]<=6))&(hsv[:,:,1]>50)&(hsv[:,:,2]>180)&(src[:,:,3]>200)
cx,cy=(124.6+216.6)/2,(294.3+386.2)/2
yy,xx=np.mgrid[0:512,0:512]; near=(xx-cx)**2+(yy-cy)**2<150**2
pink&=near
n,pl,ps,_=cv2.connectedComponentsWithStats(pink.astype(np.uint8),8)
pink=np.isin(pl,[i for i in range(1,n) if ps[i,4]>40])
patch_m=cv2.dilate((facem|pink).astype(np.uint8),K(2)).astype(bool)&(src[:,:,3]>0)
a=src[:,:,3]>10; lum=src[:,:,:3].astype(int).mean(2)
known=a&~patch_m&(lum>70)
# nearest-colour fill keeps the two lavender tones' sharp edge running through
dist,lbl=cv2.distanceTransformWithLabels((~known).astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL)
ky,kx=np.nonzero(known); idx=np.zeros(lbl.max()+1,int); 
zero_y,zero_x=np.nonzero(known)
lab_at=lbl[zero_y,zero_x]; py=np.zeros(lbl.max()+1,int); px=np.zeros(lbl.max()+1,int); py[lab_at]=zero_y; px[lab_at]=zero_x
body=src.copy(); hy,hx=np.nonzero(patch_m); l=lbl[hy,hx]; body[hy,hx]=src[py[l],px[l]]; body[~a]=0
patch=np.zeros_like(src); patch[patch_m]=src[patch_m]
P=Image.fromarray(cv2.cvtColor(patch,cv2.COLOR_BGRA2RGBA))
B=Image.fromarray(cv2.cvtColor(body,cv2.COLOR_BGRA2RGBA))
def rot(im,deg):
  big=Image.new('RGBA',(724,724),(0,0,0,0)); big.alpha_composite(im,(106,106))
  return big.rotate(deg,resample=Image.BICUBIC)
R=rot(B,-90)
mark=Image.new('RGBA',(512,512),(0,0,0,0)); mark.putpixel((int(cx),int(cy)),(255,0,0,255)); M=rot(mark,-90)
my,mx=np.unravel_index(np.argmax(np.array(M)[:,:,3]),(724,724))
# face patch: centred on the face, turned upright (the art draws it tilted 45 deg clockwise)
Pc=Image.new('RGBA',(300,300)); Pc.alpha_composite(P.crop((int(cx)-150,int(cy)-150,int(cx)+150,int(cy)+150)))
Pu=Pc.rotate(45,resample=Image.BICUBIC)
R.alpha_composite(Pu,(int(mx)-150,int(my)-150))
bb=R.getbbox(); R=R.crop(bb); S=max(R.size); out=Image.new('RGBA',(S,S)); out.alpha_composite(R,((S-R.width)//2,(S-R.height)//2))
out.save('cur_trowel.png')
