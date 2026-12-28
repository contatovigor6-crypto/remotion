"""Câmera virtual de "Sua Via".

Transforma uma imagem (ou um clipe) e os rostos animados em um plano de cinema: câmera com paralaxe,
corpo que respira, luz que se move, névoa, poeira, chuva e trancos.

uso: python plano.py planos.json [nome ...]      PREVIA=6 grava só uma folha com 6 quadros
sai: out/plano/<nome>.mp4 (1080x1920, 25 fps, quase sem perda)
"""
import json
import os
import subprocess
import sys
import time

import cv2
import numpy as np
import onnxruntime as ort

W, H, FPS = 1080, 1920, 25
TW, TH = 1620, 2880  # textura de trabalho: 50% maior que a tela, sobra para a câmera e o zoom
NT = int(os.environ.get("NT", "4"))
AUX = "../models/aux/"
cv2.setNumThreads(NT)


def sessao(nome):
    o = ort.SessionOptions()
    o.intra_op_num_threads = NT
    o.enable_cpu_mem_arena = False
    return ort.InferenceSession(AUX + nome + ".onnx", o, providers=["CPUExecutionProvider"])


def curva(chaves, t, padrao=0.0):
    """[[segundo, valor], ...] no instante t, com aceleração e freada suaves"""
    if chaves is None:
        return padrao
    if not isinstance(chaves, list):
        return float(chaves)
    if t <= chaves[0][0]:
        return chaves[0][1]
    for (a, x), (b, y) in zip(chaves[:-1], chaves[1:]):
        if t < b:
            u = (t - a) / max(b - a, 1e-6)
            return x + (y - x) * u * u * (3 - 2 * u)
    return chaves[-1][1]


def onda(t, seed, fs, amps):
    r = np.random.RandomState(seed)
    return sum(a * np.sin(2 * np.pi * (f * r.uniform(0.85, 1.15) * t + r.rand())) for f, a in zip(fs, amps))


