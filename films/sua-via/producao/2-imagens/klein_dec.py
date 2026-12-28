"""Estágio 3: decodifica latentes em poucos blocos grandes com emenda suave."""
import sys,os,time,torch,numpy as np,openvino as ov
from PIL import Image
core=ov.Core(); m=core.compile_model('../models/klein_ov/vae_decoder/openvino_model.xml','CPU',{'INFERENCE_NUM_THREADS':os.environ.get('NT','2'),'PERFORMANCE_HINT':'LATENCY'})
O=8;TMAX=76
def cuts(n):
    if n<=80: return [(0,n)]
    k=-(-(n-O)//(TMAX-O)); t=-(-(n+(k-1)*O)//k)
    return [(min(i*(t-O),n-t),t) for i in range(k)]
def dec(lat):
    _,_,h,w=lat.shape; S=8; out=np.zeros((3,h*S,w*S),np.float32); wt=np.zeros((1,h*S,w*S),np.float32)
    for y,ty in cuts(h):
        for x,tx in cuts(w):
            r=list(m({0:lat[:,:,y:y+ty,x:x+tx]}).values())[0][0]; th,tw=r.shape[1:]
            ry=np.ones(th);rx=np.ones(tw);e=np.linspace(0.02,1,O*S)
            if y>0: ry[:O*S]=e
            if y+ty<h: ry[-O*S:]=e[::-1]
            if x>0: rx[:O*S]=e
            if x+tx<w: rx[-O*S:]=e[::-1]
            k=(ry[:,None]*rx[None])[None].astype(np.float32)
            out[:,y*S:y*S+th,x*S:x*S+tw]+=r*k; wt[:,y*S:y*S+th,x*S:x*S+tw]+=k
    return out/wt
def run():
    for f in sorted(os.listdir('out/lat'),key=lambda f:os.path.getmtime('out/lat/'+f)):
        o='out/img/'+f[:-3]+'.png'
        if f.endswith('.pt') and (not os.path.exists(o) or os.path.getmtime(o)<os.path.getmtime('out/lat/'+f)):
            t=time.time(); a=dec(torch.load('out/lat/'+f).float().numpy())
            Image.fromarray(((a.transpose(1,2,0)/2+.5).clip(0,1)*255).round().astype(np.uint8)).save(o+'.tmp.png'); os.replace(o+'.tmp.png',o); print(o,round(time.time()-t,1),'s',flush=True)
if '--loop' in sys.argv:
    while not os.path.exists('out/lat/FIM'): run(); time.sleep(2)
run()
