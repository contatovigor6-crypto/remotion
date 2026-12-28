"""Confere se a boca anda junto com a voz: mede a abertura dos lábios quadro a quadro e compara com o volume da fala.
uso: python sincronia.py [nome ...]   -> atraso (quadros, + = boca atrasada), correlação e piscadas de cada rosto falante"""
import json,os,sys
import cv2,numpy as np,onnxruntime as ort,soundfile as sf
from rosto import matriz_recorte
o=ort.SessionOptions(); o.intra_op_num_threads=int(os.environ.get('NT','2')); net=ort.InferenceSession('../models/ditto/ditto_onnx/landmark203.onnx',o,providers=['CPUExecutionProvider'])
def pontos(f,m):
    c=cv2.warpAffine(f,m,(224,224),flags=cv2.INTER_AREA); p=net.run(None,{'input':(c.astype(np.float32)/255).transpose(2,0,1)[None]})[0].reshape(-1,2)*224; i=np.linalg.inv(np.vstack([m,[0,0,1]]))[:2]; return p@i[:,:2].T+i[:,2]
def razao(p,a,b,c,d): return np.linalg.norm(p[a]-p[b])/np.linalg.norm(p[c]-p[d])
ruins=[]
for j in json.load(open('rostos.json')):
    d='out/rosto/'+j['name']
    if (len(sys.argv)>1 and not any(j['name'].startswith(n) for n in sys.argv[1:])) or not os.path.exists(d+'/frames.npy'): continue
    q=np.load(d+'/frames.npy',mmap_mode='r'); m=np.array([[.4,0,9],[0,.4,9.]]); boca,olho=[],[]
    for f in q:
        p=pontos(np.asarray(f),m); m=matriz_recorte(p,1.5,-.1,224); boca.append(razao(p,90,102,48,66)); olho.append((razao(p,6,18,0,12)+razao(p,30,42,24,36))/2)
    boca,olho=np.array(boca),np.array(olho); info=f"{j['name']:20s} {len(q):3d} q  boca {boca.min():.2f}-{boca.max():.2f}  olhos {olho.min():.2f}-{olho.max():.2f}"
    if j.get('audio'):
        x,sr=sf.read(j['audio']); n=len(q); e=np.array([np.sqrt((x[int(i*sr/25):int((i+1)*sr/25)]**2).mean()+1e-12) for i in range(n)]); e=np.convolve(np.sqrt(e),[.25,.5,.25],'same'); a=(boca-boca.mean())/(boca.std()+1e-9); b=(e-e.mean())/(e.std()+1e-9)
        c={k:float((a[max(0,k):n+min(0,k)]*b[max(0,-k):n-max(0,k)]).mean()) for k in range(-6,7)}; k=max(c,key=c.get); fala=e>e.max()*.25; info+=f"  atraso {k:+d} q  correlação {c[k]:.2f} (em 0: {c[0]:.2f})  abertura falando/calado {boca[fala].mean():.2f}/{boca[~fala].mean() if (~fala).any() else 0:.2f}"
        if abs(k)>2 or c[k]<.35: ruins.append(j['name'])
    print(info,flush=True)
print('conferir de perto:',', '.join(ruins) if ruins else 'nenhum')
