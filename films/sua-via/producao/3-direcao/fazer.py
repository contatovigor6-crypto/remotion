"""Refaz só o que mudou. Cada resultado guarda a assinatura do que o gerou (definição, arquivos de entrada e o próprio script).
uso: python fazer.py preparo                amplia, mede a profundidade e recorta a pessoa de cada imagem de filmagem.json
     python fazer.py rostos [nome ...]     anima os rostos de rostos.json, quatro por vez, um núcleo para cada
     python fazer.py planos [nome ...]     filma os planos de filmagem.json, três por vez
     TUDO=1 refaz mesmo sem mudança; um nome vale para todos os que começam por ele"""
import hashlib
import json
import os
import subprocess
import sys
import time


def marca(arquivos, *textos):
    h = hashlib.md5()
    for t in textos:
        h.update(json.dumps(t, sort_keys=True, ensure_ascii=False).encode())
    for a in arquivos:
        e = os.stat(a) if os.path.exists(a) else None
        h.update(f"{a} {e and e.st_size} {e and round(e.st_mtime, 2)}".encode())
    return h.hexdigest()


def pendentes(lista, saida, entradas, nomes):
    r = []
    for j in lista:
        if nomes and not any(j["name"].startswith(n) for n in nomes):
            continue
        falta = [a for a in entradas(j) if not os.path.exists(a)]
        if falta:
            print("fica para depois:", j["name"], "| falta", ", ".join(falta), flush=True)
            continue
        m, f = marca(entradas(j), j), saida(j)
        ok = f + ".marca"
        if os.environ.get("TUDO") or not os.path.exists(f) or not os.path.exists(ok) or open(ok).read() != m:
            r.append((j, m, ok))
    return r


def preparo(_):
    from plano import preparar

    for a in sorted({j["image"] for j in json.load(open("filmagem.json")) if "image" in j}):
        t = time.time()
        if os.path.exists(a):
            preparar(a)
            print(f"{a} preparada em {time.time() - t:.1f} s", flush=True)
        else:
            print("fica para depois:", a, flush=True)


def rostos(nomes, juntos=4):
    entradas = lambda j: [j["image"], *([j["audio"]] if "audio" in j else []), *(["visemas.py"] if j.get("labios") else []), *(["out/prep/" + os.path.basename(j["image"])[:-4] + ".npz"] if j.get("grande") else [])]
    lista = pendentes(json.load(open("rostos.json")), lambda j: f"out/rosto/{j['name']}/frames.npy", entradas, nomes)
    if len(lista) > 1 and "FILHO" not in os.environ:  # reparte pelos quadros, do maior para o menor
        quadros = {r["rosto"]: round(p["dur"] * 25) for p in json.load(open("filmagem.json")) for r in p.get("rostos", [])}
        turmas = [[0] for _ in range(juntos)]
        for j, *_ in sorted(lista, key=lambda x: -quadros.get(x[0]["name"], 0)):
            t = min(turmas, key=lambda t: t[0])
            t[0] += quadros.get(j["name"], 0) + 12
            t.append(j["name"])
        print(len(lista), "rostos por fazer:", turmas, flush=True)
        vivos = [subprocess.Popen([sys.executable, "fazer.py", "rostos", *t[1:]], env={**os.environ, "NT": "1", "FILHO": "1"}) for t in turmas if len(t) > 1]
        sys.exit(max(v.wait() for v in vivos))
    if lista:
        from rosto import Ator

        ator = Ator()
        for j, m, ok in lista:
            t = time.time()
            ator.atuar(j, 0)
            open(ok, "w").write(m)
            print(f"   {j['name']} em {time.time() - t:.0f} s", flush=True)


def planos(nomes, juntos=3):
    entradas = lambda j: [*([j["image"]] if "image" in j else [j["video"]]), *(f"out/rosto/{r['rosto']}/frames.npy" for r in j.get("rostos", [])), *(c["arq"] for c in j.get("colagens", []))]
    lista = pendentes(json.load(open("filmagem.json")), lambda j: f"out/plano/{j['name']}.mp4", entradas, nomes)
    lista.sort(key=lambda x: -x[0]["dur"])
    print(len(lista), "planos por filmar:", ", ".join(j["name"] for j, *_ in lista), flush=True)
    vivos = []
    while lista or vivos:
        while lista and len(vivos) < juntos:
            j, m, ok = lista.pop(0)
            vivos.append((subprocess.Popen([sys.executable, "plano.py", "filmagem.json", j["name"]], env={**os.environ, "NT": "2"}), j["name"], m, ok))
        for v in [v for v in vivos if v[0].poll() is not None]:
            vivos.remove(v)
            if v[0].returncode:
                print("FALHOU:", v[1], flush=True)
            else:
                open(v[3], "w").write(v[2])
        time.sleep(0.3)


if __name__ == "__main__":
    {"preparo": preparo, "rostos": rostos, "planos": planos}[sys.argv[1]](sys.argv[2:])
