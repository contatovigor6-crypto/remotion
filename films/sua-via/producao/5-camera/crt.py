"""Close do monitor: a ficha sendo preenchida no fósforo verde, com o rosto de Marlene refletido no vidro.
uso: python crt.py duracao "tempo:letra,tempo:letra"  -> out/plano/p16_tela.mp4"""
import os,subprocess,sys
import cv2,numpy as np
from texturas import tela
W,H,FPS=1080,1920,25
d=float(sys.argv[1]); digita=[[float(a),b] for a,b in (x.split(':',1) for x in sys.argv[2].split(','))]
tela(d+.04,digita,saida='out/tex/tela_p16.npy'); q=np.load('out/tex/tela_p16.npy',mmap_mode='r'); n=round(d*FPS)
yy,xx=np.mgrid[0:H//2,0:W//2].astype(np.float32); u,v=(xx-W/4)/(W/4),(yy-H/4)/(H/4)
r=cv2.imread('out/img/marlene_close.png')[:,::-1]; g=cv2.cvtColor(r,cv2.COLOR_BGR2GRAY).astype(np.float32)/255  # reflexo espelhado
def reflexo(t):
    s=1.18+.02*t; k=1+.16*(u*u+v*v)  # vidro curvo
    mx=(u*k/s*.5+.5)*g.shape[1]+4*np.sin(t*.9); my=(v*k/s*.5+.47)*g.shape[0]
    a=cv2.remap(g,mx.astype(np.float32),my.astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE); a=cv2.GaussianBlur(a,(0,0),2.2); return np.clip(a-.12,0,1)**1.25*np.clip(1.15-.55*(u*u+v*v),0,1)
rs=np.random.RandomState(4); po=np.zeros((H,W),np.float32)
for _ in range(240): cv2.circle(po,(int(rs.uniform(0,W)),int(rs.uniform(0,H))),int(rs.choice([1,1,1,2])),float(rs.uniform(.2,1)),-1,cv2.LINE_AA)
risco=cv2.GaussianBlur(po,(0,0),.8)
os.makedirs('out/plano',exist_ok=True); pv=os.environ.get('PREVIA'); f=None if pv else subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r','25','-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv','-c:v','libx264','-preset','veryfast','-crf','11','-g','12','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart','out/plano/p16_tela.mp4'],stdin=subprocess.PIPE)
folha=[]
for i in (range(n) if not pv else np.linspace(0,n-1,4).astype(int)):
    t=i/FPS; z=1.02+.07*t/d; ox,oy=5*np.sin(t*2.1),4*np.sin(t*1.7+1); M=np.array([[1.5*z,0,W/2-360*1.5*z+ox],[0,1.5*z,H/2-600*1.5*z+oy]],np.float32)
    a=cv2.warpAffine(np.asarray(q[i]),M,(W,H),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE).astype(np.float32)/255; a=a*a
    b=cv2.resize(reflexo(t),(W,H),interpolation=cv2.INTER_LINEAR)[...,None]*np.array([.055,.10,.085],np.float32)
    a=a*1.15+b+risco[...,None]*np.array([.012,.03,.018],np.float32); br=cv2.resize(cv2.GaussianBlur(cv2.resize(a,(W//8,H//8),interpolation=cv2.INTER_AREA),(0,0),9),(W,H)); a=a+br*.35
    a=np.where(a>.7,.7+.3*(1-np.exp(-(a-.7)/.3)),a); y=(np.sqrt(np.clip(a,0,1))*255).astype(np.uint8)
    f.stdin.write(y.tobytes()) if f else folha.append(cv2.resize(y,(360,640),interpolation=cv2.INTER_AREA))
if f: f.stdin.close(); f.wait(); print('p16_tela',n,'quadros')
else: cv2.imwrite('out/ver.jpg',np.concatenate(folha,1)[:,:,::-1])
