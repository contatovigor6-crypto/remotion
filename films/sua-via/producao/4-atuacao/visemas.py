"""Alinha cada fala com o seu texto e devolve, quadro a quadro, o que os lábios devem fazer: abrir nas vogais, fechar em m/p/b, tocar o dente em f/v, arredondar em o/u.
Alinhamento próprio, sem rede: cada classe de som tem uma assinatura de energia por faixa, e a sequência do texto é encaixada no áudio por programação dinâmica.
uso: python visemas.py [fala ...]   mostra o alinhamento"""
import json,sys
import numpy as np,soundfile as sf
# A vogal aberta, E média da frente, O média de trás, I e U fechadas, M, N nasais, P p/b, T oclusivas de língua, S s/z, X ch/j/tch, F f/v, L líquidas; espaço = pausa possível, vírgula = pausa certa
TEXTO=dict(m_cpf='SE,PE,AFI',i_otimo='TI AXIMU',i_latim='LAXIN',m_nota='SEPEAFI NA NATA SENO',i_mundo='MOSA,U MUNTU ATAPOU',m_acabou='ATAPO,SIN',m_sistema='MAS U SISTEMA FOUTO',i_sangrando='EU TO SANTLANTU',
 i_curat='EU SA TELU UN TULAXIFU',m_cadastro='TON TATASTLU,SAI PELA METAXI TU PLESU',i_dinheiro='MOSA,NAN ESISXI MAIS XINELU',m_parcela='ENTAN,PASALA',m_juros='SEN XULUS',i_fala='FALA PAIXU',i_ta_la='ELIS TAN LA FALA',
 m_caixa='TATASTLU NU TAIXA UN',i_ta='TA',i_tabom='TA PON',i_anota='ANATA',m_email='I MEU',m_cupons='SAN US TUPONS SENO',i_metros='TUANTUS MATLUS TEN ISU',m_fila='FILA UNITA,PU XENXILESA',z_licenca='TON LISENSA',
 z_fila='SE TA NA FILA',i_to='TO',i_curativo='I U MEU TULAXIFU',m_falta='EN FAUTA SENO',m_via='TAL A SUA FIA',i_precisa='NAN PLESISA',m_proximo='PLASIMU')
# energia (dB), fração grave <350, média 450-1200, frente 1500-3000, aguda >3500  (média, desvio); duração esperada (s, desvio)
S={'A':((-3,5),(.25,.2),(.5,.22),(.12,.12),(.03,.05),(.1,.06)),'E':((-4,5),(.4,.22),(.3,.2),(.18,.14),(.04,.06),(.09,.05)),'O':((-4,5),(.35,.2),(.55,.22),(.03,.05),(.01,.03),(.1,.06)),
 'I':((-7,6),(.75,.2),(.06,.1),(.14,.12),(.05,.07),(.08,.05)),'U':((-8,6),(.72,.2),(.2,.15),(.03,.05),(.01,.03),(.07,.04)),'M':((-12,6),(.9,.1),(.06,.07),(.02,.04),(.01,.02),(.07,.03)),
 'N':((-11,6),(.82,.15),(.08,.1),(.05,.06),(.01,.03),(.06,.03)),'P':((-26,9),(.6,.35),(.2,.2),(.1,.15),(.08,.15),(.065,.03)),'T':((-24,10),(.45,.35),(.15,.2),(.15,.2),(.2,.25),(.065,.03)),
 'S':((-15,7),(.12,.18),(.05,.08),(.1,.12),(.72,.22),(.1,.04)),'X':((-14,7),(.1,.15),(.05,.08),(.45,.22),(.4,.22),(.09,.04)),'F':((-20,8),(.45,.35),(.15,.15),(.12,.14),(.25,.25),(.075,.03)),
 'L':((-8,6),(.5,.25),(.3,.2),(.08,.1),(.02,.04),(.05,.025)),'_':((-48,12),None,None,None,None,None)}
