# Atlas do Mercado de Educação no Brasil

Ambiente de referência para dados, indicadores, censos e análises de tendência do mercado de educação brasileiro.  
Cobre Educação Básica, Ensino Superior, Educação Profissional, Indicadores de Qualidade e Financiamento.

## Visão

Ser a fonte preferencial (e no futuro oficial) de pesquisas e análises sobre o mercado de educação no Brasil.

## Como rodar localmente

```bash
cd atlas_educacao
pip install -r requirements.txt
streamlit run app/dashboard.py
```

## Pipelines reais (Base dos Dados / BigQuery)

O arquivo `etl/pipeline_basedosdados.py` conecta à Base dos Dados para atualização automática.

### Configuração

1. Crie um projeto no Google Cloud Platform.
2. Ative o BigQuery e configure billing.
3. Autentique: `gcloud auth application-default login`
4. Defina a variável de ambiente:
   ```bash
   export GCP_BILLING_PROJECT="seu-projeto-gcp"
   ```
5. Execute:
   ```bash
   python etl/pipeline_basedosdados.py
   ```

O pipeline extrai dados por UF (Censo Superior e Censo Escolar). Expanda as queries para municípios, IDEB, PNP e FNDE conforme necessário.

### Atualização automática

- Cloud Scheduler + Cloud Functions
- GitHub Actions (scheduled workflow)
- Prefect / Airflow

## Publicar o dashboard

### Streamlit Community Cloud (recomendado — gratuito)

1. Suba o repositório para o GitHub.
2. Acesse [share.streamlit.io](https://share.streamlit.io).
3. Conecte o repositório e aponte para `app/dashboard.py`.
4. O arquivo `.streamlit/config.toml` já define o tema navy/cyan.

### Alternativas

- Docker + qualquer cloud
- Streamlit on Render / Railway / Fly.io

## Estrutura

```
atlas_educacao/
├── app/dashboard.py          # Dashboard interativo
├── data/                     # Dados agregados + catálogo
├── etl/
│   ├── pipeline_basedosdados.py   # Pipeline real BigQuery
│   └── etl_indicadores.py
├── docs/                     # Plano e modelo de dados
├── .streamlit/config.toml    # Tema visual
└── requirements.txt
```

## Fontes

- INEP (Censos, IDEB, ENEM)
- Base dos Dados (harmonização + BigQuery)
- FNDE (FUNDEB, FIES, PDDE)
- Plataforma Nilo Peçanha (Educação Profissional Federal)
- IBGE

Todos os dados são oficiais e abertos. Cite sempre a fonte original.

## Status

MVP completo com:
- Dashboard profissional e interativo
- Séries históricas e KPIs oficiais
- Seções de Educação Profissional e Financiamento
- Visualizações por UF
- Pipeline ETL pronto para Base dos Dados
- Configuração de deploy

Pronto para evolução com dados municipais, mapas choropleth completos e atualização automática.
