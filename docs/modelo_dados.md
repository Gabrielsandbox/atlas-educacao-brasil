# Modelo de Dados — Atlas Educação

## Entidades principais

### Dimensões
- **tempo**: ano
- **territorio**: Brasil, região, UF, município
- **rede**: pública (federal, estadual, municipal), privada
- **modalidade**: presencial, EaD, semipresencial
- **etapa**: creche, pré-escola, fundamental AI/AF, médio, superior, profissional
- **organizacao_academica**: universidade, centro universitário, faculdade, IF/Cefet (superior)

### Fatos principais
- **matriculas**: quantidade por dimensão + ano
- **ingressantes / concluintes**
- **ies / escolas / cursos / docentes**
- **ideb**: nota por etapa + ano + território
- **financiamento**: valores FUNDEB, FIES etc.

## Pipeline ETL recomendado

1. Extração via Base dos Dados (`basedosdados` Python) ou download oficial INEP.
2. Transformação: padronização de nomes de colunas, agregações, cálculo de taxas de crescimento e participação.
3. Carga em DuckDB/PostgreSQL (tabelas particionadas por ano).
4. Camada semântica para o dashboard (views agregadas).

## Atualização
- Anual após divulgação oficial do INEP (geralmente final do ano / início do seguinte).
