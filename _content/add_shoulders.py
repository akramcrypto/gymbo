from PIL import Image
import numpy as np, json, os
os.chdir('/workspace/gym')
COLOR=(236,246,241)
def lineart(path, gain=1.35):
    im=Image.open(path).convert('L')
    a=np.array(im).astype(np.float32)
    alpha=np.clip((255-a)*gain,0,255).astype(np.uint8)
    h,w=alpha.shape
    out=Image.new('RGBA',(w,h),COLOR+(0,))
    out.putalpha(Image.fromarray(alpha))
    bb=out.getbbox()
    return out.crop(bb) if bb else out
def scale_h(im,h):
    return im.resize((round(im.width*h/im.height),h), Image.LANCZOS)
pairs={'0011':'seated-barbell-shoulder-press-large','0012':'dumbbell-shoulder-press-large','0003':'Shoulder-press-machine'}
added=[]
for eid,base in pairs.items():
    f1='/tmp/add/%s-1.png'%base; f2='/tmp/add/%s-2.png'%base
    if not (os.path.exists(f1) and os.path.exists(f2)):
        print('skip',eid); continue
    imgs=[lineart(f1), lineart(f2)]
    H=700
    imgs=[scale_h(i,H) if i.height>H else i for i in imgs]
    hh=max(i.height for i in imgs); gap=26
    W=sum(i.width for i in imgs)+gap
    comp=Image.new('RGBA',(W,hh),(0,0,0,0)); x=0
    for i in imgs:
        comp.paste(i,(x,(hh-i.height)//2),i); x+=i.width+gap
    comp.save('assets/img/ex2/%s.webp'%eid,'WEBP',quality=78,method=3)
    scale_h(imgs[-1],190).save('assets/img/ex2/t/%s.webp'%eid,'WEBP',quality=76,method=3)
    added.append(eid)
print('added',added)
cat=json.load(open('data/catalog.json'))
for x in cat['ex']:
    if x[0] in added: x[5]=1
json.dump(cat, open('data/catalog.json','w'), ensure_ascii=False, separators=(',',':'))
cred=json.load(open('data/credits.json'))
for eid in added:
    title=[x[2] for x in cat['ex'] if x[0]==eid][0]
    cred['items'][eid]={'t':title,'author':'Everkinetic','license':'CC BY-SA 3.0','source':'https://wger.de'}
json.dump(cred, open('data/credits.json','w'), ensure_ascii=False, separators=(',',':'))
print('missing now', sum(1 for x in cat['ex'] if not x[5]))
