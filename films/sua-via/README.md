# Sua Via

Curta de comédia filmado como terror. O mundo acabou, mas o atendimento não: um sobrevivente ferido entra
numa farmácia abandonada atrás de um curativo e descobre que a atendente, morta-viva, nunca largou o turno.

Vertical (1080 × 1920), 25 quadros por segundo, pouco mais de um minuto, em português do Brasil, com legendas.
O roteiro, o elenco e a lista de planos estão em [ROTEIRO.md](ROTEIRO.md).

**Obra original.** Personagens, história, falas, imagens, vozes e trilha foram criados para este filme.
Os personagens não representam pessoas reais e **as vozes são sintéticas**: nasceram de descrições por escrito,
sem imitar nem clonar a voz de ninguém. Imagens, vozes e movimento dos rostos foram gerados com modelos de
inteligência artificial abertos, numa máquina comum, sem placa de vídeo. Só os efeitos sonoros vieram de fora:
são da Epidemic Sound, baixados pela biblioteca do Higgsfield para este vídeo (veja a nota ³ em Licenças).

## Abrir

Precisa de Node.js (o filme foi feito com a versão 22).

```bash
cd films/sua-via
npm install
npm run studio
```

O Remotion Studio abre em `http://localhost:3000`, com o filme na composição `SuaVia`.

Esta pasta fica dentro de um fork do Remotion, mas é independente dele: usa npm, com o próprio
`package-lock.json`, e as versões publicadas dos pacotes (4.0.538).

> `public/planos/` e `public/som/` são **gerados** e não vão para o repositório. Sem eles o projeto abre, mas
> sem imagem e sem som. Para tê-los, copie as duas pastas de uma máquina onde o filme já foi produzido ou
> refaça a produção (abaixo).

## Renderizar e finalizar

```bash
npm run render                 # monta o filme:  out/sua-via.mp4
bash producao/finalizar.sh     # acabamento:     out/sua-via-final.mp4
```

A qualidade do render está em `remotion.config.ts`: H.264 com CRF 14 e áudio AAC a 320 kbps. O acabamento (precisa do
`ffmpeg`) põe grão de película e um leve desvio de cor, ajusta o volume para −14 LUFS, com picos de até −1 dBTP, e
mantém o arquivo abaixo de 70 MB. O filme para publicar é `out/sua-via-final.mp4`.

## Mapa de pastas

```text
sua-via/
├── ROTEIRO.md              roteiro, elenco e lista de planos
├── remotion.config.ts      qualidade de imagem e de áudio
├── src/                    o filme no Remotion
│   ├── Root.tsx            a composição SuaVia: tamanho, quadros por segundo, duração
│   ├── SuaVia.tsx          linha do tempo com planos, legendas e sons (gerada; edições à mão se perdem)
│   ├── Legenda.tsx         legenda das falas
│   ├── Letreiro.tsx        letreiro de abertura
│   └── fonte.ts            carrega a Barlow
├── public/
│   ├── fontes/             Barlow 600, com a licença
│   ├── planos/             um vídeo por plano              (gerado, fora do Git)
│   └── som/                falas tratadas, trilha, efeitos (gerado, fora do Git)
├── out/                    filme renderizado               (gerado, fora do Git)
├── oficina/                pasta de trabalho e modelos     (gerada, fora do Git)
└── producao/               como o filme foi feito: scripts e definições
    ├── oficina.sh          monta a pasta de trabalho
    ├── modelos.sh          baixa os modelos
    ├── finalizar.sh        acabamento do filme renderizado
    ├── requisitos/         versões das bibliotecas Python
    ├── 1-vozes/            gravação, conferência e escolha das falas
    ├── 2-imagens/          personagens, cenários e texturas (cupom, tela, crachá)
    ├── 3-direcao/          tempos, atuação, câmera e luz de cada plano
    ├── 4-atuacao/          rostos: boca pelo áudio, olhar e expressão por quadros-chave
    ├── 5-camera/           câmera virtual: paralaxe, luz, chuva, névoa
    ├── 6-som/              trilha original, tratamento das falas, efeitos
    ├── 7-montagem/         gera a linha do tempo do Remotion e confere o filme pronto
    └── clipes-opcionais/   movimento por LTX-Video (não usado no corte atual)
```

## Refazer a produção

### Preparar (uma vez)

Pede Linux, Python 3.11, 16 GB de memória e uns 30 GB de disco. O filme foi feito com 4 núcleos, sem GPU.

Os scripts foram escritos para rodar todos da mesma pasta, com os modelos ao lado (`../models/`). A **oficina**
recria esse arranjo a partir das pastas numeradas:

