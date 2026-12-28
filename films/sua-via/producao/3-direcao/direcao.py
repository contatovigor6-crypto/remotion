# Direção de cada plano. Executado por cenas.py (usa plano() e dur()).
# Tempos em segundos dentro do plano; valores [[t, v], ...] são quadros-chave; `sons` são os instantes que o som precisa acertar.
AZUL,AMBAR=[.80,.98,1.0],[1.0,.72,.38]
CAIXA=json.load(open('caixas.json')) if os.path.exists('caixas.json') else {}
cx=lambda n: CAIXA.get(n,[288,400,200])
BALCAO=dict(caixa=[297,365,160]); CRACHA=[dict(arq='out/tex/cracha.png',quad=[[343,587],[402,588],[401,610],[342,609]],modo='mult',forca=.85)]

def dedo(tq):
    """o indicador desce nas teclas nos instantes tq"""
    x,y=cx('dedo')[:2]; bate=lambda s,d: [[0,s],*sum(([[t-.1,s],[t-.01,d],[t+.05,d],[t+.2,s]] for t in tq),[])]
    return [dict(c=[x+8,y-40],r=[36,66],y=bate(-9,6),duro=1.2),dict(c=[x+150,y-130],r=[190,150],y=bate(-3,3),giro=bate(.9,-.5),eixo=[150,-60])]
def papel(q): return [dict(arq=f'out/tex/{q}.npy',quad=CAIXA['papel'],modo='tinta',blur=0)] if 'papel' in CAIXA else []
def bando(gente,sd,f=1.0):
    """cada morto avança no seu ritmo: cabeça e ombros empurram para a frente e para o lado"""
    r=np.random.RandomState(sd); g=[]
    for x,y,l in gente:
        a,b,h=r.uniform(-1,1),r.uniform(.6,1.2)*f,r.uniform(.05,.2); t=[0,h,h+.16,h+.33,h+.5]
        g.append(dict(c=[x,y],r=[l*1.25,l*1.7],x=[[k,v*b*l*.16] for k,v in zip(t,(a,-a,.8*a,-.6*a,a))],y=[[k,v*b*l*.2] for k,v in zip(t,(-.7,.9,-.4,1,-.2))],esc=[[0,1.0],[.5,1+.09*b]],giro=[[k,v*b*7] for k,v in zip(t,(-a,a,-.7*a,.8*a,-a))]))
    return g

# 0. o rosto dela na lente, já sussurrando. A luz morre no meio da primeira letra
OLHOS=.44; CR_CLOSE=[dict(arq='out/tex/cracha.png',quad=[[396,907],[537,906],[540,962],[398,963]],modo='mult',forca=.85)]; CR_FILA=[dict(arq='out/tex/cracha.png',quad=[[336,536],[386,539],[386,557],[337,554]],modo='mult',forca=.85)]; CR_MIC=[dict(arq='out/tex/cracha.png',quad=[[377,671],[461,674],[460,705],[376,702]],modo='mult',forca=.85)]
plano('p00_olhos',OLHOS,[('m_cpf',.08)],
 [dict(image='out/img/marlene_close.png',caixa=cx('marlene_close'),falas=[('m_cpf',.08)],seed=60,emo=3,vida=.2,lip=1.3,pose=.6,blinks=[],keys=dict(lid=[[0,-.35],[OLHOS,-.45]],pitch=[[0,2],[OLHOS,-1]],brow=[[0,4],[OLHOS,12]],smile=[[0,.2],[OLHOS,.4]]))],
 img='marlene_close',seed=60,cam=dict(zoom=[[0,1.72],[OLHOS,1.98]],x=-10,y=-150,mao=.7),
 luz=dict(amb=[[0,.75],[.08,.95],[.14,.4],[.2,.7],[.27,.25],[.32,.4],[.40,.02]]),nevoa=.03,poeira=.5,sons=[('morre_luz',.27)])

# 1. breu: clique da lanterna, só os olhos dele se mexem
a=2.62; b=a+dur('i_otimo')+.2; d=b+dur('i_latim')+.06
plano('p01_escuro',d,[('i_otimo',a),('i_latim',b)],
 [dict(image='out/img/ivo_escuro.png',caixa=cx('ivo_escuro'),falas=[('i_otimo',a),('i_latim',b)],seed=3,emo=4,vida=.55,lip=1.35,pose=.55,blinks=[.12,a-.3,b-.12],
  keys=dict(gx=[[0,0],[.42,0],[.52,17],[1.02,17],[1.14,-17],[1.62,-17],[1.74,0],[a-.35,0],[a-.2,-5],[b-.2,-5],[b-.08,0]],gy=[[0,0],[a-.42,0],[a-.25,11],[a-.02,9],[a+.2,0]],
   lid=[[0,-.05],[.4,-.05],[.52,-.22],[1.6,-.22],[1.72,-.45],[a-.55,-.4],[a-.28,.28],[b,.24],[b+.12,.05],[d,.1]],brow=[[0,-4],[1.6,-4],[1.76,14],[a-.5,12],[a-.22,-9],[b-.08,-9],[b+.1,12],[d,9]],
   pitch=[[0,0],[1.62,0],[1.78,-3],[a-.45,-2.5],[a-.1,3.5],[b,3],[b+.15,0],[d,.5]],yaw=[[0,0],[1.05,0],[1.2,2.5],[1.62,2.5],[1.78,0],[b-.08,0],[b+.15,-3],[d,-2.5]],roll=[[0,0],[b-.05,0],[b+.2,2.5],[d,2.5]]))],
 img='ivo_escuro',seed=1,cam=dict(zoom=[[0,1.05],[d,1.2]],px=[[0,-9],[d,9]],mao=1.25),luz=dict(amb=[[0,.0],[.1,.0],[.12,.78],[.2,.5],[.28,1.0],[d,1.0]],pisca=.12),nevoa=.05,poeira=.8,vida=1.2,brilho=.35,sons=[('lanterna',.11)])

