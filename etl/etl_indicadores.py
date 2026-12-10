"""
ETL de exemplo — carregamento de indicadores principais
Em produção: integrar com basedosdados e agendamento.
"""
import json
from pathlib import Path

def main():
    data_path = Path(__file__).parent.parent / "data" / "indicadores_principais.json"
    print(f"Dados carregados de: {data_path}")
    with open(data_path) as f:
        data = json.load(f)
    print(f"Matrículas Básica 2025: {data['overview']['educacao_basica_matriculas_2025']:,}")
    print(f"Matrículas Superior 2025: {data['overview']['educacao_superior_matriculas_2025']:,}")
    print("ETL de exemplo concluído. Em produção, conectar a Base dos Dados ou microdados INEP.")

if __name__ == "__main__":
    main()
