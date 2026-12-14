# Atlas do Mercado de Educação no Brasil

> Plano escrito antes da primeira versão do app. Serve de registro de intenção: a arquitetura em uso está no README e em `docs/modelo_dados.md`.

**Visão**: Criar o ambiente de referência nacional para dados, indicadores, censos e análises de tendências do mercado de educação brasileiro — cobrindo Educação Básica, Ensino Superior, Educação Profissional e Tecnológica, e segmentos correlatos.

**Posicionamento inicial**: Agregador e analisador de fontes oficiais e de qualidade, com visualizações claras, séries históricas e insights de mercado. Meta de médio/longo prazo: tornar-se fonte oficial de pesquisas sobre o mercado de educação.

**Data de início da estruturação**: Dezembro 2026

---

## 1. Segmentos Cobertos

| Segmento | Principais Indicadores | Fontes Principais |
|----------|------------------------|-------------------|
| **Educação Básica** (Creche, Fundamental, Médio) | Matrículas, escolas, docentes, infraestrutura, rendimento, distorção idade-série | Censo Escolar (INEP), IDEB, SAEB |
| **Educação Superior** | Matrículas, ingressantes, concluintes, IES, cursos, presencial/EaD/semipresencial, docentes | Censo da Educação Superior (INEP) |
| **Educação Profissional e Tecnológica** | Matrículas na Rede Federal, cursos técnicos, eficiência acadêmica | Plataforma Nilo Peçanha (PNP/MEC), Censo Escolar |
| **Educação de Jovens e Adultos (EJA)** | Matrículas, modalidades | Censo Escolar |
| **Indicadores de Qualidade e Avaliação** | IDEB, notas ENEM, SAEB, Enade | INEP |
| **Financiamento e Recursos** | FUNDEB, FIES, PROUNI, PDDE, PNAE | FNDE, MEC |
| **Mercado Privado** | Concentração de mercado, mensalidades, captação, evasão, porte das IES | Censo Superior + análises ABMES/Semesp/Hoper |
| **Demografia Educacional** | Escolaridade da população, frequência escolar | IBGE (Censo Demográfico, PNAD Contínua) |

---

## 2. Catálogo de Fontes de Dados (Prioritárias)

### Fontes Oficiais Primárias (INEP)

- **Censo Escolar da Educação Básica**  
  Microdados, Sinopses Estatísticas, Notas Estatísticas.  
  Página: https://www.gov.br/inep/pt-br/acesso-a-informacao/dados-abertos/microdados/censo-escolar  
  Anos disponíveis: ~1995–2025.  
  Formatos: CSV (microdados grandes), Excel/PDF (agregados).

- **Censo da Educação Superior**  
  Microdados, Resumo Técnico, Notas Estatísticas.  
  Página: https://www.gov.br/inep/pt-br/acesso-a-informacao/dados-abertos/microdados/censo-da-educacao-superior  
  Anos: 2010–2025 (recentes com atualizações).  
  Destaque 2025: ~10,6 milhões de matrículas, recorde histórico; EaD ultrapassou presencial.

- **ENEM** (microdados)  
  https://www.gov.br/inep/pt-br/acesso-a-informacao/dados-abertos/microdados/enem

- **IDEB**  
  Indicador principal de qualidade da Educação Básica.

- **Outros**: SAEB, Enade, Encceja, etc.  
  Hub geral de microdados: https://www.gov.br/inep/pt-br/acesso-a-informacao/dados-abertos/microdados

### Agregadores e Facilitadores

- **Base dos Dados** (recomendado para início rápido)  
  - Censo Escolar: https://basedosdados.org/dataset/dae21af4-4b6a-42f4-b94a-4c2061ea9de5  
  - Censo da Educação Superior: https://basedosdados.org/dataset/a3b57cca-ff80-4bf2-8bac-c145109e06a7  
  Acesso via BigQuery, Python (`basedosdados`), R. Dados já harmonizados.

- **Portal Brasileiro de Dados Abertos** (dados.gov.br)  
  Conjuntos do INEP, MEC, FNDE.

- **dadosabertos.mec.gov.br**  
  PROUNI, FIES, PRONATEC, etc.

### Financiamento (FNDE)

- FUNDEB, PDDE, PNAE, FIES, etc.  
  https://www.gov.br/fnde/pt-br/acesso-a-informacao/dados-abertos