# 2. a lanterna procura (já entra correndo)
plano('p02_lanterna',1.0,[],img='farmacia_p1',seed=4,cam=dict(zoom=[[0,1.17],[1.0,1.22]],px=[[0,-16],[.6,12],[1.0,30]],x=[[0,-14],[.6,24],[1.0,70]],mao=2.4),
 luz=dict(amb=.016,cor=[.6,.95,1.0],fachos=[dict(caminho=[[-.12,190,730],[.24,560,620],[.36,650,580],[.64,690,930],[1.0,1010,800]],raio=250,forca=1.7,treme=1.4)]),nevoa=.12,poeira=1.1)

# 3. achou: ela já estava olhando. A lâmpada acende e o sorriso também
a=1.28; d=a+dur('m_nota')+.24
plano('p03_nota',d,[('m_nota',a)],
 [dict(image='out/img/marlene_balcao.png',**BALCAO,falas=[('m_nota',a)],seed=5,emo=3,vida=.35,lip=1.15,pose=.7,blinks=[],
  keys=dict(gx=[[0,14],[d,14]],yaw=[[0,-11],[1.0,-11],[a,-9],[a+.5,-13],[d,-11]],pitch=[[0,3],[1.0,3],[a-.08,-1],[a+.3,2],[d-.4,-1],[d,-2]],roll=[[0,0],[a-.2,0],[a+.35,5],[d,6]],
   lid=[[0,-.3],[.98,-.3],[1.14,.05],[d,.02]],brow=[[0,0],[a-.25,0],[a+.05,13],[a+.7,5],[d-.35,16],[d,16]],smile=[[0,.15],[1.02,.15],[a-.08,.75],[a+.4,.35],[d-.3,.5],[d,.95]]))],
 img='marlene_balcao',seed=6,cam=dict(zoom=[[0,1.62],[.3,1.68],[.92,1.66],[1.12,1.34],[d,1.42]],y=[[0,-330],[.92,-330],[1.12,-190],[d,-215]],px=[[0,-14],[d,12]],mao=1.1),trancos=[[.18,.8]],
 luz=dict(amb=[[0,.012],[.92,.012],[.96,.8],[1.01,.05],[1.11,.05],[1.14,1.05],[1.19,.3],[1.27,.3],[1.31,1.08],[d,1.0]],pisca=.05,fachos=[dict(caminho=[[0,60,1010],[.18,520,850],[.28,560,820],[.95,556,830],[d,900,1300]],raio=285,forca=[[0,1.6],[1.15,1.5],[1.35,.35],[d,.2]],treme=1.0)]),
 colagens=CRACHA,nevoa=.06,poeira=.7,sons=[('susto',.18),('lampada',.96),('lampada_fixa',1.31),('radio_liga',1.14)])

# 4. o medo vira cansaço
a=.32; d=a+dur('i_mundo')+.05
plano('p04_mundo',d,[('i_mundo',a)],
 [dict(image='out/img/ivo_balcao.png',caixa=cx('ivo_balcao'),falas=[('i_mundo',a)],seed=7,emo=4,vida=.9,lip=1.35,pose=.8,blinks=[.12,a+1.3],
  keys=dict(lid=[[0,-.25],[.1,-.25],[.34,.12],[d,.14]],brow=[[0,10],[.24,8],[a+.2,-6],[a+1.0,-6],[a+1.3,8],[d,5]],pitch=[[0,-2],[.3,2.5],[a+.8,1],[a+1.25,4],[d,2]],yaw=[[0,0],[a+.85,0],[a+1.25,-5],[a+1.75,4],[d,0]],smile=[[0,0],[d,-.15]]))],
 img='ivo_balcao',seed=8,cam=dict(zoom=[[0,1.1],[d,1.16]],px=[[0,10],[d,-8]],mao=1.0),luz=dict(amb=1.0,pisca=.05),nevoa=.05,poeira=.7,vida=1.3)

# 5. o orgulho do sistema
a=.04; b=a+dur('m_acabou')+.46; d=b+dur('m_sistema')+.16
plano('p05_sistema',d,[('m_acabou',a),('m_sistema',b)],
 [dict(image='out/img/marlene_balcao.png',**BALCAO,falas=[('m_acabou',a),('m_sistema',b)],seed=9,emo=3,vida=.35,lip=1.15,pose=.75,blinks=[],
  keys=dict(gx=[[0,14],[b-.42,14],[b-.3,24],[b+.05,24],[b+.17,14],[d,14]],gy=[[0,0],[b-.42,0],[b-.3,-9],[b+.05,-9],[b+.17,0]],yaw=[[0,-11],[b-.4,-11],[b-.15,-20],[b+.1,-20],[b+.4,-11],[d,-12]],pitch=[[0,-1],[a+.25,4],[a+.5,-1],[b-.4,0],[b-.1,5],[b+.4,-2],[d,-3]],roll=[[0,4],[b-.3,2],[b+.5,5],[d,6]],
   brow=[[0,4],[a+.2,10],[b-.4,2],[b+.3,15],[d,17]],smile=[[0,.7],[a+.1,.3],[b-.3,.5],[b+.2,.4],[d-.25,.6],[d,1.05]]))],
 img='marlene_balcao',seed=10,cam=dict(zoom=[[0,1.46],[d,1.56]],y=[[0,-225],[d,-250]],x=[[0,-10],[d,14]],px=[[0,10],[d,-10]],mao=.8),luz=dict(amb=1.0,pisca=.04),colagens=CRACHA,nevoa=.05,poeira=.6)

