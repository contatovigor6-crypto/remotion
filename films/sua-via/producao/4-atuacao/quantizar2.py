"""Descobre qual metade perde qualidade em INT8 e refaz só com as convoluções pesadas quantizadas."""
import numpy as np,openvino as ov,nncf,time,cv2,sys,os
from nncf import IgnoredScope,QuantizationPreset
from nncf.quantization.advanced_parameters import AdvancedQuantizationParameters,OverflowFix
sys.argv=['x']; from desenho import Desenho
c=ov.Core(); cfg={'INFERENCE_NUM_THREADS':'4','PERFORMANCE_HINT':'LATENCY'}; T0=time.time()
def log(*a): print(f'[{time.time()-T0:5.1f}]',*a,flush=True)
if not os.path.exists('motor/calib.npz'):
    import rosto as R
    a=R.Ator(); r=np.random.RandomState(5); E=[]
    for img,cx in (('out/img/ivo_m1.png',[320,290,390]),('out/img/marlene_m1.png',[322,205,280]),('out/img/marlene_balcao.png',[297,365,150])):
        rgb=cv2.imread(img)[:,:,::-1].copy(); m,_=a.achar(rgb,cx,2.3,-.125); rec=cv2.warpAffine(rgb,m,(512,512),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
        e=(cv2.resize(rec,(256,256),interpolation=cv2.INTER_AREA).astype('f')/255).transpose(2,0,1)[None]
        o=dict(zip(["pitch","yaw","roll","t","exp","scale","kp"],a.mov.run(None,{"image":e}))); f3=a.apa.run(None,{"image":e})[0]
        kp,ex,t,s=o["kp"].reshape(21,3),o["exp"].reshape(21,3),o["t"][0],float(o["scale"].item()); p={k:float(R.graus(o[k])[0]) for k in ("pitch","yaw","roll")}; xs=R.pontos(kp,ex,s,t,**p)
        for q in range(6):
            x=ex.copy(); x[R.BOCA]+=r.randn(6,3)*.006; x[R.OLHOS]+=r.rand()*R.FECHA[R.OLHOS]; x[[1,2],1]+=r.randn(2)*.008
            E.append((f3,xs,a.stitch.run(None,{"kp_source":xs,"kp_driving":R.pontos(kp,x,s,t,p['pitch']+r.randn()*5,p['yaw']+r.randn()*8,p['roll']+r.randn()*3)})[0]))
    del a; np.savez('motor/calib.npz',f3=np.stack([e[0] for e in E]),xs=np.stack([e[1] for e in E]),xd=np.stack([e[2] for e in E]))
z=np.load('motor/calib.npz'); E=[(z['f3'][i],z['xs'][i],z['xd'][i]) for i in range(len(z['xs']))]; log('entradas',len(E))
d=Desenho(4); B,D,Y=[],[],[]
for f in E: y=d(*f); B.append({n:np.array(d.ultimo[n]) for n in d.map['B']['ent']}); D.append(np.array(d.ultimo[d.map['C']['sai'][0]])); Y.append(y.copy())
log('referência pronta; tempos FP32',d.t)
psnr=lambda a,b: round(-10*np.log10(float(((a.clip(0,1)-b.clip(0,1))**2).mean())),1)
T=(1,8,14)
def testa(nome,b=None,dec=None):
    s0,s1=d.m['B'],d.d
    if b: d.m['B']=c.compile_model(b,'CPU',cfg)
    if dec: d.d=c.compile_model(dec,'CPU',cfg)
    r=[]; d(*E[0])
    for i in T: y=d(*E[i]); r.append(psnr(y,Y[i]))
    log(nome,'PSNR',r,'tempos',d.t,'total',round(sum(d.t),2)); d.m['B'],d.d=s0,s1; return y
testa('B antigo',b='motor/warp_B_int8.xml'); testa('decoder antigo',dec='motor/decoder_int8.xml')
