"""Na imagem da fila, troca a cabeça que o gerador inventou pela da Marlene do balcão (mesma personagem em todos os planos)."""
import cv2,numpy as np
cv2.setNumThreads(1)
f=cv2.imread('out/img/fila_bruta.png'); m=cv2.imread('out/img/marlene_balcao.png')
# recorte da cabeça e do pescoço
x0,y0,x1,y1=190,240,410,540; c=m[y0:y1,x0:x1].copy(); g=np.full(c.shape[:2],cv2.GC_BGD,np.uint8); 
cv2.ellipse(g,(110,115),(78,104),0,0,360,cv2.GC_PR_FGD,-1); cv2.ellipse(g,(104,120),(56,84),0,0,360,cv2.GC_FGD,-1); cv2.fillPoly(g,[np.array([[72,185],[140,180],[150,222],[118,275],[104,275],[62,225]])],cv2.GC_FGD)
cv2.grabCut(c,g,None,np.zeros((1,65)),np.zeros((1,65)),4,cv2.GC_INIT_WITH_MASK); a=np.isin(g,(cv2.GC_FGD,cv2.GC_PR_FGD)).astype(np.float32); a=cv2.GaussianBlur(cv2.erode(a,np.ones((3,3))),(0,0),1.2)
yy=np.arange(c.shape[0])[:,None]; a*=np.clip((272-yy)/22,0,1)
s=.292; M=np.float32([[s,0,487.5-s*(290-x0)],[0,s,413-s*(452-y0)]]); W=(576,1024)
al=cv2.warpAffine(a,M,W,flags=cv2.INTER_AREA); h=cv2.warpAffine(cv2.GaussianBlur(c,(0,0),1.3),M,W,flags=cv2.INTER_LINEAR).astype(np.float32)
# apaga a cabeça antiga
v=np.zeros(f.shape[:2],np.uint8); cv2.ellipse(v,(492,385),(29,33),0,0,360,255,-1); cv2.fillPoly(v,[np.array([[476,404],[508,400],[506,412],[497,430],[487,432],[481,416]])],255); b=cv2.inpaint(f,v,5,cv2.INPAINT_TELEA).astype(np.float32); r=np.random.RandomState(1); gr=cv2.GaussianBlur(r.randn(1024,576,1).astype(np.float32),(0,0),.7)[...,None]*7
b=np.where(v[...,None]>0,b+gr,b); gola=np.zeros(f.shape[:2],np.uint8); cv2.fillPoly(gola,[np.array([[479,406],[500,402],[499,420],[491,434],[486,433],[480,418]])],255); g2=cv2.GaussianBlur(gola.astype(np.float32)/255,(0,0),1.0)[...,None]; b=b*(1-g2)+(np.array([50,58,46],np.float32)+gr)*g2
# a luz da fila é mais fraca e mais verde do que a do balcão
h=h*np.array([.93,.98,.86],np.float32)*1.02+gr*.6
y=b*(1-al[...,None])+h*al[...,None]
# braços na sombra, como a pele morta dela
Y,X=np.mgrid[0:1024,0:576].astype(np.float32); y*=1-.3*np.exp(-(((X-446)/12)**2+((Y-503)/38)**2)**2)[...,None]
y=y.clip(0,255).astype(np.uint8); cv2.imwrite('out/img/fila.png',y); z=lambda q: cv2.resize(q[340:540,410:576],None,fx=4,fy=4,interpolation=cv2.INTER_CUBIC); cv2.imwrite('out/ver.jpg',np.hstack([z(f),z(y)]))
# ---- e a do Ivo: vivo, com bigode, encarando a câmera no meio dos mortos
y=cv2.imread('out/img/fila.png').astype(np.float32); Y,X=np.mgrid[0:1024,0:576].astype(np.float32)
k=np.exp(-(((X-500.8)/3.2)**2+((Y-409)/4)**2)**2)[...,None]; y=y*(1-k)+np.array([70,88,66],np.float32)*k   # sobra clara junto ao pescoço dela
i=cv2.imread('out/img/ivo_m1.png'); x0,y0,x1,y1=120,20,500,560; c=i[y0:y1,x0:x1].copy(); g=np.full(c.shape[:2],cv2.GC_PR_FGD,np.uint8)
fundo=(c.min(2)>150)&(np.ptp(c.astype(int),axis=2)<26); g[fundo]=cv2.GC_BGD; cv2.ellipse(g,(190,255),(120,190),0,0,360,cv2.GC_FGD,-1)
cv2.grabCut(c,g,None,np.zeros((1,65)),np.zeros((1,65)),3,cv2.GC_INIT_WITH_MASK); a=np.isin(g,(cv2.GC_FGD,cv2.GC_PR_FGD)).astype(np.float32); a=cv2.GaussianBlur(cv2.erode(a,np.ones((5,5))),(0,0),2)
hh=np.arange(c.shape[0])[:,None]; a*=np.clip((512-hh)/20,0,1); lar=np.interp(np.arange(c.shape[0]),[0,350,385,425,470,512],[400,400,118,100,84,78])[:,None]; a*=np.clip((lar-np.abs(np.arange(c.shape[1])-190)[None])/6,0,1)
s=.103; M=np.float32([[s,0,253.5-s*(311-x0)],[0,s,390-s*(490-y0)]]); al=cv2.warpAffine(cv2.GaussianBlur(a,(0,0),3),M,(576,1024),flags=cv2.INTER_LINEAR)[...,None]
h=cv2.warpAffine(cv2.GaussianBlur(c,(0,0),4.2),M,(576,1024),flags=cv2.INTER_LINEAR).astype(np.float32); r=np.random.RandomState(2); gr=cv2.GaussianBlur(r.randn(1024,576,1).astype(np.float32),(0,0),.7)[...,None]*6
som=np.clip(.62+.012*(X-253),.42,.85)[...,None]; h=h*som*np.array([.92,.9,.80],np.float32)+gr
borda=np.clip((248-X)/8,0,1)[...,None]*np.array([20,52,88],np.float32)*.5; y=y*(1-al)+(h+borda)*al
cv2.imwrite('out/img/fila.png',y.clip(0,255).astype(np.uint8)); z=lambda q,a,b,c,d,f: cv2.resize(q[b:d,a:c],None,fx=f,fy=f,interpolation=cv2.INTER_CUBIC); q=y.clip(0,255).astype(np.uint8); cv2.imwrite('out/ver.jpg',np.hstack([z(q,205,325,325,455,6)[:720],cv2.resize(q[250:650],(1037,720),interpolation=cv2.INTER_CUBIC)]))