# 6. mostra o braço
a=.04; b=a+dur('i_sangrando')+.2; d=b+dur('i_curat')+.1
plano('p06_braco',d,[('i_sangrando',a),('i_curat',b)],
 [dict(image='out/img/ivo_braco.png',caixa=cx('ivo_braco'),falas=[('i_sangrando',a),('i_curat',b)],seed=11,emo=5,vida=.9,lip=1.35,pose=.85,blinks=[b-.14,d-.3],
  keys=dict(gx=[[0,-4],[b-.22,-4],[b-.08,6],[d,6]],gy=[[0,-13],[b-.26,-13],[b-.12,0],[d,0]],pitch=[[0,6],[b-.28,6],[b,0],[d,1]],brow=[[0,6],[b-.18,6],[b+.1,16],[d,14]],lid=[[0,0],[b,-.08],[d,0]],roll=[[0,-2],[b,-2],[b+.3,3],[d,3]]))],
 img='ivo_braco',seed=12,cam=dict(zoom=[[0,1.08],[d,1.15]],px=[[0,-10],[d,10]],mao=1.1),luz=dict(amb=1.0,pisca=.05),nevoa=.05,poeira=.7,vida=1.4)

# 7. a oferta
a=.04; d=a+dur('m_cadastro')+.1
plano('p07_cadastro',d,[('m_cadastro',a)],
 [dict(image='out/img/marlene_balcao.png',**BALCAO,falas=[('m_cadastro',a)],seed=13,emo=3,vida=.35,lip=1.15,pose=.85,blinks=[],
  keys=dict(gx=[[0,14],[d,14]],yaw=[[0,-10],[.8,-14],[1.6,-8],[d,-12]],pitch=[[0,1],[.45,4],[1.0,0],[1.9,4],[d,-3]],roll=[[0,-3],[.9,-3],[1.7,5],[d,7]],brow=[[0,8],[.6,14],[1.2,4],[2.0,16],[d,18]],smile=[[0,.5],[d-.3,.45],[d,1.0]]))],
 img='marlene_balcao',seed=14,cam=dict(zoom=[[0,1.74],[d,1.84]],y=[[0,-318],[d,-335]],x=[[0,6],[d,-10]],px=[[0,-10],[d,10]],mao=.8),luz=dict(amb=1.0,pisca=.04),colagens=CRACHA,nevoa=.05,poeira=.6)

# 8. o último argumento
a=.04; d=a+dur('i_dinheiro')+.08
plano('p08_dinheiro',d,[('i_dinheiro',a)],
 [dict(image='out/img/ivo_balcao.png',caixa=cx('ivo_balcao'),falas=[('i_dinheiro',a)],seed=15,emo=0,vida=.8,lip=1.35,pose=.8,blinks=[.8],
  keys=dict(lid=[[0,.2],[.4,.7],[.85,.12],[d,0]],brow=[[0,-10],[.8,-12],[1.15,-4],[d,-12]],pitch=[[0,2],[.5,5],[1.0,-1],[d,1]],yaw=[[0,0],[1.0,0],[1.3,4],[1.65,-4],[1.95,2],[d,0]]))],
 img='ivo_balcao',seed=16,cam=dict(zoom=[[0,1.42],[d,1.52]],y=[[0,-120],[d,-132]],px=[[0,-8],[d,8]],mao=1.1),luz=dict(amb=1.0,pisca=.05),nevoa=.05,poeira=.7,vida=1.2)

# 9. processando... então, parcela. A primeira pancada cai em cima do sorriso
a=.88; b=a+dur('m_parcela')+.46; d=b+dur('m_juros')+.18
plano('p09_parcela',d,[('m_parcela',a),('m_juros',b)],
 [dict(image='out/img/marlene_close.png',caixa=cx('marlene_close'),falas=[('m_parcela',a),('m_juros',b)],seed=17,emo=3,vida=.25,lip=1.15,pose=.7,blinks=[a-.12],
  keys=dict(gx=[[0,0],[.14,0],[.24,-13],[.46,-13],[.56,13],[a-.14,13],[a-.03,0],[d,0]],gy=[[0,0],[.14,0],[.24,12],[a-.14,12],[a-.03,0]],lid=[[0,0],[.18,-.1],[a-.2,-.1],[a,.05],[d,0]],pitch=[[0,0],[.26,-2],[a-.1,-2],[a+.2,3],[b-.2,1],[b+.25,4],[d,-1]],roll=[[0,0],[.26,-5],[a-.15,-5],[a+.15,2],[b,2],[b+.3,6],[d,6]],
   brow=[[0,0],[.26,10],[a-.15,10],[a+.2,4],[b-.05,4],[b+.15,20],[d,20]],smile=[[0,.2],[a-.1,.05],[a+dur('m_parcela'),.5],[b,.5],[d-.35,.6],[d-.1,1.1],[d,1.1]]))],
 img='marlene_close',seed=18,colagens=CR_CLOSE,cam=dict(zoom=[[0,1.06],[d,1.2]],px=[[0,8],[d,-8]],mao=.6),trancos=[[d-.1,1.5]],luz=dict(amb=[[0,1.0],[d-.1,1.0],[d-.06,.55],[d,.9]],pisca=.04),nevoa=.04,poeira=.6,sons=[('processa',.14),('processa_fim',a-.1),('pancada',d-.1,.8)])

