import cairosvg,io,json,re
from PIL import Image
anch=json.load(open('out/face-anchors.json'))
def face_img(expr,scale,blush='#ffa1ac'):
  s=open(f'out/expr/{expr}.svg').read().replace('var(--blush,#ffa1ac)',blush)
  W=int(260*scale*2);H=int(140*scale*2)
  im=Image.open(io.BytesIO(cairosvg.svg2png(bytestring=s.encode(),output_width=W,output_height=H)))
  return im.resize((W//2,H//2),Image.LANCZOS)
def compose(stem,expr,blush='#ffa1ac'):
  b=Image.open(f'out/bodies/{stem}.png').convert('RGBA')
  for fc in anch[stem]:
    sc=fc['eyeSpan']/125;f=face_img(expr,sc,blush)
    b.alpha_composite(f,(int(fc['cx']-130*sc),int(fc['cy']-70*sc)))
  return b
if __name__=='__main__':
  ex=['neutral','happy','blush','sad','thirsty','dead','angry','sleepy','shocked','dizzy','wilted']
  rows=[('cactus_7160075','#ffa1ac'),('tree_2880298','#ffa1ac'),('pine_6248093','#ffffff'),('forest_789442','#ffa1ac')]
  T=150;s=Image.new('RGBA',(T*len(ex),T*len(rows)),(236,244,232,255))
  for r,(st,bl) in enumerate(rows):
    for c,e in enumerate(ex):
      im=compose(st,e,bl).resize((T,T),Image.LANCZOS);s.alpha_composite(im,(c*T,r*T))
  s.save('exprgrid.png')