def preparar(caminho):
    """imagem -> textura ampliada, profundidade (perto = 1), recorte da pessoa e relevo; guarda em out/prep"""
    os.makedirs("out/prep", exist_ok=True)
    cache = "out/prep/" + os.path.splitext(os.path.basename(caminho))[0] + ".npz"
    if os.path.exists(cache) and os.path.getmtime(cache) >= os.path.getmtime(caminho):
        return dict(np.load(cache))
    rgb = cv2.imread(caminho)[:, :, ::-1].copy()
    x = (rgb.astype(np.float32) / 255).transpose(2, 0, 1)[None]
    y = sessao("realesr_x4v3").run(None, {"input": x})[0][0].transpose(1, 2, 0).clip(0, 1)
    tex = cv2.resize((y * 255).round().astype(np.uint8), (TW, TH), interpolation=cv2.INTER_AREA)
    media, desvio = np.array([0.485, 0.456, 0.406], np.float32), np.array([0.229, 0.224, 0.225], np.float32)
    p = (cv2.resize(rgb, (518, 924), interpolation=cv2.INTER_AREA).astype(np.float32) / 255 - media) / desvio
    d = sessao("depth_v2s").run(None, {"pixel_values": p.transpose(2, 0, 1)[None]})[0][0]
    lo, hi = np.percentile(d, [1, 99])
    d = cv2.resize(((d - lo) / (hi - lo)).clip(0, 1).astype(np.float32), (W // 2, H // 2), interpolation=cv2.INTER_CUBIC).clip(0, 1)
    g = cv2.GaussianBlur(d, (0, 0), 3)
    n = np.dstack([-cv2.Sobel(g, cv2.CV_32F, 1, 0, ksize=5), -cv2.Sobel(g, cv2.CV_32F, 0, 1, ksize=5), np.full_like(g, 0.55)])
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    d = cv2.GaussianBlur(cv2.dilate(d, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13))), (0, 0), 4)
    p = (cv2.resize(rgb, (1024, 1024), interpolation=cv2.INTER_AREA).astype(np.float32) / 255 - media) / desvio
    a = sessao("birefnet_lite").run(None, {"input_image": p.transpose(2, 0, 1)[None]})[0][0, 0]
    a = a if a.min() >= 0 and a.max() <= 1 else 1 / (1 + np.exp(-a))
    a = cv2.resize(a, (W // 2, H // 2), interpolation=cv2.INTER_AREA)
    r = dict(tex=tex, prof=d.astype(np.float32), pessoa=a.astype(np.float32), relevo=n.astype(np.float32), rgb=rgb)
    np.savez(cache, **r)
    return r


class Rosto:
    """cola o rosto animado na textura, devolvendo a ele o detalhe fino da imagem ampliada"""

    def __init__(self, j, tex, rgb, pessoa):
        d = "out/rosto/" + j["rosto"]
        self.q = np.load(d + "/frames.npy", mmap_mode="r")
        m = np.load(d + "/meta.npz")
        self.rec, self.ini, self.fps = m["recorte"], j.get("ini", 0.0), j.get("fps", FPS)
        w, h = m["tam"] if "tam" in m else (rgb.shape[1], rgb.shape[0])
        esc = np.diag([TW / w, TH / h])
        self.A = esc @ m["M"]
        cantos = (np.array([[0, 0, 1], [512, 0, 1], [0, 512, 1], [512, 512, 1.0]]) @ self.A.T)
        x0, y0 = np.floor(cantos.min(0)).astype(int)
        x1, y1 = np.ceil(cantos.max(0)).astype(int)
        self.x0, self.y0, self.x1, self.y1 = max(x0, 0), max(y0, 0), min(x1, TW), min(y1, TH)
        self.t = (self.x1 - self.x0, self.y1 - self.y0)
        self.M = self.A.copy()
        self.M[:, 2] -= [self.x0, self.y0]
        base = tex[self.y0 : self.y1, self.x0 : self.x1].astype(np.float32)
        self.detalhe = base - cv2.warpAffine(self.rec, self.M, self.t, flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
        b = np.linspace(0, 1, 512, dtype=np.float32)
        r = lambda x, c: np.clip(x / c, 0, 1) ** 2 * (3 - 2 * np.clip(x / c, 0, 1))
        borda = r(b, 0.1) * r(1 - b, 0.1)
        pe = r(b, 0.08) * r(1 - b, 0.16)
        self.masc = cv2.warpAffine(np.outer(pe, borda), self.M, self.t, flags=cv2.INTER_LINEAR)[..., None]
        self.fluxo = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_FAST)
        self.cinza = cv2.cvtColor(self.rec, cv2.COLOR_RGB2GRAY)
        self.grade = np.stack(np.meshgrid(np.arange(512, dtype=np.float32), np.arange(512, dtype=np.float32)), -1)
        self.reg = np.stack(np.meshgrid(np.arange(self.t[0], dtype=np.float32), np.arange(self.t[1], dtype=np.float32)), -1)
        # contorno da pessoa no recorte do rosto: fora dele o fundo é alisado, para o grão da imagem de origem não formar um halo
        self.limpa = j.get("limpa", "tam" not in m or tuple(m["tam"]) == (rgb.shape[1], rgb.shape[0]))
        p = cv2.resize(pessoa, (TW, TH), interpolation=cv2.INTER_LINEAR)[self.y0 : self.y1, self.x0 : self.x1]
        p = cv2.warpAffine(p, self.M, (512, 512), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE)
        self.contorno = cv2.GaussianBlur(cv2.dilate(p, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))), (0, 0), 1.3).clip(0, 1)

    def colar(self, tex, t):
        x = (t + self.ini) * self.fps
        i = int(np.clip(x, 0, len(self.q) - 1))
        f = np.asarray(self.q[i])
        fl = self.fluxo.calc(cv2.cvtColor(f, cv2.COLOR_RGB2GRAY), self.cinza, None)
        fl = cv2.GaussianBlur(fl, (0, 0), 1.5)
        volta = cv2.remap(self.rec, self.grade + fl, None, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        erro = np.abs(volta.astype(np.float32) - f.astype(np.float32)).max(2)
        conf = cv2.GaussianBlur(np.exp(-((erro / 26) ** 2)), (0, 0), 3)
        up = lambda a: cv2.warpAffine(a, self.M, self.t, flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        novo = cv2.warpAffine(f, self.M, self.t, flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
        g = up(fl) @ self.M[:, :2].T.astype(np.float32)
        det = cv2.remap(self.detalhe, self.reg + g, None, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        novo += det * up(conf)[..., None]
        if self.limpa:
            c = up(cv2.remap(self.contorno, self.grade + fl, None, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE))[..., None]
            self.agora = c[..., 0]  # contorno da pessoa neste quadro, para a luz acompanhar a cabeça
            k = (0, 0)
            liso = cv2.GaussianBlur(novo * (1 - c), k, 5) / (cv2.GaussianBlur(1 - c, k, 5)[..., None] + 1e-3)
            novo = novo * c + liso * (1 - c)
        reg = tex[self.y0 : self.y1, self.x0 : self.x1]
        reg[:] = (reg * (1 - self.masc) + novo * self.masc).clip(0, 255).astype(np.uint8)


class Colagem:
    """estampa uma textura sobre quatro cantos dados em pixels da imagem: RGBA (crachá, tela) ou cinza no modo "tinta" (papel impresso)"""

    def __init__(self, j, forma):
        q = np.load(j["arq"], mmap_mode="r") if j["arq"].endswith(".npy") else cv2.cvtColor(cv2.imread(j["arq"], cv2.IMREAD_UNCHANGED), cv2.COLOR_BGRA2RGBA)[None]
        self.q, self.fps, self.ini, self.modo, self.blur = q, j.get("fps", FPS), j.get("ini", 0.0), j.get("modo", "mult"), j.get("blur", 0.7)
        h, w = q.shape[1:3]
        alvo = np.array(j["quad"], np.float32) * np.array([TW / forma[1], TH / forma[0]], np.float32)
        self.x0, self.y0 = np.maximum(np.floor(alvo.min(0)).astype(int) - 2, 0)
        self.x1, self.y1 = np.minimum(np.ceil(alvo.max(0)).astype(int) + 2, [TW, TH])
        self.H = cv2.getPerspectiveTransform(np.array([[0, 0], [w, 0], [w, h], [0, h]], np.float32), alvo - np.array([self.x0, self.y0], np.float32))
        self.forca = j.get("forca", 1.0)

    def colar(self, tex, t):
        i = int(np.clip((t + self.ini) * self.fps, 0, len(self.q) - 1))
        if self.modo == "tinta":  # só escurece: a cor e a sombra são do papel fotografado
            c = cv2.warpPerspective(np.asarray(self.q[i]), self.H, (self.x1 - self.x0, self.y1 - self.y0), flags=cv2.INTER_AREA, borderValue=255).astype(np.float32) / 255
            r = tex[self.y0 : self.y1, self.x0 : self.x1]
            r[:] = (r * (1 - curva(self.forca, t, 1.0) * (1 - c[..., None]) * np.array([0.93, 0.9, 0.86], np.float32))).clip(0, 255).astype(np.uint8)
            return
        c = cv2.warpPerspective(np.asarray(self.q[i]), self.H, (self.x1 - self.x0, self.y1 - self.y0), flags=cv2.INTER_AREA).astype(np.float32) / 255
        c = cv2.GaussianBlur(c, (0, 0), self.blur) if self.blur else c
        a = c[..., 3:] * curva(self.forca, t, 1.0)
        r = tex[self.y0 : self.y1, self.x0 : self.x1]
        f = r.astype(np.float32) / 255
        n = {"mult": f * (1 - a * (1 - c[..., :3])), "luz": f + a * c[..., :3] * (1 - f), "normal": f * (1 - a) + c[..., :3] * a}[self.modo]
        r[:] = (n * 255).clip(0, 255).astype(np.uint8)


def ruido(seed, h=H // 2, w=W // 2, escala=90):
    """textura suave que se repete, para névoa e nuvens"""
    r = np.random.RandomState(seed)
    y = np.zeros((h, w * 2), np.float32)
    for k, a in ((1, 1.0), (2, 0.5), (4, 0.25)):
        n = r.rand(max(2, h * k // escala), max(2, w * 2 * k // escala)).astype(np.float32)
        n[:, -1] = n[:, 0]
        y += a * cv2.resize(n, (w * 2, h), interpolation=cv2.INTER_CUBIC)
    return (y - y.min()) / (y.max() - y.min())


def chuva(seed, n, comp, larg, h=H // 2, w=W // 2):
    """faixa de riscos de chuva que rola para baixo"""
    r = np.random.RandomState(seed)
    y = np.zeros((h * 2, w), np.float32)
    for _ in range(n):
        x, p, c = r.uniform(0, w), r.uniform(0, h * 2), comp * r.uniform(0.6, 1.3)
        cv2.line(y, (int(x), int(p)), (int(x - c * 0.07), int(p + c)), float(r.uniform(0.25, 1)), larg, cv2.LINE_AA)
    return cv2.GaussianBlur(y, (0, 0), 0.6)


def filmar(j, previa):
    t0 = time.time()
    n = round(j["dur"] * FPS)
    clipe = None
    if j.get("video"):  # clipe já em movimento: lista de quadros RGB
        clipe = np.load(j["video"], mmap_mode="r")
        os.makedirs("out/tmp", exist_ok=True)
        q0 = "out/tmp/" + j["name"] + "_q0.png"
        cv2.imwrite(q0, cv2.resize(np.asarray(clipe[0]), (576, 1024), interpolation=cv2.INTER_AREA)[:, :, ::-1])
        P = preparar(q0)
    else:
        P = preparar(j["image"])
    base, prof, pessoa, relevo = P["tex"], P["prof"], P["pessoa"], P["relevo"]
    rostos = [Colagem(c, P["rgb"].shape) for c in j.get("colagens", [])]
    limpa = base.copy()
    for r in j.get("rostos", []):
        rostos.append(Rosto(r, base, P["rgb"], pessoa))
    cam, luz, sd = j.get("cam", {}), j.get("luz", {}), j.get("seed", 1)
    hw, hh = W // 2, H // 2
    gx, gy = np.meshgrid(np.arange(hw, dtype=np.float32) * 2 + 0.5, np.arange(hh, dtype=np.float32) * 2 + 0.5)
    corpo = cv2.GaussianBlur(pessoa, (0, 0), 14)
    # luz de lanterna: na borda da silhueta a profundidade dá um degrau, que não é superfície. Ali a normal volta a encarar a câmera,
    # o fundo recebe a luz da distância do fundo e a pessoa faz sombra nele; sem isso ela ganha um contorno claro em volta.
    elipse = lambda k: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k))
    perto = cv2.GaussianBlur(cv2.dilate(pessoa, elipse(61)), (0, 0), 7).clip(0, 1)
    longe = cv2.GaussianBlur(cv2.erode(prof, elipse(61)), (0, 0), 12)
    inclina = np.hypot(relevo[..., 0], relevo[..., 1]) / np.maximum(relevo[..., 2], 0.05)
    liso = 1 / (1 + (inclina / 1.3) ** 4)

    def para_luz(gente):
        """normais, profundidade e sombra na parede, dada a máscara da pessoa no quadro"""
        dentro = cv2.GaussianBlur(cv2.erode(gente, elipse(9)), (0, 0), 1.8)
        vale = dentro * liso + (1 - dentro) * (1 - perto)
        frente = relevo * np.dstack([vale, vale, np.ones_like(vale)])
        frente /= np.linalg.norm(frente, axis=2, keepdims=True)
        s = cv2.warpAffine(gente, np.float32([[1.07, 0, -0.07 * hw / 2 - 26], [0, 1.07, -0.07 * hh / 2 - 22]]), (hw, hh), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        return [m.astype(np.float32) for m in (frente, prof * dentro + longe * (1 - dentro), cv2.GaussianBlur(s, (0, 0), 11) * (1 - dentro))]

    parada = para_luz(pessoa)
    alt = np.linspace(1.15, 0.25, hh, dtype=np.float32)[:, None]  # o alto do corpo oscila mais que a base
    nevoa = ruido(sd + 5)
    riscos = [chuva(sd + 7, 260, 46, 1), chuva(sd + 8, 120, 90, 1), chuva(sd + 9, 40, 170, 2)] if j.get("chuva") else []
    rp = np.random.RandomState(sd + 3)
    po = dict(x=rp.uniform(0, hw, 90), y=rp.uniform(0, hh, 90), vx=rp.normal(0, 5, 90), vy=rp.normal(-2, 4, 90), b=rp.uniform(0.2, 1, 90) ** 2, r=rp.choice([1, 1, 1, 2, 3], 90))
    vin = 1 - j.get("vinheta", 0.34) * (((gx - W / 2) / (W * 0.72)) ** 2 + ((gy - H / 2) / (H * 0.66)) ** 2)
    vin = np.clip(vin, 0.2, 1).astype(np.float32)
    quais = range(n) if not previa else np.linspace(0, n - 1, previa).astype(int)
    folha, saida = [], None
    if not previa:
        os.makedirs("out/plano", exist_ok=True)
        saida = subprocess.Popen(
            ["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-vf", "scale=out_color_matrix=bt709:out_range=tv",
             "-c:v", "libx264", "-preset", "veryfast", "-crf", "11", "-g", "12", "-pix_fmt", "yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-movflags", "+faststart", f"out/plano/{j['name']}.mp4"],
            stdin=subprocess.PIPE)
    fclip = j.get("clipe_fps", FPS)
    for i in quais:
        t = i / FPS
        # ---- atores e textura
        if clipe is not None:
            x = min((t + j.get("clipe_ini", 0)) * fclip, len(clipe) - 1.001)
            a, u = int(x), x - int(x)
            q = np.asarray(clipe[a]).astype(np.float32) * (1 - u) + np.asarray(clipe[min(a + 1, len(clipe) - 1)]).astype(np.float32) * u
            tex = cv2.resize(q, (TW, TH), interpolation=cv2.INTER_CUBIC).clip(0, 255).astype(np.uint8)
        else:
            tex = limpa.copy() if rostos else limpa
        for r in rostos:
            r.colar(tex, t)
        # ---- câmera
        mao = cam.get("mao", 1.0)
        ox = curva(cam.get("x"), t) + mao * onda(t, sd, (0.23, 0.7, 1.7, 3.1), (4.2, 2.4, 0.9, 0.35))
        oy = curva(cam.get("y"), t) + mao * onda(t, sd + 1, (0.19, 0.6, 1.5, 3.7), (3.6, 2.2, 0.9, 0.35))
        rot = curva(cam.get("giro"), t) + mao * onda(t, sd + 2, (0.17, 0.5), (0.16, 0.09))
        for q, forca in j.get("trancos", []):
            if t >= q:
                e = forca * np.exp(-(t - q) * 7.5)
                ox += e * 13 * np.sin((t - q) * 61 + 1)
                oy += e * 21 * np.sin((t - q) * 73)
                rot += e * 0.55 * np.sin((t - q) * 47)
        z = curva(cam.get("zoom"), t, 1.05)
        c, s = np.cos(np.radians(rot)) / z, np.sin(np.radians(rot)) / z
        X = (gx - W / 2) * c - (gy - H / 2) * s + W / 2 + ox
        Y = (gx - W / 2) * s + (gy - H / 2) * c + H / 2 + oy
        X, Y = X.astype(np.float32), Y.astype(np.float32)
        px, py, pz, f0 = curva(cam.get("px"), t), curva(cam.get("py"), t), curva(cam.get("pz"), t), cam.get("foco", 0.6)
        bx = curva(j.get("corpo_x"), t) + j.get("vida", 1.0) * onda(t, sd + 11, (0.21, 0.47), (2.6, 1.1))
        by = curva(j.get("corpo_y"), t) + j.get("vida", 1.0) * 2.4 * np.sin(2 * np.pi * 0.27 * t + sd)
        for g in j.get("gestos", []):  # empurrão local: dedo, ombro, papel, cabeça ao fundo
            k = W / P["rgb"].shape[1]
            cx, cy = g["c"][0] * k, g["c"][1] * k
            w = np.exp(-((((X - cx) / (g["r"][0] * k)) ** 2 + ((Y - cy) / (g["r"][1] * k)) ** 2) ** g.get("duro", 1.5)))
            a, e = np.radians(curva(g.get("giro"), t)), 1 / curva(g.get("esc"), t, 1.0)
            ax, ay = cx + g.get("eixo", [0, 0])[0] * k, cy + g.get("eixo", [0, 0])[1] * k
            dx, dy = X - ax, Y - ay
            X, Y = (X + w * ((np.cos(a) * dx + np.sin(a) * dy) * e - dx - curva(g.get("x"), t) * k)).astype(np.float32), (Y + w * ((-np.sin(a) * dx + np.cos(a) * dy) * e - dy - curva(g.get("y"), t) * k)).astype(np.float32)
        U, V = X, Y
        for _ in range(2):
            d = cv2.remap(prof, U / 2, V / 2, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE) - f0
            m = cv2.remap(corpo, U / 2, V / 2, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE) * alt
            U = (X + px * d - (X - W / 2) * pz * d - bx * m).astype(np.float32)
            V = (Y + py * d - (Y - H / 2) * pz * d - by * m).astype(np.float32)
        mapa = cv2.resize(np.dstack([U, V]), (W, H), interpolation=cv2.INTER_LINEAR) * np.array([TW / W, TH / H], np.float32)
        q = cv2.remap(tex, mapa.astype(np.float32), None, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
        # ---- foco: desfoca o que está longe do plano de foco
        dq = cv2.remap(prof, U / 2, V / 2, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        ab = curva(j.get("abertura"), t)
        if ab > 0:
            w = np.clip(np.abs(dq - curva(j.get("foca"), t, 0.8)) * 2.2 - 0.25, 0, 1)
            fundo = cv2.resize(cv2.GaussianBlur(cv2.resize(q, (hw, hh), interpolation=cv2.INTER_AREA), (0, 0), max(ab, 0.3)), (W, H), interpolation=cv2.INTER_LINEAR)
            w = cv2.resize(w.astype(np.float32), (W, H))[..., None]
            q = (q * (1 - w) + fundo * w).astype(np.uint8)
        # ---- luz (em meia resolução), aplicada em escala linear
        amb = curva(luz.get("amb"), t, 1.0)
        if luz.get("pisca"):  # lâmpada fluorescente com mau contato
            amb *= 1 + luz["pisca"] * min(0, onda(t, sd + 21, (7.3, 11.9, 1.7), (0.5, 0.35, 0.5)))
        G = np.full((hh, hw, 3), amb, np.float32) * np.array(luz.get("cor", [1, 1, 1]), np.float32)
        rl = cv2.remap(relevo, U / 2, V / 2, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        if luz.get("fachos"):
            vivos, mascaras = [r for r in rostos if getattr(r, "limpa", False)], parada
            if vivos:
                gente = cv2.resize(pessoa, (TW, TH), interpolation=cv2.INTER_LINEAR)
                for r in vivos:
                    m, g = r.masc[..., 0], gente[r.y0 : r.y1, r.x0 : r.x1]
                    g[:] = g * (1 - m) + r.agora * m
                mascaras = para_luz(cv2.resize(gente, (hw, hh), interpolation=cv2.INTER_AREA))
            rf, dl, sb = (cv2.remap(m, U / 2, V / 2, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE) for m in mascaras)
        for f in luz.get("fachos", []):  # facho de lanterna ou farol: caminho [[t, x, y], ...]
            fx = curva([[k[0], k[1]] for k in f["caminho"]], t) + f.get("treme", 1) * onda(t, sd + 31, (0.9, 2.3, 4.1), (7, 4, 1.5))
            fy = curva([[k[0], k[2]] for k in f["caminho"]], t) + f.get("treme", 1) * onda(t, sd + 32, (0.8, 2.1, 4.4), (7, 4, 1.5))
            r = np.sqrt((gx - fx) ** 2 + (gy - fy) ** 2) / curva(f.get("raio"), t, 330)
            perfil = np.exp(-(r**2) * 1.5) + 0.34 * np.exp(-((r / 1.9) ** 2)) + f.get("anel", 0.1) * np.exp(-((r - 1.02) ** 2) / 0.006)
            lado = np.dstack([(fx - gx) / 900, (fy - gy) / 900, np.full_like(gx, 0.9)])
            lado /= np.linalg.norm(lado, axis=2, keepdims=True)
            som = 0.45 + 0.75 * np.clip((rf * lado).sum(2), 0, 1)
            G += (perfil * som * (0.55 + 0.75 * dl) * (1 - f.get("sombra", 0.8) * sb) * curva(f.get("forca"), t, 1.0))[..., None] * np.array(f.get("cor", [1.0, 0.95, 0.84]), np.float32)
        for k in luz.get("laterais", []):  # luz rasante com direção: poste, relâmpago, letreiro
            v = np.array(k["dir"], np.float32)
            v /= np.linalg.norm(v)
            G += (np.clip((rl * v).sum(2) - k.get("corte", 0.35), 0, 1) * curva(k.get("forca"), t, 0.0))[..., None] * np.array(k["cor"], np.float32)
        for q0, forca in luz.get("raios", []):  # relâmpago: dois clarões
            if t >= q0:
                e = forca * (np.exp(-(t - q0) * 16) + 0.7 * (t > q0 + 0.14) * np.exp(-max(0, t - q0 - 0.14) * 7))
                G += (e * (0.35 + 0.9 * np.clip(rl[..., 0] * -0.7 + rl[..., 2] * 0.5, 0, 1)))[..., None] * np.array([0.72, 0.86, 1.0], np.float32)
        G *= vin[..., None]
        # ---- névoa e poeira acendem com a luz
        nv = j.get("nevoa", 0.05)
        ar = np.roll(nevoa, -int(t * 13), 1)[:, :hw] * 0.6 + np.roll(nevoa, int(t * 8), 1)[:, hw:] * 0.4
        N = (ar * nv * (1.15 - dq))[..., None] * G * np.array(j.get("nevoa_cor", [0.55, 0.85, 0.9]), np.float32)
        if j.get("poeira", 0.5) > 0:
            pp = np.zeros((hh, hw), np.float32)
            for a in range(90):
                x = (po["x"][a] + po["vx"][a] * t + 3 * np.sin(t * 0.9 + a) - ox * 0.8 * po["b"][a]) % hw
                y = (po["y"][a] + po["vy"][a] * t + 3 * np.cos(t * 0.7 + a) - oy * 0.8 * po["b"][a]) % hh
                cv2.circle(pp, (int(x * 8), int(y * 8)), int(po["r"][a] * 6), float(po["b"][a]), -1, cv2.LINE_AA, 3)
            N += cv2.GaussianBlur(pp, (0, 0), 0.9)[..., None] * G * 0.16 * j.get("poeira", 0.5)
        for a, (r, v, k) in enumerate(zip(riscos, (900, 1500, 2400), (0.10, 0.13, 0.16))):
            p = int(t * v) % (hh * 2)
            N += (np.roll(r, p, 0)[:hh] * k * j["chuva"] * (1.1 - 0.5 * dq))[..., None] * np.array([0.9, 0.86, 0.78], np.float32) * np.clip(G, 0.2, 2)
        lin = cv2.multiply(q.astype(np.float32) / 255, q.astype(np.float32) / 255)
        lin = cv2.multiply(lin, cv2.resize(G.astype(np.float32), (W, H), interpolation=cv2.INTER_LINEAR))
        lin += cv2.resize(N.astype(np.float32), (W, H), interpolation=cv2.INTER_LINEAR)
        # ---- brilho que vaza das luzes fortes e joelho suave no branco
        peq = cv2.resize(lin, (W // 8, H // 8), interpolation=cv2.INTER_AREA)
        lin += cv2.resize(cv2.GaussianBlur(np.clip(peq - 0.5, 0, 1.5), (0, 0), 7), (W, H), interpolation=cv2.INTER_LINEAR) * j.get("brilho", 0.45)
        lin = lin.astype(np.float32)
        lin = np.where(lin > 0.7, 0.7 + 0.3 * (1 - np.exp(-(lin - 0.7) / 0.3)), lin)
        q = (cv2.sqrt(np.maximum(lin, 0).astype(np.float32)) * 255 * curva(j.get("fade"), t, 1.0)).clip(0, 255).astype(np.uint8)
        if saida:
            saida.stdin.write(q.tobytes())
        else:
            folha.append(cv2.resize(q, (int(os.environ.get("LARG", 360)), int(os.environ.get("LARG", 360)) * 16 // 9), interpolation=cv2.INTER_AREA))
    if saida:
        saida.stdin.close()
        saida.wait()
    else:
        cv2.imwrite(f"out/previa_{j['name']}.jpg", np.concatenate(folha, 1)[:, :, ::-1], [cv2.IMWRITE_JPEG_QUALITY, 90])
    print(f"{j['name']}: {len(quais)} quadros em {time.time() - t0:.1f}s", flush=True)


if __name__ == "__main__":
    for plano in json.load(open(sys.argv[1])):
        if len(sys.argv) < 3 or plano["name"] in sys.argv[2:]:
            filmar(plano, int(os.environ.get("PREVIA", "0")))