# 10. mais duas: a última mata a lâmpada
plano('p10_porta',1.0,[],img='porta',seed=19,cam=dict(zoom=[[0,1.15],[1.0,1.21]],x=[[0,-22],[1.0,-22]],px=[[0,-8],[1.0,8]],mao=1.6),trancos=[[.16,1.6],[.58,2.4]],
 luz=dict(amb=[[0,.9],[.16,1.1],[.24,.5],[.36,.9],[.58,.85],[.62,.12],[1.0,.1]],  # a rua continua acesa por baixo da porta
  fachos=[dict(caminho=[[0,x,1430]],raio=230,treme=0,anel=0,forca=[[0,0],[.58,.1],[.64,.8],[1.0,.72]],cor=[1.0,.84,.6]) for x in (90,390,690,990)],laterais=[dict(dir=[0,.5,.6],cor=[1.0,.62,.25],forca=[[0,.3],[.58,.3],[.66,.7],[1.0,.6]])]),
 gestos=[dict(c=[288,470],r=[262,250],duro=2.2,esc=[[0,1.0],[.16,1],[.2,1.045],[.27,.992],[.36,1],[.58,1],[.62,1.075],[.7,.988],[.8,1.012],[.9,1.0]]),
  *[dict(c=[x,y],r=[34,42],eixo=[0,-22],giro=[[0,0],[.1,g],[.16,0],[.24,-g*1.4],[.4,g],[.58,0],[.66,-g*1.8],[.82,g*1.2],[1.0,-g]],y=[[0,0],[.16,0],[.2,5],[.34,0],[.58,0],[.62,7],[.8,1],[1.0,3]]) for x,y,g in ((152,690,5),(270,695,-6),(516,650,7))]],nevoa=.1,nevoa_cor=[1.0,.72,.4],poeira=1.6,chuva=.35,sons=[('pancada',.16,1.0),('pancada',.58,1.4),('morre_luz',.6)])

# 11. sussurro no escuro
a=.04; b=a+dur('i_fala')+.14; d=b+dur('i_ta_la')+.04
plano('p11_sussurro',d,[('i_fala',a),('i_ta_la',b)],
 [dict(image='out/img/ivo_escuro.png',caixa=cx('ivo_escuro'),falas=[('i_fala',a),('i_ta_la',b)],seed=21,emo=2,vida=1.1,lip=1.25,pose=.9,blinks=[],
  keys=dict(gx=[[0,0],[b-.14,0],[b-.04,-17],[b+.5,-17],[b+.62,0],[d,0]],yaw=[[0,2],[b-.16,0],[b+.15,6],[b+.75,1],[d,0]],lid=[[0,-.4],[d,-.35]],brow=[[0,2],[a+.1,-8],[a+.7,-8],[b,14],[d,16]],pitch=[[0,1],[a+.1,3],[d,2]]))],
 img='ivo_escuro',seed=22,cam=dict(zoom=[[0,1.24],[d,1.34]],px=[[0,10],[d,-8]],mao=1.9),trancos=[[b+.3,.45]],luz=dict(amb=1.0,pisca=.14),nevoa=.05,poeira=.9,vida=1.8,brilho=.35,sons=[('pancada_longe',b+.3,.5)])

# 12. alto-falante: quinze quadros de microfone aberto
a=.6; d=a+dur('m_caixa')+.04
plano('p12_microfone',d,[('m_caixa',a)],
 [dict(image='out/img/marlene_mic.png',caixa=cx('marlene_mic'),falas=[('m_caixa',a)],seed=23,emo=3,vida=.35,lip=1.35,pose=.9,blinks=[],
  keys=dict(gx=[[0,0],[d,0]],lid=[[0,.1],[a,-.1],[d,0]],brow=[[0,4],[a-.15,8],[a+.3,20],[d,18]],pitch=[[0,4],[a-.15,2],[a+.3,-5],[d,-4]],roll=[[0,0],[a,0],[a+.8,4],[d,5]],smile=[[0,.5],[a,.3],[d,.6]],aaa=[[0,0],[a+.2,0],[a+.5,8],[d-.2,8],[d,0]]))],
 img='marlene_mic',seed=24,colagens=CR_MIC,cam=dict(zoom=[[0,1.12],[a,1.16],[a+.18,1.3],[d,1.34]],y=[[0,-40],[a,-50],[a+.18,-90],[d,-96]],px=[[0,-8],[d,8]],mao=.8),luz=dict(amb=[[0,.1],[.04,.95],[.1,.2],[.16,1.05],[d,1.0]],pisca=.05),nevoa=.05,poeira=.7,sons=[('lampada_volta',.04),('microfonia',.08)])

