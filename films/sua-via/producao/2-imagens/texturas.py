"""Texturas gráficas do filme: o papel da impressora matricial e a tela do sistema.

uso: python texturas.py cupom titulo tela     grava em out/tex/<nome>.npy e uma folha de conferência em out/tex/ver_<nome>.png
O papel sai em tons de cinza (quadros, altura, largura), branco = papel intocado: quem dá a cor e a sombra é a chapa (ver plano.py).
"""
import sys
import zlib

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

FPS = 25
COLUNAS = 32  # letras por linha do papel

CUPOM = """\
     DROGARIA SAÚDE ETERNA
 ABERTA 24 HORAS. LITERALMENTE.
--------------------------------
CUPOM NÃO FISCAL       VIA 1/847
--------------------------------
O MUNDO FECHOU. NÓS, NÃO.
CLIENTE: MOÇA
QUEIXA.: "SANGRANDO" (SIC)
CURATIVO MERAMENTE ILUSTRATIVO
TAXA DE SOBREVIVÊNCIA    R$ 2,50
1º VENCIMENTO: SE AMANHECER
CUPOM: TRAGA UM AMIGO INTEIRO
CUPOM: INDIQUE UM VIVO
CUPOM: 2ª VIA DO ÓBITO GRÁTIS
VÁLIDO ENQUANTO DURAR O CLIENTE
VOCÊ GANHOU 3 PONTOS!
(NENHUM NO BRAÇO)
( ) BOM  ( ) ÓTIMO  ( ) GEMIDO
--------------------------------
CUPOM: LEVE 3, SOBREVIVA 1
TROCAS EM ATÉ 7 DIAS
(SE HOUVER 7 DIAS)
--------------------------------
12X DE R$ 0,64 SEM JUROS
FALTAM 99.997 PARA 1 BONÉ
--------------------------------""".split("\n")
DESTAQUE = ("CUPOM: ", "CURATIVO")  # linhas em batida dupla: mais altas e mais pretas

BLOCO = {
    "S": [" ###### ", "##    ##", "##      ", " ###### ", "      ##", "##    ##", " ###### "],
    "U": ["##    ##", "##    ##", "##    ##", "##    ##", "##    ##", "##    ##", " ###### "],
    "A": ["   ##   ", "  ####  ", " ##  ## ", "##    ##", "########", "##    ##", "##    ##"],
    "V": ["##    ##", "##    ##", "##    ##", "##    ##", " ##  ## ", "  ####  ", "   ##   "],
    "I": [" ###### ", "   ##   ", "   ##   ", "   ##   ", "   ##   ", "   ##   ", " ###### "],
}


def fonte(tam):
    return ImageFont.truetype("fontes/ttf/vt323-400.ttf", tam)


