"""Linha de comando: python -m atlas_pipeline <comando>."""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

from . import basedosdados, curated, escolas, ibge, sql

REPO = Path(__file__).resolve().parents[2]


def _emit(text: str, out: Path | None, apply: bool) -> None:
    if out:
        out.write_text(text, encoding="utf-8", newline="\n")
        print(f"SQL gravado em {out}", file=sys.stderr)
    if apply:
        sql.apply(text)
        print("SQL aplicado no banco.", file=sys.stderr)
    if not out and not apply:
        sys.stdout.write(text)


def seed(args: argparse.Namespace) -> None:
    data = curated.load()
    statements = [
        sql.upsert_sources(data["sources"]),
        sql.upsert_feed_sources(data["feed_sources"]),
        sql.upsert_territories(data["territories"]),
        sql.upsert_indicators(data["indicators"]),
        sql.upsert_observations(curated.observations(data)),
    ]
    _emit(sql.script(statements, "Dados de referência do Atlas (data/curated/atlas.json)."), args.out, args.apply)


def sync_basedosdados(args: argparse.Namespace) -> None:
    rows = basedosdados.extract(args.year)
    if not rows:
        raise SystemExit("A Base dos Dados não devolveu linhas.")
    text = sql.script([sql.upsert_observations(rows)], f"Agregados por UF da Base dos Dados, ano {args.year}.")
    _emit(text, args.out, args.apply)


def build_escolas(args: argparse.Namespace) -> None:
    indice = escolas.construir(
        args.year,
        args.matriculas,
        sorted(args.catalogo.glob("*.csv")),
        REPO / "src" / "data" / "escolas",
        REPO / "src" / "data" / "territorio.json",
    )
    resumo = {chave: indice[chave] for chave in ("ano", "escolas", "matriculas", "comCoordenada", "coordenadasDescartadas")}
    print(resumo, file=sys.stderr)


def build_ibge(args: argparse.Namespace) -> None:
    dados = REPO / "src" / "data"
    nascimentos = ibge.nascimentos(args.since, args.until)
    ibge.gravar(dados / "nascimentos.json", nascimentos)
    ipca = ibge.ipca(args.months)
    ibge.gravar(dados / "ipca-educacao.json", ipca)
    print({"nascimentos": [nascimentos["anos"][0], nascimentos["anos"][-1], len(nascimentos["municipios"])], "ipca": [ipca["meses"][0], ipca["meses"][-1], len(ipca["areas"])]}, file=sys.stderr)


def main() -> None:
    parser = argparse.ArgumentParser(prog="atlas_pipeline", description=__doc__)
    commands = parser.add_subparsers(required=True)

    def common(command: argparse.ArgumentParser) -> None:
        command.add_argument("--out", type=Path, help="grava o SQL neste arquivo")
        command.add_argument("--apply", action="store_true", help="aplica no banco de DATABASE_URL")

    seed_command = commands.add_parser("seed", help="carrega data/curated/atlas.json")
    common(seed_command)
    seed_command.set_defaults(run=seed)

    bd_command = commands.add_parser("basedosdados", help="extrai agregados por UF da Base dos Dados")
    bd_command.add_argument("--year", type=int, required=True)
    common(bd_command)
    bd_command.set_defaults(run=sync_basedosdados)

    escolas_command = commands.add_parser("escolas", help="gera src/data/escolas e src/data/territorio.json do Censo Escolar")
    escolas_command.add_argument("--year", type=int, required=True)
    escolas_command.add_argument("--matriculas", type=Path, required=True, help="Tabela_Matricula_<ano>.csv dos microdados")
    escolas_command.add_argument("--catalogo", type=Path, required=True, help="pasta com os CSV do Catálogo de Escolas, um por região")
    escolas_command.set_defaults(run=build_escolas)

    ibge_command = commands.add_parser("ibge", help="gera src/data/nascimentos.json e src/data/ipca-educacao.json")
    ibge_command.add_argument("--since", type=int, default=2015, help="primeiro ano dos nascimentos")
    ibge_command.add_argument("--until", type=int, required=True, help="último ano dos nascimentos")
    ibge_command.add_argument("--months", type=int, default=37, help="meses de IPCA, contando do mais recente")
    ibge_command.set_defaults(run=build_ibge)

    args = parser.parse_args()
    args.run(args)


if __name__ == "__main__":
    main()
