"""Escolas e recorte municipal a partir do Censo Escolar (INEP).

Entradas, baixadas à mão porque o INEP não oferece API:

- ``Tabela_Matricula_<ano>.csv``, do zip de microdados do Censo Escolar
  (https://www.gov.br/inep/pt-br/acesso-a-informacao/dados-abertos/microdados/censo-escolar).
  Desde 2025 as matrículas vêm numa tabela própria, só com escolas que têm matrícula.
- os CSV "Análise - Tabela da lista das escolas - Detalhado" do Catálogo de Escolas
  (portal Inep Data). A exportação corta em 100 mil linhas, então é preciso exportar
  uma região por vez. É a única fonte oficial de latitude e longitude.

Saídas:

- ``src/data/escolas/<UF>.json``: uma linha por escola, na ordem de ``CAMPOS``;
- ``src/data/escolas/index.json``: ano, totais e cobertura de coordenadas por UF;
- ``src/data/territorio.json``: soma por município. A população (IBGE) e o nome que
  já estão no arquivo são mantidos.
"""

from __future__ import annotations

import csv
import json
import math
import statistics
from collections import defaultdict
from pathlib import Path
from typing import Iterable

CAMPOS = [
    "id", "nome", "mun", "rede", "cat", "loc",
    "cre", "pre", "ai", "af", "med", "prof", "eja", "mat", "integral",
    "lat", "lon",
]

# Faixa que contém o território brasileiro, com folga.
LAT = (-34.0, 5.5)
LON = (-74.2, -28.5)
# Coordenada a mais de ~330 km da mediana do município é erro de cadastro.
MAX_DESVIO_GRAUS = 3.0

UF_POR_CODIGO = {
    "11": "RO", "12": "AC", "13": "AM", "14": "RR", "15": "PA", "16": "AP", "17": "TO",
    "21": "MA", "22": "PI", "23": "CE", "24": "RN", "25": "PB", "26": "PE", "27": "AL", "28": "SE", "29": "BA",
    "31": "MG", "32": "ES", "33": "RJ", "35": "SP", "41": "PR", "42": "SC", "43": "RS",
    "50": "MS", "51": "MT", "52": "GO", "53": "DF",
}

MINUSCULAS = {"de", "da", "do", "das", "dos", "e", "em", "a", "o", "as", "os", "na", "no", "para", "com", "del", "di"}
ROMANOS = {"i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix", "x", "xi", "xii", "xiii", "xv", "xx", "xxi", "xxiii"}
SIGLAS = {
    "emef", "emei", "emeb", "emeief", "emeif", "cmei", "cemei", "cei", "ceu", "ee", "em", "ue", "uei", "ueb",
    "eeb", "eeef", "eeefm", "eeem", "eefm", "eeief", "eeep", "emeif", "erem", "ete", "etec", "ifsp", "if",
    "sesi", "senai", "senac", "sesc", "apae", "eja", "ceja", "ceep", "ciep", "caic", "cmef", "emebs", "cieja",
    "ced", "cef", "cem", "jk", "ec", "cebas", "epg", "eepg", "eepsg",
}


def nome_legivel(nome: str) -> str:
    """O cadastro vem em caixa alta. Devolve o nome em caixa de título, mantendo siglas."""
    palavras = []
    for i, bruta in enumerate(nome.split()):
        p = bruta.lower()
        nucleo = p.strip(".,()-'\"")
        if i and nucleo in MINUSCULAS:
            palavras.append(p)
        elif nucleo in SIGLAS or nucleo in ROMANOS or any(c.isdigit() for c in nucleo):
            palavras.append(bruta.upper())
        elif nucleo and not any(c in "aeiouyáàâãéêíóôõúü" for c in nucleo):
            palavras.append(bruta.upper())
        else:
            palavras.append("-".join(parte[:1].upper() + parte[1:] for parte in p.split("-")))
    return " ".join(palavras)


def _numero(texto: str | None) -> int:
    return int(texto) if texto and texto.strip() else 0


def _coordenada(lat: str, lon: str) -> tuple[float, float] | None:
    try:
        a = float(lat.strip().replace(",", "."))
        b = float(lon.strip().replace(",", "."))
    except ValueError:
        return None
    if not (LAT[0] <= a <= LAT[1] and LON[0] <= b <= LON[1]):
        return None
    return round(a, 5), round(b, 5)


def ler_catalogo(arquivos: Iterable[Path]) -> dict[str, tuple[float, float]]:
    coordenadas: dict[str, tuple[float, float]] = {}
    for arquivo in arquivos:
        with open(arquivo, encoding="utf-8-sig", newline="") as fonte:
            for linha in csv.DictReader(fonte):
                ponto = _coordenada(linha.get("Latitude", ""), linha.get("Longitude", ""))
                if ponto:
                    coordenadas[linha["Código INEP"].strip()] = ponto
    return coordenadas


