"""Montagem de "Sua Via": lê montagem.json e som.json e escreve o filme em Remotion (src/SuaVia.tsx).
uso: python3 gerar_montagem.py [--montagem montagem.json] [--som som.json] [--publica pasta] [--saida SuaVia.tsx]
O que foi editado à mão em SuaVia.tsx se perde ao rodar de novo.
O que não fecha (plano que falta ou com outra duração, som que falta, emenda furada) sai como ATENÇÃO."""
import argparse
import json
import os
import subprocess

AQUI = os.path.dirname(os.path.abspath(__file__))
FILME = os.environ.get("FILME", "/home/user/remotion/films/sua-via")
FPS = 25
PERTO = 2  # quadros: legenda que começa ou acaba tão perto de um corte encaixa no corte

# letreiro de abertura: entra 2 quadros depois do corte para o plano e some antes da legenda da fala
LETREIRO = dict(texto="214 dias depois do fim do mundo.", plano="p01_escuro", segundos=2.2, antes_de="i_otimo")

# legenda que cobriria uma piada escrita na imagem sobe: distância até a base do quadro, em pixels
ALTURA = {"i_metros": 905, "m_cupons": 345}  # o papel com "VOCÊ ECONOMIZOU R$ 0,00 / VIA 412 DE 847"

PLANOS = {
    "p00_olhos": "Os olhos",
    "p01_escuro": "Ivo no escuro",
    "p02_lanterna": "A lanterna procura",
    "p03_nota": "CPF na nota?",
    "p04_mundo": "O mundo acabou",
    "p05_sistema": "O sistema voltou",
    "p06_braco": "O braço",
    "p07_cadastro": "O cadastro",
    "p08_dinheiro": "Não existe mais dinheiro",
    "p09_parcela": "Então, parcela",
    "p10_porta": "Pancada na porta",
    "p11_sussurro": "Fala baixo",
    "p12_microfone": "Caixa um",
    "p13_rua": "A rua inteira ouviu",
    "p14_anota": "Anota",
    "p15_teclado": "Uma tecla por vez",
    "p16_tela": "A tela",
    "p17_impressora": "A matricial acorda",
    "p18_papel": "Papel até a cintura",
    "p19_horda": "A horda arromba",
    "p19b_bote": "O bote",
    "p19c_grito": "O grito",
    "p20_ordem": "Fila única",
    "p21_fila": "A horda faz fila",
    "p22_dois": "Cê tá na fila?",
    "p23_curativo": "E o meu curativo?",
    "p24_falta": "Em falta",
    "p25_titulo": "Sua via",
}

QUEM = {"m": "Marlene", "i": "Ivo", "z": "O da fila"}

LEGENDAS = {
    "m_cpf": "Cê… pê… éfe…",
    "i_otimo": "Que ótimo.",
    "i_latim": "Latim.",
    "m_nota": "CPF na nota, senhor?",
    "i_mundo": "Moça… O mundo acabou.",
    "m_acabou": "Acabou, sim.",
    "m_sistema": "Mas o sistema voltou.",
    "i_sangrando": "Eu tô sangrando.",
    "i_curat": "Eu só quero um curativo.",
    "m_cadastro": "Com cadastro, sai pela metade do preço.",
    "i_dinheiro": "Moça… não existe mais dinheiro.",
    "m_parcela": "Então, parcela.",
    "m_juros": "Sem juros.",
    "i_fala": "Fala baixo!",
    "i_ta_la": "Eles tão lá fora.",
    "m_caixa": "CADASTRO NO CAIXA UM!",
    "i_ta": "Tá!",
    "i_tabom": "Tá bom.",
    "i_anota": "Anota.",
    "m_email": "E-mail?",
    "m_cupons": "São os cupons, senhor.",
    "i_metros": "Quantos metros tem isso?!",
    "m_fila": "Fila única, por gentileza.",
    "z_licenca": "Com licença…",
    "z_fila": "Cê tá na fila?",
    "i_to": "Tô.",
    "i_curativo": "E o meu curativo?",
    "m_falta": "Em falta, senhor.",
    "m_via": "Quer a sua via?",
    "i_precisa": "Não precisa.",
    "m_proximo": "Próximo!",
}
ITALICO = {"m_cpf"}


def no(tag, atributos, texto=None):
    """Um clipe na linha do tempo, um atributo por linha, como o formatador do repositório deixa."""
    fim = ["\t\t\t/>"] if texto is None else ["\t\t\t>", f"\t\t\t\t{texto}", f"\t\t\t</{tag}>"]
    return "\n".join([f"\t\t\t<{tag}", *(f"\t\t\t\t{x}" for x in atributos), *fim])


