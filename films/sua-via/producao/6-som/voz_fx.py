"""Trata cada fala para o ambiente em que ela é ouvida: farmácia, escuro, alto-falante da loja e rua.
uso: python voz_fx.py tratamento.json   -> out/som/<nome>.wav (48 kHz, estéreo)
cada item: {nome, wav, ini, fim, jeito, quem, ganho, tom, molhado, apaga}
jeito: sala | perto (sussurro colado) | breu (sussurro que vem de todo lado) | pa (alto-falante da loja) | rua (o mesmo, ouvido de fora) | seco
tratar(j) devolve o som; só a linha de comando grava arquivo. Toda fala sai com a mesma sonoridade (ALVO, medida só onde há voz)."""
import json,os,sys
from math import gcd
import numpy as np,soundfile as sf
from scipy.ndimage import minimum_filter1d,uniform_filter1d
from scipy.signal import butter,sosfilt,fftconvolve,resample_poly,lfilter,firwin2,welch
SR=48000; ALVO=-16.5; TETO=-4.0   # LUFS da voz ativa; pico máximo de uma fala (dBFS)
def filtro(x,tipo,f,ordem=2): return sosfilt(butter(ordem,f,tipo,fs=SR,output='sos'),x,axis=0)
def sino(x,f,db,q):
    """equalizador de pico"""
    a=10**(db/40); w=2*np.pi*f/SR; al=np.sin(w)/(2*q); b=[1+al*a,-2*np.cos(w),1-al*a]; c=[1+al/a,-2*np.cos(w),1-al/a]
    return lfilter(np.array(b)/c[0],np.array(c)/c[0],x,axis=0)
def prateleira(x,f,db,alta=True):
    """equalizador de prateleira (agudos ou graves)"""
    a=10**(db/40); w=2*np.pi*f/SR; c=np.cos(w)*(1 if alta else -1); al=np.sin(w)/2*np.sqrt(2); r=2*np.sqrt(a)*al; s=1 if alta else -1
    b=[a*((a+1)+(a-1)*c+r),-2*a*((a-1)+(a+1)*c)*s,a*((a+1)+(a-1)*c-r)]; d=[(a+1)-(a-1)*c+r,2*((a-1)-(a+1)*c)*s,(a+1)-(a-1)*c-r]
    return lfilter(np.array(b)/d[0],np.array(d)/d[0],x,axis=0)
def ponderar(x):
    """ponderação K da ITU-R BS.1770 (coeficientes para 48 kHz)"""
    y=lfilter([1.53512485958697,-2.69169618940638,1.19839281085285],[1,-1.69065929318241,.73248077421585],x,axis=0)
    return lfilter([1,-2,1],[1,-1.99004745483398,.99007225036621],y,axis=0)
def potencia(x,janela=.4,passo=.1):
    """potência ponderada (soma dos canais) em janelas; mono conta como dois canais iguais"""
    y=ponderar(np.repeat(x[:,None],2,1) if x.ndim==1 else x)**2; c=np.concatenate([[0],np.cumsum(y.sum(1))]); n=max(1,int(janela*SR)); i=np.arange(0,max(1,len(y)-n+1),max(1,int(passo*SR))); return (c[np.minimum(i+n,len(y))]-c[i])/n
def lufs(p): return -.691+10*np.log10(np.maximum(p,1e-12))
def sonoridade(x):
    """LUFS só dos trechos falados: janelas de 100 ms a até 10 dB das mais fortes"""
    p=potencia(x,.1,.025); return float(lufs(p[p>np.percentile(p,95)*.1].mean()))
