"""Mede se a boca abre nas vogais e fecha em m/p/b: abertura dos lábios quadro a quadro contra a energia da voz na faixa do primeiro formante (350 a 1100 Hz).
uso: python labios.py [nome ...]"""
import json,os,sys
import cv2,numpy as np,onnxruntime as ort,soundfile as sf
from rosto import matriz_recorte
def abre(wav,n):
    x,sr=sf.read(wav); x=x if x.ndim==1 else x.mean(1); w=int(sr*.04); v=[]
    for i in range(n):
        c=int((i+.5)*sr/25); s=x[max(0,c-w//2):c+w//2]
        if len(s)<w: s=np.pad(s,(0,w-len(s)))
        S=np.abs(np.fft.rfft(s*np.hanning(w)))**2; f=np.fft.rfftfreq(w,1/sr); v.append([np.sqrt(S[(f>350)&(f<1100)].sum()),np.sqrt(S[f<=300].sum()),np.sqrt(S.sum())])
    v=np.array(v); v/=v[:,2].max()+1e-9; return np.clip(v[:,0]/np.percentile(v[:,0][v[:,2]>.08] if (v[:,2]>.08).any() else v[:,0],92),0,1.2),v
if __name__=='__main__':
    o=ort.SessionOptions(); o.intra_op_num_threads=1; net=ort.InferenceSession('../models/ditto/ditto_onnx/landmark203.onnx',o,providers=['CPUExecutionProvider'])
    def pontos(f,m):
        c=cv2.warpAffine(f,m,(224,224),flags=cv2.INTER_AREA); p=net.run(None,{'input':(c.astype(np.float32)/255).transpose(2,0,1)[None]})[0].reshape(-1,2)*224; i=np.linalg.inv(np.vstack([m,[0,0,1]]))[:2]; return p@i[:,:2].T+i[:,2]
    for j in json.load(open('rostos.json')):
        d='out/rosto/'+j['name']
        if not j.get('audio') or (len(sys.argv)>1 and not any(j['name'].startswith(n) for n in sys.argv[1:])) or not os.path.exists(d+'/frames.npy'): continue
        q=np.load(d+'/frames.npy',mmap_mode='r'); m=np.array([[.4,0,9],[0,.4,9.]]); b=[]
        for f in q: p=pontos(np.asarray(f),m); m=matriz_recorte(p,1.5,-.1,224); b.append(np.linalg.norm(p[90]-p[102])/np.linalg.norm(p[48]-p[66]))
        b=np.array(b); n=len(b); a,_=abre(j['audio'],n); np.savez(d+'/labios.npz',boca=b,voz=a)
        A=(a-a.mean())/(a.std()+1e-9); B=(b-b.mean())/(b.std()+1e-9); c={k:float((B[max(0,k):n+min(0,k)]*A[max(0,-k):n-max(0,k)]).mean()) for k in range(-4,8)}; k=max(c,key=c.get)
        print(f"{j['name']:16s} {n:3d} q | melhor atraso {k:+d} q com {c[k]:.2f} | sem atraso {c[0]:.2f} | boca nas vogais abertas {b[a>.6].mean() if (a>.6).any() else 0:.2f}, no silêncio {b[a<.08].mean() if (a<.08).any() else 0:.2f}",flush=True)
