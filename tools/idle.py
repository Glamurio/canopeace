import cv2,numpy as np,glob,os,json
PAD=12;S=2
anch=json.load(open('out/face-anchors.json'))
os.makedirs('out/idle',exist_ok=True)
meta={}
def prem(im):
  f=im.astype(np.float32);f[:,:,:3]*=f[:,:,3:4]/255;return f
def unprem(f):
  f=np.clip(f,0,255);a=f[:,:,3:4];rgb=np.where(a>0.5,f[:,:,:3]*255/np.maximum(a,1e-3),0)
  out=np.concatenate([np.clip(rgb,0,255),a],2);return (out+0.5).astype(np.uint8)
import shutil;shutil.rmtree('out/idle',ignore_errors=True);os.makedirs('out/idle')
for f in sorted(glob.glob('out/bodies/*.png')):
  stem=os.path.basename(f)[:-4];im=cv2.imread(f,cv2.IMREAD_UNCHANGED)
  im=cv2.copyMakeBorder(im,PAD,PAD,PAD,PAD,cv2.BORDER_CONSTANT,value=(0,0,0,0))
  N=im.shape[0]
  ys,xs=np.nonzero(im[:,:,3]>20);top,base=ys.min(),ys.max();H=base-top;cxm=(xs.min()+xs.max())/2
  P=cv2.resize(prem(im),(N*S,N*S),interpolation=cv2.INTER_CUBIC)
  sway=0.0; sq=0.028; st=0.0
  def warp(sway,sq,st):
    yy,xx=np.mgrid[0:N*S,0:N*S].astype(np.float32)/S
    h=np.clip((base-yy)/H,0,1)
    # inverse map: output (x,y) samples source
    ys_=base-(base-yy)/(1-sq)
    xs_=cxm+(xx-cxm)/(1+st*h)-sway*h*h
    return cv2.remap(P,(xs_*S).astype(np.float32),(ys_*S).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT,borderValue=(0,0,0,0))
  def down(F): return unprem(cv2.resize(F,(N,N),interpolation=cv2.INTER_AREA))
  A=down(warp(0,0,0)); B=down(warp(0,sq,0))
  cv2.imwrite(f'out/idle/{stem}.png',np.concatenate([A,B],1))
  fb=[]
  for fc in anch.get(stem,[]):
    x=fc['cx']+PAD;y=fc['cy']+PAD;h=min(max((base-y)/H,0),1)
    yB=base-(base-y)*(1-sq);xB=cxm+(x-cxm)*(1+st*h)+sway*h*h
    fb.append([round(xB-x,2),round(yB-y,2)])
  meta[stem]=dict(pad=PAD,frame=N,faceOffsetB=fb,squash=sq)
json.dump(meta,open('out/idle-meta.json','w'),indent=1)
