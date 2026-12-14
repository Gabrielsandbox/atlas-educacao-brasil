"""Séries do IBGE que o app lê de arquivo: nascimentos por município e IPCA de educação.

As duas vêm da API de agregados (https://servicodados.ibge.gov.br/api/docs/agregados):

- tabela 2612, Estatísticas do Registro Civil: nascidos vivos ocorridos no ano, por
  município de residência da mãe;
- tabela 7060, IPCA: variação mensal e acumulada em 12 meses do grupo Educação e dos
  subitens de cursos regulares, para o Brasil e para as 16 áreas pesquisadas.
"""

from __future__ import annotations

import json
import time
import urllib.request
from pathlib import Path

API = "https://servicodados.ibge.gov.br/api/v3/agregados"

UFS = [11, 12, 13, 14, 15, 16, 17, 21, 22, 23, 24, 25, 26, 27, 28, 29, 31, 32, 33, 35, 41, 42, 43, 50, 51, 52, 53]

# Categoria da classificação 315 (geral, grupo, subgrupo, item e subitem) -> chave no arquivo.
ITENS = {
    "7169": ("geral", "Índice geral"),
    "7766": ("educacao", "Educação"),
    "12427": ("regulares", "Cursos regulares"),
    "7769": ("creche", "Creche"),
    "47663": ("pre", "Pré-escola"),
    "107671": ("fundamental", "Ensino fundamental"),
    "107672": ("medio", "Ensino médio"),
    "107673": ("superior", "Ensino superior"),
    "107674": ("pos", "Pós-graduação"),
    "47664": ("eja", "Educação de jovens e adultos"),
    "47665": ("tecnico", "Curso técnico"),
}


def _get(url: str) -> list[dict]:
    erro: Exception | None = None
    for espera in (0, 5, 20):
        time.sleep(espera)
        try:
            with urllib.request.urlopen(url, timeout=120) as resposta:
                return json.load(resposta)
        except (OSError, ValueError) as falha:  # a API do IBGE cai e demora com frequência
            erro = falha
    raise SystemExit(f"IBGE não respondeu: {erro}")


def _valor(texto: str) -> float | None:
    try:
        return float(texto)
    except (TypeError, ValueError):
        return None  # "-", "..." e "X" são ausência de dado no SIDRA


def nascimentos(inicio: int, fim: int) -> dict:
    anos = list(range(inicio, fim + 1))
    municipios: dict[str, list[int | None]] = {}
    periodos = "|".join(str(ano) for ano in anos)
    # Um estado por consulta: o país inteiro de uma vez estoura o tempo da API.
    for uf in UFS:
        dados = _get(f"{API}/2612/periodos/{periodos}/variaveis/218?localidades=N6[N3[{uf}]]&classificacao=235[0]|2[0]|240[0]|237[0]|238[0]")
        for serie in dados[0]["resultados"][0]["series"]:
            valores = [_valor(serie["serie"].get(str(ano))) for ano in anos]
            municipios[serie["localidade"]["id"]] = [None if valor is None else int(valor) for valor in valores]
    return {
        "fonte": "IBGE, Estatísticas do Registro Civil, tabela 2612: nascidos vivos ocorridos no ano, por município de residência da mãe",
        "anos": anos,
        "municipios": dict(sorted(municipios.items())),
    }


def ipca(meses: int) -> dict:
    categorias = ",".join(ITENS)
    dados = _get(f"{API}/7060/periodos/-{meses}/variaveis/63|2265?localidades=N1[all]|N7[all]|N6[all]&classificacao=315[{categorias}]")
    nomes = {"63": "mensal", "2265": "acum12"}
    periodos: list[str] = []
    areas: dict[str, dict] = {}
    for variavel in dados:
        chave = nomes[variavel["id"]]
        for resultado in variavel["resultados"]:
            (categoria,) = resultado["classificacoes"][0]["categoria"].keys()
            item = ITENS[categoria][0]
            for serie in resultado["series"]:
                local = serie["localidade"]
                if not periodos:
                    periodos = sorted(serie["serie"])
                area = areas.setdefault(local["id"], {"id": local["id"], "nome": local["nome"], "nivel": local["nivel"]["id"], "mensal": {}, "acum12": {}})
                area[chave][item] = [_valor(serie["serie"].get(periodo)) for periodo in periodos]
    return {
        "fonte": "IBGE, IPCA, tabela 7060: variação mensal e acumulada em 12 meses",
        "meses": [f"{periodo[:4]}-{periodo[4:]}" for periodo in periodos],
        "itens": [{"id": chave, "nome": nome} for chave, nome in ITENS.values()],
        "areas": list(areas.values()),
    }


def gravar(destino: Path, dados: dict) -> None:
    destino.write_text(json.dumps(dados, ensure_ascii=False, separators=(",", ":")), encoding="utf-8", newline="\n")
