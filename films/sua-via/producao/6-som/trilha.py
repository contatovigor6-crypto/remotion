"""Trilha original de "Sua Via": bossa de elevador ("Por Gentileza") e deixa de tensão ("Horário Comercial")."""
import mido,random,subprocess,numpy as np,soundfile as sf
from scipy.signal import butter,sosfilt,fftconvolve
SF2='/usr/share/sounds/sf2/FluidR3_GM.sf2'; SR=48000; random.seed(4)
def midi(nome,bpm,faixas):
    m=mido.MidiFile(ticks_per_beat=480); t0=mido.MidiTrack(); m.tracks.append(t0); t0.append(mido.MetaMessage('set_tempo',tempo=mido.bpm2tempo(bpm)))
    for canal,prog,vol,pan,rev,notas in faixas:
        t=mido.MidiTrack(); m.tracks.append(t)
        if canal!=9: t.append(mido.Message('program_change',channel=canal,program=prog))
        for c,v in ((7,vol),(10,pan),(91,rev),(93,0)): t.append(mido.Message('control_change',channel=canal,control=c,value=v))
        ev=[]
        for b,d,p,v in notas:
            j=random.gauss(0,5) if b>0 else 0; a=max(0,round(b*480+j)); ev+=[(a,1,p,max(1,min(127,round(v+random.gauss(0,4))))),(max(a+20,round((b+d)*480+j)),0,p,0)]
        ev.sort(key=lambda e:(e[0],e[1])); u=0
        for a,on,p,v in ev: t.append(mido.Message('note_on' if on else 'note_off',channel=canal,note=p,velocity=v,time=a-u)); u=a
    m.save(f'out/trilha/{nome}.mid'); subprocess.run(['fluidsynth','-ni','-q','-g','0.6','-r',str(SR),'-F',f'out/trilha/{nome}.wav','-O','float','-T','wav',SF2,f'out/trilha/{nome}.mid'],check=True,capture_output=True)
    return sf.read(f'out/trilha/{nome}.wav',dtype='float32')[0]
# ---------- "Por Gentileza" : 16 compassos em Fá maior, 126 bpm
AC=[('F',41,[57,60,64,67]),('F',41,[57,60,64,67]),('D',38,[54,60,63,69]),('D',38,[54,60,63,66]),('Gm',43,[58,62,65,69]),('C',36,[58,62,64,69]),('Am',45,[55,60,64,67]),('D',38,[54,60,63,66]),
    ('Bb',46,[57,62,65,69]),('Bbm',46,[55,61,65,67]),('Am',45,[55,60,64,67]),('Ab',44,[56,59,62,65]),('Gm',43,[58,62,65,69]),('C',36,[58,61,64,69]),('F',41,[57,62,64,67]),('C',36,[58,61,64,68])]
MEL=[[(.5,.5,69),(1,.5,72),(1.5,1.5,76),(3,.5,74),(3.5,1,72)],[(.5,2,69),(3,.5,67),(3.5,.5,69)],[(0,.5,72),(.5,1.5,75),(2,.5,74),(2.5,.5,72),(3,1,69)],[(.5,2.5,66),(3.5,.5,69)],
     [(0,.5,70),(.5,.5,74),(1,1.5,77),(2.5,.5,76),(3,1,74)],[(.5,1,76),(1.5,.5,74),(2,1,69),(3,.5,70),(3.5,.5,72)],[(0,1.5,72),(1.5,.5,71),(2,.5,72),(2.5,1.5,67)],[(.5,.5,66),(1,.5,69),(1.5,2,75),(3.5,.5,74)],
     [(0,1.5,74),(1.5,.5,72),(2,.5,74),(2.5,1.5,77)],[(.5,.5,79),(1,1.5,77),(2.5,.5,73),(3,1,74)],[(0,1.5,72),(1.5,.5,76),(2,.5,74),(2.5,1.5,72)],[(.5,.5,71),(1,.5,74),(1.5,1.5,77),(3,1,74)],
     [(0,.5,70),(.5,1.5,74),(2,.5,72),(2.5,.5,70),(3,1,69)],[(.5,1.5,64),(2,.5,67),(2.5,.5,70),(3,1,69)],[(0,2.5,67),(3,.5,69),(3.5,.5,72)],[(.5,1,70),(1.5,.5,68),(2,2,64)]]
