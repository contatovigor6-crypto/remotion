"""Mesmo mapa para o deformador: que convoluções 3D aguentam INT8 sem deslocar o rosto."""
import numpy as np,openvino as ov,nncf,time,sys,os
from nncf import IgnoredScope,QuantizationPreset
sys.argv=['x']; from desenho import Desenho
c=ov.Core(); nt=os.environ.get('NT','4'); cfg={'INFERENCE_NUM_THREADS':nt,'PERFORMANCE_HINT':'LATENCY'}; T0=time.time()
def log(*a): print(f'[{time.time()-T0:5.1f}]',*a,flush=True)
z=np.load('motor/calib.npz'); d=Desenho(int(nt)); E=[(z['f3'][i],z['xs'][i],z['xd'][i]) for i in (0,3,6,9,12,15)]; B,S=[],[]
if os.path.exists('motor/decoder_v5.xml'): d.d=c.compile_model('motor/decoder_v5.xml','CPU',cfg)
for f in E:
    v=dict(feature_3d=f[0],kp_source=f[1],kp_driving=f[2]); d.roda('A',v); d.gs('gs1',v); B.append({n:np.array(v[n]) for n in d.map['B']['ent']}); d.roda('B',v); S.append([np.array(v[n]) for n in d.map['B']['sai']])
log('entradas')
P='motor/warp_B.onnx'; m=c.read_model(P); cv=[o.get_friendly_name() for o in m.get_ordered_ops() if o.get_type_name()=='Convolution']; log(len(cv),[n.split('dense_motion_network/')[-1].split('/conv')[0] for n in cv])
tipos=[t for t in ['Add','Multiply','Concat','Interpolate','Relu','PRelu','Sigmoid','AvgPool','Softmax','ReduceSum','Subtract','Transpose','Reshape','Divide'] if any(o.get_type_name()==t for o in m.get_ordered_ops())]
G={'desce':lambda n:'down_blocks' in n,'sobe':lambda n:'up_blocks' in n,'desce234':lambda n:any(f'down_blocks.{i}/' in n for i in (2,3,4)),'sobe012':lambda n:any(f'up_blocks.{i}/' in n for i in (0,1,2)),'desce1':lambda n:'down_blocks.1/' in n,'sobe3':lambda n:'up_blocks.3/' in n,'sobe4':lambda n:'up_blocks.4/' in n,'desce0':lambda n:'down_blocks.0/' in n}
for g in os.environ.get('GRUPOS','desce,sobe').split(','):
    fs=[G[k] for k in g.split('+')]; ign=[n for n in cv if not any(f(n) for f in fs)]
    q=nncf.quantize(c.read_model(P),nncf.Dataset(B),preset=QuantizationPreset.MIXED,subset_size=len(B),ignored_scope=IgnoredScope(names=ign,types=tipos,validate=False))
    e=c.compile_model(q,'CPU',cfg); e(B[0]); t=time.time(); r=[]
    for i in (1,4):
        o=e(B[i]); dd=np.abs(o[1]-S[i][1])[...,:2]*32; r.append((round(float(dd.mean()),3),round(float(np.percentile(dd,99.5)),2)))
    log(g,len(cv)-len(ign),'camadas | desvio no campo (média, p99.5 em células de 8 px)',r,'|',round((time.time()-t)/2,2),'s'); ov.save_model(q,f"motor/B_{g.replace('+','_')}.xml",compress_to_fp16=False)
