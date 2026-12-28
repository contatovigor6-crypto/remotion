"""Mede se o 'ti/di' é chiado (tchi, brasileiro) ou seco: duração e altura do ruído agudo depois da explosão."""
import sys,numpy as np,soundfile as sf,librosa
def picos(f,x,y):
    a,sr=librosa.load(f,sr=24000); a=a[int(x*sr):int(y*sr)]; S=np.abs(librosa.stft(a,n_fft=512,hop_length=120,win_length=360))**2; fr=librosa.fft_frequencies(sr=sr,n_fft=512)
    al=S[(fr>2500)&(fr<9000)].sum(0); bx=S[(fr>90)&(fr<900)].sum(0); r=10*np.log10((al+1e-9)/(bx+1e-9)); e=10*np.log10(al/al.max()+1e-9)
    on=(r>3)&(e>-22); out=[]; i=0
    while i<len(on):
        if on[i]:
            j=i
            while j<len(on) and on[j]: j+=1
            c=(S[:,i:j].sum(1)*fr)[fr>1500].sum()/S[:,i:j].sum(1)[fr>1500].sum(); out.append((round(x+i*.005,2),f'{(j-i)*5}ms',f'{c/1000:.1f}kHz')); i=j
        i+=1
    return out
print(sys.argv[1].split('/')[-1],picos(sys.argv[1],float(sys.argv[2]),float(sys.argv[3])))
