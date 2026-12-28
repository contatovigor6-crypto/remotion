"""O 'Próximo!' do alto-falante: a tomada seca da Marlene esticada e entoada como anúncio de loja (agudo, depois grave e longo).
Dura exatamente 1,02 s, a mesma da tomada anterior, para nenhum corte mudar de lugar."""
import sys,numpy as np,soundfile as sf,pyworld as pw
PASSO=.005
def canta(saida,partes,ini=.86,fim=1.44,total=1.02):
    # partes: (duração na saída, início e fim na gravação, nota no começo e no fim em Hz ou 0 = surdo, nível no começo e no fim em dB)
    x,sr=sf.read('out/voz/n8_proximo_1.wav'); x=x[int(ini*sr):int(fim*sr)].astype(np.float64); f0,t=pw.harvest(x,sr,f0_floor=90,f0_ceil=600,frame_period=5); sp=pw.cheaptrick(x,f0,t,sr); ap=pw.d4c(x,f0,t,sr); n=len(t)
    src,F,G=[],[],[]
    for d,a,b,na,nb,ga,gb in partes:
        k=round(d/PASSO); src+=np.linspace(a,b,k,endpoint=False).tolist(); F+=np.geomspace(max(na,1),max(nb,1),k).tolist() if na else [0]*k; G+=np.linspace(ga,gb,k).tolist()
    i=(np.array(src)-ini)/PASSO; q=np.clip(i.astype(int),0,n-2); u=(i-q)[:,None]; S=np.exp(np.log(sp[q])*(1-u)+np.log(sp[q+1])*u); A=ap[q]*(1-u)+ap[q+1]*u
    F=np.array(F); som=F>0; suave=np.convolve(np.pad(np.where(som,F,np.nan_to_num(np.interp(np.arange(len(F)),np.where(som)[0],F[som]))),(6,6),'edge'),np.ones(13)/13,'same')[6:-6]
    m=np.arange(len(F))*PASSO; F=np.where(som,suave*(1+.012*np.sin(2*np.pi*5.2*m)*np.clip((m-.5)/.2,0,1)),0)
    e=10*np.log10(S.mean(1)); alvo=np.convolve(np.pad(np.array(G),(4,4),'edge'),np.ones(9)/9,'same')[4:-4]; S*=(10**((alvo-e)/10))[:,None]
    y=pw.synthesize(F,S,A,sr); k=int(.012*sr); y[:k]*=np.linspace(0,1,k); y=np.pad(y,(0,max(0,int(total*sr)-len(y))))[:int(total*sr)]; y=y/np.abs(y).max()*.7; sf.write(saida,y.astype('f'),sr); return len(y)/sr
if __name__=='__main__':
    # -ximo sai mais forte que o natural de propósito: o alto-falante da loja corta os graves, onde moram o i, o m e o u
    print(canta('out/voz/proximo_cantado.wav',[(.02,.868,.880,400,400,-20,-3),(.22,.880,1.025,405,372,-3,-4),(.14,1.050,1.130,0,0,-17,-17),(.12,1.150,1.225,318,308,3,3),(.06,1.232,1.275,300,290,-2,-2),(.28,1.285,1.325,288,262,4,1),(.06,1.325,1.350,262,250,-4,-36)]),'s')
