"""Anima uma imagem com o LTX-Video 2B destilado (8 passos), todo na CPU.
uso: python ltx_gen.py clipes.json [nome ...]  -> out/clipe/<nome>.npy (N, 1920, 1080, 3), 25 fps, já ampliado"""
import sys,json,hashlib,os,time,gc,numpy as np,torch,cv2,openvino as ov
NT=os.environ.get('NT','4'); O='../models/ltxv/ov/'; c=ov.Core(); t0=time.time(); log=lambda *a: print(f'[{time.time()-t0:6.1f}]',*a,flush=True); os.makedirs('out/clipe',exist_ok=True)
cfg={'INFERENCE_NUM_THREADS':NT,'PERFORMANCE_HINT':'LATENCY'}
SG=[1.0,0.9937,0.9875,0.9812,0.975,0.9094,0.725,0.4219,0.0]; E=torch.load(O+'estat.pt'); M,S=(E[k].float().view(1,-1,1,1,1).numpy() for k in ('mean','std'))
jobs=[j for j in json.load(open(sys.argv[1])) if len(sys.argv)<3 or j['name'] in sys.argv[2:]]; jobs=[j for j in jobs if not os.path.exists(f"out/clipe/{j['name']}.npy") or j.get('force')]
cod=c.compile_model(O+'cod.xml','CPU',cfg)
def ver(j):
    a=cv2.imread(j['image']); W,H=j.get('w',576),j.get('h',1024); a=cv2.resize(a,(W,H),interpolation=cv2.INTER_AREA)
    a=cv2.imdecode(cv2.imencode('.jpg',a,[cv2.IMWRITE_JPEG_QUALITY,j.get('jpeg',55)])[1],1)[:,:,::-1]   # a compressão convence o modelo de que é um quadro de vídeo
    z=cod({0:(a.astype('f')/127.5-1).transpose(2,0,1)[None,:,None]})[0][:,:128]; return (z-M)/S
Z={j['name']:ver(j) for j in jobs}; del cod; gc.collect(); log('imagens lidas')
dit=c.compile_model(O+'dit.xml','CPU',{**cfg,'DYNAMIC_QUANTIZATION_GROUP_SIZE':'128','KV_CACHE_PRECISION':'u8'} if 0 else {**cfg,'DYNAMIC_QUANTIZATION_GROUP_SIZE':'128'}); log('modelo pronto'); L={}
for j in jobs:
    z=Z[j['name']]; h,w=z.shape[3:]; f=(j.get('n',49)-1)//8+1; r=np.random.RandomState(j.get('seed',1)); txt=torch.load('out/t5/'+hashlib.md5(j['prompt'].encode()).hexdigest()+'.pt').float().numpy()
    x=r.randn(1,128,f,h,w).astype('f'); m=np.zeros((1,1,f,h,w),'f'); m[:,:,0]=j.get('forca',1.0); x=x*(1-m)+z*m if j.get('forca',1.0)==1 else x*(1-m)+z*m
    g=np.stack(np.meshgrid(np.arange(f),np.arange(h),np.arange(w),indexing='ij')).reshape(3,-1).astype('f'); g=g*np.array([[8],[32],[32]],'f'); g[0]=np.maximum(g[0]-7,0)/25.0
    P=lambda a: a.reshape(1,a.shape[1],-1).transpose(0,2,1); X,Mk=P(x),P(m)[...,0]; t1=time.time()
    for s,n in zip(SG[:-1],SG[1:]):
        t=np.minimum(s,1-Mk)*1000; v=dit([X,txt,t.astype('f'),np.ones((1,txt.shape[1]),np.int64),g[None]])[0]
        X=np.where((s-1e-6<1-Mk)[...,None],X+(n-s)*v,X).astype('f'); log(j['name'],s,round(time.time()-t1,1),'s'); t1=time.time()
    L[j['name']]=X.transpose(0,2,1).reshape(1,128,f,h,w)*S+M; np.save(f"out/clipe/{j['name']}_lat.npy",L[j['name']])
del dit; gc.collect(); dec=c.compile_model(O+'dec.xml','CPU',cfg)
for n,z in L.items():
    t1=time.time(); r=np.random.RandomState(9); z=(z*0.975+0.025*r.randn(*z.shape)).astype('f'); _,_,f,h,w=z.shape; TH,OV=12,4; ys=[0]
    while ys[-1]+TH<h: ys.append(min(ys[-1]+TH-OV,h-TH))
    out=np.zeros((3,(f-1)*8+1,h*32,w*32),'f'); wt=np.zeros((1,1,h*32,1),'f')
    for y in ys:
        q=dec([z[:,:,:,y:y+TH],np.array([0.05],'f')])[0][0]; k=np.ones(TH*32,'f'); e=np.linspace(.01,1,OV*32,dtype='f')
        if y>0: k[:OV*32]=e
        if y+TH<h: k[-OV*32:]=e[::-1]
        out[:,:,y*32:(y+TH)*32]+=q*k[None,None,:,None]; wt[:,:,y*32:(y+TH)*32]+=k[None,None,:,None]
    q=((out/wt).transpose(1,2,3,0)/2+.5).clip(0,1); log(n,'decodificado',round(time.time()-t1,1),'s',q.shape); t1=time.time()
    i=np.linspace(0,len(q)-1,6).astype(int); cv2.imwrite(f'out/clipe/{n}.jpg',np.concatenate([cv2.resize((q[a]*255).astype('uint8'),(270,480),interpolation=cv2.INTER_AREA) for a in i],1)[:,:,::-1])
    np.save(f'out/clipe/{n}_bruto.npy',(q*255).round().astype('uint8'))
del dec; gc.collect()
if os.environ.get('AMPLIA','1')=='1':
    m=c.read_model('../models/aux/realesr_x4v3.onnx'); up=None
    for n in L:
        q=np.load(f'out/clipe/{n}_bruto.npy'); t1=time.time()
        if up is None: m.reshape([1,3,*q.shape[1:3]]); up=c.compile_model(m,'CPU',cfg)
        r=np.stack([cv2.resize((up([f.astype('f').transpose(2,0,1)[None]/255])[0][0].transpose(1,2,0).clip(0,1)*255).round().astype('uint8'),(1080,1920),interpolation=cv2.INTER_AREA) for f in q])
        np.save(f'out/clipe/{n}.npy',r); log(n,'ampliado',round(time.time()-t1,1),'s',r.shape)
