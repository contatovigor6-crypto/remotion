"""Extrai da configuração do Ditto as tabelas numéricas que o motor de atuação usa.
uso: python tabelas.py           grava tabelas.npz

O arquivo de origem é um pickle, formato que pode executar código ao abrir. Aqui só são aceitos
os tipos do NumPy; qualquer outra coisa interrompe a leitura."""
import pickle
import numpy as np
from numpy._core.multiarray import _reconstruct

ORIGEM = "../models/ditto/ditto_cfg/v0.4_hubert_cfg_trt.pkl"
ACEITOS = {("numpy._core.multiarray", "_reconstruct"): _reconstruct, ("numpy", "ndarray"): np.ndarray, ("numpy", "dtype"): np.dtype}


class SoNumeros(pickle.Unpickler):
    def find_class(self, modulo, nome):
        if (modulo, nome) not in ACEITOS:
            raise pickle.UnpicklingError(f"{modulo}.{nome} não é permitido em {ORIGEM}")
        return ACEITOS[modulo, nome]


with open(ORIGEM, "rb") as f:
    cfg = SoNumeros(f).load()["default_kwargs"]
rosto = cfg["ch_info"]
np.savez(
    "tabelas.npz",
    pisca=cfg["delta_eye_arr"],  # os 15 quadros de uma piscada
    vmm=cfg["v_min_max_for_clip"],  # limites de cada canal de movimento
    sc=rosto["sc"],
    eye_open=rosto["eye_open_lst"][0],
    eye_ball=rosto["eye_ball_lst"][0],
    **{"ch_" + k: v for k, v in rosto["x_s_info_lst"][0].items()},  # o rosto neutro de referência
)
print("tabelas.npz")
