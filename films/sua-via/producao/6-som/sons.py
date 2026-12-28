"""Desenho de som e mixagem de "Sua Via".
uso: python sons.py           lê montagem.json, filmagem.json e tomadas.json; grava public/som/*.wav (48 kHz, estéreo, 16 bits) e som.json
     python sons.py previa    soma os clipes do som.json em out/mix_previa.wav e confere volume, falas, silêncios e sincronismo
Nenhum som tem tempo absoluto aqui: cada um é preso a um acontecimento ("sons") ou a uma fala da montagem. Mudou a montagem ou uma tomada, é só rodar de novo.
O volume já vai dentro dos arquivos (1.0 na linha do tempo): a soma simples das faixas é a mixagem pronta. Só apaga os arquivos que ele mesmo listou no som.json anterior."""
import functools,json,os,re,subprocess,sys
import numpy as np,soundfile as sf
from scipy.ndimage import minimum_filter1d,uniform_filter1d
from scipy.signal import fftconvolve,resample_poly
import voz_fx as V
SR,FPS=48000,25; Q=SR//FPS                                  # amostras por quadro
FILME=os.environ.get('FILME','/home/user/remotion/films/sua-via'); SAIDA=f'{FILME}/public/som'
ALVO,TETO=-16.0,-1.8                                        # LUFS do filme inteiro; pico verdadeiro máximo da soma (dBTP)
M=json.load(open('montagem.json')); PL={m['nome']:m for m in M}; FIM=M[-1]['de']+M[-1]['quadros']; TOM=json.load(open('tomadas.json')); LUZ={f['name']:f for f in json.load(open('filmagem.json'))}
TEXTO=dict(m_cpf='Cê… pê… éfe…',i_otimo='Que ótimo.',i_latim='Latim.',m_nota='CPF na nota, senhor?',i_mundo='Moça… O mundo acabou.',m_acabou='Acabou, sim.',m_sistema='Mas o sistema voltou.',i_sangrando='Eu tô sangrando.',
 i_curat='Eu só quero um curativo.',m_cadastro='Com cadastro, sai pela metade do preço.',i_dinheiro='Moça… não existe mais dinheiro.',m_parcela='Então, parcela.',m_juros='Sem juros.',i_fala='Fala baixo!',i_ta_la='Eles tão lá fora.',
 m_caixa='CADASTRO NO CAIXA UM!',i_ta='Tá!',i_tabom='Tá bom.',i_anota='Anota.',m_email='E-mail?',m_cupons='São os cupons, senhor.',i_metros='Quantos metros tem isso?!',m_fila='Fila única, por gentileza.',z_licenca='Com licença…',
 z_fila='Cê tá na fila?',i_to='Tô.',i_curativo='E o meu curativo?',m_falta='Em falta, senhor.',m_via='Quer a sua via?',i_precisa='Não precisa.',m_proximo='Próximo!')
FAIXA_VOZ=dict(m='Voz da Marlene',i='Voz do Ivo',z='Voz do zumbi')

# ---------------------------------------------------------------- tempo
class Falta(Exception): pass
def ini(p): return PL[p]['de']/FPS
def fim(p): return (PL[p]['de']+PL[p]['quadros'])/FPS
def evs(p,nome): return [s[1:] for s in PL[p].get('sons',[]) if s[0]==nome]
def ev(p,nome,k=0):
    """instante absoluto de um acontecimento da montagem"""
    e=evs(p,nome)
    if len(e)<=k: raise Falta(f'{p} não tem mais "{nome}"')
    return float(e[k][0])
