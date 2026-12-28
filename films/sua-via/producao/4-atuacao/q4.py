"""Mapa de sensibilidade: qual grupo de camadas do pintor aguenta INT8 sem perder a pele do rosto."""
import numpy as np,openvino as ov,nncf,time,sys,os
from nncf import IgnoredScope,QuantizationPreset
sys.argv=['x']; c=ov.Core(); nt=os.environ.get('NT','4'); cfg={'INFERENCE_NUM_THREADS':nt,'PERFORMANCE_HINT':'LATENCY'}; T0=time.time()
def log(*a): print(f'[{time.time()-T0:5.1f}]',*a,flush=True)
P='../models/ditto/ditto_onnx/decoder.onnx'
if not os.path.exists('motor/dec_io.npz'):
    from desenho import Desenho
    z=np.load('motor/calib.npz'); d=Desenho(int(nt)); D,Y=[],[]
    for i in (0,3,6,9,12,15): y=d(z['f3'][i],z['xs'][i],z['xd'][i]); D.append(np.array(d.ultimo[d.map['C']['sai'][0]])); Y.append(y.copy())
    np.savez('motor/dec_io.npz',D=np.stack(D),Y=np.stack(Y)); del d
z=np.load('motor/dec_io.npz'); D,Y=list(z['D']),list(z['Y']); log('entradas',len(D))
psnr=lambda a,b: round(float(-10*np.log10(((a.clip(0,1)-b.clip(0,1))**2).mean())),1)
m=c.read_model(P); cv=[o.get_friendly_name() for o in m.get_ordered_ops() if o.get_type_name()=='Convolution']
tipos=[t for t in ['Add','Multiply','MVN','Interpolate','Relu','PRelu','Sigmoid','DepthToSpace'] if any(o.get_type_name()==t for o in m.get_ordered_ops())]
grupos={'shared':lambda n:'mlp_shared' in n,'gamabeta':lambda n:'gamma' in n or 'beta' in n,'meio':lambda n:'G_middle' in n and '/conv_' in n,'sobe':lambda n:'up_' in n and '/conv_' in n}
for g in os.environ.get('GRUPOS','shared,gamabeta,meio,sobe').split(','):
    fs=[grupos[k] for k in g.split('+')]; ign=[n for n in cv if not any(f(n) for f in fs)]
    q=nncf.quantize(c.read_model(P),nncf.Dataset(D),preset=QuantizationPreset.MIXED,subset_size=len(D),ignored_scope=IgnoredScope(names=ign,types=tipos,validate=False))
    e=c.compile_model(q,'CPU',cfg); e({0:D[0]}); t=time.time(); r=[psnr(e({0:D[i]})[0],Y[i]) for i in (1,4)]; log(g,len(cv)-len(ign),'camadas | PSNR',r,'|',round((time.time()-t)/2,2),'s'); ov.save_model(q,f"motor/dec_{g.replace('+','_')}.xml",compress_to_fp16=False)