class Papel:
    """rolo de formulário contínuo, impresso linha a linha; `pe` guarda até onde o papel já subiu depois de cada linha"""

    def __init__(self, w, h, furos):
        self.w, self.h = w, h
        self.furos = round(w * 0.055) if furos else 0
        self.margem = self.furos + round(w * 0.018)
        self.passo = (w - 2 * self.margem) / COLUNAS
        self.tinta, self.pe = np.ones((0, w), np.float32), [0]

    def linha(self, txt, alto=1.0, largo=1.0, pauta=2.3, forte=False):
        """alto e largo esticam a letra; pauta é a altura da linha, em larguras de letra"""
        self.pe.append(self.pe[-1] + round(self.passo * pauta))
        f = fonte(round(self.passo * largo / 0.4))
        im = Image.new("L", (self.w, round(f.size * 1.1)), 255)
        d, r = ImageDraw.Draw(im), np.random.RandomState(zlib.crc32(txt.encode()))
        for i, c in enumerate(txt):
            x, tom = self.margem + i * self.passo * largo, int(r.uniform(10, 52))
            for k in range(3 if forte else 1):  # a batida dupla anda um fio de cabelo para o lado
                d.text((x + 1.3 * k, f.size * 1.05), c, font=f, fill=tom, anchor="ld")
        a = cv2.resize(np.asarray(im), (self.w, round(im.height * alto / largo)), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
        self.somar(a, self.pe[-1] - a.shape[0])

    def somar(self, a, y):
        """tinta por cima do que já estiver no rolo; acento e cedilha podem invadir a linha vizinha"""
        falta = max(self.pe[-1], y + a.shape[0]) - len(self.tinta)
        self.tinta = np.concatenate([self.tinta, np.ones((max(0, falta), self.w), np.float32)])
        a = a[max(0, -y) :]
        self.tinta[max(0, y) : max(0, y) + len(a)] *= a

    def rolar(self, dur, linhas_s, ini, saida):
        """filma o papel subindo aos trancos: a linha nova nasce embaixo, na boca da impressora"""
        t = np.arange(len(self.tinta))
        a = cv2.GaussianBlur(1 - (1 - self.tinta) * (0.9 + 0.1 * np.sin(t * 2 * np.pi * 9 / (self.passo * 2.3)))[:, None], (0, 0), self.w / 1500)  # nove agulhas e fita macia
        a = np.concatenate([np.ones((self.h, self.w), np.float32), a, np.ones((self.h, self.w), np.float32)])
        if self.furos:
            for y in range(self.furos, len(a), round(self.w * 0.106)):
                for x in (self.furos * 0.5, self.w - self.furos * 0.5):
                    cv2.circle(a, (int(x * 8), y * 8), int(self.furos * 0.27 * 8), 0.12, -1, cv2.LINE_AA, 3)
            for x in (self.furos, self.w - self.furos):
                a[:, x][np.arange(len(a)) % 9 < 4] *= 0.72
        a = (a * 255 + 0.5).clip(0, 255).astype(np.uint8)
        n = round(dur * FPS)
        q = np.lib.format.open_memmap(saida, mode="w+", dtype=np.uint8, shape=(n, self.h, self.w))
        for i in range(n):
            x = min(max(0.0, (i / FPS - ini) * linhas_s), len(self.pe) - 1.001)
            k = int(x + 1e-6)
            p = round(self.pe[k] + (self.pe[k + 1] - self.pe[k]) * min(1.0, max(0.0, x - k) * 2.2))  # anda rápido e para
            q[i] = a[p : p + self.h]
        q.flush()
        print(saida, q.shape, flush=True)


def cupom(dur, linhas_s=4.0, w=1080, h=1560, ini=-4.5, furos=True, saida="out/tex/cupom.npy"):
    """o cupom que não acaba: em t = 0 já saíram -ini * linhas_s linhas"""
    p = Papel(w, h, furos)
    for l in CUPOM * (1 + int(max(0, dur - ini) * linhas_s) // len(CUPOM)):
        p.linha(l, *((1.3, 1.0, 3.0, True) if l.startswith(DESTAQUE) else ()))
    p.rolar(dur, linhas_s, ini, saida)


def titulo(dur, linhas_s=14.0, w=1080, h=1560, ini=1.08, furos=True, saida="out/tex/titulo.npy"):
    """a via do cliente: até `ini` só o papel em branco com o picote; depois o letreiro de sustenidos sai de uma vez e fica"""
    p = Papel(w, h, furos)
    for palavra in ("SUA", "VIA"):
        for l in range(7):
            p.linha("  ".join(BLOCO[c][l] for c in palavra).center(28), alto=1.2, largo=COLUNAS / 28, pauta=1.62, forte=True)
        p.linha("", pauta=1.1)
    p.linha("SEM SAÍDA. VOLTE SEMPRE.".center(26), alto=1.7, largo=COLUNAS / 26, pauta=4.2, forte=True)
    p.rolar(dur, linhas_s, ini, saida)


TELA = ["SAÚDE ETERNA        CAIXA 01", "NOME...: MOÇA", "CPF....: O MUNDO ACABOU", "E-MAIL.: ", "ESTADO CIVIL: VIVO (AINDA)", "MORDIDO: ( ) NÃO (X) TALVEZ"]


def tela(dur, digita, w=720, h=1280, saida="out/tex/tela.npy"):
    """close do monitor de fósforo verde; digita = [[segundo, letra], ...] no campo de e-mail"""
    f = fonte(55)
    n = round(dur * FPS)
    q = np.lib.format.open_memmap(saida, mode="w+", dtype=np.uint8, shape=(n, h, w, 3))
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u, v = (xx - w / 2) / (w / 2), (yy - h / 2) / (h / 2)
    k = 1 + 0.055 * (u * u + v * v)
    mx, my = (u * k * w / 2 + w / 2).astype(np.float32), (v * k * h / 2 + h / 2).astype(np.float32)
    vin = np.clip(1.12 - 0.5 * (u * u + v * v), 0, 1)
    for i in range(n):
        t = i / FPS
        a = np.zeros((h, w), np.float32)
        for l, s in enumerate(TELA):
            ativo = l == 3
            s = s + "".join(c for b, c in digita if t >= b) if ativo else s
            im = Image.new("L", (w, 62), 0)
            ImageDraw.Draw(im).text((48, 58), s, font=f, fill=255 if ativo else 200, anchor="ld", stroke_width=1, stroke_fill=150 if ativo else 95)
            if ativo and int(t * 3.2) % 2 == 0:  # cursor em bloco
                x = 48 + f.getlength(s)
                ImageDraw.Draw(im).rectangle([x + 2, 14, x + 24, 50], fill=255)
            y = 236 + l * 108
            a[y : y + 87] = cv2.resize(np.asarray(im), (w, 87), interpolation=cv2.INTER_LINEAR).astype(np.float32) / 255
        a = np.maximum(cv2.remap(a, mx, my, cv2.INTER_LINEAR), 0.035)
        a = a * (0.72 + 0.28 * np.sin(my * 2 * np.pi / 4)) + 0.55 * cv2.GaussianBlur(a, (0, 0), 7) + 0.35 * cv2.GaussianBlur(a, (0, 0), 30)
        a *= vin * (1 + 0.05 * np.sin(2 * np.pi * (my / h * 1.3 - t * 1.7))) * (1 - 0.05 * (i % 2))
        q[i] = (np.dstack([a * 0.28, a * 0.98, a * 0.42]).clip(0, 1) ** 0.85 * 255).astype(np.uint8)
    q.flush()
    print(saida, q.shape, flush=True)


if __name__ == "__main__":
    for nome, dur, args in (("cupom", 1.6, ()), ("titulo", 3.64, ()), ("tela", 1.68, ([[0.24, "m"], [0.92, "o"]],))):
        if nome in sys.argv:
            globals()[nome](dur, *args)
            q = np.load(f"out/tex/{nome}.npy", mmap_mode="r")
            cv2.imwrite(f"out/tex/ver_{nome}.png", np.concatenate([q[int(k * (len(q) - 1))] for k in (0, 0.35, 0.65, 1)], 1)[..., ::1 if q.ndim == 3 else -1])