```bash
cd films/sua-via
sudo apt install ffmpeg fluidsynth fluid-soundfont-gm
bash producao/oficina.sh       # cria oficina/work e oficina/models

python3.11 -m venv oficina/imagem
python3.11 -m venv oficina/voz
oficina/imagem/bin/pip install -r producao/requisitos/imagem.txt --extra-index-url https://download.pytorch.org/whl/cpu
oficina/voz/bin/pip install -r producao/requisitos/voz.txt --extra-index-url https://download.pytorch.org/whl/cpu

. oficina/imagem/bin/activate
bash producao/modelos.sh       # 18 GB; se cair, rode de novo
cd oficina/work
```

Daqui em diante **tudo roda de dentro de `oficina/work`**. Os passos de voz usam o ambiente `voz`
(`. ../voz/bin/activate`); todos os outros, o ambiente `imagem` (`. ../imagem/bin/activate`).

Variáveis úteis: `NT=2` limita os núcleos usados pela maior parte dos scripts; `PREVIA=6` faz `rosto.py`,
`plano.py` e `crt.py` gravarem só uma amostra. `klein_gen.py`, `rosto.py` e `plano.py` aceitam nomes no fim do
comando, para refazer só um item (`python plano.py filmagem.json p04_mundo`). `FILME=../..` diz a `sons.py` onde está
o projeto.

### Passo a passo

Os tempos foram medidos numa máquina de 4 núcleos e 16 GB, sem placa de vídeo. Um traço (—) é um passo que não
foi cronometrado.

**1. Vozes** (ambiente `voz`)

| Comando | O que faz | Tempo |
|---|---|---|
| `for f in j1.json falas_vd*.json; do python tts_vd.py $f; done` | Primeiras tomadas. A voz de cada personagem nasce de uma descrição por escrito. | — |
| `for f in falas_final.json falas_c[0-9]*.json; do python tts_cont.py $f; done` | Continua uma tomada aprovada com falas novas, para o personagem manter a mesma voz. | — |
| `../imagem/bin/python cpf_fantasma.py` | Faz o sussurro do começo a partir do "CPF" dito no balcão. | — |
| `../imagem/bin/python proximo_cantado.py` | Entoa o "Próximo!" do alto-falante a partir da tomada seca, reforçando as sílabas que o efeito de alto-falante esconderia. | segundos |
| `../imagem/bin/python grito.py out/voz/o2_metros_4.wav out/voz/grito_f.wav 1.42 1.02` | Faz o grito do Ivo a partir da voz dele: sobe o tom e abre a garganta. | — |
| `python confere.py out/voz/*.wav` | Mostra fonemas, altura da voz e trechos falados de cada tomada. | — |
| `OPT=-t python asr.py out/voz/*.wav` | Transcreve, para conferir se todas as palavras estão lá. | uns 10 s por fala |
| `python escolha_vozes.py` | Recorta as tomadas aprovadas e grava `tomadas.json`, a lista que o resto do filme usa. | — |

Para ouvir o sotaque de perto: `tempos.py` mostra a hora de cada fonema, `chiado.py` mede se o "ti/di" saiu
brasileiro ("tchi/dji") e `cortar.py` separa uma gravação em falas pelos silêncios.

**2. Imagens**

| Comando | O que faz | Tempo |
|---|---|---|
| `bash fontes.sh && python fontes_ttf.py` | Baixa a VT323 e a Barlow e converte para TTF. | — |
| `python klein_gen.py mestre.json textos && python klein_gen.py mestre.json imagens` | Retratos de referência de Ivo, de Marlene e da farmácia. | — |
| `python klein_gen.py planos.json textos && python klein_gen.py planos.json imagens` | A imagem de cada plano, sempre a partir das referências. `klein_dec.py` roda sozinho a cada uma. | 1 a 5 min por imagem |
| `mv out/img/rua.png out/img/rua_bruta.png`<br>`python limpar.py out/img/rua_bruta.png out/img/rua.png x0,y0,x1,y1` | Apaga os letreiros que o gerador inventou na imagem da rua. A região usada foi `0,170,108,350`. | — |
| `mv out/img/fila.png out/img/fila_bruta.png`<br>`python cabeca.py` | Na imagem da fila, troca as cabeças que o gerador inventou pelas da Marlene e do Ivo. | — |
| `python folha.py` | Imprime "VOCÊ ECONOMIZOU R$ 0,00" na folha curva que o Ivo segura. | segundos |
| `PYTHONHASHSEED=0 python texturas.py cupom titulo` | Cupom da impressora e título impresso. | segundos |
| `python cracha.py` | Crachá da Marlene. | segundos |

