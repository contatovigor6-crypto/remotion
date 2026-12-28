"""Do 'CPF' dito no balcão nasce o sussurro do escuro: mesmas sílabas, esticadas, mais graves e com ar."""
import numpy as np,soundfile as sf,pyworld as pw
from scipy.signal import butter,sosfilt
a,sr=sf.read('out/voz/mar_r43.wav'); a=a[:int(.70*sr)].astype(np.float64); f0,t=pw.harvest(a,sr,f0_floor=90,f0_ceil=500,frame_period=5); sp=pw.cheaptrick(a,f0,t,sr); ap=pw.d4c(a,f0,t,sr); n=len(t)
# (duração na saída, início e fim na gravação original); None = silêncio
P=[(.16,.02,.12),(.46,.12,.185),(.10,.185,.20),(.20,None,None),(.05,.245,.27),(.46,.27,.345),(.10,.345,.36),(.20,None,None),(.32,.40,.49),(.20,.50,.57),(.36,.585,.625),(.12,.625,.63)]
src=[]; g=[]
for d,x,y in P:
    k=round(d/.005); src+=[np.nan]*k if x is None else np.linspace(x,y,k).tolist(); g+=[0]*k if x is None else [1]*k
src,g=np.array(src),np.array(g,float); m=len(src); i=np.nan_to_num(src,nan=0)/.005; q=np.clip(i.astype(int),0,n-2); u=(i-q)[:,None]
S=np.exp(np.log(sp[q])*(1-u)+np.log(sp[q+1])*u); A=ap[q]*(1-u)+ap[q+1]*u; base=np.nanmedian(f0[f0>0]); F=np.where(np.isin(np.arange(m),np.where(f0[q]>0)[0]),base*.72,0)*(1+.03*np.sin(np.arange(m)*.005*2*np.pi*4.3))
F[(src<.12)|((src>.495)&(src<.575))]=0; g=np.convolve(np.pad(g,(12,12),'edge'),np.hanning(27)/np.hanning(27).sum(),'same')[12:-12]
S*=(g**2)[:,None]+1e-12; v=pw.synthesize(F,S,A,sr); np.random.seed(2); w=pw.synthesize(np.zeros(m),S,np.ones_like(A),sr)
w=sosfilt(butter(2,350,'high',fs=sr,output='sos'),w); w*=np.sqrt((v**2).mean())/np.sqrt((w**2).mean()); y=.42*v+.9*w; y=y/np.abs(y).max()*.7; sf.write('out/voz/cpf_fantasma.wav',y.astype('f'),sr); print(round(len(y)/sr,2),'s')