# 13. a rua inteira ouviu: silhuetas, raio, todos já encaram. Ninguém se mexe; só a avó, que virou atrasada
plano('p13_rua',1.72,[],
 [dict(name='p13_rua_avo',image='out/img/rua.png',caixa=[453,505,30],grande=True,escala=1.9,seed=61,vida=.1,blinks=[],
   keys=dict(yaw=[[0,24],[1.03,24],[1.12,-3],[1.2,0],[1.72,0]],roll=[[0,0],[1.03,0],[1.12,-9],[1.24,-5],[1.72,-5]],gx=[[0,-12],[1.1,-12],[1.2,0],[1.72,0]],pitch=[[0,3],[1.03,3],[1.12,-2],[1.72,0]])),
  dict(name='p13_rua_noiva',image='out/img/rua.png',caixa=[203,505,30],grande=True,escala=1.9,seed=62,vida=.15,blinks=[1.42],keys=dict(roll=[[0,4],[1.72,5]],pitch=[[0,2],[1.72,3]])),
  dict(name='p13_rua_chapeu',image='out/img/rua.png',caixa=[85,474,30],grande=True,escala=1.9,seed=63,vida=.15,blinks=[],keys=dict(gx=[[0,0],[1.12,0],[1.2,16],[1.46,16],[1.54,0],[1.72,0]]))],
 img='rua',seed=25,cam=dict(zoom=[[0,1.08],[.34,1.1],[.42,1.2],[1.72,1.3]],px=[[0,-12],[1.72,12]],mao=1.2),
 luz=dict(amb=[[0,.1],[.35,.1],[.38,1.0],[1.72,1.0]],raios=[[.36,1.2]]),nevoa=.1,nevoa_cor=[1.0,.78,.5],chuva=1.0,poeira=0,vida=.25,sons=[('pescocos',.3),('trovao',.36),('pescoco_atrasado',1.05)])

# 14. rendição
a=.04; b=a+dur('i_ta')+.06; c=b+dur('i_tabom')+.08; d=c+dur('i_anota')+.06
plano('p14_anota',d,[('i_ta',a),('i_tabom',b),('i_anota',c)],
 [dict(image='out/img/ivo_balcao.png',caixa=cx('ivo_balcao'),falas=[('i_ta',a),('i_tabom',b),('i_anota',c)],seed=26,emo=5,vida=1.0,lip=1.15,pose=.9,blinks=[b-.05],
  keys=dict(gx=[[0,-13],[.3,-13],[.42,3],[d,3]],yaw=[[0,6],[.3,6],[.55,0],[d,0]],lid=[[0,-.3],[b,-.1],[c,.25],[d,.4]],brow=[[0,16],[b,6],[c,-8],[d,-6]],pitch=[[0,-2],[b,2],[c,1],[c+.25,6],[d,5]]))],
 img='ivo_balcao',seed=27,cam=dict(zoom=[[0,1.24],[d,1.3]],y=[[0,-60],[d,-64]],px=[[0,8],[d,-8]],mao=1.7),luz=dict(amb=1.0,pisca=.05),nevoa=.05,poeira=.7,vida=1.7)

# 15. uma tecla por vez; "E-mail?" fora de quadro
plano('p15_teclado',1.04,[('m_email',.48)],img='teclado',seed=28,cam=dict(zoom=[[0,1.22],[1.04,1.36]],y=[[0,-20],[1.04,10]],px=[[0,-9],[1.04,9]],mao=.6),trancos=[[.2,.14],[.82,.14]],luz=dict(amb=1.0,pisca=.05),nevoa=.04,poeira=.8,abertura=3,gestos=dedo([.2,.82]),sons=[('tecla',.2),('tecla',.82)])

# 16. a tela (feita por crt.py): só leitura
plano('p16_tela',1.64,[],sons=[('tecla',.24),('tecla',.92),('crt',0)])

# 17. a matricial acorda, com papel já impresso
plano('p17_impressora',1.6,[],img='impressora',seed=30,cam=dict(zoom=[[0,1.3],[.16,1.34],[1.2,2.35],[1.6,2.45]],x=[[0,16],[1.2,32],[1.6,32]],y=[[0,-60],[.16,-60],[1.2,-125],[1.6,-150]],px=[[0,8],[1.6,-8]],mao=.9),trancos=[[.04+k*.111,.07] for k in range(14)],luz=dict(amb=1.0,pisca=.05),nevoa=.05,poeira=.9,colagens=papel('cupom'),sons=[('impressora',0)])