def sonda(arquivo, campos):
    return json.loads(subprocess.run(["ffprobe", "-v", "error", "-show_entries", campos, "-of", "json", arquivo], capture_output=True, text=True, check=True).stdout)


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--montagem", default=f"{AQUI}/montagem.json")
    p.add_argument("--som", default=f"{AQUI}/som.json")
    p.add_argument("--publica", default=f"{FILME}/public", help="pasta em que planos/ e som/ são conferidos")
    p.add_argument("--saida", default=f"{FILME}/src/SuaVia.tsx")
    a = p.parse_args()
    planos = json.load(open(a.montagem))
    faixas = json.load(open(a.som))["faixas"]
    total = planos[-1]["de"] + planos[-1]["quadros"]
    avisos = []

    # ---- planos
    clipes = []
    emenda = 0
    for q in planos:
        clipes.append(no("Video", [f'name="{q["nome"][1:].split("_")[0]} {PLANOS.get(q["nome"], q["nome"])}"', f"src={{staticFile('planos/{q['nome']}.mp4')}}", f"from={{{q['de']}}}", f"durationInFrames={{{q['quadros']}}}", "muted"]))
        if q["de"] != emenda:
            avisos.append(f"{q['nome']} começa no quadro {q['de']}, mas o plano anterior acaba no {emenda}")
        emenda = q["de"] + q["quadros"]
        arquivo = f"{a.publica}/planos/{q['nome']}.mp4"
        if not os.path.exists(arquivo):
            avisos.append(f"falta planos/{q['nome']}.mp4")
            continue
        v = next(s for s in sonda(arquivo, "stream=codec_type,width,height,avg_frame_rate,nb_frames,color_space,color_range")["streams"] if s["codec_type"] == "video")
        tem = f"{v['width']}x{v['height']}, {v['avg_frame_rate']} fps, {v['nb_frames']} quadros, {v.get('color_space')} {v.get('color_range')}"
        quer = f"1080x1920, {FPS}/1 fps, {q['quadros']} quadros, bt709 tv"
        if tem != quer:
            avisos.append(f"planos/{q['nome']}.mp4 é {tem}; a montagem pede {quer}")
    trilhas = [("Planos", clipes)]

    # ---- legendas: entram 1 quadro antes da voz e saem 6 depois, na próxima legenda ou no corte, o que vier primeiro
    cortes = [q["de"] for q in planos] + [total]
    tempos = []
    for inicio, dura, fala in sorted((inicio, dura, fala) for q in planos for fala, inicio, dura in q["falas"]):
        if fala not in LEGENDAS:
            raise SystemExit(f"fala sem texto de legenda: {fala}")
        voz, fim_da_voz = inicio * FPS, (inicio + dura) * FPS
        corte_antes = max(c for c in cortes if c - PERTO <= voz)
        corte_depois = min((c for c in cortes if c + PERTO >= fim_da_voz), default=total)
        tempos.append((fala, max(corte_antes, round(voz) - 1), min(corte_depois, round(fim_da_voz) + 6)))

    # ---- letreiro de abertura
    entra = next(q["de"] for q in planos if q["nome"] == LETREIRO["plano"]) + 2
    sai = min(entra + round(LETREIRO["segundos"] * FPS), next(de for fala, de, _ in tempos if fala == LETREIRO["antes_de"]) - 3)
    trilhas.append(("Letreiro", [no("Letreiro", [f'name="{LETREIRO["texto"]}"', f"from={{{entra}}}", f"durationInFrames={{{sai - entra}}}", "style={{top: 146}}"], LETREIRO["texto"])]))
    if sai - entra < 1.6 * FPS:
        avisos.append(f"o letreiro fica só {sai - entra} quadros na tela")

    clipes = []
    for i, (fala, de, ate) in enumerate(tempos):
        ate = min([ate] + [t[1] for t in tempos[i + 1 : i + 2]])
        estilo = "italic" if fala in ITALICO else "normal"
        clipes.append(no("Legenda", [f'name="{QUEM[fala[0]]}: {LEGENDAS[fala]}"', f"from={{{de}}}", f"durationInFrames={{{ate - de}}}", f"style={{{{fontStyle: '{estilo}'{f', bottom: {ALTURA[fala]}' if fala in ALTURA else ''}}}}}"], LEGENDAS[fala]))
        if ate - de < 12:
            avisos.append(f"a legenda de {fala} fica só {ate - de} quadros na tela")
    trilhas.append(("Legendas", clipes))

    # ---- som: uma trilha por faixa; clipes da mesma faixa que se cruzam descem para outra trilha
    for f in faixas:
        pistas = []
        for c in sorted(f["clipes"], key=lambda c: c["de"]):
            estranhos = set(c) - {"nome", "arquivo", "de", "quadros", "volume"}
            if estranhos:
                avisos.append(f"{f['faixa']}, {c['nome']}: a montagem ignora {sorted(estranhos)}")
            pista = next((x for x in pistas if x[-1]["de"] + x[-1]["quadros"] <= c["de"]), None)
            if pista is None:
                pistas.append(pista := [])
            pista.append(c)
            if not os.path.exists(f"{a.publica}/{c['arquivo']}"):
                avisos.append(f"falta {c['arquivo']} ({f['faixa']}, {c['nome']})")
                continue
            tem = float(sonda(f"{a.publica}/{c['arquivo']}", "format=duration")["format"]["duration"]) * FPS
            if tem > c["quadros"] + 1 and c["de"] + c["quadros"] < total:
                avisos.append(f"{c['arquivo']} tem {tem:.1f} quadros e o clipe corta em {c['quadros']} ({f['faixa']}, {c['nome']})")
        for i, pista in enumerate(pistas):
            trilhas.append((f"{f['faixa']} {i + 1}" if i else f["faixa"], [no("Audio", [f'name="{c["nome"]}"', f"src={{staticFile('{c['arquivo']}')}}", f"from={{{c['de']}}}", f"durationInFrames={{{c['quadros']}}}", f"volume={{{round(c['volume'], 3)}}}"]) for c in pista]))

    corpo = "\n".join("\n".join([f'\t\t<Track name="{nome}">', *clipes, "\t\t</Track>"]) for nome, clipes in trilhas)
    with open(a.saida, "w") as s:
        s.write(f"""import {{Audio, Video}} from '@remotion/media';
import {{staticFile, Track}} from 'remotion';
import {{Legenda}} from './Legenda';
import {{Letreiro}} from './Letreiro';

export const durationInFrames = {total};

export const SuaVia = () => (
	<>
{corpo}
	</>
);
""")
    print(f"{a.saida}: {total} quadros, {total / FPS:.2f} s; " + ", ".join(f"{nome} {len(clipes)}" for nome, clipes in trilhas))
    for aviso in avisos:
        print("ATENÇÃO:", aviso)


if __name__ == "__main__":
    main()