def trancos(p): return [(ini(p)+t,f) for t,f in LUZ.get(p,{}).get('trancos',[])]
def fala_ativa(n):
    """começo e fim da parte falada de uma tomada (s), sem as sobras de silêncio"""
    w,a,b=TOM[n]; x,sr=sf.read(w); x=x.mean(1) if x.ndim>1 else x; x=x[int(a*sr):int(b*sr)]; q=int(.01*sr); e=np.sqrt((x[:len(x)//q*q].reshape(-1,q)**2).mean(1)); k=np.where(e>e.max()*10**(-25/20))[0]; return k[0]*.01,k[-1]*.01+.01
FALAS=sorted(([n,a,d,m['nome']] for m in M for n,a,d in m['falas']),key=lambda f:f[1])
FALADO=[(a+fala_ativa(n)[0],a+fala_ativa(n)[1],n,p) for n,a,d,p in FALAS]                       # quando há voz de verdade

# ---------------------------------------------------------------- ferramentas de som
def db(v): return 20*np.log10(np.maximum(v,1e-9))
def lin(d): return 10**(np.asarray(d)/20)
def borda(x,entra=.002,sai=.03):
    x=x.copy()
    for k,l in ((min(len(x),int(entra*SR)),0),(min(len(x),int(sai*SR)),1)):
        if k>1: r=np.sin(np.linspace(0,np.pi/2,k))[:,None]**2; x[-k:]*=r[::-1]*1. if l else 1; x[:k]*=1 if l else r
    return x
@functools.lru_cache(6)
def som(arq): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',arq,'-f','f32le','-ac','2','-ar',str(SR),'-'],capture_output=True,check=True).stdout,np.float32).reshape(-1,2)
def pega(n,a,b,vel=1.,entra=.002,sai=.03):
    """trecho de sfx/<n>.mp3 entre os segundos a e b; vel<1 = mais lento e grave"""
    x=som(f'sfx/{n}.mp3')[int(a*SR):int(b*SR)].astype(np.float64); x=resample_poly(x,1000,round(1000*vel),axis=0) if vel!=1 else x; return borda(x,entra,sai)
def momento(x): p=int(.4*SR); return float(V.lufs(V.potencia(np.pad(x,((p,p),(0,0))),.4,.02).max()))          # pico da sonoridade momentânea (LUFS)
def media(x): return float(V.lufs(V.potencia(x).mean()))
def vol(x,alvo): return x*lin(alvo-momento(x))                                                             # efeito: pelo momento mais forte
def plaina(x): return x*lin(-media(x))                                                                     # leito: média em 0 LUFS, para a curva ser o volume final
def curva(t0,n,pontos):
    """pontos [(instante absoluto, dB)] -> ganho por amostra"""
    t,v=zip(*pontos); return lin(np.interp(t0+np.arange(n)/SR,t,v))[:,None]
def leito(x,n,cruza=1.2):
    """repete x até n amostras com emendas de potência constante"""
    k=int(cruza*SR); r=np.sin(np.linspace(0,np.pi/2,k))[:,None]; y=np.zeros((n+len(x)+k,2)); i=0
    while i<n:
        s=x.copy(); s[-k:]*=r[::-1]
        if i: s[:k]*=r
        y[i:i+len(s)]+=s; i+=len(s)-k
    return y[:n]
def lado(x,p): return x*np.array([np.cos((p+1)*np.pi/4),np.sin((p+1)*np.pi/4)])*np.sqrt(2)                   # p: -1 esquerda, +1 direita
def largura(x,k): m,s=x.mean(1,keepdims=True),(x[:,:1]-x[:,1:])/2*k; return np.concatenate([m+s,m-s],1)
def abre(x,k=.5,d=.013):
    """alarga um som mono só no canal lateral: some em mono, sem efeito pente no celular"""
    m=x.mean(1); s=np.zeros(len(m)); i=int(d*SR); s[i:]=m[:-i]; i=int(d*1.7*SR); s[i:]-=.7*m[:-i]; s=V.filtro(s,'high',250)*k; return np.stack([m+s,m-s],1)
def sala(x,m=.12,h=None,cauda=.5): h=V.SALA if h is None else h; x=np.concatenate([x,np.zeros((int(cauda*SR),2))]); return borda(x+m*np.stack([fftconvolve(x.mean(1),h[:,c])[:len(x)] for c in (0,1)],1),0,.05)
def satura(x,d): x=x/np.abs(x).max(); return np.tanh(x*d)/np.tanh(d)                                         # harmônicos: o grave aparece no celular
def golpe(x,ate=.12):
    """onde está o ataque (s): o maior salto de energia em 3 ms"""
    p=(V.filtro(x,'high',120)**2).sum(1); c=np.concatenate([np.zeros(145),np.cumsum(p)]); k=144; i=np.arange(0,min(int(ate*SR),len(p)-k),12); d=(c[np.minimum(i+145+k,len(c)-1)]-c[i+145])-(c[i+145]-c[i+145-k]); return float(i[np.argmax(d)]/SR)
def apara(x,g):
    """tira o que vem antes do ataque (g s dentro de x), para a batida entrar limpa; devolve (som, onde ficou o ataque)"""
    g+=ataque_em(x,g)/1000; k=max(0,int((g-.0015)*SR)); return borda(x[k:],.001,0),g-k/SR
def junta(*cam):
    """soma camadas (som, atraso s, dB) com os ataques no mesmo instante; devolve (som, onde ficou o ataque)"""
    cam=[(x/lin(momento(x)+20),d,v,golpe(x)) for x,d,v in cam]; g=max(o-d for _,d,_,o in cam); n=max(int((g+d-o)*SR)+len(x)+2 for x,d,_,o in cam); y=np.zeros((n,2))
    for x,d,v,o in cam: i=int(round((g+d-o)*SR)); y[i:i+len(x)]+=x*lin(v)
    return y,g
def fita(x,pos,vel):
    """lê x a partir de pos (s) com a velocidade vel em cada amostra: fita que arranca ou que para"""
    p=pos*SR+np.concatenate([[0],np.cumsum(vel)[:-1]]); i=np.clip(p.astype(int),0,len(x)-2); f=(p-i)[:,None]; return x[i]*(1-f)+x[i+1]*f
def ruido(n,seed): return np.random.RandomState(seed).randn(n,2)
def queda(f0,f1,d,seco=5): t=np.arange(int(d*SR))/SR; f=f1+(f0-f1)*np.exp(-t*9); x=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*seco); return borda(np.stack([x,x],1),.002,.05)     # peso grave
def estalo_de_raio(seed=11,d=.9):
    """raio perto: ondas de choque de um canal tortuoso, primeiro juntas, depois espalhadas e abafadas"""
    r=np.random.RandomState(seed); y=np.zeros((int(d*SR),2)); z=np.cumsum(np.abs(r.normal(2.2,1.2,1500))); dx=np.cumsum(r.normal(0,.9,1500)); dist=np.hypot(90+dx,z); at=(dist-dist.min())/343; k=int(.0024*SR); onda=np.linspace(1,-1,k)
    for c in (0,1):
        for a,b,lp in ((0,.05,9000),(.05,.2,3200),(.2,d-.02,900)):
            h=np.zeros(len(y)); s=(at>=a)&(at<b); np.add.at(h,(at[s]*SR*(1+.002*c)).astype(int),r.uniform(.2,1,s.sum())*r.choice([-1,1,1],s.sum())*90/dist[s]); y[:,c]+=V.filtro(fftconvolve(h,onda)[:len(y)],'low',lp)
    return y/np.abs(y).max()
def zumbido(n,f,brilho=1.,seed=3):
    """reator de lâmpada: pulso na dobra da rede (f pode variar por amostra)"""
    fase=np.cumsum(np.broadcast_to(f,(n,)))/SR; u=np.abs((fase*2)%1-.5)*2; p=np.exp(-(u/.13)**2)-.18; h=V.sino(V.filtro(p,'high',500),3100,9,1.2)*brilho*(1+.25*V.filtro(np.random.RandomState(seed).randn(n),'low',6)*18); g=np.sin(2*np.pi*fase*2)+.45*np.sin(2*np.pi*fase*4+1)+.3*np.sin(2*np.pi*fase*6+2); return np.stack([g*.5+h,g*.5+h*.86],1)

# ---------------------------------------------------------------- mesa: cada som vira um clipe
CLIPES=[]; GOLPES={}; AVISOS=[]
def poe(faixa,nome,arq,t,x,ataque=0.,ate=None,marcas=None):
    """põe x na faixa com o ponto `ataque` (s dentro de x) no instante t; `ate` corta seco. marcas: instantes que a prévia confere (None = t; [] = nenhum)"""
    if marcas is None: ataque+=ataque_em(x,ataque)/1000                                             # o ataque de verdade, medido no som já tratado
    i=int(round((t-ataque)*SR)); x=x[max(0,-i):]; i=max(0,i); f=FIM*Q if ate is None else min(FIM*Q,int(round(ate*SR)))
    if i+len(x)>f: x=borda(x[:max(0,f-i)],0,.003)
    if len(x): CLIPES.append(dict(faixa=faixa,nome=nome,arq=arq,i=i,x=x.astype(np.float32))); GOLPES[arq]=[t] if marcas is None else list(marcas)
def abaixa(t0,n,quanto,antes=.16,depois=.4,so=None):
    """curva em dB que desce `quanto` enquanto alguém fala"""
    t=t0+np.arange(0,n+480,480)/SR; v=np.zeros(len(t))
    for a,b,f,p in FALADO:
        if so is None or f[0] in so: v=np.maximum(v,np.clip(np.minimum((t-a+antes)/(antes*.9),(b+.06+depois-t)/depois),0,1))
    v=v*v*(3-2*v); return lin(-quanto*np.interp(t0+np.arange(n)/SR,t,v))[:,None]
CENAS=[]
def cena(*planos): return lambda f: CENAS.append((planos,f)) or f

# ---------------------------------------------------------------- vozes
JEITO={('p00_olhos','m'):dict(jeito='breu',apaga=.2),('p11_sussurro','i'):dict(jeito='perto',ganho=-.5),('p12_microfone','m'):dict(jeito='pa'),('p22_dois','m'):dict(jeito='pa',ganho=-1),
 ('p15_teclado','m'):dict(molhado=.2,ganho=-.5),('p21_fila','z'):dict(molhado=.22,ganho=-1),('p25_titulo','i'):dict(molhado=.17),('p25_titulo','m'):dict(molhado=.07)}      # fora de quadro = mais sala; o resto é "sala"
DITO=dict(i_metros=dict(ganho=3.2))                         # o grito por cima da impressora é a fala mais alta do filme
LADO={('p22_dois','i'):-.16,('p22_dois','z'):.16,('p21_fila','z'):.2}
@cena()
def vozes():
    rep={n for n,*_ in FALAS if sum(f[0]==n for f in FALAS)>1}; linhas={}
    for n,a,d,p in FALAS:
        j=dict(wav=TOM[n][0],ini=TOM[n][1],fim=TOM[n][2]); j.update(JEITO.get((p,n[0]),{})); j.update(DITO.get(n,{})); j.setdefault('jeito','sala')
        if j['jeito']=='sala': j['quem']=n[0]
        y=lado(V.tratar(j),LADO.get((p,n[0]),0)); corte=None
        if p=='p12_microfone' and 'p13_rua' in PL: corte=fim(p)                                     # do outro lado do corte a voz continua na rua
        if p=='p25_titulo' and n[0]=='i' and evs(p,'impressora_titulo'): corte=ev(p,'impressora_titulo')
        linhas.setdefault(FAIXA_VOZ[n[0]],[]).append([n,p,int(round(a*SR)),y,corte])
        if a+fala_ativa(n)[1]>FIM/FPS+1e-3: AVISOS.append(f'a fala {n} de {p} passa {a+fala_ativa(n)[1]-FIM/FPS:.2f} s do fim do filme: a última sílaba é cortada')
    for faixa,l in linhas.items():
        for k,(n,p,i,y,corte) in enumerate(l):
            if k+1<len(l):                                                                           # a sobra de sala que cruza a próxima fala da mesma pessoa vai dentro do clipe dela
                j=l[k+1][2]//Q*Q
                if i+len(y)>j and l[k+1][2]>i: z=np.zeros((max(l[k+1][2]+len(l[k+1][3]),i+len(y))-j,2)); z[:i+len(y)-j]+=y[j-i:]; z[l[k+1][2]-j:l[k+1][2]-j+len(l[k+1][3])]+=l[k+1][3]; y=y[:j-i]; l[k+1][2:4]=[j,z]
            poe(faixa,TEXTO.get(n,n),f'voz_{n}'+(f'_{p[:3]}' if n in rep else ''),i/SR,y,ate=corte,marcas=[])

# ---------------------------------------------------------------- leitos: chuva, lâmpada, horda
SEM_LAMPADA={'p00_olhos','p01_escuro','p02_lanterna','p11_sussurro','p13_rua'}
def ambiente_ate():
    """instante em que todos os leitos calam: depois do "Não precisa.", os quadros de silêncio antes da impressora"""
    b=ev('p25_titulo','impressora_titulo'); f=[e for a,e,n,p in FALADO if p=='p25_titulo' and e<b]; return min(b-.12,max(f)+.03) if f else b-.16
@cena('p01_escuro','p10_porta','p11_sussurro','p13_rua','p14_anota','p19_horda','p20_ordem','p21_fila','p25_titulo')
def chuva():
    base=pega('chuva',.6,44.2)
    def dentro(t0,t1,arq,nome,pts,giro,lp=1700,entra=.02,sai=.004):
        n=int((t1-t0)*SR); x=leito(np.roll(base,-int(giro*SR),0) if giro else base,n); y=plaina(V.filtro(V.filtro(x,'high',130),'low',lp)); poe('Chuva',nome,arq,t0,borda(y*curva(t0,n,pts),entra,sai),marcas=[])
    a,b=ini('p10_porta'),ini('p11_sussurro'); dentro(0,ini('p13_rua'),'amb_chuva_1','Chuva lá fora',[(0,-41),(a-.1,-41),(a+.05,-35),(b-.1,-35),(b+.3,-37),(ini('p12_microfone')-.05,-37),(ini('p12_microfone')+.2,-40)],0)
    a,b=ini('p13_rua'),fim('p13_rua'); n=int((b-a)*SR); x=leito(base[int(15*SR):],n); poe('Chuva','Chuva na rua','amb_chuva_rua',a,borda(plaina(largura(V.filtro(x,'high',90),1.5))*lin(-23.5),.004,.004),marcas=[])
    a,b=ini('p14_anota'),ini('p20_ordem'); c=ini('p19_horda'); dentro(a,b,'amb_chuva_2','Chuva lá fora',[(a,-39),(c-.05,-39),(c+.05,-30),(b,-30)],20)
    f=[s for s,e,n,p in FALADO if p=='p20_ordem']; a=(f[0] if f else ev('p20_ordem','silencio')+.5)+.7; b=ambiente_ate(); dentro(a,b,'amb_chuva_3','Chuva pela porta aberta',[(a,-52),(a+1.2,-43),(ini('p21_fila'),-41),(ini('p21_fila')+.6,-38),(b,-39)],9,2600,.5,.01)
@cena('p03_nota','p09_parcela','p10_porta','p12_microfone','p14_anota','p20_ordem','p25_titulo')
def lampada():
    """o reator da loja: acende em p03, morre em p10, volta em p12; a luz de cada plano (luz.amb) comanda o som"""
    calha=leito(pega('lampada',2.7,12.9,1.2),FIM*Q); n=len(calha); x=plaina(V.filtro(calha,'high',80))+plaina(zumbido(n,60.))*lin(-1); luz=np.zeros(n)
    for m in M:
        if m['nome'] in SEM_LAMPADA: continue
        i,j=m['de']*Q,(m['de']+m['quadros'])*Q; amb=LUZ.get(m['nome'],{}).get('luz',{}).get('amb',1.0); amb=amb if isinstance(amb,list) else [[0,amb]]; luz[i:j]=np.interp(np.arange(j-i)/SR,*zip(*amb))
    x=x*(np.clip((luz-.15)/.8,0,1.15)**.8)[:,None]; t1,t2=ev('p03_nota','lampada'),ev('p03_nota','lampada_fixa'); v=ev('p12_microfone','lampada_volta'); f=[a for a,b,m,p in FALADO if p=='p20_ordem']; volta=(f[0] if f else ini('p20_ordem')+.5)+.05
    g=curva(0,n,[(t1,-30),(t2+.1,-33),(t2+1.4,-46),(v-.01,-46),(v,-33),(v+.25,-36),(v+1.2,-46),(volta-.01,-46),(volta,-70),(volta+.9,-42),(ini('p21_fila')+.5,-44),(ini('p21_fila')+2,-46)])
    for k,(a,b,e,s) in enumerate([(t1-.045,ev('p10_porta','morre_luz')+.03,.002,.012),(v-.04,ini('p13_rua'),.002,.004),(ini('p14_anota'),ini('p20_ordem'),.004,.003),(volta,ambiente_ate(),.05,.01)]):
        i,j=int(a*SR),int(b*SR); poe('Ambiente',('Lâmpada zumbindo','Lâmpada de volta','Lâmpada zumbindo','Lâmpada no silêncio')[k],f'amb_lampada_{k+1}',a,borda(x[i:j]*g[i:j],e,s),marcas=[])
    def tinidos(p,arq,nome,alvo):
        amb=LUZ[p]['luz']['amb']; on=[ini(p)+b[0] for a,b in zip(amb,amb[1:]) if a[1]<.4 and b[1]>.6]; y=np.zeros((int((on[-1]-on[0]+.9)*SR),2))
        for k,t in enumerate(on):
            c,g=junta((V.filtro(pega('lampada',.35,.47,1+.05*k,.001),'high',1200),0,0),(V.filtro(pega('lampada',.53,.60,1.1,.001,.05),'high',150),.001,-5 if k<len(on)-1 else -1)); c=sala(vol(c,alvo+(1 if t==on[-1] else -k)),.2); i=int((t-on[0]-g+.05)*SR); i=max(0,i); c=c[:len(y)-i]; y[i:i+len(c)]+=c
        poe('Efeitos',nome,arq,on[0],y,.05,marcas=on)
    tinidos('p03_nota','fx_lampada_acende','Lâmpada tentando acender',-25); tinidos('p12_microfone','fx_lampada_volta','Lâmpada volta',-26)
@cena('p10_porta','p11_sussurro','p12_microfone','p14_anota','p18_papel','p19_horda')
def horda_ao_longe():
    a,b=ini('p10_porta'),ini('p12_microfone')+.1; n=int((b-a)*SR); x=leito(pega('horda_gemido',11.0,15.6),n,.6); x=abre(sala(V.filtro(V.filtro(x,'high',160),'low',1300),.5,V.RUA,0),.6); c=ini('p11_sussurro')
    poe('Ambiente','Gemidos atrás da porta','amb_gemidos',a,borda(plaina(x)[:n]*curva(a,n,[(a,-34),(a+.3,-29),(c-.1,-30),(c+.25,-38),(b,-40)]),.05,.15),marcas=[])
    a,b=ini('p14_anota'),ini('p19_horda'); c=ini('p18_papel'); n=int((b-a)*SR); x=plaina(leito(pega('horda_gemido',5.2,15.8),n,1))+plaina(leito(V.filtro(pega('pes_arrastando',60,70),'high',150),n,1))*lin(-3); x=abre(V.filtro(V.filtro(x,'high',120),'low',650),.7)
    poe('Ambiente','A horda chegando','amb_horda_chega',a,borda(plaina(x)*curva(a,n,[(a,-46),(c,-39),(b-.6,-34),(b,-29)])*abaixa(a,n,3),.3,.004),marcas=[])

# ---------------------------------------------------------------- p00 a p03: escuro, susto e luz
@cena('p00_olhos','p25_titulo')
def abertura():
    if 'm_proximo' in TOM:                                                                          # o vídeo recomeça sozinho: a última palavra ainda ecoa sobre a primeira imagem
        w,a,b=TOM['m_proximo']; s,e=fala_ativa('m_proximo'); y=V.tratar(dict(wav=w,ini=a+max(0,e-.36),fim=a+e,jeito='pa',molhado=.7)); n=min(len(y),int(.62*SR)); poe('Efeitos','Eco de “Próximo!” (emenda com o fim)','fx_eco_proximo',0,borda(vol(V.filtro(y[:n],'low',2400),-29)*curva(0,n,[(0,0),(.12,-2),(.62,-26)]),.001,.12),marcas=[])
    p='p00_olhos'; t=ev(p,'morre_luz'); a=ini(p); n=int((t-a+.34)*SR); s=np.arange(n)/SR; f=np.where(s<t-a,60,22+38*np.exp(-np.maximum(0,s-(t-a))*13)); amb=LUZ.get(p,{}).get('luz',{}).get('amb',[[0,1],[t-a,.3],[t-a+.13,0]])
    x=plaina(zumbido(n,f,.8))*(np.clip(np.interp(s,*zip(*amb)),0,1)**.8)[:,None]*lin(-31); e,g=junta((V.filtro(pega('lampada',1.828,1.95,.92,.001),'high',900),0,0),(V.filtro(pega('lampada',.53,.62,.9,.001,.05),'high',120),.002,-3)); e=sala(vol(e,-27.5),.18); y=np.zeros((int((t-a-g)*SR)+len(e),2)); y[:n]+=borda(x,.004,.05); y[int((t-a-g)*SR):]+=e; poe('Efeitos','A luz morre','fx_luz_morre',a,y,marcas=[t])
@cena('p01_escuro','p02_lanterna','p03_nota')
def escuro():
    t=ev('p01_escuro','lanterna'); x=pega('lanterna',.06,.42,1,.001,.08); poe('Efeitos','Clique da lanterna','fx_lanterna',t,sala(vol(V.prateleira(V.filtro(x,'high',150),3500,3),-25),.16),golpe(x,.08))
    a=ini('p01_escuro')+1.5; x=V.filtro(pega('trovao',.30,4.8,.8,.35,2.2),'low',260); poe('Efeitos','Trovão muito longe','fx_trovao_longe',a,vol(largura(x,1.3),-38),marcas=[])
    susto=ev('p03_nota','susto'); b=susto-.055; n=int(b*SR); x=plaina(V.filtro(leito(pega('drone',6,34,.5),n),'low',600))+plaina(V.filtro(leito(pega('drone',12,48),n),'low',420))*lin(-7); c=ini('p02_lanterna')
    poe('Ambiente','Drone grave','amb_drone',0,borda(plaina(x)*curva(0,n,[(0,-52),(.5,-42),(c-.5,-41),(c,-37),(b-.25,-25),(b,-23)]),.03,.006),marcas=[])
    r=pega('susto',.05,1.25,1,.004,.02)[::-1]; r=V.filtro(np.concatenate([np.zeros((int(max(0,.02)*SR),2)),r]),'high',140); n=len(r); poe('Efeitos','Subida para o susto','fx_subida',b-n/SR,borda(vol(r,-20)*curva(0,n,[(0,-26),(n/SR*.55,-9),(n/SR,0)]),.05,.004),marcas=[])
    d=fim('p02_lanterna')-c; y=np.zeros((int((d+.1)*SR),2))                                          # pano da manga e facho correndo a loja
    for k,(q,a0,a1,g,p) in enumerate([(0,60.17,60.62,0,-.3),(.38,4.02,4.34,-2,.3),(.70,61.58,61.80,-3,.1)]):
        s=V.filtro(pega('pes_arrastando',a0,a1,1,.05,.12),'high',900); u=V.filtro(ruido(len(s),k),'band',[500,2600])*np.hanning(len(s))[:,None]**1.5; s=lado(vol(s,-20)+vol(u,-24),p)*lin(g); i=int(q*d*SR); s=s[:len(y)-i]; y[i:i+len(s)]+=s
    poe('Efeitos','Pano e lanterna','fx_pano',c,vol(sala(y,.1,cauda=.2),-31),ate=susto-.05,marcas=[])
    s,g=junta((pega('susto',.046,2.3,1,.001,.8),0,0),(V.filtro(pega('susto',.046,2.3,1.95,.001,.5),'high',350),0,-4),(V.filtro(pega('porta_pancada',5.692,6.05,1.3,.001,.2),'high',500),0,-5),(V.filtro(pega('arrombamento',7.605,7.80,1.4,.001,.12),'high',1500),0,-8),(queda(105,33,.9),0,-5)); n=len(s)
    s=satura(s,1.7)*curva(-g,n,[(0,0),(.32,0),(.78,-15),(1.3,-42)]); poe('Efeitos','Susto','fx_susto',susto,borda(vol(s,-7.2),0,.2),g)

# ---------------------------------------------------------------- música
BATIDA=60/126; ACORDE=192*BATIDA; ATRASO=float(1.125-.75*1.5/1.7)                                       # bossa: tempo, último acorde na versão cheia (s) e atraso do alto-falante (a fita que arranca em trilha.py)
def abertura_da_musica():
    """(instante em que a bossa abre no título, posição dela na versão cheia): cai num tempo do compasso e o acorde final fica entre o rasgo e a campainha"""
    t=ev('p25_titulo','impressora_titulo'); alvo=(evs('p25_titulo','rasga') or [[t+1.3]])[0][0]+.16; nb=max(2,round((alvo-t)/BATIDA)); return t,ACORDE-nb*BATIDA,nb
@cena('p03_nota','p10_porta','p21_fila','p25_titulo')
def bossa():
    radio=som('out/trilha/bossa_radio.wav').astype(np.float64); cheia=som('out/trilha/bossa_cheia.wav').astype(np.float64); r=radio*lin(-media(radio[2*SR:40*SR]))
    a,b=ev('p03_nota','radio_liga'),ev('p10_porta','morre_luz'); D=.46; n=int((b-a)*SR); m=int(D*SR); s=np.linspace(0,1,m); vel=np.concatenate([np.ones(n),(1-s)**1.25]); x=fita(r,0,vel); para=lin(np.interp(s,[0,.06,.75,1],[0,7,3,-30]))[:,None]
    x[:n]*=curva(a,n,[(a,-22.5),(a+1.5,-25.5),(b,-25.5)])*abaixa(a,n,5.5); x[n:]*=lin(-25.5)*para; poe('Música','Bossa no alto-falante do forro','mus_bossa_1',a,borda(V.filtro(x,'high',250),0,.02),marcas=[])
    t,pos,nb=abertura_da_musica(); pos+=ataque_em(cheia[int((pos-1)*SR):int((pos+1)*SR)],1)/1000-.004; a=ev('p21_fila','radio_volta'); b=ambiente_ate(); n=int((t-a)*SR); s=np.arange(n)/SR; vel=np.interp(s,[0,.12,.62,.86,1.25,1.9],[.05,.22,.62,.45,.8,1.])          # volta com medo: hesita e engata
    x=fita(r,pos+ATRASO-vel.sum()/SR,vel)[:int((b-a)*SR)]; n=len(x); p='p22_dois'; g=[(a,-31),(a+.8,-27)]
    if p in PL: z=[e for s0,e,f,q in FALADO if q==p and f[0]=='z']; i=[s0 for s0,e,f,q in FALADO if q==p and f[0]=='i']; g+=[(ini(p),-27.5)]+([(z[0]-.1,-29),(z[0]+.1,-33),(i[0]+.3,-33),(i[0]+.9,-28)] if z and i else [])      # a pausa é a piada: a música quase some
    poe('Música','Bossa volta, tímida','mus_bossa_2',a,borda(V.filtro(x,'high',250)*curva(a,n,g+[(b,-27)])*abaixa(a,n,4),.02,.008),marcas=[])
    c=cheia*lin(-media(cheia[int((ACORDE-20)*SR):int(ACORDE*SR)])); n=FIM*Q-int(t*SR); i=int(pos*SR); y=c[i:i+n]; y=np.pad(y,((0,n-len(y)),(0,0))); poe('Música','Bossa aberta: vira a trilha do filme','mus_bossa_cheia',t,borda(y*lin(-16.5)*abaixa(t,n,10,.12,.5),.002,.003),marcas=[t+.004])
@cena('p12_microfone','p13_rua','p14_anota','p18_papel','p19_horda','p20_ordem')
def tensao():
    """a pancada final da deixa cairia no primeiro quadro de p20: no lugar dela, o corte seco"""
    x=som('out/trilha/tensao.wav').astype(np.float64); e=V.potencia(x,.05,.005); L=V.lufs(e); alto=np.where((np.arange(len(L))*.005>26)&(L>L.max()-6))[0][0]*.005; j=int((alto-.03)*SR); final=alto-.03+golpe(x[j:j+int(.2*SR)],.15)     # mede onde ela bate
    t0=ini('p12_microfone')+.1; t1=ini('p20_ordem'); n=int((t1-t0)*SR); i=int((final-(t1-t0))*SR); x=x[max(0,i):i+n]; x=np.concatenate([np.zeros((n-len(x),2)),x]); p=V.potencia(np.pad(x,((SR//2,SR//2),(0,0))),1.2,.1); at=np.arange(len(p))*.1+.1; nat=np.interp(np.arange(n)/SR,at,uniform_filter1d(V.lufs(p),9))
    r,a,c,h=ini('p13_rua'),ini('p14_anota'),ini('p18_papel'),ini('p19_horda'); pts=[(t0,-60),(t0+.9,-37),(r,-33),(a,-34),(c,-29.5),(h-.5,-27),(h,-18),(t1,-17)]; q=t0+np.arange(n)/SR; x=x*lin(np.interp(q,*zip(*pts))-nat)[:,None]*abaixa(t0,n,2.5); corta=ev('p13_rua','trovao')
    for k,(u,v,e,s) in enumerate([(t0,corta+.02,.3,.02),(a,t1,.25,.003)]): poe('Música',('Tensão começa','Tensão sobe até o corte')[k],f'mus_tensao_{k+1}',u,borda(x[int((u-t0)*SR):int((v-t0)*SR)],e,s),marcas=[])

# ---------------------------------------------------------------- p09 a p13: computador, pancadas, microfone, rua
def pancada(k,forca,grande=False):
    """porta de aço: o mesmo soco em três tons, com a chapa batendo depois"""
    a,b=((21.415,21.80),(22.31,22.76),(23.295,24.1))[k%3]; vel=(1.05,.98,.88)[k%3]; cam=[(pega('porta_pancada',5.690,6.9,vel,.001,.5),0,0),(V.filtro(pega('porta_pancada',5.690,6.2,vel*1.5,.001,.3),'high',450),0,-5),(abre(V.filtro(pega('porta_batidas',a,b,1.05,.001,.2),'high',350)),.012,-6),(queda(120,42,.5,8),0,-7)]
    if grande: cam+=[(pega('impacto',.175,1.6,1,.002,.8),0,-3),(V.filtro(pega('arrombamento',.0,1.1,.95,.002,.6),'high',220),0,-6),(abre(V.filtro(pega('porta_batidas',29.88,30.9,1,.02,.6),'high',300)),.09,-10)]
    y,g=junta(*cam); return sala(satura(y,2.2),.22,V.LOJA,.4),g
@cena('p09_parcela')
def computador():
    a,b=ev('p09_parcela','processa'),ev('p09_parcela','processa_fim'); n=int(.075*SR); t=np.arange(n)/SR; bip=V.filtro(np.sign(np.sin(2*np.pi*880*t))*.5,'band',[500,4200]); bip=borda(np.stack([bip,bip],1),.003,.006); poe('Efeitos','Bipe do terminal','fx_bipe',b,sala(vol(bip,-27),.14,cauda=.3),n/SR,marcas=[b-n/SR])
    d=b-n/SR-.04-a; x=np.concatenate([pega('disquete',40.065,40.29,1,.002,.02),pega('disquete',40.45,40.88,1,.01,.02)]); x=resample_poly(x,1000,round(1000*max(.8,len(x)/SR/d)),axis=0)[:int(d*SR)]; g=golpe(x,.05); poe('Efeitos','O computador pensa','fx_computador',a,sala(vol(borda(abre(V.filtro(x,'high',160),.3),.002,.02),-26),.14,cauda=.25),g)
@cena('p09_parcela','p10_porta','p11_sussurro')
def pancadas():
    l=[(float(e[0]),float(e[1]) if len(e)>1 else 1.) for p in ('p09_parcela','p10_porta') for e in evs(p,'pancada')]; c=ini('p11_sussurro')
    for k,(t,f) in enumerate(l):
        y,g=pancada(k,f,k==len(l)-1); y=vol(y,-10.6+20*np.log10(f)*1.1); n=len(y); prox=l[k+1][0] if k+1<len(l) else c; y=y*curva(t-g,n,[(prox-.02,0),(prox+.12,-13),(prox+.45,-32),(prox+.9,-60)]); poe('Efeitos',f'Pancada {k+1} na porta',f'fx_pancada_{k+1}',t,borda(y,0,.1),g)
    t=ev('p10_porta','morre_luz'); x=V.filtro(pega('lampada',1.828,2.02,.85,.001,.12),'high',500); poe('Efeitos','A lâmpada apaga','fx_lampada_apaga',t,sala(vol(x,-24),.2),golpe(x),marcas=[])
    if evs('p11_sussurro','pancada_longe'): f=evs('p11_sussurro','pancada_longe')[0]; y,g=pancada(1,1.); y=V.filtro(V.filtro(y[:int((g+.55)*SR)],'low',420),'high',45); poe('Efeitos','Pancada surda, longe','fx_pancada_longe',f[0],borda(sala(vol(y,-25.5+20*np.log10(float(f[1] if len(f)>1 else .5)/.5)),.35,V.LOJA,.5),0,.2),g)
@cena('p12_microfone')
def microfone():
    p='p12_microfone'; t=ev(p,'microfonia'); f=[a for a,b,n,q in FALADO if q==p]; b=f[0] if f else t+.52; e=fim(p); n=int((b-t+.03)*SR); n0=int(.045*SR); s=np.arange(n0)/SR; pop=np.stack([np.sin(2*np.pi*230*s)*np.exp(-s*90)]*2,1)+ruido(n0,4)*.2*np.exp(-s*160)[:,None]; pop=V.filtro(pop,'band',[300,3600])
    x=pega('microfonia',.10,1.05,1,.01,.02); x=x[:n]; x=np.pad(x,((0,max(0,n-len(x))),(0,0)))*curva(0,n,[(0,-22),(n/SR*.55,-5),(n/SR-.07,0),(n/SR,-30)]); y=vol(x,-19.5); y[:n0]+=vol(pop,-26); poe('Efeitos','Microfone abre: microfonia','fx_microfonia',t,sala(borda(y,.0005,.01),.25,V.LOJA,.5),marcas=[t])
    n=int((e-t)*SR); x=V.filtro(ruido(n,9),'band',[500,3400])*.7+zumbido(n,60.,.5)*.25; poe('Ambiente','Alto-falante aberto','amb_microfone',t,borda(plaina(x)*curva(t,n,[(t,-37),(b,-37),(b+.4,-41),(e,-41)]),.004,.004),marcas=[])
@cena('p13_rua','p12_microfone')
def rua():
    p='p13_rua'; a=ini(p); n1,t2,t3=ev(p,'pescocos'),ev(p,'trovao'),ev(p,'pescoco_atrasado'); l=[f for f in FALAS if f[3]=='p12_microfone' and f[0][0]=='m']
    if l:                                                                                           # o fim da frase chega à rua atrasado, com o eco dos prédios
        n=l[-1][0]; w,x0,x1=TOM[n]; x,sr=sf.read(w); x=x.mean(1) if x.ndim>1 else x; x=x[int(x0*sr):int(x1*sr)]; q=int(.025*sr); e=db(np.sqrt((x[:len(x)//q*q].reshape(-1,q)**2).mean(1))); forte=(np.where(e>e.max()-8)[0][-1]+1)*.025; y=V.tratar(dict(wav=w,ini=x0+max(0,forte-(n1-a)-.02),fim=x1,jeito='rua',molhado=.75)); n=len(y)
        poe('Efeitos','“…CAIXA UM!” ecoa na rua','fx_eco_rua',a,borda(vol(y,-22)*curva(a,n,[(a,0),(t2,-3),(t2+.35,-24),(t3-.08,-60)]),.006,.02),ate=t3-.05,marcas=[])
    r=np.random.RandomState(7); seg=[(.085,.27),(1.455,1.64),(2.605,2.78),(3.735,3.90)]; cam=[]
    for k in range(18): x=V.filtro(pega('pescoco',*seg[k%4],r.uniform(.78,1.32),.001,.05),'high',240); cam.append((lado(x,0 if k<2 else r.uniform(-.95,.95)),0 if k<3 else r.uniform(.001,.02),0 if k<3 else r.uniform(-8,-1)))
    y,g=junta(*cam); poe('Efeitos','Todos os pescoços estalam juntos','fx_pescocos',n1,sala(vol(V.prateleira(satura(y,2.4),2500,3),-13.5),.16,V.RUA,.35)*1.,g)
    y,g=junta((estalo_de_raio(),0,0),(V.filtro(pega('trovao',.385,1.5,1.2,.002,.7),'high',110),0,0),(V.filtro(pega('trovao',.385,1.4,2.1,.002,.6),'high',420),0,0),(queda(95,42,.7,6),0,-12)); y,g=apara(satura(largura(V.prateleira(V.filtro(y,'high',75),1200,5),.65),6.),g); n=len(y)      # denso e quase mono nos médios: raio no celular é estalo, não grave
    poe('Efeitos','Raio e trovão','fx_trovao',t2,borda(vol(y*curva(-g,n,[(0,0),(.2,-1),(.36,-16),(.52,-38),(.6,-60)]),-8.3),0,.05),g,ate=t3-.05)
    x=V.filtro(pega('pescoco',2.605,2.80,.93,.001,.06),'high',180); y,g=junta((x,0,0),(V.filtro(pega('pescoco',.085,.27,1.1,.001,.05),'high',900),.002,-9)); poe('Efeitos','Um pescoço atrasado','fx_pescoco_atrasado',t3,lado(sala(vol(satura(y,1.8),-16.5),.14,V.RUA,.35),.3),g)

# ---------------------------------------------------------------- p15 a p19: teclado, impressora, invasão
TECLAS=[12.34,13.54,4.315,9.135,15.23,8.415]
def tecla(k,peso):
    h=TECLAS[k%len(TECLAS)]; x=V.filtro(pega('teclado',h-.012,h+.36,.94 if peso else 1,.002,.08),'high',90); cam=[(x,0,0)]+([(queda(190,85,.12,22),0,-7),(V.filtro(pega('porta_batidas',1.94,2.1,1.5,.001,.1),'band',[180,900]),0,-13)] if peso else []); y,g=junta(*cam); return abre(y,.2),g
@cena('p15_teclado','p16_tela','p24_falta')
def teclas():
    k=0
    for p,peso,alvo in (('p15_teclado',1,-19),('p16_tela',0,-22),('p24_falta',1,-21)):
        for e in evs(p,'tecla'): y,g=tecla(k,peso); q=8.5*any(a-.1<float(e[0])<b for a,b,_,_ in FALADO); poe('Efeitos','Tecla',f'fx_tecla_{k+1}',float(e[0]),sala(vol(y,alvo-q),.16),g); k+=1      # a tecla que cai em cima de uma fala bate mais leve
    if evs('p16_tela','crt'): a,b=ev('p16_tela','crt'),fim('p16_tela'); n=int((b-a)*SR); s=np.arange(n)/SR; x=zumbido(n,60.,.35,8)+V.filtro(ruido(n,6),'high',5000)*.05; poe('Ambiente','Monitor de tubo','amb_monitor',a,borda(plaina(x)*lin(-37),.006,.006),marcas=[])
def impressora(d,a,p,de,ate):
    """trecho contínuo da matricial a partir de a (s no arquivo), com o martelo pulsando no ritmo em que o papel sobe em p"""
    i=int((a-.5)*SR); a+=ataque_em(som('sfx/impressora.mp3')[i:i+SR].astype(np.float64),.5)/1000-.0015      # começa em cima de uma batida do martelo
    x=pega('impressora',a,a+d+.02,1,.001,.004)[:int(d*SR)]; x=np.pad(x,((0,int(d*SR)-len(x)),(0,0))); x=V.sino(V.filtro(x,'high',130),240,2.5,.8); tr=[t for t,f in trancos(p)]
    if len(tr)>2: passo=float(np.median(np.diff(tr))); f=((de+np.arange(len(x))/SR-tr[0])/passo)%1; x*=lin(np.interp(f,[0,.04,.7,.84,.97,1],[0,0,-1,-6.5,-6.5,0]))[:,None]
    return plaina(largura(x,1.2))
def abre_espaco(x,t0,quanto,furo=5):
    """abaixa x sob as falas e ainda tira dele a região das consoantes"""
    n=len(x); g=abaixa(t0,n,1.)                                                                      # 0 dB fora da fala, -1 dB nela
    k=-db(g); y=V.sino(x,2600,-furo,.8); return (x*(1-k)+y*k)*lin(-quanto*k)
@cena('p17_impressora','p18_papel','p19_horda','p20_ordem')
def matricial():
    a,b=ev('p17_impressora','impressora'),ini('p20_ordem'); d=b-a; x=impressora(d,11.798,'p17_impressora',a,b); n=len(x); c,h=ini('p18_papel'),ini('p19_horda'); poe('Efeitos','Impressora matricial','fx_impressora',a,borda(abre_espaco(x,a,4.5)*abaixa(a,n,2.5,so='m')*curva(a,n,[(a,-18.5),(a+.5,-20.5),(c-.05,-20.5),(c+.05,-17.8),(h,-17),(h+.1,-19),(b,-19)]),.001,.003),marcas=[a])
def cola(y,x,t,alvo,g=None):
    """soma x em y com o ataque no instante t (s dentro de y); g = onde está o ataque em x (None = procura)"""
    i=int(round((t-(golpe(x) if g is None else g))*SR)); x=vol(x,alvo)[max(0,-i):]; i=max(0,i); x=x[:max(0,len(y)-i)]; y[i:i+len(x)]+=x
def mais_forte(n,d):
    """onde (s) sfx/<n>.mp3 sustenta mais volume durante d segundos"""
    p=np.cumsum(np.concatenate([[0],V.potencia(som(f'sfx/{n}.mp3').astype(np.float64),.05,.01)])); k=int(d/.01); return float(np.argmax(p[k:]-p[:-k])*.01)
def segue(x,t0,pontos,jan=.12):
    """faz o volume de x seguir a curva (instante, LUFS), apagando as subidas e descidas que ele já tinha"""
    m=int(jan/2*SR); p=V.lufs(V.potencia(np.pad(x,((m,m),(0,0)),'reflect'),jan,.02)); q=np.arange(len(x))/SR; return x*lin(-np.interp(q,np.arange(len(p))*.02,uniform_filter1d(p,3)))[:,None]*curva(t0,len(x),pontos)
@cena('p19_horda','p20_ordem')
def invasao():
    """três planos e um rugido só: arromba, bote e grito na lente. Cresce em volume, altura e brilho e morre seco no corte para p20"""
    l=[q for q in PL if q.startswith('p19')]; um=lambda nome: next((float(e[0]) for q in l for e in evs(q,nome)),None); a,bote,grito,b=ev('p19_horda','arrombamento'),um('bote'),um('grito'),ini('p20_ordem'); m1,m2=bote or a+(b-a)*.41,grito or a+(b-a)*.68; tr=[(t,f) for q in l for t,f in trancos(q) if t>a+.02]; fontes=[(7.93,8.9,1.),(.012,1.3,.95),(1.70,3.2,.9),(6.18,7.2,1.)]
    y,g=junta((pega('arrombamento',7.60,7.93,1,.001,.05),0,0),(pega('impacto',.175,1.6,1,.002,.8),0,-2),(V.filtro(pega('porta_pancada',5.690,6.9,.85,.001,.5),'high',60),0,-3),(V.filtro(pega('arrombamento',7.60,7.93,1.6,.001,.1),'high',700),0,-7),(queda(110,34,.8),0,-5)); poe('Efeitos','A porta arromba','fx_arromba',a,borda(vol(satura(y,2.2),-10.3),0,.1),g,ate=b)
    n=int((b-a)*SR); y=vol(abre(V.filtro(pega('arrombamento',3.76,3.76+b-a+.05),'high',150),.5)[:n],-16); y=np.pad(y,((0,n-len(y)),(0,0)))
    for k,(t,f) in enumerate(tr):                                                                   # um instante antes de cada batida a chapa recua: a pancada entra limpa
        u,v,vel=fontes[k%4]; c,g=junta((pega('arrombamento',u,v,vel,.001,.3),0,0),(V.filtro(pega('porta_pancada',5.690,6.4,1.1-.08*k,.001,.3),'high',90),0,-3)); c,g=apara(satura(c,2.),g); y*=curva(a,n,[(t-.09,0),(t-.05,-10),(t+.05,-10),(t+.16,-3)]); cola(y,lado(c,(-.35,.35,0,-.2)[k%4]),t-a,-15.5+2.6*f-5*any(q and abs(t-q)<.03 for q in (bote,grito))-5*(t>m2+.03),g)
    poe('Efeitos','Chapa rasgando e batendo','fx_chapa',a,borda(y,.01,.003),marcas=[t for t,f in tr])
    t=ev('p19_horda','rugido'); n=int((b-t)*SR); s=t+np.arange(n)/SR; vel=np.interp(s,[t,m1,m2,b],[.88,.98,1.12,1.3]); R,Z=[som(f'sfx/{q}.mp3').astype(np.float64) for q in ('horda_rugido','zumbi_grunhido')]; x=plaina(lado(fita(R,9.15,vel),-.5))+plaina(lado(fita(R,1.48,vel*.93),.5))+plaina(abre(fita(Z,.12,vel),.8))*lin(-3)
    x=V.sino(V.filtro(sala(x,.18)[:n],'high',110),900,3,.7); k=np.interp(s,[t,b],[0,1])[:,None]; poe('Efeitos','Rugido da horda','fx_rugido',t,borda(segue(x*(1-k)+V.prateleira(x,1800,7)*k,t,[(t,-19),(m1,-16),(m2,-15),(b,-14)]),.02,.003),marcas=[])
    if bote:                                                                                        # o ar corta antes, o rosnado e o baque caem no corte
        pre=.17; d=m2-bote+.07; n=int((pre+d)*SR); s=np.arange(n)/SR-pre; y=np.zeros((n,2))
        for k,(f,c) in enumerate([(260,-.105),(620,-.07),(1400,-.038),(3000,-.008)]): y+=V.filtro(ruido(n,30+k),'band',[f,f*2.4])*np.exp(-((s-c)/np.where(s<c,.05,.03))**2)[:,None]*lin(-1.5*k)
        y*=np.where(s<0,np.interp(s,[-.035,-.008],[1,.08]),1)[:,None]                                # um vácuo mínimo antes do corte: o baque sai do nada
        q=mais_forte('zumbi_grunhido',d*1.22); w=mais_forte('horda_rugido',d*1.35); c=satura(pega('zumbi_grunhido',q,q+d*1.22,1.22,.002,.06),3.)+satura(pega('horda_rugido',w,w+d*1.35,1.35,.002,.06),2.)[:,::-1]*.7; c=segue(V.sino(V.filtro(c,'high',130),1900,4,.7),0,[(0,-1),(d,1)])
        y=vol(y,-7); [cola(y,x,pre,v,g) for x,v,g in ((c,0,0),(pega('impacto',.175,.8,1.25,.001,.3),-5,None),(V.filtro(pega('porta_pancada',5.690,6.0,1.6,.001,.15),'high',600),-4,None),(queda(130,48,.3,9),-9,0))]
        poe('Efeitos','O bote na câmera','fx_bote',bote,borda(vol(satura(y,3.5),-8.2),.01,.06),pre,ate=b)
    if grito:                                                                                       # seco e no centro, colado na lente; 70 Hz de aspereza é o que faz um grito alarmar
        pre=.004; d=b-grito+.02; n=int((pre+d)*SR); s=np.arange(n)/SR; y=np.zeros((n,2)); q=mais_forte('horda_rugido',d*1.5); w=mais_forte('zumbi_grunhido',d*1.9)
        for x,v in ((lado(pega('horda_rugido',q,q+d*1.5,1.5,.002,.01),-.15),0),(lado(pega('horda_rugido',5.15,5.15+d*1.24,1.24,.002,.01),.15),-2),(V.filtro(pega('zumbi_grunhido',w,w+d*1.9,1.9,.002,.01),'high',350),-3)): cola(y,x,pre,v,0)
        y=segue(satura(V.sino(V.filtro(y,'high',200),2700,6,.6),4.)*(1+.28*np.sin(2*np.pi*70*s))[:,None],0,[(0,-1.5),(pre+d,1.5)]); y[:int(pre*SR)]=0; [cola(y,x,pre,v) for x,v in ((V.filtro(pega('susto',.046,.046+d*1.6,1.6,.001,.05),'high',600),-5),(pega('impacto',.175,.7,1.1,.001,.3),-8))]
        poe('Efeitos','O grito na lente','fx_grito',grito,borda(vol(satura(y,3.),-6.6),.001,.003),pre,ate=b)

# ---------------------------------------------------------------- p21 a p25: fila, campainha, título
def campainha(alvo): x=pega('campainha',.262,4.2,1396.9/1359.5,.001,1.6); return sala(vol(abre(x,.35,.009),alvo),.12),golpe(x,.06)      # afinada em fá, a tônica da bossa
@cena('p21_fila')
def fila():
    a=ev('p21_fila','pes'); f=[s for s,e,n,p in FALADO if p=='p21_fila']; b=(f[0] if f else fim('p21_fila')-.6)+.9; n=int((b-a)*SR); x=plaina(V.filtro(pega('pes_arrastando',112.555,112.555+b-a+.05),'high',170)[:n])+plaina(V.filtro(lado(pega('pes_arrastando',62.99,62.99+b-a+.05)[:n],.4),'high',170))*lin(-4)
    poe('Ambiente','Pés arrastando para a fila','amb_pes',a,borda(plaina(largura(x,1.3))*curva(a,n,[(a,-29),(b-1.2,-30),(b-.85,-40),(b,-54)]),.004,.2),marcas=[])
@cena('p22_dois')
def campainha_do_balcao():
    t=ev('p22_dois','campainha'); y,g=campainha(-20); n=len(y); f=min([a for a,b,q,p in FALADO if a>t],default=t+1); poe('Efeitos','Campainha do balcão','fx_campainha',t,borda(y*curva(t-g,n,[(f-.1,0),(f+.04,-6),(f+2.2,-26)]),0,.8),g,ate=t+3)
@cena('p25_titulo')
def titulo():
    p='p25_titulo'; e=evs(p,'impressora_titulo')[0]; a=float(e[0]); d=float(e[1]) if len(e)>1 else 2.2; d=min(d,FIM/FPS-a); r=ev(p,'rasga'); fimsrc=25.64; x=impressora(d,fimsrc-d,p,a,a+d); n=len(x)
    poe('Efeitos','A impressora imprime assim mesmo','fx_impressora_titulo',a,borda(abre_espaco(x,a,6)*curva(a,n,[(a,-15.5),(a+.35,-18),(r-.02,-18),(r+.1,-25),(a+d,-26)]),.001,.02),marcas=[a])
    x=pega('papel',.262,.752,1.12,.001,.03); x/=lin(momento(x)); cola(x,pega('papel',6.822,6.90,1,.001,.04),golpe(x,.05),-1); g=golpe(x,.05); x=V.prateleira(V.filtro(x,'high',250),4000,2); poe('Efeitos','Rasga a via do cliente','fx_rasga',r,sala(vol(abre(x,.4),-17.5),.1,cauda=.3),g)
    t=ev(p,'campainha'); y,g=campainha(-18.5); n=len(y); poe('Efeitos','Campainha','fx_campainha_titulo',t,y*curva(t-g,n,[(t+.12,0),(t+.35,-5),(t+2,-18)]),g)

# ---------------------------------------------------------------- mesa final
def integrada(x):
    p=V.potencia(x,.4,.1); p=p[V.lufs(p)>-70]; return float(V.lufs(p[V.lufs(p)>V.lufs(p.mean())-10].mean()))
def pico_verdadeiro(x):
    """pico entre amostras (4x) de cada bloco de 16 amostras"""
    k=len(x)//16; o=np.zeros(k)
    for c in (0,1): o=np.maximum(o,np.abs(resample_poly(x[:,c].astype(np.float32),4,1))[:k*64].reshape(k,64).max(1))
    return o
def limitador(x):
    """curva de ganho (uma por bloco de 16 amostras) que segura a soma no TETO, com 4 ms de antecipação"""
    q=np.minimum(1,lin(TETO)/np.maximum(pico_verdadeiro(x),1e-9)); q=minimum_filter1d(q,25); s=1-np.exp(-16/(.13*SR)); v=1.; o=np.empty(len(q))
    for i,m in enumerate(q.tolist()): v=min(m,v+(1-v)*s); o[i]=v
    return uniform_filter1d(o,12)
def somar(cl):
    y=np.zeros((FIM*Q,2),np.float32)
    for c in cl: y[c['i']:c['i']+len(c['x'])]+=c['x']
    return y
def gravar():
    y=somar(CLIPES); g=0.
    for _ in range(4):                                                                               # volume geral e limitador, até a soma fechar no ALVO
        z=y*np.float32(lin(g)); q=limitador(z); w=np.interp(np.arange(len(z)),np.arange(len(q))*16+8,q).astype(np.float32); erro=ALVO-integrada(z*w[:,None]); g+=erro
        if abs(erro)<.05: break
    z=y*np.float32(lin(g)); q=limitador(z); w=(np.interp(np.arange(len(z)),np.arange(len(q))*16+8,q)*lin(g)).astype(np.float32); print(f'ganho geral {g:+.1f} dB; limitador segura até {-db(q.min()):.1f} dB')
    velhos=[c['arquivo'] for f in json.load(open('som.json'))['faixas'] for c in f['clipes']] if os.path.exists('som.json') else []; os.makedirs(SAIDA,exist_ok=True); faixas={}
    for c in sorted(CLIPES,key=lambda c:c['i']):
        i,x=c['i'],c['x']*w[c['i']:c['i']+len(c['x']),None]; de=i//Q; x=np.concatenate([np.zeros((i-de*Q,2),np.float32),x]); x=np.pad(x,((0,-len(x)%Q),(0,0))); q=len(x)//Q; nome=f"{c['arq']}.wav"; sf.write(f'{SAIDA}/{nome}',np.clip(np.round(x*32768),-32768,32767).astype(np.int16),SR,subtype='PCM_16')
        f=c['faixa']; k=0
        while True:                                                                                  # clipe que cruza outro desce para a próxima faixa: Efeitos A, B, C…
            n=f"{f} {chr(65+k)}" if f=='Efeitos' or k else f; u=faixas.setdefault(n,[])
            if not u or u[-1]['de']+u[-1]['quadros']<=de: break
            k+=1
        u.append(dict(nome=c['nome'],arquivo=f'som/{nome}',de=de,quadros=q,volume=1.0))
    ordem=[*FAIXA_VOZ.values(),'Música','Chuva','Ambiente','Efeitos']; faixas=sorted(((n,c) for n,c in faixas.items() if c),key=lambda f:(next(i for i,o in enumerate(ordem) if f[0].startswith(o)),f[0])); json.dump(dict(faixas=[dict(faixa=n,clipes=c) for n,c in faixas]),open('som.json','w'),ensure_ascii=False,indent=1)
    novos={c['arquivo'] for _,l in faixas for c in l}; [os.remove(f'{FILME}/public/{a}') for a in velhos if a not in novos and re.fullmatch(r'som/(voz|mus|amb|fx)_\w+\.wav',a) and os.path.exists(f'{FILME}/public/{a}')]
    json.dump(GOLPES,open('out/tmp_som_golpes.json','w'),indent=0); print(len(novos),'clipes em',len(faixas),'faixas:',', '.join(f'{n} {len(l)}' for n,l in faixas))

# ---------------------------------------------------------------- prévia: monta a partir do som.json e confere os arquivos gravados
def ataque_em(x,t,folga=.03):
    """atraso (ms) entre o maior salto de energia perto de t e o instante pedido"""
    i=int(round(t*SR)); f=int(folga*SR); m=960; z=np.pad(x,((m+f,m+f),(0,0))); w=z[i:i+2*(m+f)]; p=(V.filtro(w,'high',120)**2).sum(1); c=np.concatenate([[0],np.cumsum(p)]); k=144; j=np.arange(m,m+2*f,6); d=(c[j+k]-c[j])-(c[j]-c[j-k]); return (j[int(np.argmax(d))]-m-f)/SR*1000
def previa():
    F=json.load(open('som.json'))['faixas']; ruins=[]; ok=lambda c,msg: None if c else ruins.append(msg); buf={}; clipe={}; total=FIM*Q
    for f in F:
        b=np.zeros((total,2),np.float32); fimant=0
        for c in f['clipes']:
            x,sr=sf.read(f"{FILME}/public/{c['arquivo']}",dtype='float32',always_2d=True); info=sf.info(f"{FILME}/public/{c['arquivo']}")
            ok(sr==SR and x.shape[1]==2 and info.subtype=='PCM_16',f"{c['arquivo']}: não é 48 kHz estéreo 16 bits"); ok(len(x)==c['quadros']*Q,f"{c['arquivo']}: {len(x)/Q:.2f} quadros, clipe de {c['quadros']}"); ok(all(isinstance(c[k],int) for k in ('de','quadros')),f"{c['nome']}: quadro quebrado")
            ok(c['de']>=fimant,f"{f['faixa']}: {c['nome']} cruza o clipe anterior"); ok(c['de']+c['quadros']<=FIM,f"{c['nome']} passa do fim do filme"); fimant=c['de']+c['quadros']; b[c['de']*Q:fimant*Q]+=(x*c['volume'])[:total-c['de']*Q]; clipe[c['arquivo'][4:-4]]=(c['de']*Q,x)
            for lado_,v in (('começo',np.abs(x[:3]).max()),('fim',np.abs(x[-3:]).max())): ok(v<10**(-34/20),f"{c['arquivo']}: estala no {lado_} ({db(v):.0f} dB)")
        buf[f['faixa']]=b
    mix=sum(buf.values()); sf.write('out/mix_previa.wav',np.clip(mix,-1,1),SR,subtype='PCM_24')
    e=subprocess.run(['ffmpeg','-hide_banner','-nostats','-i','out/mix_previa.wav','-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr; r=e[e.rindex('Summary'):]; num=lambda k: float(re.search(k+r':\s+(-?[\d.]+|-inf)',r).group(1)); I,LRA,TP=num('I'),num('LRA'),num('Peak'); print(f'{total/SR:.2f} s | {I} LUFS integrado, faixa dinâmica {LRA} LU, pico verdadeiro {TP} dBTP')
    ok(abs(I-ALVO)<=.7,f'volume integrado {I}, alvo {ALVO}'); ok(TP<=-1.5,f'pico verdadeiro {TP}')
    voz=sum(b for n,b in buf.items() if n.startswith('Voz')); mus=buf['Música']; fora=mix-voz; med=lambda x,a,b: float(V.lufs(V.potencia(x[int(a*SR):int(b*SR)],.1,.025).mean())); fone=lambda x: V.filtro(V.filtro(np.repeat(x.mean(1,keepdims=True),2,1).astype(np.float64),'high',350,3),'low',9000); vf,ff=fone(voz),fone(fora); T=[]
    print('fala           plano            voz  -música  -tudo  -tudo no celular')
    for a,b,n,p in FALADO:
        b=min(b,FIM/FPS); y=voz[int(a*SR):int(b*SR)]; k=V.potencia(y,.1,.025); so=k>np.percentile(k,95)*.1; q=lambda x: float(V.lufs(V.potencia(x[int(a*SR):int(b*SR)],.1,.025)[so].mean())); v,dm,dt,dc=q(voz),q(voz)-q(mus),q(voz)-q(fora),q(vf)-q(ff); T.append((n,p,v)); print(f'{n:12s} {p:14s} {v:6.1f} {dm:8.1f} {dt:7.1f} {dc:7.1f}'); ok(dm>=9,f'{n}: só {dm:.1f} dB acima da música'); ok(dt>=(6 if p=='p18_papel' else 9),f'{n}: só {dt:.1f} dB acima do fundo')
    com=[v for n,p,v in T if n not in DITO]; print(f'falas: mediana {np.median(com):.1f} LUFS, de {min(com):.1f} a {max(com):.1f}; grito {[round(v,1) for n,p,v in T if n in DITO]}'); ok(max(com)-min(com)<=3.5,'falas com volumes diferentes demais'); ok(all(v>max(com) for n,p,v in T if n in DITO),'o grito não é a fala mais alta')
    s=[(ini(m['nome']) if e_[0]=='silencio' else 0,float(e_[1]),float(e_[2])) for m in M for e_ in m.get('sons',[]) if e_[0]=='silencio']
    for _,a,d in s: v=np.abs(mix[int(round(a*SR)):int(round((a+d)*SR))]).max(); print(f'silêncio de {a:.2f} s a {a+d:.2f} s: pico {db(v):.0f} dBFS'); ok(v<10**(-90/20),'o silêncio de p20 tem som')
    if evs('p25_titulo','impressora_titulo'): a,b=ambiente_ate()+.02,ev('p25_titulo','impressora_titulo'); v=med(mix,a,b) if b-a>.1 else float(V.lufs(V.potencia(mix[int(a*SR):int(b*SR)],b-a-.001,.01).mean())); print(f'respiro antes da impressora ({(b-a)*FPS:.0f} quadros): {v:.0f} LUFS'); ok(v<-42,'o respiro antes da impressora não está vazio')
    p19=[m['nome'] for m in M if m['nome'].startswith('p19')]
    if len(p19)>1:
        rug=np.zeros((total,2))
        for c in ('fx_rugido','fx_bote','fx_grito'):
            if c in clipe: i,x=clipe[c]; rug[i:i+len(x)]+=x
        u=[(med(rug,ini(p)+.04*(k==0),fim(p)),med(mix,ini(p),fim(p))) for k,p in enumerate(p19)]; print('p19, plano a plano (rugido / tudo, LUFS):',', '.join(f'{p} {r_:.1f}/{t_:.1f}' for p,(r_,t_) in zip(p19,u))); ok(all(y_[0]>x_[0]+.5 and y_[1]>x_[1] for x_,y_ in zip(u,u[1:])),'p19 não cresce de um plano para o outro')
    G=json.load(open('out/tmp_som_golpes.json')); L=[]
    for arq,l in G.items():
        for t in l: i,x=clipe[arq]; L.append((abs(d:=ataque_em(x,t-i/SR)),d,arq,t))
    L.sort(reverse=True); print(f'{len(L)} batidas conferidas; maiores desvios:',', '.join(f'{a} {d:+.1f} ms' for _,d,a,t in L[:6])); [ok(q<=5,f'{a} em {t:.2f} s: {d:+.1f} ms fora') for q,d,a,t in L]
    ref=np.median([momento(fone(voz[int(a*SR):int(b*SR)])) for a,b,n,p in FALADO]); refc=np.median([momento(voz[int(a*SR):int(b*SR)]) for a,b,n,p in FALADO]); print('sustos e pancadas acima da fala (inteiro / celular):',end=' ')
    for arq in [a for a in clipe if a.startswith(('fx_susto','fx_pancada_1','fx_pancada_2','fx_pancada_3','fx_trovao','fx_arromba','fx_bote','fx_grito')) and 'longe' not in a]: x=clipe[arq][1].astype(np.float64); d,c=momento(x)-refc,momento(fone(x))-ref; print(f'{arq[3:]} {d:+.0f}/{c:+.0f}',end='  '); ok(d>=2 and c>=1,f'{arq}: só {d:+.1f} dB sobre a fala ({c:+.1f} no celular)')
    print(); [print('FALHA:',x) for x in ruins]; print('tudo certo' if not ruins else f'{len(ruins)} falhas'); return not ruins

if __name__=='__main__':
    if 'previa' in sys.argv[1:]: sys.exit(0 if previa() else 1)
    for planos,f in CENAS:
        falta=[p for p in planos if p not in PL]
        if falta: AVISOS.append(f'{f.__name__}: a montagem não tem mais {", ".join(falta)}; estes sons ficaram de fora'); continue
        try: f()
        except Falta as e: AVISOS.append(f'{f.__name__}: {e}; estes sons ficaram de fora')
    gravar(); [print('ATENÇÃO:',a) for a in AVISOS]