# 18. o grito, com a folha na mão; a câmera recua e mostra que ele está atolado em cupons até a cintura
a=.26; b=a+dur('i_metros')+.1; d=b+dur('m_cupons')+.4
plano('p18_papel',d,[('i_metros',a),('m_cupons',b)],
 [dict(image='out/img/ivo_papel.png',caixa=cx('ivo_papel'),grande=True,falas=[('i_metros',a)],seed=31,emo=0,vida=.8,lip=1.65,fechar=46,pose=1.0,blinks=[b+dur('m_cupons')+.06],
  keys=dict(gx=[[0,0],[b,0],[b+.1,9],[b+.8,9],[b+.92,0],[d,0]],gy=[[0,-15],[.12,-15],[.24,0],[d,0]],pitch=[[0,7],[.12,7],[.32,-2],[a+1.0,-3],[b,0],[d,1]],brow=[[0,8],[a,-12],[a+dur('i_metros'),-12],[b+.1,10],[b+.9,2],[d,0]],lid=[[0,.2],[a,-.25],[b,-.2],[b+.8,.1],[d,.25]],yaw=[[0,2],[a,0],[a+.35,-4],[a+.7,4],[a+1.05,-2],[b,0],[d,0]]))],
 img='ivo_papel',seed=32,colagens=[dict(arq='out/tex/folha.npy',quad=[[120,425],[470,425],[470,655],[120,655]],modo='tinta',blur=0,forca=.88)],
 cam=dict(zoom=[[0,1.66],[a,1.68],[a+.14,1.8],[b-.1,1.74],[b+.85,1.04],[d,1.02]],x=[[0,2],[d,0]],y=[[0,-168],[b-.1,-176],[b+.85,0],[d,0]],px=[[0,-10],[d,10]],mao=1.2),trancos=[[a+.02,.5]],
 gestos=[dict(c=[290,545],r=[215,125],duro=2,y=[[0,5],[a,0],[a+.15,-7],[a+.4,3],[a+.7,-6],[a+1.0,3],[b,0],[d,9]],giro=[[0,0],[a,0],[a+.2,1.7],[a+.5,-1.5],[a+.8,1.5],[a+1.1,-1],[b,0],[d,0]])],luz=dict(amb=1.0,pisca=.06),nevoa=.05,poeira=.8,vida=1.5)

# 19. a horda arromba em três golpes, cada vez mais perto; o último corta no auge do grito (o som morre no corte)
HORDA=[(241,475,46),(409,476,46),(371,445,40),(274,428,40),(167,443,42),(317,407,36),(393,402,36),(449,433,40),(222,413,38)]
GRITO=lambda s,g=1.0: dict(aaa=[[0,2],[.12,14*g],[.3,4],[.5,16*g]],brow=[[0,-6],[.5,-14]],lid=[[0,-.2],[.5,-.4]],yaw=[[0,6*s],[.22,-7*s],[.5,5*s]],pitch=[[0,4],[.14,-5],[.32,3],[.5,-6]],roll=[[0,-6*s],[.25,7*s],[.5,-5*s]])
plano('p19_horda',.56,[],[dict(name=f'p19_horda_{q}',image='out/img/horda_entra.png',caixa=[*HORDA[k][:2],34],grande=True,escala=1.9,seed=70+k,vida=.5,keys=GRITO(1 if k%2 else -1)) for k,q in ((0,'a'),(1,'b'),(3,'c'),(4,'d'))],
 img='horda_entra',seed=33,cam=dict(zoom=[[0,1.2],[.56,1.36]],y=[[0,-60],[.56,-90]],px=[[0,16],[.56,-10]],pz=[[0,0],[.56,.14]],mao=2.6),trancos=[[.0,2.4],[.36,1.3]],gestos=bando(HORDA,5),
 luz=dict(amb=[[0,.6],[.04,1.15],[.18,.8],[.56,1.0]],pisca=.35,laterais=[dict(dir=[0,.3,.7],cor=[1.0,.65,.3],forca=.35)]),nevoa=.16,nevoa_cor=[1.0,.75,.45],poeira=2.0,chuva=.4,sons=[('arrombamento',0),('rugido',.04)])
plano('p19b_bote',.36,[],[dict(name='p19b_bote_a',image='out/img/horda_entra.png',caixa=[*HORDA[0][:2],34],grande=True,escala=2.1,seed=81,vida=.5,keys=GRITO(1,1.3))],
 img='horda_entra',seed=45,cam=dict(zoom=[[0,2.1],[.36,2.75]],x=[[0,-70],[.36,-88]],y=[[0,-20],[.36,-60]],px=[[0,-14],[.36,14]],pz=[[0,0],[.36,.16]],mao=3.0),trancos=[[.0,1.5]],gestos=bando(HORDA[:1],8,1.6),
 luz=dict(amb=1.05,pisca=.3,laterais=[dict(dir=[0,.3,.7],cor=[1.0,.65,.3],forca=.3)]),nevoa=.12,nevoa_cor=[1.0,.75,.45],poeira=1.6,sons=[('bote',0)])
plano('p19c_grito',.44,[],[dict(name=f'p19c_grito_{q}',image='out/img/horda_perto.png',caixa=cx(f'grito_{q}'),grande=q!='a',seed=90+k,vida=.6,keys=GRITO(1 if k else -1,1.2)) for k,q in enumerate('abc') if f'grito_{q}' in CAIXA],
 img='horda_perto',seed=46,cam=dict(zoom=[[0,1.1],[.44,1.42]],px=[[0,16],[.44,-16]],pz=[[0,0],[.44,.12]],mao=3.0),trancos=[[.0,1.8],[.24,1.2]],luz=dict(amb=1.05,pisca=.3),nevoa=.1,
 gestos=[dict(c=[165,690],r=[155,150],duro=1.6,esc=[[0,.96],[.2,1.12],[.44,1.3]],x=[[0,-8],[.16,10],[.3,-4],[.44,12]],y=[[0,14],[.2,-8],[.44,-22]],giro=[[0,-4],[.18,5],[.32,-3],[.44,4]]),*bando([(95,335,62),(506,360,58)],9)],nevoa_cor=[1.0,.8,.55],poeira=1.6,sons=[('grito',0)])

