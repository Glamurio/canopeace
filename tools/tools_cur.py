import cv2,numpy as np,cairosvg,io,json,faces
from PIL import Image
from lapfill import laplace_fill
T='assets2/tools/'
def rgba(p): return cv2.imread(p,cv2.IMREAD_UNCHANGED)
K=lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,2*r+1))
# ---- watering can: split spray from can
can=rgba(T+'watering-can.png')
hsv=cv2.cvtColor(can[:,:,:3],cv2.COLOR_BGR2HSV); a=can[:,:,3]>10
lum=can[:,:,:3].astype(int).mean(2)
cyan=(hsv[:,:,0]>=88)&(hsv[:,:,0]<=103)&(hsv[:,:,1]>70)&(hsv[:,:,2]>200)&a
dark=(lum<70)&a
cyanish=(hsv[:,:,0]>=84)&(hsv[:,:,0]<=107)&(hsv[:,:,1]>45)
other=(can[:,:,3]>230)&(lum>110)&~cyanish
# everything around the water that is not next to the can's own colours (outline + anti-aliasing)
spray=cv2.dilate(cyan.astype(np.uint8),K(16)).astype(bool)&~cv2.dilate(other.astype(np.uint8),K(6)).astype(bool)
nocan=can.copy(); nocan[spray]=0
# re-close the outline where the stream used to cover it (spout head), 10 px like the rest of the art
R=other&~spray
ring=cv2.dilate(R.astype(np.uint8),K(10)).astype(bool)&~R&cv2.dilate(spray.astype(np.uint8),K(3)).astype(bool)
ringa=cv2.GaussianBlur(ring.astype(np.float32),(3,3),0)
add=ringa>0.02
nocan[add,:3]=0; nocan[add,3]=np.maximum(nocan[add,3],(np.clip(ringa[add]*1.6,0,1)*255).astype(np.uint8))
near=cv2.dilate(spray.astype(np.uint8),K(6)).astype(bool)
am=(nocan[:,:,3]>128).astype(np.uint8); cl=cv2.morphologyEx(am,cv2.MORPH_CLOSE,K(5)).astype(bool)
fill=cl&~am.astype(bool)&near; nocan[fill]=(0,0,0,255)
# drop leftovers: tiny detached bits
n,lab,st,_=cv2.connectedComponentsWithStats((nocan[:,:,3]>10).astype(np.uint8),8)
big=1+np.argmax(st[1:,4]); nocan[(lab!=big)&(lab>0)]=0
cv2.imwrite('can_nospray.png',nocan)
# ---- happy face for the pouring can (face is tilted -45 deg like the art)
lab0,C=faces.comps(can)
facec=[c for c in C if c['i'] in (3,4,5)]
hole=np.zeros(a.shape,bool)
for c in facec: hole|=(lab0==c['i'])
hole=cv2.dilate(hole.astype(np.uint8),K(2)).astype(bool)&a
known=a&~hole&~dark
filled=laplace_fill(can,hole,known)
def face_rgba(expr,span,ang):
  s=open(f'/home/claude/repo/public/art/expressions/{expr}.svg').read()
  sc=span/125*2
  im=Image.open(io.BytesIO(cairosvg.svg2png(bytestring=s.encode(),output_width=int(260*sc),output_height=int(140*sc)))).convert('RGBA')
  im=im.rotate(ang,resample=Image.BICUBIC,expand=True)
  return im.resize((im.width//2,im.height//2),Image.LANCZOS)
e1=(285.5,252.3);e2=(373.0,165.0);cx=(e1[0]+e2[0])/2;cy=(e1[1]+e2[1])/2
span=np.hypot(e2[0]-e1[0],e2[1]-e1[1]);ang=np.degrees(np.arctan2(-(e2[1]-e1[1]),e2[0]-e1[0]))
f=face_rgba('happy',span,ang)
pour=Image.fromarray(cv2.cvtColor(filled,cv2.COLOR_BGRA2RGBA))
pour.alpha_composite(f,(int(cx-f.width/2),int(cy-f.height/2)))
pour.save('can_pour.png')
# ---- orient every tool so its working end points to the top left
def rot(im,deg):  # deg counter-clockwise, keep 512 canvas with margin
  im=Image.fromarray(cv2.cvtColor(im,cv2.COLOR_BGRA2RGBA)) if isinstance(im,np.ndarray) else im
  big=Image.new('RGBA',(724,724),(0,0,0,0)); big.alpha_composite(im,(106,106))
  r=big.rotate(deg,resample=Image.BICUBIC)
  bb=r.getbbox(); r=r.crop(bb); S=max(r.size)
  out=Image.new('RGBA',(S,S),(0,0,0,0)); out.alpha_composite(r,((S-r.width)//2,(S-r.height)//2)); return out
out={
 'axe': Image.fromarray(cv2.cvtColor(rgba(T+'axe.png'),cv2.COLOR_BGRA2RGBA)).transpose(Image.FLIP_LEFT_RIGHT),
 'chainsaw': Image.fromarray(cv2.cvtColor(rgba(T+'chainsaw.png'),cv2.COLOR_BGRA2RGBA)).transpose(Image.FLIP_LEFT_RIGHT),
 'trowel': rot(rgba(T+'trowel.png'),-90),
 'watering-can': rot(nocan,-45),
 'watering-can-pour': pour,
}
for k,im in out.items(): im.save(f'cur_{k}.png')
s=Image.new('RGBA',(5*260,260),(236,244,232,255))
for i,k in enumerate(out):
  im=out[k].copy(); im.thumbnail((250,250)); s.alpha_composite(im,(i*260+5,5))
s.save('qa_tools.png')
