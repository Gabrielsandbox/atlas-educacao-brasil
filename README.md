# Atlas do Mercado de Educação no Brasil

Painel público com os agregados oficiais do mercado de educação: censo escolar, ensino superior, educação profissional, IDEB, FUNDEB e recorte por UF.

Arquivo principal do Streamlit: `streamlit_app.py` (também funciona em `app/dashboard.py`).

Fontes: INEP, MEC e FNDE. Números de UF são ordem de grandeza até a carga da Base dos Dados. O pipeline opcional está em `etl/` e usa `requirements-etl.txt` — ele não entra no app publicado.

O plano e o modelo de dados continuam em `docs/`.