# 20. a voz da ordem: doze quadros sem som nenhum
a=.48; d=a+dur('m_fila')+.16
plano('p20_ordem',d,[('m_fila',a)],
 [dict(image='out/img/marlene_fila.png',caixa=cx('marlene_fila'),grande=True,falas=[('m_fila',a)],seed=34,emo=3,vida=.2,lip=1.15,pose=.7,blinks=[],
  keys=dict(lid=[[0,.12],[a,.05],[d,.1]],brow=[[0,2],[a,10],[a+.8,14],[d,8]],pitch=[[0,2],[a+.1,2],[a+.6,5],[d,1]],roll=[[0,0],[a+.8,3],[d,3]],smile=[[0,.25],[a,.2],[d-.4,.4],[d,.8]]))],
 img='marlene_fila',seed=35,colagens=CR_FILA,cam=dict(zoom=[[0,1.26],[d,1.5]],x=[[0,10],[d,14]],y=[[0,-130],[d,-215]],px=[[0,9],[d,-9]],mao=.45),
 gestos=[dict(c=[205,478],r=[30,62],eixo=[-8,72],giro=[[0,0],[a-.04,0],[a+.1,5],[a+.28,-4],[a+.46,4],[a+.7,0],[d,1]]),
  dict(c=[60,520],r=[110,170],eixo=[0,260],giro=[[0,3],[a+.7,3],[a+1.3,-1],[d,-1.4]],y=[[0,0],[a+.7,0],[a+1.3,5],[d,5]]),dict(c=[520,520],r=[100,170],eixo=[0,260],giro=[[0,-3],[a+.9,-3],[a+1.5,1],[d,1.4]],y=[[0,0],[a+.9,0],[a+1.5,5],[d,5]])],luz=dict(amb=1.0,pisca=.03),nevoa=.05,poeira=.9,sons=[('silencio',0,.48)])

# 21. a horda faz fila: anda um passo, em dominó. A câmera se aproxima do único que encara a gente; "Com licença…" fora de quadro
FILA=[(290,345,30),(213,392,30),(183,410,32),(157,446,36),(83,478,42),(38,596,50)]
passo=[dict(c=[x+4,y+l*2.2],r=[l*1.0,l*3.4],x=[[.12+.1*k,0],[.34+.1*k,l*.13],[2.32,l*.15]],y=[[.12+.1*k,0],[.22+.1*k,-l*.12],[.36+.1*k,-l*.03]],giro=[[.12+.1*k,0],[.24+.1*k,1.6],[.42+.1*k,0],[1.5+.1*k,.0],[2.32,.7]],eixo=[0,l*3]) for k,(x,y,l) in enumerate(FILA)]
plano('p21_fila',2.32,[('z_licenca',1.26)],
 [dict(name='p21_fila_ivo',image='out/img/fila.png',caixa=[253.5,371,34],grande=True,escala=1.9,seed=66,vida=.1,blinks=[.78],
   keys=dict(gx=[[0,0],[1.38,0],[1.46,-15],[1.92,-15],[2.0,0],[2.32,0]],lid=[[0,.05],[1.4,.05],[1.6,.2],[2.32,.22]],brow=[[0,0],[1.9,0],[2.1,-7],[2.32,-7]]))],
 img='fila',seed=36,cam=dict(zoom=[[0,1.05],[.55,1.08],[2.32,1.62]],x=[[0,6],[.55,4],[2.32,-55]],y=[[0,-20],[.55,-30],[2.32,-232]],px=[[0,8],[2.32,-8]],mao=.6),gestos=passo,luz=dict(amb=1.0,pisca=.04,fachos=[dict(caminho=[[0,465,704],[.55,466,707],[2.32,524,912]],raio=[[0,110],[.55,110],[2.32,190]],treme=0,anel=0,forca=[[0,0],[1.1,0],[1.8,.55],[2.32,.7]],cor=[1.0,.88,.7])]),nevoa=.12,nevoa_cor=[.8,.85,.7],poeira=.9,vida=.3,sons=[('pes',0),('radio_volta',.5)])

# 22. etiqueta de fila
a=.24; b=a+1.38+.92; e=b+dur('i_to')+.42; d=e+.48
plano('p22_dois',d,[('z_fila',a),('i_to',b),('m_proximo',e)],
 [dict(name='p22_dois_ivo',image='out/img/dois.png',caixa=cx('dois_ivo'),escala=2.0,falas=[('i_to',b)],seed=37,emo=4,vida=.45,lip=1.35,pose=.6,blinks=[a+.5,b-.42],
  keys=dict(gx=[[0,0],[a+.9,0],[a+1.02,16],[b-.42,16],[b-.3,0],[d,0]],yaw=[[0,0],[a+.95,0],[a+1.3,-6],[b-.5,-6],[b-.2,0],[d,0]],lid=[[0,.12],[b,.3],[e,.3],[e+.12,-.1],[d,-.1]],brow=[[0,0],[a+1.05,8],[b-.35,0],[b,-6],[e,-4],[e+.15,9],[d,9]],pitch=[[0,0],[b,0],[b+.25,5],[e,5],[e+.2,-1],[d,-1]])),
  dict(name='p22_dois_z',image='out/img/dois.png',caixa=cx('dois_z'),escala=2.0,falas=[('z_fila',a)],seed=38,emo=3,vida=.6,lip=1.2,pose=.8,blinks=[1.5,d-.5],
  keys=dict(gx=[[0,-15],[b+.25,-15],[b+.4,0],[d,0]],yaw=[[0,9],[a,10],[b+.15,10],[b+.5,2],[d,2]],pitch=[[0,0],[a,3],[b+.2,2],[b+.42,8],[b+.7,0],[d,0]],roll=[[0,-3],[a,-5],[b+.15,-5],[b+.5,0],[d,0]],brow=[[0,10],[a,14],[b+.25,12],[b+.5,4],[d,4]],smile=[[0,.15],[b+.25,.1],[b+.5,.6],[d,.6]]))],
 img='dois',seed=39,colagens=[dict(arq='out/tex/senha.npy',quad=[[394,709],[487,701],[489,793],[400,796]],modo='tinta',blur=0,forca=.9)],
 gestos=[dict(c=[x,y],r=[l,l*1.9],giro=[[0,-g],[1.6,g],[3.2,-g*.6],[4.2,g]],eixo=[0,l*2.4],x=[[0,0],[1.9,g*.8],[4.0,-g*.6]]) for x,y,l,g in ((82,400,30,1.6),(246,415,26,-1.8),(332,410,30,1.3))],cam=dict(zoom=[[0,1.05],[d,1.14]],px=[[0,-7],[d,7]],mao=.5),luz=dict(amb=1.0,pisca=.04),nevoa=.06,poeira=.8,sons=[('campainha',e-.12)])

