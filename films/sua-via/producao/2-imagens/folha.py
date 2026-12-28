"""Papéis impressos que aparecem na mão dos personagens, em tinta sobre branco (modo "tinta" de plano.py):
out/tex/folha.npy     o cupom na folha curva que o Ivo segura (ivo_papel.png)
out/tex/senha.npy     a senha preferencial do senhor morto (dois.png, antes limpa do rabisco na capa)
out/tex/etiqueta.npy  a senha do Ivo, presa na capa (ivo_fim.png)"""
import os
import cv2,numpy as np
from PIL import Image,ImageDraw,ImageFont
X0,Y0,X1,Y1=120,425,470,655; K=6  # região da imagem e ampliação
w,h=1500,900; im=Image.new('L',(w,h),255); d=ImageDraw.Draw(im); F=lambda t: ImageFont.truetype('fontes/ttf/vt323-400.ttf',t)
for y,t,s in ((70,'VOCÊ ECONOMIZOU',215),(270,'R$ 0,00',400),(690,'VIA 412 DE 847',140)):
    x=(w-d.textlength(t,font=F(s)))/2
    for k in (0,3,6): d.text((x+k,y),t,font=F(s),fill=22)
for k in range(13):  # furos do formulário contínuo, como na folha da impressora
    for x in (46,w-46): d.ellipse((x-13,40+k*68-13,x+13,40+k*68+13),fill=60)
a=np.asarray(im)
# a folha: borda de cima afunda mais que a de baixo
e=np.array([[138,438],[452,441]],float); b=np.array([[147,612],[434,626]],float)
yy,xx=np.mgrid[0:(Y1-Y0)*K,0:(X1-X0)*K].astype(np.float32); px,py=xx/K+X0,yy/K+Y0; u=(px-140)/310
for _ in range(6):
    arco=4*u*(1-u); topo=e[0,1]+(e[1,1]-e[0,1])*u+52*arco; pe=b[0,1]+(b[1,1]-b[0,1])*u+22*arco; v=(py-topo)/(pe-topo)
    esq=e[0,0]+(b[0,0]-e[0,0])*v; dir_=e[1,0]+(b[1,0]-e[1,0])*v; u=(px-esq)/(dir_-esq)
q=cv2.remap(a,(u*w).astype(np.float32),(v*h).astype(np.float32),cv2.INTER_AREA,borderValue=255); q=cv2.GaussianBlur(q,(0,0),1.1)
np.save('out/tex/folha.npy',q[None]); print(q.shape,'quad',[[X0,Y0],[X1,Y0],[X1,Y1],[X0,Y1]])

def senha(w,h,linhas,saida):
    im=Image.new('L',(w,h),255); d=ImageDraw.Draw(im)
    for y,t,s in linhas:
        x=(w-d.textlength(t,font=F(s)))/2
        for k in (0,s/130,s/65): d.text((x+k,y),t,font=F(s),fill=25)
    np.save(f'out/tex/{saida}.npy',cv2.GaussianBlur(np.asarray(im),(0,0),1.0)[None])


senha(720,700,((70,'DROGARIA SAÚDE ETERNA',64),(190,'SENHA PREFERENCIAL',84),(292,'P-847',250),(560,'(ACIMA DE 60 ANOS',62),(612,' OU DE 60 DIAS)',62)),'senha')
senha(720,900,((110,'SENHA',170),(230,'848',560)),'etiqueta')
bruta='out/img/dois_bruta.png'
if not os.path.exists(bruta): os.rename('out/img/dois.png',bruta)
a=cv2.imread(bruta); v=np.zeros(a.shape[:2],np.uint8); cv2.rectangle(v,(268,668),(302,690),255,-1); cv2.rectangle(v,(462,700),(486,718),255,-1)
b=cv2.inpaint(a,v,4,cv2.INPAINT_TELEA).astype(np.float32); g=cv2.GaussianBlur(np.random.RandomState(3).randn(*a.shape[:2],1).astype(np.float32),(0,0),.6)[...,None]*7
b=np.where(v[...,None]>0,b+g,b).clip(0,255).astype(np.uint8); velha=cv2.imread('out/img/dois.png')
if velha is None or (velha!=b).any(): cv2.imwrite('out/img/dois.png',b)
