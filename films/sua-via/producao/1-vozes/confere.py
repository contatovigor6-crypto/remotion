"""Confere cada tomada: palavras (Whisper é feito à parte), fonemas com tempo, altura da voz e trechos falados."""
import sys,json,torch,soundfile as sf,math,numpy as np,librosa,os
from scipy.signal import resample_poly
from transformers import Wav2Vec2ForCTC
from cortar import trechos
D='../models/fonemas'; torch.set_num_threads(int(os.environ.get('NT','1'))); v={i:k for k,i in json.load(open(D+'/vocab.json')).items()}; m=Wav2Vec2ForCTC.from_pretrained(D).eval()
for q in sys.argv[1:]:
    a,sr=sf.read(q,dtype='float32'); a=a.mean(1) if a.ndim>1 else a; T=trechos(a,sr,vao=.18); g=math.gcd(sr,16000); b=resample_poly(a,16000//g,sr//g).astype('f'); b=(b-b.mean())/(b.std()+1e-6)
    with torch.no_grad(): ids=m(torch.from_numpy(b)[None]).logits[0].argmax(-1).tolist()
    s=' '.join(f'{v[i]}' for k,i in enumerate(ids) if i!=0 and (k==0 or ids[k-1]!=i))
    f,vz,_=librosa.pyin(librosa.resample(a,orig_sr=sr,target_sr=16000),fmin=55,fmax=480,sr=16000,frame_length=1024,hop_length=320); F=f[vz]
    print(f"{os.path.basename(q)[:-4]:16s} {len(a)/sr:4.1f}s fala {[(round(x,2),round(y,2)) for x,y in T]} f0 {np.round(np.nanpercentile(F,[10,50,90])).tolist() if len(F) else '-'} | {s}",flush=True)