def ler_matriculas(arquivo: Path) -> list[dict]:
    escolas = []
    with open(arquivo, encoding="latin-1", newline="") as fonte:
        for linha in csv.DictReader(fonte, delimiter=";"):
            mat = _numero(linha["QT_MAT_BAS"])
            if mat <= 0:
                continue
            escolas.append(
                {
                    "id": linha["CO_ENTIDADE"].strip(),
                    "nome": nome_legivel(linha["NO_ENTIDADE"].strip()),
                    "uf": linha["SG_UF"].strip() or UF_POR_CODIGO[linha["CO_MUNICIPIO"].strip()[:2]],
                    "municipio": linha["NO_MUNICIPIO"].strip(),
                    "mun": linha["CO_MUNICIPIO"].strip(),
                    "rede": _numero(linha["TP_DEPENDENCIA"]),
                    "cat": _numero(linha.get("TP_CATEGORIA_ESCOLA_PRIVADA")),
                    "loc": _numero(linha["TP_LOCALIZACAO"]),
                    "cre": _numero(linha["QT_MAT_INF_CRE"]),
                    "pre": _numero(linha["QT_MAT_INF_PRE"]),
                    "ai": _numero(linha["QT_MAT_FUND_AI"]),
                    "af": _numero(linha["QT_MAT_FUND_AF"]),
                    "med": _numero(linha["QT_MAT_MED"]),
                    "prof": _numero(linha["QT_MAT_PROF"]),
                    "eja": _numero(linha["QT_MAT_EJA"]),
                    "mat": mat,
                    # Mesma conta do recorte de 2024: infantil, fundamental e médio em tempo integral.
                    "integral": _numero(linha["QT_MAT_INF_INT"]) + _numero(linha["QT_MAT_FUND_INT"]) + _numero(linha["QT_MAT_MED_INT"]),
                    "inf": _numero(linha["QT_MAT_INF"]),
                    "fund": _numero(linha["QT_MAT_FUND"]),
                }
            )
    return escolas


def localizar(escolas: list[dict], coordenadas: dict[str, tuple[float, float]]) -> int:
    """Anota lat/lon em cada escola e descarta o ponto que foge do município. Devolve os descartes."""
    por_municipio: dict[str, list[dict]] = defaultdict(list)
    for escola in escolas:
        ponto = coordenadas.get(escola["id"])
        escola["lat"], escola["lon"] = ponto if ponto else (None, None)
        if ponto:
            por_municipio[escola["mun"]].append(escola)
    descartes = 0
    for grupo in por_municipio.values():
        if len(grupo) < 3:
            continue
        lat = statistics.median(e["lat"] for e in grupo)
        lon = statistics.median(e["lon"] for e in grupo)
        for escola in grupo:
            if math.hypot(escola["lat"] - lat, escola["lon"] - lon) > MAX_DESVIO_GRAUS:
                escola["lat"] = escola["lon"] = None
                descartes += 1
    return descartes


def municipios(escolas: list[dict], atuais: list[dict]) -> list[dict]:
    soma: dict[str, dict[str, int]] = defaultdict(lambda: defaultdict(int))
    for escola in escolas:
        alvo = soma[escola["mun"]]
        for campo in ("mat", "inf", "fund", "med", "prof", "eja", "integral"):
            alvo[campo] += escola[campo]
        alvo["priv" if escola["rede"] == 4 else "pub"] += escola["mat"]
        alvo["esc"] += 1
    saida = []
    for atual in atuais:
        novo = soma.get(atual["id"], {})
        saida.append(
            {
                "id": atual["id"],
                "uf": atual["uf"],
                **{campo: int(novo.get(campo, 0)) for campo in ("mat", "inf", "fund", "med", "prof", "eja", "pub", "priv", "esc", "integral")},
                "nome": atual["nome"],
                **{campo: atual.get(campo) for campo in ("p04", "p59", "p1014", "p1517")},
            }
        )
    # Município instalado depois do Censo Demográfico entra sem população por idade.
    conhecidos = {atual["id"] for atual in atuais}
    nomes = {escola["mun"]: (escola["uf"], escola["municipio"]) for escola in escolas if escola["mun"] not in conhecidos}
    for codigo, (uf, nome) in sorted(nomes.items()):
        novo = soma[codigo]
        saida.append(
            {
                "id": codigo,
                "uf": uf,
                **{campo: int(novo.get(campo, 0)) for campo in ("mat", "inf", "fund", "med", "prof", "eja", "pub", "priv", "esc", "integral")},
                "nome": nome,
                "p04": None, "p59": None, "p1014": None, "p1517": None,
            }
        )
    return saida


def gravar(ano: int, escolas: list[dict], recorte: list[dict], destino: Path, territorio: Path) -> dict:
    pasta = destino
    pasta.mkdir(parents=True, exist_ok=True)
    por_uf: dict[str, list[dict]] = defaultdict(list)
    for escola in escolas:
        por_uf[escola["uf"]].append(escola)
    indice = {
        "ano": ano,
        "fonte": f"INEP, microdados do Censo Escolar {ano} (Tabela_Matricula) e Catálogo de Escolas",
        "campos": CAMPOS,
        "escolas": len(escolas),
        "matriculas": sum(e["mat"] for e in escolas),
        "comCoordenada": sum(1 for e in escolas if e["lat"] is not None),
        "ufs": {},
    }
    for uf, grupo in sorted(por_uf.items()):
        grupo.sort(key=lambda e: (e["mun"], -e["mat"], e["id"]))
        linhas = [[int(e["id"]), e["nome"], int(e["mun"]), *(e[c] for c in CAMPOS[3:])] for e in grupo]
        (pasta / f"{uf}.json").write_text(
            json.dumps({"ano": ano, "escolas": linhas}, ensure_ascii=False, separators=(",", ":")),
            encoding="utf-8",
            newline="\n",
        )
        indice["ufs"][uf] = {"escolas": len(grupo), "comCoordenada": sum(1 for e in grupo if e["lat"] is not None)}
    (pasta / "index.json").write_text(json.dumps(indice, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n")
    territorio.write_text(json.dumps(recorte, ensure_ascii=False, separators=(",", ":")), encoding="utf-8", newline="\n")
    return indice


def construir(ano: int, matriculas: Path, catalogo: list[Path], destino: Path, territorio: Path) -> dict:
    escolas = ler_matriculas(matriculas)
    descartes = localizar(escolas, ler_catalogo(catalogo))
    atuais = json.loads(territorio.read_text(encoding="utf-8"))
    indice = gravar(ano, escolas, municipios(escolas, atuais), destino, territorio)
    indice["coordenadasDescartadas"] = descartes
    return indice
