import cv2,numpy as np,glob,os,json,sys
from PIL import Image,ImageDraw
def detached(a,frac=0.04):
  m=(a>20).astype(np.uint8)
  n,l,st,_=cv2.connectedComponentsWithStats(m,8)
  if n<=2: return np.zeros_like(m,bool),[]
  big=st[1:,4].max()
  rm=[i for i in range(1,n) if st[i,4]<frac*big]
  return np.isin(l,rm),[(int(st[i,0]),int(st[i,1]),int(st[i,2]),int(st[i,3])) for i in rm]
if __name__=='__main__':
  hits=[]
  for f in sorted(glob.glob('out/bodies/*.png')):
    im=np.array(Image.open(f));r,boxes=detached(im[:,:,3])
    if boxes: hits.append((os.path.basename(f)[:-4],boxes))
  print(len(hits));[print(h[0],len(h[1])) for h in hits]
  T=170;cols=8;s=Image.new('RGB',(cols*T,((len(hits)+cols-1)//cols)*(T+14)),(230,230,230));d=ImageDraw.Draw(s)
  for i,(n,boxes) in enumerate(hits):
    im=Image.open(f'out/bodies/{n}.png');dd=ImageDraw.Draw(im)
    for x,y,w,h in boxes: dd.rectangle((x-3,y-3,x+w+3,y+h+3),outline=(255,0,0,255),width=5)
    im=im.resize((T,T));x=(i%cols)*T;y=(i//cols)*(T+14);s.paste(im,(x,y),im);d.text((x,y+T),n[:26],fill=0)
  s.save('strip.png')