def bossa(voltas=3):
    vio,bx,bat,fl,vib,cor=[],[],[],[],[],[]
    for v in range(voltas):
        for k,(n,b,ch) in enumerate(AC):
            o=(v*16+k)*4
            for x in ((0,1.5,2.5,3.5) if k%2==0 else (.5,1.5,3)):
                for i,p in enumerate(ch): vio.append((o+x+i*.012,.38 if x%1 else .7,p,58 if x else 66))
            q=7 if b+7<50 else -5
            bx+=[(o,1.4,b,88),(o+1.5,.45,b+q,70),(o+2,1.4,b+q,84),(o+3.5,.45,b,72)]
            for x in np.arange(0,4,.5): bat.append((o+x,.1,70,46 if x%1 else 34))
            for x in ((0,1.5,3) if k%2==0 else (1,2.5)): bat.append((o+x,.1,37,56))
            bat+=[(o,.1,36,48),(o+1.5,.1,36,34),(o+2,.1,36,46),(o+3.5,.1,36,34)]
            alvo=fl if v%2==0 else vib
            alvo+=[(o+a,d*.92,p+(0 if v%2==0 else 0),76 if a%1 else 82) for a,d,p in MEL[k]]
            if v%2==0 and k%4==3: vib+=[(o+2.5+i*.25,1.2,p+12,44) for i,p in enumerate(ch[1:])]
            cor+=[(o,3.95,p,34) for p in ch[1:]]
    f=voltas*64; ch=[53,57,62,67,72]
    vio+=[(f+i*.03,3.5,p,70) for i,p in enumerate(ch)]; bx+=[(f,3,41,90)]; vib+=[(f+.5+i*.166,3-i*.16,p,60+i*3) for i,p in enumerate([65,69,72,74,79,81,86])]; bat+=[(f,.1,36,60),(f,1,51,40)]
    return midi('por_gentileza',126,[(0,24,100,50,50,vio),(1,32,112,64,20,bx),(9,0,92,74,30,bat),(2,73,96,58,64,fl),(3,11,88,84,70,vib),(4,48,52,64,80,cor)])
def tensao():
    gr,tr,ti,mt=[],[],[],[]; B=48                                                # 100 bpm, ~29 s, cresce até a porta ceder
    for c in range(B//4):
        o=c*4; f=c/(B/4-1); r=38 if c%4<3 else 37
        for x in np.arange(0,4,.5): gr.append((o+x,.3,r+(12 if x%1 else 0),46+44*f+(14 if x%2==0 else 0)))
        tr+=[(o,4,p,30+58*f) for p in ((62,65,69) if c%2==0 else (61,65,70))]
        if c>=4: ti+=[(o,.5,38,60+45*f),(o+1.5,.3,38,45+45*f),(o+3,.4,45 if c%2 else 37,55+45*f)]
        if c>=8: mt+=[(o+x,.3,p,50+50*f) for x in (0,.75,1.5,3) for p in (50,56,57)]
    gr+=[(B,1.5,26,120),(B,1.5,38,120)]; ti+=[(B,2,26,127),(B,2,38,120)]; mt+=[(B,1.2,p,118) for p in (38,45,50,51,57)]; tr+=[(B,1,p,110) for p in (74,75,81)]
    return midi('horario_comercial',100,[(0,43,115,56,40,gr),(1,44,92,72,80,tr),(2,47,112,64,60,ti),(3,61,84,60,50,mt),(4,45,80,64,40,[(b,d,p+12,v*.7) for b,d,p,v in gr])])
def filtra(x,lo,hi,o=4): return sosfilt(butter(o,[lo,hi],'band',fs=SR,output='sos'),x,axis=0)
def alto_falante(x):
    """a mesma música num alto-falante de forro: fita arrancando, balanço, faixa estreita, sala"""
    n=len(x); t=np.arange(n)/SR; vel=np.where(t<1.5,.25+.75*np.clip(t/1.5,0,1)**.7,1)*(1+.0022*np.sin(2*np.pi*.7*t)+.0009*np.sin(2*np.pi*6.1*t))
    pos=np.cumsum(vel); pos=pos[pos<n-2]; i=pos.astype(int); f=(pos-i)[:,None]; y=(x[i]*(1-f)+x[i+1]*f).mean(1,keepdims=True)
    y=np.tanh(filtra(y,380,3600)*3.2)*.42; r=np.random.RandomState(1); tr=np.arange(int(.5*SR))/SR
    ir=r.randn(len(tr),2)*np.exp(-tr*13)[:,None]*.009; ir=filtra(ir,300,5000,2); ir[0]=.9
    z=np.stack([fftconvolve(y[:,0],ir[:,k])[:len(y)] for k in (0,1)],1); return z*np.clip(np.arange(len(z))/SR/.25,0,1)[:,None]
def grava(n,x,pico=.7): x=x/np.abs(x).max()*pico; sf.write(f'out/trilha/{n}.wav',x,SR,subtype='PCM_24'); print(n,round(len(x)/SR,1),'s')
b=bossa(); grava('bossa_cheia',b); grava('bossa_radio',alto_falante(b)); grava('tensao',tensao())