### Educação Profissional

- **Plataforma Nilo Peçanha (PNP)**: https://www.gov.br/mec/pt-br/pnp  
  Dados da Rede Federal EPCT. Módulo extrator em CSV.

### Demografia e Complementares

- IBGE: Censo Demográfico (educação), PNAD Contínua, SIDRA.

### Mercado Privado (secundário, para enriquecimento)

- Instituto Semesp (Mapa do Ensino Superior, pesquisas de captação)
- ABMES (publicações "Números do Ensino Superior Privado", pesquisas de mensalidades com Hoper)
- Hoper Educação (precificação)

**Nota LGPD**: Microdados recentes do INEP estão anonimizados/adaptados. Para dados protegidos, existe o Sedap+/Sedap.

---

## 3. Arquitetura Proposta do Ambiente

### Camadas

1. **Coleta (Extract)**  
   - Scripts Python (requests, basedosdados, educabR-like)  
   - Agendamento (cron, Prefect, Airflow ou Automations do Grok)  
   - Armazenamento bruto (S3, GCS ou local/DuckDB inicialmente)

2. **Transformação (Transform)**  
   - Harmonização de séries históricas  
   - Agregações (Brasil, UF, município, rede pública/privada, modalidade)  
   - Cálculo de indicadores derivados (taxas de crescimento, concentração, etc.)  
   - Ferramentas: pandas, polars, dbt, SQL

3. **Armazenamento (Load)**  
   - Data Warehouse: PostgreSQL ou BigQuery (aproveitando Base dos Dados)  
   - Tabelas fato/dimensão por segmento  
   - Cache de agregados para dashboard

4. **Apresentação (Serve)**  
   - Dashboard interativo: Streamlit / Dash / Next.js + Recharts + Mapas  
   - Páginas por segmento  
   - Filtros: ano, região, UF, município, rede, modalidade  
   - Visualizações: séries temporais, mapas, rankings, comparações público vs privado  
   - Exportação de dados e relatórios

### Stack Inicial Sugerida (MVP)

- **Backend/ETL**: Python 3.11+ (pandas, basedosdados, sqlalchemy)
- **Banco**: DuckDB (rápido para análises) ou PostgreSQL
- **Frontend**: Streamlit (rápido de prototipar) ou Next.js
- **Orquestração**: Scripts + Automations ou Prefect
- **Hospedagem**: Vercel/Netlify (frontend) + cloud para dados

---

## 4. Roadmap de Desenvolvimento

### Fase 0 – Estruturação (atual)
- [x] Inventário de fontes
- [ ] Catálogo estruturado de datasets (CSV/JSON)
- [ ] Definição de modelo de dados canônico
- [ ] Setup de repositório e ambiente

### Fase 1 – MVP Dados (próximas semanas)
- Pipeline ETL para Censo da Educação Superior (agregados e principais indicadores)
- Pipeline para Censo Escolar (agregados por UF/rede)
- Dashboard básico com séries históricas de matrículas
- Página de fontes e metodologia

### Fase 2 – Enriquecimento
- Inclusão de IDEB, ENEM agregados
- Dados de financiamento (FUNDEB)
- Educação Profissional (PNP)
- Indicadores de mercado privado (concentração, etc.)

### Fase 3 – Análise e Referência
- Análises de tendência automatizadas
- Relatórios periódicos
- API pública de dados
- Comunidade / contribuições

### Fase 4 – Posicionamento como Referência
- Parcerias, citações, eventualmente reconhecimento oficial

---

## 5. Próximos Passos Imediatos

1. Criar catálogo detalhado de datasets prioritários (com URLs de download, frequência, tamanho estimado).
2. Desenvolver primeiro pipeline ETL usando Base dos Dados para Censo Superior e Censo Escolar.
3. Prototipar dashboard Streamlit com visualizações principais.
4. Definir modelo de dados e dicionário de variáveis.

---

**Observações importantes**

- Microdados são grandes (dezenas de GB por ano em alguns casos). Começar com agregados e Base dos Dados é a estratégia mais eficiente.
- Respeitar licenças (maioria Creative Commons / dados abertos).
- Sempre citar a fonte original (INEP, IBGE, etc.).
- Atualizações anuais: monitorar calendário de divulgação do INEP.

Este documento será atualizado conforme o projeto evolui.
