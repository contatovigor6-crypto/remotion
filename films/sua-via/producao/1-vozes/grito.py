"""O grito do Ivo sai da voz calma dele mesmo: tom mais alto, garganta mais aberta, agudos à frente e volume quase constante.
uso: python grito.py entrada.wav saida.wav [tom=1.75] [garganta=1.07]"""
import sys,numpy as np,soundfile as sf,pyworld as pw
from scipy.ndimage import gaussian_filter1d
arq,sai=sys.argv[1:3]; kf=float(sys.argv[3]) if len(sys.argv)>3 else 1.75; kp=float(sys.argv[4]) if len(sys.argv)>4 else 1.07
a,sr=sf.read(arq); a=a.astype(np.float64); a=a.mean(1) if a.ndim>1 else a
f0,t=pw.harvest(a,sr,f0_floor=60,f0_ceil=400,frame_period=5); f0=pw.stonemask(a,f0,t,sr); sp=pw.cheaptrick(a,f0,t,sr); ap=pw.d4c(a,f0,t,sr)
b=sp.shape[1]; hz=np.arange(b)*sr/2/(b-1); q=np.clip(np.arange(b)/kp,0,b-1); i=np.clip(q.astype(int),0,b-2); u=q-i
S=np.exp(np.log(sp[:,i])*(1-u)+np.log(sp[:,i+1])*u); A=ap[:,i]*(1-u)+ap[:,i+1]*u
g=np.interp(hz,[0,250,700,1500,3200,5000,9000,12000],[-9,-5,1,7,10,6,2,0]); S=S*10**(g/10)            # esforço vocal: energia sobe para 1–4 kHz
e=np.log(S.sum(1)+1e-12); al=np.percentile(e,96); s=gaussian_filter1d(e,3); voz=s>al-7.5; ganho=np.where(voz,(al-s)*.62,0); S*=np.exp(gaussian_filter1d(ganho,3))[:,None]
v=f0>0; m=np.exp(np.log(f0[v]).mean()); F=np.where(v,np.exp(np.log(m*kf)+(np.log(np.maximum(f0,1))-np.log(m))*1.05),0); F=F*(1+.012*np.random.RandomState(3).randn(len(F)).cumsum()*.12)
y=pw.synthesize(np.ascontiguousarray(F),np.ascontiguousarray(S),np.ascontiguousarray(A),sr); y=y/np.percentile(np.abs(y),99.6); y=np.tanh(1.5*y)/np.tanh(1.5)*.8
sf.write(sai,y.astype('f'),sr); print(sai,'f0',round(m),'->',round(float(np.median(F[v]))))
