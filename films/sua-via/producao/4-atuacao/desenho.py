"""Desenha um quadro do rosto: convoluções no OpenVINO, amostragem 3D no PyTorch."""
import json,os,numpy as np,openvino as ov,torch
import torch.nn.functional as F
class Desenho:
    def __init__(s,nt=4,int8=False):  # os.path decide: versão rápida validada, se existir
        torch.set_num_threads(nt); c=ov.Core(); cfg={'INFERENCE_NUM_THREADS':str(nt),'PERFORMANCE_HINT':'LATENCY','ENABLE_CPU_PINNING':'NO'}
        s.map=json.load(open('motor/mapa.json')); suf='_int8.xml' if int8 else '.onnx'
        rap=not int8 and not os.environ.get('CHEIO'); vB,vD='motor/warp_B_v5.xml','motor/decoder_v5.xml'
        s.m={k:c.compile_model(vB if k=='B' and rap and os.path.exists(vB) else f'motor/warp_{k}'+(suf if k!='A' else '.onnx'),'CPU',cfg) for k in 'ABC'}
        s.d=c.compile_model('motor/decoder_int8.xml' if int8 else vD if rap and os.path.exists(vD) else '../models/ditto/ditto_onnx/decoder.onnx','CPU',cfg); s.t={}
    def roda(s,k,v):
        r=s.m[k]({n:v[n] for n in s.map[k]['ent']}); v.update({n:r[i] for i,n in enumerate(s.map[k]['sai'])})
    def gs(s,k,v):
        a,b=(torch.from_numpy(np.asarray(v[n])) for n in s.map[k]['ent'])
        v[s.map[k]['sai'][0]]=F.grid_sample(a,b,mode='bilinear',padding_mode='zeros',align_corners=False).numpy()
    def __call__(s,f3,xs,xd):
        import time; v=dict(feature_3d=f3,kp_source=xs,kp_driving=xd); t=[time.time()]
        for f,k in ((s.roda,'A'),(s.gs,'gs1'),(s.roda,'B'),(s.gs,'gs2'),(s.roda,'C')): f(k,v); t.append(time.time())
        s.ultimo=v; y=s.d({0:v[s.map['C']['sai'][0]]})[0]; t.append(time.time()); s.t=np.round(np.diff(t),2).tolist(); return y
