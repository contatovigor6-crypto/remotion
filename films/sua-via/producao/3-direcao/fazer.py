"""Refaz só o que mudou. Cada resultado guarda a assinatura do que o gerou (definição, arquivos de entrada e o próprio script).
uso: python fazer.py rostos [nome ...]     anima os rostos de rostos.json, um de cada vez, com todos os núcleos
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


def rostos(nomes):
    entradas = lambda j: [j["image"], *([j["audio"]] if "audio" in j else []), *(["out/prep/" + os.path.basename(j["image"])[:-4] + ".npz"] if j.get("grande") else [])]
    lista = pendentes(json.load(open("rostos.json")), lambda j: f"out/rosto/{j['name']}/frames.npy", entradas, nomes)
    print(len(lista), "rostos por fazer:", ", ".join(j["name"] for j, *_ in lista), flush=True)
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
    {"rostos": rostos, "planos": planos}[sys.argv[1]](sys.argv[2:])
