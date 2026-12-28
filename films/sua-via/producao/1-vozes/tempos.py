"""Mostra quando cada fonema acontece. uso: tempos.py arquivo.wav [ini fim]"""
import sys,json,torch,soundfile as sf,math
from scipy.signal import resample_poly
from transformers import Wav2Vec2ForCTC
D='../models/fonemas'; torch.set_num_threads(1); v={i:k for k,i in json.load(open(D+'/vocab.json')).items()}; m=Wav2Vec2ForCTC.from_pretrained(D).eval()
a,sr=sf.read(sys.argv[1],dtype='float32'); a=a.mean(1) if a.ndim>1 else a; x,y=(float(q) for q in sys.argv[2:4]) if len(sys.argv)>3 else (0,len(a)/sr); a=a[int(x*sr):int(y*sr)]; g=math.gcd(sr,16000); a=resample_poly(a,16000//g,sr//g).astype('f'); a=(a-a.mean())/(a.std()+1e-6)
with torch.no_grad(): ids=m(torch.from_numpy(a)[None]).logits[0].argmax(-1).tolist()
print(' '.join(f'{v[i]}@{x+k*.02:.2f}' for k,i in enumerate(ids) if i!=0 and (k==0 or ids[k-1]!=i)))