As imagens saem em duas etapas (`textos`, depois `imagens`) para a memória ser devolvida entre uma e outra.
O `PYTHONHASHSEED=0` faz as falhas de tinta do cupom saírem iguais toda vez.

**3. Direção**

| Comando | O que faz | Tempo |
|---|---|---|
| `python cenas.py` | Lê `direcao.py`, `tomadas.json` e `caixas.json` (posição do rosto em cada imagem); calcula os tempos e grava `rostos.json`, `filmagem.json` e `montagem.json`. | segundos |

É aqui que se dirige o filme: mude `direcao.py`, rode `cenas.py` e depois `python fazer.py rostos` e `python fazer.py planos`,
que refazem só o que mudou.

**4. Atuação**

| Comando | O que faz | Tempo |
|---|---|---|
| `python tabelas.py && python dividir.py` | Prepara o motor (uma vez): extrai as tabelas do Ditto e divide a rede de deformação em três partes. | — |
| `python rosto.py rostos.json ouvir` | Ouve cada fala e guarda o movimento que ela pede (opcional: sem isso, o passo seguinte faz sozinho). | 15 s a 2 min por fala |
| `python fazer.py rostos` | Anima os rostos, quatro por vez. A boca segue o áudio e o texto (`visemas.py` descobre a hora de cada som: abre nas vogais, fecha em m, p e b); olhar, pálpebras, sobrancelhas, sorriso e cabeça seguem os quadros-chave da direção. | uns 30 min para os 30 rostos |
| `python labios.py` | Confere o sincronismo: compara, quadro a quadro, a abertura da boca com a energia das vogais e mostra o atraso. `sincronia.py` faz o mesmo com o volume e conta as piscadas. | uns 5 s por rosto |

<details>
<summary>Acelerar o motor (opcional)</summary>

Converte parte das camadas para INT8. Num teste com três quadros, cada um levou de 28% a 39% menos tempo, com PSNR de
35 a 50 dB em relação aos modelos completos. Sem esta etapa, `desenho.py` usa os modelos completos; depois dela,
`CHEIO=1` os traz de volta.

```bash
python quantizar2.py                          # grava motor/calib.npz
GRUPOS=shared+gamabeta python q4.py           # pintor do rosto
GRUPOS=desce+sobe python q5.py                # deformação
for e in xml bin; do
  mv motor/dec_shared_gamabeta.$e motor/decoder_v5.$e
  mv motor/B_desce_sobe.$e motor/warp_B_v5.$e
done
```

`quantizar2.py` termina com um erro ao procurar uma versão antiga (`warp_B_int8.xml`). Pode ignorar: quando
isso acontece, `motor/calib.npz` já foi gravado.

</details>

**5. Câmera**

| Comando | O que faz | Tempo |
|---|---|---|
| `python fazer.py preparo` | Amplia as imagens, calcula a profundidade e recorta as pessoas (uma vez por imagem). | 20 a 40 s por imagem |
| `python fazer.py planos` | Filma cada plano em `out/plano/`: profundidade, paralaxe, luz, chuva, névoa e poeira. | uns 10 min para os 28 planos |
| `python crt.py 1.64 "0.24:m,0.92:o"` | O close da tela (`p16_tela`), que não passa por `plano.py`. Recebe a duração do plano em `montagem.json` e, para cada toque de tecla (`sons` do plano 16 em `direcao.py`), o tempo e a letra digitada. | segundos |

**6. Som**

| Comando | O que faz | Tempo |
|---|---|---|
| `python trilha.py` | Compõe e toca a trilha original: a bossa "Por Gentileza" e a tensão "Horário Comercial". | — |
| `FILME=../.. python sons.py` | Trata as falas para cada ambiente (com `voz_fx.py`), recorta os efeitos, mistura tudo e grava os clipes em `public/som/` e a lista em `som.json`. Cada som é preso a uma fala ou a um acontecimento de `direcao.py`: mudou a montagem, é só rodar de novo. | menos de 1 min |

**7. Montagem**

| Comando | O que faz | Tempo |
|---|---|---|
| `mkdir -p ../../public/planos && cp out/plano/*.mp4 ../../public/planos/` | Leva os planos para o projeto. Os sons já foram gravados lá. | segundos |
| `python gerar_montagem.py --publica ../../public --saida ../../src/SuaVia.tsx` | Escreve a linha do tempo com planos, legendas e sons; avisa em "ATENÇÃO" o que não fechar. | segundos |
| `cd ../.. && npm run render` | Renderiza o filme. | uns 3 min |
| `bash producao/finalizar.sh` | Grão e volume final, em `out/sua-via-final.mp4`. | uns 3 min |
| `cd oficina/work && python conferir_filme.py ../../out/sua-via-final.mp4` | Revisão técnica: formato, volume, quadros pretos, parados ou sem cor e pranchas em `out/revisao/`. | — |