# 23. a esperança
a=.44; d=a+dur('i_curativo')+.08
plano('p23_curativo',d,[('i_curativo',a)],
 [dict(image='out/img/ivo_fim.png',caixa=cx('ivo_fim'),falas=[('i_curativo',a)],seed=40,emo=5,vida=.7,lip=1.35,pose=.8,blinks=[.2],
  keys=dict(lid=[[0,.1],[a,.12],[d,0]],brow=[[0,6],[a+.2,12],[d,18]],pitch=[[0,2],[a,3],[a+.6,-1],[d,-1]],roll=[[0,0],[a+.5,-3],[d,-3]]))],
 img='ivo_fim',seed=41,colagens=[dict(arq='out/tex/etiqueta.npy',quad=[[431,702],[507,655],[562,749],[488,797]],modo='tinta',blur=.8,forca=.85)],cam=dict(zoom=[[0,1.03],[d,1.09]],x=12,y=[[0,0],[d,10]],px=[[0,7],[d,-7]],mao=.7),
 gestos=[dict(c=[x,y],r=[l,l*1.8],giro=[[0,-g],[1.0,g],[2.0,-g*.5]],eixo=[0,l*2.4]) for x,y,l,g in ((76,388,32,1.7),(470,378,26,-1.6),(514,388,32,1.4))],luz=dict(amb=1.0,pisca=.04),nevoa=.05,poeira=.7,vida=1.2)

# 24. em falta: lê a tela, dá a notícia, e o sorriso cresce antes da oferta
a=.96; b=a+dur('m_falta')+.66; d=b+dur('m_via')+.04
plano('p24_falta',d,[('m_falta',a),('m_via',b)],
 [dict(image='out/img/marlene_close.png',caixa=cx('marlene_close'),falas=[('m_falta',a),('m_via',b)],seed=42,emo=3,vida=.2,lip=1.15,pose=.75,blinks=[],
  keys=dict(gx=[[0,14],[.68,14],[.8,0],[d,0]],gy=[[0,-12],[.68,-12],[.8,0],[d,0]],yaw=[[0,-9],[.62,-9],[.92,0],[b,0],[b+.6,-3],[d,-3]],pitch=[[0,6],[.62,6],[.92,1],[a+.5,4],[b-.3,1],[b+.5,-2],[d,-3]],roll=[[0,0],[a,0],[a+.4,-5],[b-.35,-4],[b+.2,5],[d,7]],
   brow=[[0,-4],[.64,-4],[.9,6],[a+.4,14],[b-.3,6],[b+.3,18],[d,20]],smile=[[0,.1],[.7,.1],[a,.05],[a+dur('m_falta')-.05,.05],[b-.12,.85],[b+.4,.5],[d-.25,.8],[d,1.2]],lid=[[0,.05],[a+.4,.12],[b-.2,0],[d,0]]))],
 img='marlene_close',seed=43,colagens=CR_CLOSE,cam=dict(zoom=[[0,1.1],[d,1.3]],px=[[0,-8],[d,8]],mao=.5),luz=dict(amb=1.0,pisca=.03),nevoa=.04,poeira=.6,sons=[('tecla',.2),('tecla',.5)])

# 25. "Não precisa." Ela imprime assim mesmo
a=.02; b=2.72; d=b+dur('m_proximo')-.1
plano('p25_titulo',d,[('i_precisa',a),('m_proximo',b)],img='impressora',seed=44,cam=dict(zoom=[[0,1.42],[1.0,1.5],[2.2,2.3],[d,2.42]],x=[[0,16],[1.0,18],[2.2,32],[d,32]],y=[[0,-60],[1.0,-60],[2.2,10],[d,14]],px=[[0,-6],[d,6]],mao=.6),trancos=[[1.08+k*.1,.06] for k in range(11)],luz=dict(amb=1.0,pisca=.04),nevoa=.05,poeira=.8,colagens=papel('titulo'),
 sons=[('impressora_titulo',1.08,2.2),('rasga',2.34),('campainha',b-.14),('corte_final',d)])
