# Modelo de dados

O schema está em `supabase/migrations/`. Este documento explica as decisões; a definição exata é o SQL.

## Referência de mercado

- **data_sources**: catálogo das fontes (INEP, FNDE, IBGE…).
- **territories**: `BR` e as 27 unidades da federação.
- **indicators**: definição de cada indicador (slug, nome, segmento, unidade, fonte).
- **observations**: um valor por indicador, território, ano e dimensão.

A dimensão é o corte dentro do indicador: `total`, `publica`, `privada`, `ead`, `presencial`, `anos_iniciais` e assim por diante. Um indicador novo ou um corte novo não exige mudança de schema.

Cada observação carrega um `status`:

| Status | Significado |
|---|---|
| `oficial` | Valor publicado pela fonte. |
| `aproximado` | Arredondado ou em ordem de grandeza. |
| `estimativa` | Projeção da própria fonte, sem fechamento. |
| `reconstrucao` | Série remontada de notas estatísticas antigas. |

## Feed

- **feed_sources**: feeds RSS lidos pela ingestão.
- **stories**: um assunto, que agrupa matérias de fontes diferentes sobre o mesmo fato. Tem busca textual em português (`search`).
- **articles**: uma matéria de uma fonte, ligada ao assunto. A URL é única.
- **feed_runs**: registro de cada execução da ingestão.

## Usuário

- **institution_profiles**: a ficha da instituição. É o caso concreto de onde saem lugar, ações, marketing e ferramentas.
- **agent_memory**: o dossiê que o assistente monta com o que o usuário conta (fatos, prioridades, decisões em aberto).
- **chat_threads**: conversas com o assistente, uma linha por conversa, com as mensagens em jsonb.
- **plan_intents**: plano escolhido, à espera de um provedor de pagamento.
- **saved_stories**: assuntos que o usuário guardou. O nome de exibição fica nos metadados do Supabase Auth.

O recorte municipal (5.571 municípios, Censo Escolar 2025 e Censo Demográfico 2022) ainda não está no banco: é o arquivo `src/data/territorio.json`, lido só no servidor.

## Dados da instituição (integrações)

- **integrations** e **integration_keys**: cada sistema ligado à conta e a chave da API dele. A chave fica só como hash.
- **school_classes**, **school_enrollments**, **school_leads**, **school_invoices**: turmas, matrículas, interessados e cobranças enviados pelo sistema da instituição. Nenhuma tem nome, documento ou contato: a pessoa é só o id do sistema de origem.

Os dados entram pela função `ingest_records`, chamada pela rota `/api/v1`. A função `school_data_summary` devolve os agregados que a tela Dados da escola e o assistente usam.

## Uso do assistente

- **ai_usage**: uma linha por pergunta, com modelo, chamadas, tokens de entrada, de saída e de cache, e o custo em dólar. Enquanto a pergunta está aberta, o custo é uma reserva.
- **ai_limits**: linha única com os tetos (gasto mensal por conta, gasto mensal de todas as contas, perguntas por dia) e o hash do segredo do servidor.

Nenhum papel da API lê ou grava essas duas tabelas. O app usa as funções `ai_usage_begin`, `ai_usage_finish` (exigem o segredo do servidor) e `ai_usage_summary` (devolve à própria conta o percentual usado e as contagens, sem valor em dólar). A função `school_data_query` devolve ao assistente contagens e somas dos dados integrados no corte pedido.

## Acesso

Todas as tabelas têm RLS. O papel `anon` não lê nada. Usuários autenticados leem os dados de referência e o feed e só leem e alteram as próprias linhas nas tabelas de usuário. O pipeline escreve os dados de referência com a conexão direta do Postgres; a Edge Function escreve o feed como `service_role`.

## Atualização

- Indicadores: `data/curated/atlas.json` → pipeline → banco. Os dados do INEP saem uma vez por ano.
- Feed: a cada 20 minutos, pelo pg_cron.

## Arquivos gerados pelo pipeline

Além do banco, o app lê quatro conjuntos de `src/data/`, todos gerados por `pipeline/atlas_pipeline` e nunca editados à mão:

| Arquivo | Conteúdo | Fonte | Comando |
|---|---|---|---|
| `escolas/<UF>.json` e `escolas/index.json` | Uma linha por escola com matrícula: código INEP, nome, município, rede, matrícula por etapa, tempo integral, latitude e longitude | INEP, microdados do Censo Escolar 2025 (Tabela_Matricula) e Catálogo de Escolas | `escolas` |
| `territorio.json` | Soma das escolas por município, com a população do Censo Demográfico 2022 | os mesmos, mais IBGE tabela 9514 | `escolas` |
| `nascimentos.json` | Nascidos vivos por município e ano, de 2015 a 2025 | IBGE, Registro Civil, tabela 2612 | `ibge` |
| `ipca-educacao.json` | Variação mensal e em 12 meses das mensalidades por etapa, no Brasil e em 16 áreas | IBGE, IPCA, tabela 7060 | `ibge` |

A ficha da instituição ganhou a coluna opcional `inep_code`, que liga a conta à escola no Censo Escolar.
