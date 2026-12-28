"""Ator digital de "Sua Via".

Anima um rosto parado: a fala move a boca e parte da cabeça; quadros-chave escritos por mim
dirigem olhar, pálpebras, sobrancelhas, sorriso e cabeça. Usa somente pesos ONNX e tabelas numéricas.

uso: python rosto.py cenas.json ouvir           primeira etapa (opcional): transforma as falas em movimento e guarda
     python rosto.py cenas.json [nome ...]      desenha; PREVIA=6 desenha só 6 quadros
sai: out/rosto/<nome>/frames.npy (N,512,512,3) e meta.npz (matriz de colagem, tamanho, quadros)
"""
import json
import math
import os
import sys
import time

import cv2
import numpy as np
import onnxruntime as ort
import soundfile as sf
from scipy.signal import resample_poly

import visemas
from desenho import Desenho

PESOS = "../models/ditto/ditto_onnx/"
FPS = 25
NT = int(os.environ.get("NT", "4"))
OLHOS = [11, 13, 15, 16, 18]
BOCA = [6, 12, 14, 17, 19, 20]
TAB = np.load("tabelas.npz")
FECHA = TAB["pisca"][7].reshape(21, 3)
CAMPOS = [("scale", 1), ("pitch", 66), ("yaw", 66), ("roll", 66), ("t", 3), ("exp", 63)]


def sessao(nome):
    o = ort.SessionOptions()
    o.intra_op_num_threads = NT
    o.inter_op_num_threads = 1
    return ort.InferenceSession(PESOS + nome + ".onnx", o, providers=["CPUExecutionProvider"])


def softmax(x):
    e = np.exp(x - x.max(-1, keepdims=True))
    return e / e.sum(-1, keepdims=True)


def graus(bins):
    return (softmax(bins) * np.arange(66)).sum(-1) * 3 - 97.5


def pontos(kp, exp, escala, t, pitch, yaw, roll):
    """kp (21,3) girado + expressão, em escala, com translação"""
    x, y, z = np.radians([pitch, yaw, roll])
    rx = np.array([[1, 0, 0], [0, np.cos(x), -np.sin(x)], [0, np.sin(x), np.cos(x)]])
    ry = np.array([[np.cos(y), 0, np.sin(y)], [0, 1, 0], [-np.sin(y), 0, np.cos(y)]])
    rz = np.array([[np.cos(z), -np.sin(z), 0], [np.sin(z), np.cos(z), 0], [0, 0, 1]])
    r = (kp @ (rz @ ry @ rx).T + exp) * escala
    r[:, :2] += t[:2]
    return r[None].astype(np.float32)


def matriz_recorte(p, escala, vy, lado):
    olhos = (p[[0, 6, 12, 18]].mean(0) + p[[24, 30, 36, 42]].mean(0)) / 2
    boca = (p[48] + p[66]) / 2
    uy = (boca - olhos) / np.linalg.norm(boca - olhos)
    ux = np.array([uy[1], -uy[0]])
    q = (p - p.mean(0)) @ np.stack([ux, uy]).T
    lo, hi = q.min(0), q.max(0)
    tam = (hi - lo).max() * escala
    c = p.mean(0) + ux * (lo + hi)[0] / 2 + uy * ((lo + hi)[1] / 2 + vy * tam)
    a = lado / tam * np.stack([ux, uy])
    return np.hstack([a, (lado / 2 - a @ c)[:, None]])


def inversa(m):
    return np.linalg.inv(np.vstack([m, [0, 0, 1]]))[:2]


def curva(chaves, n, seca=False):
    """[[segundo, valor], ...] -> valor por quadro, com aceleração suave (ou seca, para o olhar)"""
    if not chaves:
        return np.zeros(n)
    k = sorted(chaves)
    t = np.array([a for a, _ in k], float)
    v = np.array([b for _, b in k], float)
    if len(k) == 1:
        return np.full(n, v[0])
    x = np.arange(n) / FPS
    i = np.clip(np.searchsorted(t, x, side="right") - 1, 0, len(t) - 2)
    u = np.clip((x - t[i]) / np.maximum(t[i + 1] - t[i], 1e-6), 0, 1)
    u = 1 - (1 - u) ** 3 if seca else u * u * (3 - 2 * u)
    return v[i] + (v[i + 1] - v[i]) * u


def respiro(n, seed, fs=(0.13, 0.31, 0.57, 0.9), amps=(1, 0.6, 0.35, 0.18)):
    r = np.random.RandomState(seed)
    x = np.arange(n) / FPS
    return sum(a * np.sin(2 * np.pi * (f * r.uniform(0.8, 1.2) * x + r.rand())) for f, a in zip(fs, amps))