PASSO=.01; VOGAIS='AEOIU'; FAIXAS=[(80,350),(350,700),(700,1200),(1200,2200),(2200,3500),(3500,7000)]
def medir(x,sr):
    """-> (assinatura de partida: energia e frações; energia por faixa em dB) a cada 10 ms"""
    w=int(.03*sr); h=int(PASSO*sr); n=len(x)//h; f=np.fft.rfftfreq(w,1/sr); v=[]; g=[]
    for i in range(n):
        c=int((i+.5)*h); s=np.pad(x,(w,w))[c+w-w//2:c+w-w//2+w]*np.hanning(w); P=np.abs(np.fft.rfft(s))**2; t=P.sum()+1e-12
        v.append([10*np.log10(t),P[f<350].sum()/t,P[(f>=450)&(f<1200)].sum()/t,P[(f>=1500)&(f<3000)].sum()/t,P[f>3500].sum()/t]); g.append([10*np.log10(P[(f>=a)&(f<b)].sum()+1e-12) for a,b in FAIXAS])
    v,g=np.array(v),np.array(g); p=np.percentile(v[:,0],96); v[:,0]-=p; return v,np.clip(g-p,-55,5)
def encaixar(fs,custos,n):
    K=len(fs); B=np.full((K+1,n+1),1e18); B[0,0]=0; T=np.zeros((K+1,n+1),int)
    for k,c in enumerate(fs):
        ac=np.concatenate([[0],np.cumsum(custos(c))])
        for t in range(n+1):
            if c=='_': d=np.arange(0,t+1); pen=np.where(d==0,0,2.0)       # pausa: opcional e de qualquer tamanho
            elif c==',': d=np.arange(12,t+1); pen=np.zeros(len(d))
            else: m,s=S[c][5]; d=np.arange(2,min(45,t)+1); u=(d*PASSO-m)/s; pen=1.6*np.minimum(.5*u**2,14)*np.where((u>0)&(c in VOGAIS),.4,1)
            if len(d)==0: continue
            z=B[k,t-d]+ac[t]-ac[t-d]+pen; q=int(z.argmin()); B[k+1,t]=z[q]; T[k+1,t]=d[q]
    r=[]; t=n
    for k in range(K,0,-1): d=T[k,t]; r.append((fs[k-1],(t-d)*PASSO,t*PASSO)); t-=d
    return [q for q in reversed(r) if q[2]>q[1]]
def partida(v):
    def f(c):
        c='_' if c==',' else c; e=np.zeros(len(v))
        for q in range(5):
            if S[c][q] is not None: e+=.5*((v[:,q]-S[c][q][0])/S[c][q][1])**2+np.log(S[c][q][1]/(8 if q==0 else .2))
        return np.minimum(e,14)
    return f
FEITO={}
def alinhar(nome,takes,voltas=7):
    """-> [(classe, início, fim)] em segundos. Aprende a voz de cada personagem com todas as falas dele: alinha, mede cada classe, alinha de novo."""
    if nome in FEITO: return FEITO[nome]
    D={}
    for q in TEXTO:
        if q[0]==nome[0] and q in takes:
            a,b,c=takes[q]; x,sr=sf.read(a); x=x.mean(1) if x.ndim>1 else x; x=x[int(b*sr):int(c*sr)]; v,g=medir(x,sr); D[q]=(['_']+[k for p in TEXTO[q].replace(',',' , ').split() for k in ((',',) if p==',' else (*p,'_'))],v,g)
    A={q:encaixar(fs,partida(v),len(v)) for q,(fs,v,g) in D.items()}
    for _ in range(voltas):
        J={}
        for q,r in A.items():
            for c,i,f in r: J.setdefault('_' if c==',' else c,[]).append(D[q][2][round(i/PASSO):round(f/PASSO)])
        tudo=np.concatenate([np.concatenate(j) for j in J.values()]); dp=tudo.std(0); E={}
        for c,j in J.items(): j=np.concatenate(j); w=len(j)/(len(j)+12); E[c]=(j.mean(0),np.sqrt(w*j.var(0)+(1-w)*dp**2*.5+9))
        def custos(g):
            def f(c): c='_' if c==',' else c; return np.minimum((.5*((g-E[c][0])/E[c][1])**2+np.log(E[c][1]/6)).sum(1)*.6,16) if c in E else np.full(len(g),9.)
            return f
        A={q:encaixar(fs,custos(g),len(g)) for q,(fs,v,g) in D.items()}
    FEITO.update(A); return A[nome]
# alvo dos lábios por classe: (abertura do lábio de baixo, bico, estica, fecha)
ALVO={'A':(41,0,2,0),'E':(28,0,6,0),'O':(28,13,0,0),'I':(14,0,10,0),'U':(13,17,0,0),'M':(0,3,0,1),'P':(0,3,0,1),'F':(3,0,2,.55),'N':(12,0,3,0),'T':(11,0,3,0),'S':(7,0,6,.15),'X':(11,8,0,0),'L':(18,0,2,0),'_':(0,0,0,0)}
def curvas(falas,n,takes,fps=25):
    """falas [(nome, início)] -> (n,4): abertura, bico, estica, fecha, já com a passagem de um som para o outro"""
    fino=int(round(n/fps/PASSO)); C=np.zeros((fino,4))
    for nome,t0,*_ in falas:
        for q,i,f in alinhar(nome,takes): C[max(0,round((t0+i)/PASSO)):min(fino,round((t0+f)/PASSO))]=ALVO['_' if q==',' else q]
    g=np.exp(-.5*(np.arange(-9,10)/2.6)**2); g/=g.sum(); L=np.stack([np.convolve(C[:,q],g,'same') for q in range(3)],1)   # os sons vizinhos se misturam (coarticulação)
    k=np.exp(-.5*(np.arange(-5,6)/1.6)**2); k/=k.sum(); fe=np.clip(np.convolve(C[:,3],k,'same')*1.15,0,1)
    s=int(round(1/fps/PASSO)); r=np.zeros((n,4))
    for i in range(n): u=slice(i*s,min(fino,i*s+s)); r[i,:3]=L[u].mean(0); r[i,3]=fe[u].max()                                 # fechou em qualquer parte do quadro: o quadro mostra fechado
    return r
if __name__=='__main__':
    T=json.load(open('tomadas.json'))
    for n in (sys.argv[1:] or TEXTO):
        print(n.ljust(12),' '.join(f"{q}{i:.2f}" for q,i,f in alinhar(n,T)),f'| {T[n][2]-T[n][1]:.2f}')