# timbre de referência de cada personagem (dB por faixa): as tomadas vêm de gerações diferentes e precisam soar como a mesma pessoa no mesmo microfone;
# o Ivo perde um pouco de grave e ganha presença para continuar inteligível em alto-falante de celular
FAIXAS=[100,160,250,400,630,1000,1600,2500,4000,6300,10000]
TIMBRE=dict(i=[-10,-8,-6.5,-6.5,-7.5,-12,-14,-16,-17.5,-19.5,-23],m=[-40,-17,-6,-8,-7,-7,-13,-17,-18.5,-23,-27],z=[-9,-7.5,-6.5,-7,-10,-13,-14.5,-17,-17,-18,-22])
def timbrar(x,quem,forca=.7,maximo=7):
    q=int(.03*SR); m=x[:len(x)//q*q].reshape(-1,q); e=(m**2).mean(1); f,S=welch(x[:len(m)*q][np.repeat(e>e.max()*.02,q)],SR,nperseg=4096); l=np.array([10*np.log10(S[(f>=c/1.26)&(f<c*1.26)].mean()*c+1e-15) for c in FAIXAS]); a=np.array(TIMBRE[quem],float)
    v=a>-35; g=np.where(v,(a-10*np.log10((10**(a/10)).sum()))-(l-10*np.log10((10**(l/10)).sum())),0); g=np.clip((g-np.median(g[v]))*forca,-maximo,maximo)
    ff=np.linspace(0,SR/2,513); h=firwin2(2049,ff/(SR/2),10**(np.interp(np.log(np.maximum(ff,20)),np.log(FAIXAS),g)/20)); return fftconvolve(x,h,'same')
def ambiente(cauda,brilho,primeiras,seed,pre=.004):
    """resposta de sala sintética, estéreo: primeiras reflexões + cauda difusa que escurece"""
    r=np.random.RandomState(seed); n=int(SR*cauda*1.6); t=np.arange(n)/SR; h=np.zeros((n,2))
    for c in range(2):
        ru=r.randn(n); claro=filtro(ru,'low',brilho); escuro=filtro(ru,'low',brilho*.35)
        k=np.exp(-t*3); h[:,c]=(claro*k+escuro*(1-k))*np.exp(-6.9*t/cauda)*.05
        for d,g in primeiras: h[int((d*(1+.07*c)+pre)*SR),c]+=g*(1 if r.rand()>.4 else -1)
    h=filtro(h,'high',180); return h/np.sqrt((h**2).sum(0).mean())
def seguir(x,ataque,soltura):
    """envelope de pico, um valor a cada 16 amostras"""
    e=np.abs(x).max(1) if x.ndim>1 else np.abs(x); e=np.pad(e,(0,-len(e)%16)).reshape(-1,16).max(1); a,s=np.exp(-16/(ataque*SR)),np.exp(-16/(soltura*SR)); o=np.zeros(len(e)); v=0.
    for i,b in enumerate(e.tolist()): k=a if b>v else s; v=k*v+(1-k)*b; o[i]=v
    return o
def aplicar(x,db):
    """ganho em dB dado a cada 16 amostras"""
    g=10**(np.interp(np.arange(len(x)),np.arange(len(db))*16+8,db)/20); return x*(g[:,None] if x.ndim>1 else g)
def comprimir(x,limiar=-22,razao=3,ataque=.004,soltura=.09): return aplicar(x,np.minimum(0,(limiar-20*np.log10(seguir(x,ataque,soltura)+1e-9))*(1-1/razao)))
def levantar(x,forca=.5,maximo=11,piso=-46):
    """traz para cima as consoantes fracas do sussurro (s, f, p) sem mexer nas vogais nem no silêncio"""
    e=20*np.log10(uniform_filter1d(seguir(x,.002,.03),12)+1e-9); ref=np.percentile(e[e>e.max()-25],70); return aplicar(x,np.clip((ref-e)*forca,0,maximo)*np.clip((e-ref-piso)/12,0,1))
def limitar(x,teto,antes=.003,solta=.07):
    """limitador com antecipação: devolve o som e nunca passa do teto (dBFS)"""
    e=np.abs(x).max(1) if x.ndim>1 else np.abs(x); b=np.pad(e,(0,-len(e)%16)).reshape(-1,16).max(1); q=np.minimum(1,10**(teto/20)/np.maximum(b,1e-9)); k=max(1,int(antes*SR/16)); q=minimum_filter1d(q,2*k+1); s=1-np.exp(-16/(solta*SR)); v=1.; o=np.empty(len(q))
    for i,m in enumerate(q.tolist()): v=min(m,v+(1-v)*s); o[i]=v
    return aplicar(x,20*np.log10(np.minimum(uniform_filter1d(o,k),q if k==1 else minimum_filter1d(o,3))))
SALA=ambiente(.42,6500,[(.007,.5),(.013,.42),(.021,.3),(.034,.2)],1); BREU=ambiente(1.9,3800,[(.019,.3),(.043,.25)],2,.02); RUA=ambiente(1.5,2600,[(.11,.7),(.23,.45),(.37,.3)],3,.05); LOJA=ambiente(.75,4200,[(.016,.5),(.031,.4),(.055,.3)],4,.01)
CAUDA=dict(sala=.6,perto=.4,breu=2.4,pa=1.1,rua=2.2,seco=.05)
def molhar(x,h): return np.stack([fftconvolve(x,h[:,c])[:len(x)] for c in range(2)],1)
def tratar(j):
    """j: {wav, ini, fim, jeito, quem (i, m ou z: iguala o timbre), ganho (dB), tom (<1 = mais grave), molhado (muda a reverberação), apaga (s de saída suave)}"""
    x,sr=sf.read(j['wav'],dtype='float64'); x=x.mean(1) if x.ndim>1 else x; x=x[int(j.get('ini',0)*sr):int(j['fim']*sr) if j.get('fim') else None]
    if j.get('tom'): x=resample_poly(x,1000,round(1000*j['tom']))   # mais grave (<1) = mais lento
    g=gcd(SR,sr); x=resample_poly(x,SR//g,sr//g) if sr!=SR else x   # 22050 e 44100 também
    if j.get('quem') in TIMBRE: x=timbrar(x,j['quem'])
    k=int(.006*SR); x[:k]*=np.linspace(0,1,k); k=min(len(x),int(j.get('apaga',.02)*SR)); x[-k:]*=np.cos(np.linspace(0,np.pi/2,k))
    m=j.get('jeito','sala'); cauda=np.zeros(int(CAUDA[m]*SR)); mo=j.get('molhado')
    if m=='sala':
        x=filtro(x,'high',75); x=sino(x,3200,2.0,.9); x=sino(x,280,-1.5,1); x=np.concatenate([comprimir(nivel(x,-19)),cauda]); y=x[:,None]+molhar(x,SALA)*(.13 if mo is None else mo)
    elif m=='perto':
        x=filtro(x,'high',110); x=prateleira(x,3800,3.5); x=levantar(x,.4,8); x=np.concatenate([comprimir(nivel(x,-20),-26,3.5),cauda]); y=x[:,None]+molhar(x,SALA)*(.08 if mo is None else mo)
    elif m=='breu':
        # meio = voz seca e colada; lados = cópias atrasadas em contrafase, que abrem no fone e somem em mono (celular)
        x=filtro(x,'high',170); x=sino(x,300,-2,.8); x=prateleira(x,3000,5); x=levantar(x); x=np.concatenate([comprimir(nivel(x,-20),-26,4),cauda]); lado=np.zeros(len(x))
        for d,g in ((.0083,.62),(.0171,-.5),(.0297,.36)): d=int(d*SR); lado[d:]+=g*x[:-d]
        lado=filtro(lado,'high',350); y=np.stack([x+lado*.75,x-lado*.75],1)+molhar(x,BREU)*(.32 if mo is None else mo)
    elif m in('pa','rua'):
        x=filtro(x,'band',[420,3600],3); x=sino(x,1450,7,1.1); x=np.tanh(nivel(x,-9)*2.3)/1.6; x=filtro(x,'low',5200); x=np.concatenate([x,cauda])
        if m=='rua': x=filtro(x,'low',1900)
        y=x[:,None]*(1 if m=='pa' else .5)+molhar(x,LOJA if m=='pa' else RUA)*((.3 if m=='pa' else .6) if mo is None else mo)
    else: y=np.repeat(np.concatenate([x,cauda])[:,None],2,1)
    y=y*10**((ALVO+j.get('ganho',0)-sonoridade(y))/20); y=limitar(y,TETO+max(0,j.get('ganho',0))); k=int(.05*SR); y[-k:]*=np.linspace(1,0,k)[:,None]; return y
def nivel(x,alvo):
    """volume pela parte falada, não pelo silêncio"""
    m=x.mean(1) if x.ndim>1 else x; q=int(.02*SR); e=np.sqrt((m[:len(m)//q*q].reshape(-1,q)**2).mean(1)); a=e[e>e.max()*.12]; return x*10**(alvo/20)/np.sqrt((a**2).mean())
if __name__=='__main__':
    os.makedirs('out/som',exist_ok=True)
    for j in json.load(open(sys.argv[1])): y=tratar(j); sf.write(f"out/som/{j['nome']}.wav",y,SR,subtype='PCM_16'); print(j['nome'],j.get('jeito','sala'),round(len(y)/SR,2),'s pico',round(float(np.abs(y).max()),2),'sonoridade',round(sonoridade(y),1))
