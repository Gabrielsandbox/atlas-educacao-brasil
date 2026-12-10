"""
Pipeline ETL real — Atlas do Mercado de Educação no Brasil
Conecta à Base dos Dados (BigQuery) para atualização automática.

Requisitos:
  pip install basedosdados pandas google-cloud-bigquery
  gcloud auth application-default login
  Configurar billing_project_id no ambiente ou no código.
"""

import os
import pandas as pd
from pathlib import Path
import basedosdados as bd

# Configuração
BILLING_PROJECT = os.getenv("GCP_BILLING_PROJECT", "seu-projeto-gcp")  # Altere aqui
OUTPUT_DIR = Path(__file__).parent.parent / "data"
OUTPUT_DIR.mkdir(exist_ok=True)

def extrair_censo_superior_uf(ano: int = 2024) -> pd.DataFrame:
    """Extrai matrículas do Censo Superior por UF e modalidade via Base dos Dados."""
    query = f"""
    SELECT
      ano,
      sigla_uf AS uf,
      CASE 
        WHEN modalidade_ensino = 'A distância' THEN 'EaD'
        WHEN modalidade_ensino = 'Presencial' THEN 'Presencial'
        ELSE 'Outros'
      END AS modalidade,
      SUM(qt_matriculas) AS matriculas,
      SUM(qt_ingressantes) AS ingressantes,
      COUNT(DISTINCT id_ies) AS qtd_ies
    FROM `basedosdados.br_inep_censo_educacao_superior.curso`
    WHERE ano = {ano}
    GROUP BY 1, 2, 3
    ORDER BY matriculas DESC
    """
    print(f"[ETL] Extraindo Censo Superior {ano} por UF...")
    try:
        df = bd.read_sql(query, billing_project_id=BILLING_PROJECT)
        return df
    except Exception as e:
        print(f"[ETL] Erro BigQuery: {e}")
        print("[ETL] Verifique billing_project_id e autenticação GCP.")
        return pd.DataFrame()

def extrair_censo_escolar_uf(ano: int = 2024) -> pd.DataFrame:
    """Extrai resumo do Censo Escolar por UF."""
    query = f"""
    SELECT
      ano,
      sigla_uf AS uf,
      rede,
      SUM(qt_matriculas) AS matriculas,
      COUNT(DISTINCT id_escola) AS qtd_escolas
    FROM `basedosdados.br_inep_censo_escolar.escola`
    WHERE ano = {ano}
    GROUP BY 1, 2, 3
    """
    print(f"[ETL] Extraindo Censo Escolar {ano} por UF...")
    try:
        return bd.read_sql(query, billing_project_id=BILLING_PROJECT)
    except Exception as e:
        print(f"[ETL] Erro: {e}")
        return pd.DataFrame()

def extrair_ideb() -> pd.DataFrame:
    """Exemplo de extração de IDEB (ajuste tabela conforme Base dos Dados)."""
    query = """
    SELECT
      ano,
      sigla_uf AS uf,
      etapa,
      ideb
    FROM `basedosdados.br_inep_ideb.uf`  -- verificar nome real da tabela
    WHERE ano >= 2021
    """
    try:
        return bd.read_sql(query, billing_project_id=BILLING_PROJECT)
    except Exception as e:
        print(f"[ETL] IDEB: {e}")
        return pd.DataFrame()

def salvar(df: pd.DataFrame, nome: str):
    if df.empty:
        print(f"[ETL] Sem dados para {nome}")
        return
    path = OUTPUT_DIR / f"{nome}.parquet"
    df.to_parquet(path, index=False)
    df.to_csv(OUTPUT_DIR / f"{nome}.csv", index=False)
    print(f"[ETL] Salvo {path} ({len(df)} linhas)")

def pipeline_completo():
    print("=== Pipeline Atlas Educação — Base dos Dados / BigQuery ===")
    print(f"Billing project: {BILLING_PROJECT}")
    
    df_sup = extrair_censo_superior_uf(2024)
    salvar(df_sup, "censo_superior_uf_2024")
    
    df_esc = extrair_censo_escolar_uf(2024)
    salvar(df_esc, "censo_escolar_uf_2024")
    
    # IDEB e outros podem ser adicionados conforme tabelas disponíveis
    print("=== Pipeline concluído ===")
    print("Próximo: agendar via Cloud Scheduler, GitHub Actions ou Prefect.")

if __name__ == "__main__":
    pipeline_completo()
