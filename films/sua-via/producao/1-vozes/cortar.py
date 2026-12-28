"""Separa uma gravação em falas pelos silêncios. uso: python cortar.py arquivo.wav nome1 nome2 ...  (um nome por fala, na ordem)
Grava out/falas/<nome>.wav a 48 kHz, com volume de fala nivelado e pontas limpas."""
import sys,os,numpy as np,soundfile as sf
from scipy.signal import resample_poly,butter,sosfiltfilt
def trechos(a,sr,piso=-42,vao=.28,mini=.12):
    h=int(sr*.01); e=np.array([np.sqrt((a[i:i+h*2]**2).mean()+1e-12) for i in range(0,len(a)-h*2,h)]); db=20*np.log10(e/np.percentile(e,97)); on=db>piso+12; r=[]; i=0
    while i<len(on):
        if on[i]:
            j=i
            while j<len(on) and (on[j] or on[j:j+int(vao*100)].any()): j+=1
            if j-i>mini*100: r.append((i*.01,j*.01))
            i=j
        i+=1
    return r
if __name__=='__main__':
    f,nomes=sys.argv[1],sys.argv[2:]; a,sr=sf.read(f,dtype='float32'); a=a.mean(1) if a.ndim>1 else a; vao=float(os.environ.get('VAO','.28')); T=trechos(a,sr,vao=vao)
    print(os.path.basename(f),round(len(a)/sr,1),'s |',len(T),'trechos',[(round(x,2),round(y,2)) for x,y in T])
    if nomes and len(nomes)==len(T):
        os.makedirs('out/falas',exist_ok=True)
        for n,(x,y) in zip(nomes,T):
            if n=='-': continue
            s=a[max(0,int((x-.05)*sr)):int((y+.12)*sr)].copy(); s=resample_poly(s,48000,sr); s=sosfiltfilt(butter(2,70,'high',fs=48000,output='sos'),s); k=int(.012*48000); s[:k]*=np.linspace(0,1,k); s[-4*k:]*=np.linspace(1,0,4*k)
            v=s[np.abs(s)>.02]; s=s*(.12/np.sqrt((v**2).mean())); s=np.tanh(s*1.05)/1.05 if np.abs(s).max()>.95 else s; sf.write(f'out/falas/{n}.wav',s,48000,subtype='PCM_24'); print('  ',n,round(len(s)/48000,2),'s pico',round(float(np.abs(s).max()),2))
