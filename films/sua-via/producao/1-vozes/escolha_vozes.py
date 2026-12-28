"""Tomadas aprovadas de cada fala. Junta os trechos escolhidos (corta silêncio sobrando) e grava tomadas.json.
uso: python escolha_vozes.py   -> out/voz/ed_<fala>.wav + tomadas.json {fala: [arquivo, 0, duração]}"""
import json,numpy as np,soundfile as sf
V='out/voz/'
FALAS=dict(
 m_cpf=('cpf_fantasma',[(0,9)]),i_otimo=('ivo_r61',[(.18,1.12)]),i_latim=('ivo_r61',[(1.44,2.14)]),m_nota=('mar_a1',[(0,1.52)]),i_mundo=('k1_mundo_1',[(.57,2.66)]),
 m_acabou=('mar_a1',[(2.32,3.62)]),m_sistema=('mar_a1',[(4.38,5.66)]),i_sangrando=('k1_mundo_1',[(3.5,4.56)]),i_curat=('k1_mundo_1',[(5.3,6.78)]),m_cadastro=('n1_cadastro_1',[(.71,3.42)]),
 i_dinheiro=('k2_dinheiro_1',[(.56,1.40),(1.80,3.60)]),m_parcela=('n2_parcela_1',[(.75,2.33)]),m_juros=('n2_parcela_1',[(3.12,4.05)]),i_fala=('v_ivo_baixo',[(0,1.22)]),i_ta_la=('v_ivo_baixo',[(1.86,3.55)]),
 m_caixa=('v_mar_radio',[(.03,2.2)]),i_ta=('k4_anota_1',[(1.02,1.4)]),i_tabom=('k4_anota_1',[(1.75,2.27)]),i_anota=('k4_anota_1',[(2.5,3.44)]),m_email=('n3_email_1',[(.76,1.27)]),m_cupons=('n3_email_1',[(1.94,3.36)]),
 i_metros=('grito_f',[(.07,1.74)]),m_fila=('n4_fila_1',[(.40,2.34)]),z_licenca=('v_zumbi',[(0,1.3)]),z_fila=('v_zumbi',[(2.10,3.56)]),i_to=('o1_to_1',[(2.90,3.36)]),i_curativo=('o3_curativo_3',[(.25,.64),(.82,1.95)]),
 m_falta=('n5_falta_1',[(.81,1.93)]),m_via=('n5_falta_1',[(2.49,3.38)]),i_precisa=('q1_precisa_1',[(.57,1.50)]),m_proximo=('proximo_cantado',[(0,1.02)]))
import os
T={}
for n,(f,ts) in FALAS.items():
    if not os.path.exists(V+f+'.wav'): print('falta',n,f); f,ts=FALAS['i_tabom']; f,ts=f,ts
    x,sr=sf.read(V+f+'.wav'); x=x.mean(1) if x.ndim>1 else x; y=np.zeros(0); k=int(.012*sr)
    for a,b in ts:
        s=x[int(a*sr):int(b*sr)].copy(); s[:k]*=np.linspace(0,1,len(s[:k])); s[-k:]*=np.linspace(1,0,k)
        if len(y): y[-k:]+=s[:k]; s=s[k:]
        y=np.concatenate([y,s])
    sf.write(V+f'ed_{n}.wav',y.astype(np.float32),sr,subtype='FLOAT'); T[n]=[V+f'ed_{n}.wav',0,round(len(y)/sr,3)]
json.dump(T,open('tomadas.json','w'),ensure_ascii=False,indent=1); print(' '.join(f'{n} {t[2]:.2f}' for n,t in T.items()))
