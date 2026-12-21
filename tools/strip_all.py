import numpy as np,glob
from PIL import Image
from strip import detached
for f in sorted(glob.glob('out/bodies/*.png')):
  im=np.array(Image.open(f));r,boxes=detached(im[:,:,3])
  if boxes: im[r]=0;Image.fromarray(im).save(f);print('stripped',f.split('/')[-1],len(boxes))