Os passos 7 de uma vez só, de dentro da oficina: `FILME=../.. bash montar.sh`.

**Clipes com LTX-Video (opcional).** O corte atual não usa. Para experimentar: `bash producao/modelos.sh clipes`
(mais 11 GB) e, na oficina, `python ltx_conv.py dit`, `python ltx_conv.py vae`, `python t5_fluxo.py clipes.json` e
`python ltx_gen.py clipes.json`. Para usar um clipe, acrescente `video='out/clipe/<nome>.npy'`
ao plano em `direcao.py`. Leia antes a licença do modelo, na tabela abaixo.

### Onde ficam os modelos

`producao/modelos.sh` já monta esta estrutura. Quem preferir baixar à mão deve manter os mesmos nomes:

```text
oficina/
├── work/                   os scripts, juntos
└── models/
    ├── tts_vd/             Qwen3-TTS VoiceDesign, repositório inteiro            4,5 GB
    ├── fonemas/            wav2vec2 de fonemas, repositório inteiro              1,3 GB
    ├── whisper/            Whisper large-v3-turbo em CTranslate2                 1,6 GB
    ├── klein_ov/           FLUX.2-klein-4B em OpenVINO INT8, repositório inteiro 8,0 GB
    ├── ditto/              ditto_cfg/ e oito arquivos de ditto_onnx/             2,3 GB
    ├── aux/                realesr_x4v3, depth_v2s, birefnet_lite e lama (.onnx) 0,5 GB
    ├── ltxv/               opcional: LTX-Video 2B e tok/ (tokenizador)           6,3 GB
    └── t5/                 opcional: T5-XXL em GGUF Q8                           5,1 GB
```

A trilha usa o soundfont em `/usr/share/sounds/sf2/FluidR3_GM.sf2`, onde o pacote do Ubuntu e do Debian o instala.

## Modelos, fontes e sons: licenças

Licenças conferidas em 28/12/2026 no cartão do modelo, no arquivo de licença do projeto ou nos dados do pacote.
Os modelos não são redistribuídos aqui: `modelos.sh` baixa cada um da fonte.

