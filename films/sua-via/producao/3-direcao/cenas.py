"""Plano de filmagem de "Sua Via": tempos, falas, atuação, câmera e luz de cada plano.
uso: python cenas.py            grava out/cena/*.wav, rostos.json, filmagem.json e montagem.json
Eixos da atuação (olhando a tela): yaw + vira para a esquerda, pitch + abaixa a cabeça, gx + olha para a direita,
gy + olha para cima, lid + fecha e - arregala, brow + ergue e - franze, smile + sorri."""
import json,os
import numpy as np,soundfile as sf
from scipy.signal import resample_poly
import visemas
FPS=25
V='out/voz/'
# fala: (arquivo, início, fim)  -> preenchido depois de conferir as tomadas
FALAS=json.load(open('tomadas.json'))
dur=lambda n: FALAS[n][2]-FALAS[n][1]
def seca(n,sr=24000):
    a,b,c=FALAS[n]; x,s=sf.read(a); x=x.mean(1) if x.ndim>1 else x; x=x[int(b*s):int(c*s)].astype(np.float64); x=resample_poly(x,sr,s) if s!=sr else x
    v=np.abs(x); r=np.sqrt((x[v>v.max()*.1]**2).mean()); k=int(.005*sr); x=x*.11/r; x[:k]*=np.linspace(0,1,k); x[-k:]*=np.linspace(1,0,k); return x
def trilha_de_boca(falas,d,sr=24000):
    y=np.zeros(int(round(d*sr)))
    for n,t in falas: s=seca(n,sr); i=int(t*sr); s=s[:max(0,len(y)-i)]; y[i:i+len(s)]+=s
    return y
PLANOS=[]
def plano(nome,d,falas=(),rostos=(),sons=(),**k):
    q=round(d*FPS); PLANOS.append(dict(nome=nome,quadros=q,dur=q/FPS,falas=[list(f) for f in falas],rostos=list(rostos),sons=[list(s) for s in sons],k=k)); return q/FPS
exec(open('direcao.py').read())
if __name__=='__main__':
    os.makedirs('out/cena',exist_ok=True); R=[]; F=[]; M=[]; t=0
    for p in PLANOS:
        rs=[]
        for r in p['rostos']:
            r=dict(r); quem=r.pop('falas',None); r.setdefault('name',p['nome']); r.setdefault('image',f"out/img/{p['k'].get('img')}.png")
            if quem:
                w=f"out/cena/{r['name']}.wav"; y=trilha_de_boca(quem,p['dur']); novo=not os.path.exists(w)
                if not novo: velho,_=sf.read(w); novo=len(velho)!=len(y) or np.abs(velho-y).max()>1e-3
                if novo: sf.write(w,y,24000,subtype='FLOAT')
                r['audio']=w; r['labios']=[[n,round(a,3),visemas.TEXTO[n]] for n,a in quem]
            else: r['dur']=p['dur']
            R.append(r); rs.append(dict(rosto=r['name']))
        if p['k'].get('img') or p['k'].get('video'):
            j={a:b for a,b in p['k'].items() if a!='img'}; j.update(name=p['nome'],dur=p['dur']); 
            if p['k'].get('img') and not j.get('video'): j['image']=f"out/img/{p['k']['img']}.png"
            if rs: j['rostos']=rs
            F.append(j)
        M.append(dict(nome=p['nome'],de=round(t*FPS),quadros=p['quadros'],ini=round(t,2),dur=p['dur'],falas=[[n,round(t+a,3),round(dur(n),3)] for n,a in p['falas']],sons=[[s[0],round(t+s[1],3),*s[2:]] for s in p['sons']])); t+=p['dur']
    json.dump(R,open('rostos.json','w'),ensure_ascii=False,indent=1); json.dump(F,open('filmagem.json','w'),ensure_ascii=False,indent=1); json.dump(M,open('montagem.json','w'),ensure_ascii=False,indent=1)
    for m in M: print(f"{m['nome']:22s} de {m['de']:5d}  {m['quadros']:4d} q  {m['ini']:6.2f}s +{m['dur']:.2f}",' '.join(f"{n}@{a:.2f}" for n,a,_ in m['falas']),'|',' '.join(f"{s[0]}@{s[1]:.2f}" for s in m['sons']))
    print('total',round(t,2),'s',round(t*FPS),'quadros | rostos',len(R),'com',sum(round((next(m['dur'] for m in M if r['name'].startswith(m['nome'])))*FPS) for r in R),'quadros')