class Fala:
    """áudio -> movimento (265 números por quadro)"""

    def __init__(self):
        self.lmdm = self.hub = None
        s = 0.008
        a = np.cos((np.arange(1001) / 1000 + s) / (1 + s) * np.pi / 2) ** 2
        self.ac = np.cumprod(1 - np.clip(1 - a[1:] / a[:-1], 0, 0.999))
        self.base = np.concatenate([TAB["ch_" + k].reshape(-1) - (k == "scale") for k, _ in CAMPOS]).astype(np.float32)

    def ouvir(self, wav):
        cache = wav + ".hub.npy"
        if os.path.exists(cache) and os.path.getmtime(cache) >= os.path.getmtime(wav):
            return np.load(cache)
        a, sr = sf.read(wav, dtype="float32")
        a = a.mean(1) if a.ndim > 1 else a
        g = math.gcd(sr, 16000)
        a = resample_poly(a, 16000 // g, sr // g).astype(np.float32)
        n = math.ceil(len(a) / 640)
        self.hub = self.hub or sessao("hubert")
        nome = self.hub.get_inputs()[0].name
        p = np.concatenate([np.zeros(6480 - 4480, np.float32), a, np.zeros(6480, np.float32)])
        f = [self.hub.run(None, {nome: p[i * 640 : i * 640 + 6480][None]})[0].reshape(-1, 1024)[-14:-4].reshape(5, 2, 1024).mean(1) for i in range(0, n, 5)]
        f = np.concatenate(f)[:n]
        np.save(cache, f)
        return f

    def mover(self, wav, emo, seed, passos=50):
        """o movimento fica guardado ao lado do áudio: só a primeira passada precisa das redes de fala"""
        cache = f"{wav}.{emo}.{seed}.npz"
        if os.path.exists(cache) and os.path.getmtime(cache) >= os.path.getmtime(wav):
            r = dict(np.load(cache))
            return dict(r, n=int(r["n"]))
        self.lmdm = self.lmdm or sessao("lmdm_v0.4_hubert")
        f = self.ouvir(wav)
        n = len(f)
        r = np.random.RandomState(seed)
        e = np.zeros(8, np.float32)
        e[emo] = 8
        fixo = np.concatenate([softmax(e), TAB["eye_open"].reshape(-1), TAB["eye_ball"].reshape(-1), TAB["sc"].reshape(-1)])
        cond = np.concatenate([f, np.tile(fixo, (n, 1))], 1).astype(np.float32)
        ts = list(reversed(np.linspace(-1, 999, passos + 1).astype(int).tolist()))
        ruidos = [r.randn(1, 80, 265).astype(np.float32) for _ in range(passos)]
        kp = self.base[None].copy()
        res = None
        for ini in range(0, n, 70):
            c = cond[ini : ini + 80]
            c = np.concatenate([c, np.repeat(c[-1:], 80 - len(c), 0)])[None]
            x = r.randn(1, 80, 265).astype(np.float32)
            for q, (t, tn) in enumerate(zip(ts[:-1], ts[1:])):
                pn, x0 = self.lmdm.run(None, {"x": x, "cond_frame": kp, "cond": c, "time_cond": np.array([t], np.int64)})
                if tn < 0:
                    x = x0
                    break
                a, an = self.ac[t], self.ac[tn]
                sg = np.sqrt((1 - a / an) * (1 - an) / (1 - a))
                x = (x0 * np.sqrt(an) + np.sqrt(1 - an - sg**2) * pn + sg * ruidos[q]).astype(np.float32)
            if res is None:
                res = x[0]
            else:
                w = (np.arange(10) / 10)[:, None]
                res[-10:] = res[-10:] * (1 - w) + x[0, :10] * w
                res = np.concatenate([res, x[0, 10:]])
            kp = self.base[None].copy()
            kp[0, :202] = res[len(res) - 11, :202]
        res = np.clip(res[:n], TAB["vmm"][0], TAB["vmm"][1])
        k = np.array([0.25, 0.5, 0.25])
        p = np.pad(res, ((1, 1), (0, 0)), "edge")
        res = p[:-2] * k[0] + p[1:-1] * k[1] + p[2:] * k[2]
        d, s = {}, 0
        for nome, m in CAMPOS:
            d[nome] = res[:, s : s + m]
            s += m
        r = dict(n=n, exp=d["exp"].reshape(n, 21, 3), t=d["t"], **{k: graus(d[k]) for k in ("pitch", "yaw", "roll")})
        np.savez(cache, **r)
        return r


class Ator:
    def __init__(self):
        self.lmk, self.mov, self.apa = sessao("landmark203"), sessao("motion_extractor"), sessao("appearance_extractor")
        self.stitch, self.pintor = sessao("stitch_network"), Desenho(NT)
        self.fala = None

    def achar(self, rgb, caixa, escala, vy):
        """caixa (x, y, lado) aproximada do rosto, em pixels -> matriz do recorte 512"""
        x, y, lado = caixa
        s = 224 / (lado * 1.5)
        m = np.array([[s, 0, 112 - s * x], [0, s, 112 - s * y]])
        for _ in range(4):
            c = cv2.warpAffine(rgb, m, (224, 224), flags=cv2.INTER_AREA)
            p = self.lmk.run(None, {"input": (c.astype(np.float32) / 255).transpose(2, 0, 1)[None]})[0].reshape(-1, 2) * 224
            i = inversa(m)
            p = p @ i[:, :2].T + i[:, 2]
            m = matriz_recorte(p, 1.5, -0.1, 224)
        return matriz_recorte(p, escala, vy, 512), p

    def atuar(self, j, previa):
        t0 = time.time()
        caixa = j["caixa"]
        if j.get("grande"):  # rosto pequeno, no meio da multidão: parte da imagem já ampliada por plano.preparar
            rgb = np.load("out/prep/" + os.path.splitext(os.path.basename(j["image"]))[0] + ".npz")["tex"]
            caixa = np.array(caixa) * rgb.shape[1] / 576
        else:
            rgb = cv2.imread(j["image"])[:, :, ::-1].copy()
        m, lmk = self.achar(rgb, caixa, j.get("escala", 2.3), j.get("vy", -0.125))
        rec = cv2.warpAffine(rgb, m, (512, 512), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
        ent = (cv2.resize(rec, (256, 256), interpolation=cv2.INTER_AREA).astype(np.float32) / 255).transpose(2, 0, 1)[None]
        o = dict(zip(["pitch", "yaw", "roll", "t", "exp", "scale", "kp"], self.mov.run(None, {"image": ent})))
        f3 = self.apa.run(None, {"image": ent})[0]
        kp, exp, t, esc = o["kp"].reshape(21, 3), o["exp"].reshape(21, 3), o["t"][0], float(o["scale"].item())
        pose = {k: float(graus(o[k])[0]) for k in ("pitch", "yaw", "roll")}
        xs = pontos(kp, exp, esc, t, **pose)
        rz = float(TAB["ch_scale"].item()) / esc
        if j.get("audio"):
            self.fala = self.fala or Fala()
            mv = self.fala.mover(j["audio"], j.get("emo", 4), j.get("seed", 1))
            n = mv["n"]
        else:
            mv, n = None, round(j["dur"] * FPS)
        vis = visemas.curvas(j["labios"], n, json.load(open("tomadas.json"))) if j.get("labios") else None
        k, sd = j.get("keys", {}), j.get("seed", 1)
        c = {q: curva(k.get(q), n, q in ("gx", "gy")) for q in ("pitch", "yaw", "roll", "gx", "gy", "lid", "brow", "smile", "aaa", "eee", "woo", "tx", "ty", "zoom")}
        vida = j.get("vida", 1.0)
        c["yaw"] += vida * 0.55 * respiro(n, sd + 1)
        c["pitch"] += vida * 0.45 * respiro(n, sd + 2)
        c["roll"] += vida * 0.3 * respiro(n, sd + 3)
        c["gx"] += vida * 0.35 * np.round(respiro(n, sd + 4, (0.4, 0.9), (1, 0.6)))
        for b in j.get("blinks", []):
            for q, v in enumerate([0.35, 1, 1, 0.62, 0.3, 0.12]):
                i = round(b * FPS) + q
                if 0 <= i < n:
                    c["lid"][i] = max(c["lid"][i], v)
        gl, gp = j.get("lip", 1.0) * rz, j.get("pose", 0.8) * rz
        ref = slice(0, 5)
        kps = []
        for i in range(n):
            e, tt, ang = exp.copy(), t.copy(), {q: pose[q] + c[q][i] for q in pose}
            if mv:
                e[BOCA] += ((mv["exp"][i] - mv["exp"][ref].mean(0)) * gl)[BOCA] * (1 if vis is None else j.get("solto", 0.5) * (1 - 0.9 * vis[i, 3]))
                for q in pose:
                    ang[q] += (mv[q][i] - mv[q][ref].mean()) * gp
                tt = tt + (mv["t"][i] - mv["t"][ref].mean(0)) * gp * 0.6
            fx = j.get("fixa", 1.0)  # olhar firme na lente enquanto a cabeça gira
            px = (ang["yaw"] - pose["yaw"]) * 0.26 * fx + c["gx"][i]
            py = (ang["pitch"] - pose["pitch"]) * 0.28 * fx + c["gy"][i]
            e[11, 0] += px * (0.0007 if px > 0 else 0.001)
            e[15, 0] += px * (0.001 if px > 0 else 0.0007)
            e[[11, 15], 1] -= py * 0.001
            e[OLHOS] += c["lid"][i] * FECHA[OLHOS] * rz
            b = c["brow"][i]
            if b > 0:
                e[1, 1] += b * 0.001
                e[2, 1] -= b * 0.001
            else:
                e[1] += np.array([-0.001, 0.0003, 0]) * b
                e[2] += np.array([0.001, -0.0003, 0]) * b
            q = c["smile"][i]
            e[[20, 14, 13, 16, 3, 7], 1] -= q * np.array([0.01, 0.02, 0.00275, 0.00275, 0.0035, 0.0035])
            e[17] += q * np.array([0, 0.0065, 0.003])
            if vis is not None:  # o que o texto pede dos lábios: vogal abre, m/p/b fecha, o/u arredonda
                abre, bico, estica, fecha = vis[i]
                e[19, 1] += (abre * (1 - fecha) * j.get("lip", 1.0) - fecha * j.get("fechar", 4)) * 0.001
                e[14, 1] += (bico - estica) * 0.001
                e[[3, 7], 1] -= bico * 0.0005
                e[20] -= estica * np.array([0, 0.001, 0.001])
            e[19, 1] += c["aaa"][i] * 0.001
            e[20] -= c["eee"][i] * np.array([0, 0.001, 0.001])
            e[14, 1] += (c["woo"][i] - c["eee"][i]) * 0.001
            e[[3, 7], 1] -= c["woo"][i] * 0.0005
            tt = tt + np.array([c["tx"][i], c["ty"][i], 0], np.float32)
            xd = pontos(kp, e, esc * (1 + c["zoom"][i]), tt, **ang)
            kps.append(self.stitch.run(None, {"kp_source": xs, "kp_driving": xd})[0])
        quais = list(range(n)) if not previa else np.linspace(0, n - 1, previa).astype(int).tolist()
        t1 = time.time()
        fr = np.zeros((len(quais), 512, 512, 3), np.uint8)
        # rosto quase parado não precisa de todos os quadros: desenha os que mudam e interpola os vizinhos
        feitos, ult = [], None
        for q, i in enumerate(quais):
            fim = q == len(quais) - 1
            anda = 9 if ult is None else np.abs(kps[i] - kps[ult]).max() * 256
            prox = 0 if fim else np.abs(kps[quais[q + 1]] - kps[ult if ult is not None else i]).max() * 256
            if previa or fim or ult is None or prox > j.get("tolera", 1.3) or anda > j.get("tolera", 1.3) or i - ult >= 4:
                fr[q] = (self.pintor(f3, xs, kps[i])[0].transpose(1, 2, 0).clip(0, 1) * 255).round().astype(np.uint8)
                feitos.append(q)
                ult = i
        dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
        gr = np.stack(np.meshgrid(np.arange(512, dtype=np.float32), np.arange(512, dtype=np.float32)), -1)
        for a, b in zip(feitos[:-1], feitos[1:]):
            if b - a > 1:
                ca, cb = (cv2.cvtColor(fr[k], cv2.COLOR_RGB2GRAY) for k in (a, b))
                ab, ba = dis.calc(ca, cb, None), dis.calc(cb, ca, None)
                for k in range(a + 1, b):
                    u = (k - a) / (b - a)
                    x = cv2.remap(fr[a], gr - ab * u, None, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
                    y = cv2.remap(fr[b], gr - ba * (1 - u), None, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
                    fr[k] = (x * (1 - u) + y * u).round().astype(np.uint8)
        t2 = time.time()
        d = "out/rosto/" + j["name"]
        os.makedirs(d, exist_ok=True)
        np.save(d + ("/previa.npy" if previa else "/frames.npy"), fr)
        np.savez(d + "/meta.npz", M=inversa(m), n=n, quais=quais, lmk=lmk, image=j["image"], tam=rgb.shape[1::-1], recorte=rec)
        print(f"{j['name']}: {n} quadros | pose {', '.join(f'{a} {b:.1f}' for a, b in pose.items())} | preparo {t1 - t0:.1f}s | {len(feitos)} desenhados, {(t2 - t1) / len(feitos):.2f}s cada", flush=True)


if __name__ == "__main__":
    if sys.argv[2:] == ["ouvir"]:  # só a primeira etapa: fala -> movimento, para todas as cenas
        fala = Fala()
        for cena in json.load(open(sys.argv[1])):
            if cena.get("audio"):
                t = time.time()
                print(cena["name"], fala.mover(cena["audio"], cena.get("emo", 4), cena.get("seed", 1))["n"], "quadros ouvidos em", round(time.time() - t), "s", flush=True)
        sys.exit()
    ator = Ator()
    for cena in json.load(open(sys.argv[1])):
        if len(sys.argv) < 3 or cena["name"] in sys.argv[2:]:
            ator.atuar(cena, int(os.environ.get("PREVIA", "0")))