| Item | Uso no filme | Licença | Fonte |
|---|---|---|---|
| Qwen3-TTS 1.7B VoiceDesign | todas as vozes | Apache 2.0 | [modelo](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign) · [código](https://github.com/QwenLM/Qwen3-TTS) |
| FLUX.2-klein-4B (OpenVINO INT8) | imagens | Apache 2.0 | [conversão usada](https://huggingface.co/OpenVINO/FLUX.2-klein-4B-int8-ov) · [original](https://huggingface.co/black-forest-labs/FLUX.2-klein-4B) |
| Ditto | movimento da boca a partir do áudio | Apache 2.0 | [modelo](https://huggingface.co/digital-avatar/ditto-talkinghead) · [código](https://github.com/antgroup/ditto-talkinghead) |
| HuBERT, dentro do pacote do Ditto | ouve o áudio para mover a boca | **a confirmar**: o pacote é Apache 2.0, mas não informa a origem desta rede | [pacote](https://huggingface.co/digital-avatar/ditto-talkinghead/tree/main/ditto_onnx) |
| LivePortrait | redes que deformam e desenham o rosto, na versão ONNX que vem com o Ditto | MIT ¹ | [código e licença](https://github.com/KwaiVGI/LivePortrait) · [modelo](https://huggingface.co/KwaiVGI/LivePortrait) |
| Real-ESRGAN general x4v3 | ampliação das imagens | BSD 3-Clause | [conversão usada](https://huggingface.co/CoderViking/realesr-general-x4v3-onnx) · [original](https://github.com/xinntao/Real-ESRGAN) |
| Depth Anything V2 Small | profundidade para a paralaxe | Apache 2.0 | [conversão usada](https://huggingface.co/onnx-community/depth-anything-v2-small) · [original](https://huggingface.co/depth-anything/Depth-Anything-V2-Small) |
| BiRefNet lite | recorte das figuras | MIT | [conversão usada](https://huggingface.co/onnx-community/BiRefNet_lite-ONNX) · [original](https://github.com/ZhengPeng7/BiRefNet) |
| LaMa | apaga letreiros inventados pelo gerador de imagens | Apache 2.0 | [conversão usada](https://huggingface.co/Carve/LaMa-ONNX) · [original](https://github.com/advimman/lama) |
| wav2vec2 de fonemas (lv-60 espeak) | conferência do sotaque | Apache 2.0 | [modelo](https://huggingface.co/facebook/wav2vec2-lv-60-espeak-cv-ft) |
| Whisper large-v3-turbo | conferência das palavras | MIT | [conversão usada](https://huggingface.co/deepdml/faster-whisper-large-v3-turbo-ct2) · [original](https://huggingface.co/openai/whisper-large-v3-turbo) |
| LTX-Video 2B 0.9.8 | clipes opcionais; não usado no corte atual | LTXV Open Weights 0.X ² | [modelo](https://huggingface.co/Lightricks/LTX-Video) · [licença](https://huggingface.co/Lightricks/LTX-Video/blob/main/LTX-Video-Open-Weights-License-0.X.txt) |
| T5-XXL v1.1 (GGUF Q8) | texto dos clipes opcionais | Apache 2.0 | [conversão usada](https://huggingface.co/city96/t5-v1_1-xxl-encoder-gguf) · [original](https://huggingface.co/google/t5-v1_1-xxl) |
| Barlow | legendas, letreiro e crachá | SIL OFL 1.1 | [projeto](https://github.com/jpt/barlow) · [pacote](https://www.npmjs.com/package/@fontsource/barlow) |
| VT323 | cupom, título e tela | SIL OFL 1.1 | [pacote](https://www.npmjs.com/package/@fontsource/vt323) |
| FluidR3 GM | instrumentos da trilha | MIT | pacote `fluid-soundfont-gm` do Debian e do Ubuntu |
| Efeitos da Epidemic Sound | portas, chuva, impressora, horda etc. | comercial, **não redistribuível** ³ | [epidemicsound.com](https://www.epidemicsound.com/) |
| Remotion 4.0.538 | montagem e render | Remotion License ⁴ | [licença](https://github.com/remotion-dev/remotion/blob/main/LICENSE.md) |

¹ O repositório do LivePortrait e o pacote do Ditto trazem também detectores de rosto da InsightFace, liberados só para
pesquisa não comercial. Este filme **não usa** nenhum deles: `modelos.sh` não os baixa, e a posição do rosto em cada
imagem entra como número em `direcao.py` e `caixas.json`.

² Não é uma licença livre comum. Tem restrições de uso, exige avisar que o conteúdo foi gerado por máquina e
pede licença paga para empresas com receita anual a partir de US$ 10 milhões.

³ Pela regra da ferramenta que os forneceu (Higgsfield), cada download vale para um som em um vídeo: outro filme, ou
uma nova versão deste, pede novos downloads. Os termos completos não vieram junto com os arquivos; quem for publicar deve
confirmar no Higgsfield ou na Epidemic Sound se o canal de exibição está coberto.

⁴ Gratuita para pessoas, organizações sem fins lucrativos e empresas com até 3 funcionários. As demais
precisam de uma licença de empresa: [remotion.pro/license](https://www.remotion.pro/license).

As bibliotecas Python e suas versões estão em `producao/requisitos/`; cada uma segue a própria licença.
O roteiro, as imagens e o código próprios do filme ainda não têm uma licença declarada.

## Trocar os efeitos sonoros

Os arquivos da Epidemic Sound não podem ser redistribuídos soltos. Por isso não estão no repositório, nem
`public/som/`, que contém trechos deles. Quem for refazer o som precisa de efeitos próprios, licenciados ou
livres (o [Freesound](https://freesound.org/) tem opções CC0), salvos em `oficina/work/sfx/` com estes nomes:

| Arquivo (`.mp3`) | O que é |
|---|---|
| `chuva`, `trovao`, `drone` | ambiente da noite |
| `lampada`, `lanterna`, `disquete`, `teclado`, `impressora`, `papel`, `recibo` | objetos e máquinas da farmácia |
| `porta_pancada`, `porta_batidas`, `arrombamento`, `campainha` | porta de aço e campainha |
| `horda_gemido`, `horda_rugido`, `zumbi_grunhido`, `pes_arrastando`, `pescoco`, `suspiro` | mortos-vivos |
| `microfonia`, `impacto`, `susto` | alto-falante e pontuação dos cortes |

`sons.py` recorta cada efeito por segundos, com início e fim dentro do arquivo: ao trocar um arquivo, ajuste ali os pontos
de corte. Depois rode `sons.py` e a montagem de novo.

## O que fica fora do Git

`node_modules/`, `out/`, `oficina/`, `public/planos/` e `public/som/`, além de pesos de modelos, áudio e vídeo em
qualquer pasta. Tudo isso é instalado, gerado ou licenciado, e pode ser refeito com os passos acima.
