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

O recorte municipal (5.570 municípios, Censo Escolar 2024 e Censo Demográfico 2022) ainda não está no banco: é o arquivo `src/data/territorio.json`, lido só no servidor.

## Acesso

Todas as tabelas têm RLS. O papel `anon` não lê nada. Usuários autenticados leem os dados de referência e o feed e só leem e alteram as próprias linhas nas tabelas de usuário. O pipeline escreve os dados de referência com a conexão direta do Postgres; a Edge Function escreve o feed como `service_role`.

## Atualização

- Indicadores: `data/curated/atlas.json` → pipeline → banco. Os dados do INEP saem uma vez por ano.
- Feed: a cada 20 minutos, pelo pg_cron.
