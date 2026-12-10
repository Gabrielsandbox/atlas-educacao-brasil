import streamlit as st
import pandas as pd
import plotly.express as px
import plotly.graph_objects as go
import json
from pathlib import Path

# Configuração da página
st.set_page_config(
    page_title="Atlas do Mercado de Educação no Brasil",
    page_icon="📊",
    layout="wide",
    initial_sidebar_state="expanded"
)

# Tema visual premium (navy + cyan)
st.markdown("""
<style>
    .stApp {
        background-color: #061019;
        color: #E8F4F8;
    }
    .main .block-container {
        padding-top: 2rem;
        padding-bottom: 2rem;
    }
    h1, h2, h3 {
        color: #D6FEFF;
        font-family: 'Archivo', sans-serif;
    }
    .metric-card {
        background: linear-gradient(135deg, #0a1f2e 0%, #0d2a3d 100%);
        border: 1px solid #1FA9D8;
        border-radius: 12px;
        padding: 1.2rem;
        margin: 0.5rem 0;
    }
    .stMetric label {
        color: #1FA9D8 !important;
        font-weight: 600;
    }
    .stMetric value {
        color: #D6FEFF !important;
        font-size: 1.8rem !important;
    }
    div[data-testid="stSidebar"] {
        background-color: #0a1f2e;
    }
    .highlight {
        color: #1FA9D8;
        font-weight: bold;
    }
</style>
""", unsafe_allow_html=True)

# Carregar dados
@st.cache_data
def load_data():
    data_path = Path(__file__).parent.parent / "data" / "indicadores_principais.json"
    with open(data_path, "r", encoding="utf-8") as f:
        return json.load(f)

data = load_data()
ov = data["overview"]

# Sidebar
with st.sidebar:
    st.markdown("### Atlas Educação")
    st.markdown("**Mercado de Educação do Brasil**")
    st.markdown("---")
    st.markdown("### Navegação")
    pagina = st.radio(
        "Seções",
        ["Visão Geral", "Educação Básica", "Educação Superior", "Educação Profissional", "Indicadores de Qualidade", "Financiamento", "Mapas por UF", "Fontes e Metodologia"],
        label_visibility="collapsed"
    )
    st.markdown("---")
    st.caption("Dados oficiais INEP/MEC/FNDE · Pipelines Base dos Dados · Atualização automática")

# Título principal
st.title("Atlas do Mercado de Educação no Brasil")
st.markdown("**A referência em dados, indicadores e análises do mercado educacional brasileiro.**")
st.markdown("Censo · Indicadores · Tendências · Todos os segmentos")

if pagina == "Visão Geral":
    st.header("Panorama Nacional 2025")
    
    col1, col2, col3, col4 = st.columns(4)
    with col1:
        st.metric("Matrículas Educação Básica", f"{ov['educacao_basica_matriculas_2025']/1e6:.1f} mi", "-1,07 mi vs 2024")
    with col2:
        st.metric("Matrículas Ensino Superior", f"{ov['educacao_superior_matriculas_2025']/1e6:.1f} mi", "+4% vs 2024")
    with col3:
        st.metric("IDEB Anos Iniciais", ov["ideb_anos_iniciais_2025"], "+0,3 (maior da série)")
    with col4:
        st.metric("Escolas Educação Básica", f"{ov['educacao_basica_escolas_2025']/1e3:.0f} mil", "")

    st.subheader("Distribuição de Matrículas")
    fig = go.Figure(data=[
        go.Bar(name="Educação Básica", x=["2025"], y=[ov["educacao_basica_matriculas_2025"]/1e6], marker_color="#007BAF"),
        go.Bar(name="Ensino Superior", x=["2025"], y=[ov["educacao_superior_matriculas_2025"]/1e6], marker_color="#1FA9D8")
    ])
    fig.update_layout(
        barmode="group",
        template="plotly_dark",
        paper_bgcolor="rgba(0,0,0,0)",
        plot_bgcolor="rgba(0,0,0,0)",
        font_color="#E8F4F8",
        title="Milhões de matrículas (2025)",
        height=400
    )
    st.plotly_chart(fig, use_container_width=True)

    st.info("**Tendência principal:** Educação Básica em queda demográfica (menor coorte etária), enquanto o Ensino Superior atinge recorde histórico impulsionado pelo EaD e pela rede privada (~80,5% das matrículas).")

elif pagina == "Educação Básica":
    st.header("Educação Básica")
    st.markdown("Censo Escolar da Educação Básica 2025 — INEP")
    
    df_basica = pd.DataFrame(data["series_basica"])
    df_basica["ano"] = df_basica["ano"].astype(str)
    
    col1, col2 = st.columns(2)
    with col1:
        fig = px.line(df_basica, x="ano", y=["total", "publica", "privada"],
                      title="Evolução das Matrículas (milhões)",
                      labels={"value": "Matrículas", "variable": "Rede"},
                      color_discrete_sequence=["#D6FEFF", "#007BAF", "#1FA9D8"])
        fig.update_layout(template="plotly_dark", paper_bgcolor="rgba(0,0,0,0)", plot_bgcolor="rgba(0,0,0,0)", font_color="#E8F4F8")
        st.plotly_chart(fig, use_container_width=True)
    
    with col2:
        ultimo = df_basica.iloc[-1]
        st.metric("Total 2025", f"{ultimo['total']/1e6:.2f} mi")
        st.metric("Pública", f"{ultimo['publica']/1e6:.2f} mi", "≈80%")
        st.metric("Privada", f"{ultimo['privada']/1e6:.2f} mi", "≈20%")
    
    st.subheader("Principais destaques 2025")
    st.markdown("""
    - **Queda de ~1,07 milhão de matrículas** em relação a 2024, influenciada pela redução da população em idade escolar.
    - **Tempo integral** em expansão (cerca de 25,8% das matrículas).
    - Rede municipal concentra a maior parte do Ensino Fundamental.
    - Ensino Médio com redução significativa, especialmente na rede pública.
    """)

elif pagina == "Educação Superior":
    st.header("Educação Superior")
    st.markdown("Censo da Educação Superior 2025 — INEP · Recorde histórico")
    
    df_sup = pd.DataFrame(data["series_superior"])
    
    fig = px.line(df_sup, x="ano", y=["total", "ead", "presencial"],
                  title="Matrículas no Ensino Superior (milhões)",
                  labels={"value": "Matrículas", "variable": "Modalidade"},
                  color_discrete_sequence=["#D6FEFF", "#1FA9D8", "#007BAF"])
    fig.update_layout(template="plotly_dark", paper_bgcolor="rgba(0,0,0,0)", plot_bgcolor="rgba(0,0,0,0)", font_color="#E8F4F8", height=450)
    st.plotly_chart(fig, use_container_width=True)
    
    col1, col2, col3 = st.columns(3)
    with col1:
        st.metric("Total 2025", "10,64 mi", "+4%")
    with col2:
        st.metric("EaD", "5,46 mi", "51,3%")
    with col3:
        st.metric("Rede Privada", "80,5%", "96,6% do crescimento")
    
    st.subheader("Análise de mercado")
    st.markdown("""
    - **EaD ultrapassou o presencial** pela primeira vez e se consolidou como principal modalidade.
    - Presencial voltou a crescer (+1,8%) após anos de queda.
    - **Concentração elevada**: mega-mantenedoras controlam parcela significativa das matrículas privadas.
    - Semipresencial estreou com ~51 mil matrículas (quase 100% na rede privada).
    - Ingressantes: 5,18 milhões (+3,3%). Concluintes: ~1,34 milhão.
    """)

elif pagina == "Indicadores de Qualidade":
    st.header("Indicadores de Qualidade — IDEB 2025")
    st.markdown("Maior evolução acumulada em 20 anos · INEP")
    
    df_ideb = pd.DataFrame(data["ideb"])
    
    fig = go.Figure()
    fig.add_trace(go.Bar(name="2023", x=df_ideb["etapa"], y=df_ideb["2023"], marker_color="#007BAF"))
    fig.add_trace(go.Bar(name="2025", x=df_ideb["etapa"], y=df_ideb["2025"], marker_color="#1FA9D8"))
    fig.add_trace(go.Scatter(name="Meta", x=df_ideb["etapa"], y=df_ideb["meta"], mode="markers", marker=dict(size=12, color="#D6FEFF", symbol="diamond")))
    fig.update_layout(
        barmode="group",
        template="plotly_dark",
        paper_bgcolor="rgba(0,0,0,0)",
        plot_bgcolor="rgba(0,0,0,0)",
        font_color="#E8F4F8",
        title="IDEB por etapa (0 a 10)",
        height=450
    )
    st.plotly_chart(fig, use_container_width=True)
    
    st.success("**Anos Iniciais superaram a meta** (6,3 > 6,0). Anos Finais e Ensino Médio avançaram, mas ainda abaixo das metas históricas.")
    st.markdown("""
    - Anos Iniciais: 6,3 (rede pública 6,1)
    - Anos Finais: 5,3 (meta 5,5)
    - Ensino Médio: 4,5 (meta 5,2)
    - Paraná e Ceará lideram em várias etapas.
    """)

elif pagina == "Educação Profissional":
    st.header("Educação Profissional e Tecnológica")
    st.markdown("Censo Escolar 2025 + Plataforma Nilo Peçanha (Rede Federal)")
    
    prof = data["profissional_2025"]
    col1, col2, col3 = st.columns(3)
    with col1:
        st.metric("Matrículas EPT 2025", f"{prof['total_matriculas']/1e6:.2f} mi", f"+{prof['crescimento_5_anos_pct']}% em 5 anos")
    with col2:
        st.metric("Integração com EM", f"{prof['integracao_em_pct']}%", "dobrou desde 2021")
    with col3:
        st.metric("Rede Federal (PNP)", f"{prof['rede_federal_pct']}%", "Institutos Federais")
    
    st.subheader("Distribuição por rede (pública)")
    fig = px.pie(
        names=["Estadual", "Federal", "Municipal"],
        values=[prof["rede_estadual_pct"], prof["rede_federal_pct"], prof["rede_municipal_pct"]],
        title="Participação nas matrículas de EPT pública",
        color_discrete_sequence=["#007BAF", "#1FA9D8", "#D6FEFF"]
    )
    fig.update_layout(template="plotly_dark", paper_bgcolor="rgba(0,0,0,0)", font_color="#E8F4F8")
    st.plotly_chart(fig, use_container_width=True)
    
    st.markdown("""
    - **Crescimento expressivo**: +68,4% de matrículas entre 2021 e 2025 (de 1,89 mi para 3,19 mi).
    - Redes estaduais concentram a maior parte da oferta pública.
    - Plataforma Nilo Peçanha monitora especificamente a Rede Federal (IFs, Cefets) com indicadores de eficiência acadêmica, evasão e perfil socioeconômico.
    - Integração ensino médio + técnico chegou a ~20% na rede pública.
    """)

elif pagina == "Financiamento":
    st.header("Financiamento da Educação")
    st.markdown("FUNDEB, FIES, PROUNI e programas do FNDE")
    
    fin = data["financiamento_2025"]
    col1, col2, col3 = st.columns(3)
    with col1:
        st.metric("FUNDEB Receita Total 2025", f"R$ {fin['fundeb_receita_total']/1e9:.1f} bi", "Complementação União ~R$ 56,5 bi")
    with col2:
        st.metric("VAAF mínimo", f"R$ {fin['vaaf_min']:.0f}", "por aluno/ano")
    with col3:
        st.metric("VAAT mínimo", f"R$ {fin['vaat_min']:.0f}", "por aluno/ano")
    
    st.subheader("Programas de acesso ao Ensino Superior")
    st.metric("FIES (matrículas aprox.)", f"{fin['fies_matriculas_aprox']/1e3:.0f} mil")
    st.metric("PROUNI (matrículas aprox.)", f"{fin['prouni_matriculas_aprox']/1e3:.0f} mil")
    
    st.markdown("""
    - **FUNDEB** é a principal fonte de financiamento da educação básica pública (contribuições dos entes + complementação da União).
    - Modalidades: VAAF (valor anual por aluno), VAAT (valor anual total por aluno) e VAAR (resultado).
    - Recursos destinam-se a manutenção, desenvolvimento do ensino e valorização dos profissionais.
    - FIES e PROUNI são os principais instrumentos de acesso e financiamento no ensino superior privado.
    - Dados detalhados de repasses estão disponíveis no portal do FNDE e no Tesouro Transparente.
    """)

elif pagina == "Mapas por UF":
    st.header("Mapas e Granularidade por UF")
    st.markdown("Visualização por Unidade da Federação · Dados ilustrativos agregados (produção usa Base dos Dados)")
    
    df_uf = pd.DataFrame(data["uf_basica_2025"])
    
    st.subheader("Matrículas Educação Básica por UF (2025 — amostra)")
    fig = px.bar(df_uf.sort_values("matriculas", ascending=False), 
                 x="uf", y="matriculas",
                 title="Matrículas por UF (milhões aproximados)",
                 color="matriculas",
                 color_continuous_scale="Blues")
    fig.update_layout(template="plotly_dark", paper_bgcolor="rgba(0,0,0,0)", plot_bgcolor="rgba(0,0,0,0)", font_color="#E8F4F8", height=450)
    st.plotly_chart(fig, use_container_width=True)
    
    st.subheader("IDEB Anos Iniciais por UF")
    fig2 = px.bar(df_uf.sort_values("ideb_ai", ascending=False),
                  x="uf", y="ideb_ai",
                  title="IDEB Anos Iniciais 2025 (amostra)",
                  color="ideb_ai",
                  color_continuous_scale="Teal")
    fig2.update_layout(template="plotly_dark", paper_bgcolor="rgba(0,0,0,0)", plot_bgcolor="rgba(0,0,0,0)", font_color="#E8F4F8", height=450)
    st.plotly_chart(fig2, use_container_width=True)
    
    st.info("""
    **Mapa choropleth completo** e dados por município serão ativados automaticamente quando o pipeline Base dos Dados estiver conectado ao seu projeto GCP.
    
    O ETL (`etl/pipeline_basedosdados.py`) já extrai por UF. Para municípios, basta ajustar a query para incluir `id_municipio` ou `nome_municipio` e usar GeoJSON de municípios.
    """)

elif pagina == "Fontes e Metodologia":
    st.header("Fontes e Metodologia")
    st.markdown("""
    Este Atlas utiliza exclusivamente dados oficiais abertos e compilados de qualidade.
    
    ### Fontes principais
    - **INEP** — Censo Escolar, Censo da Educação Superior, IDEB, ENEM, SAEB
    - **Base dos Dados** — Harmonização e acesso via BigQuery/Python
    - **FNDE** — FUNDEB, PDDE, FIES, PNAE
    - **Plataforma Nilo Peçanha** — Educação Profissional da Rede Federal
    - **IBGE** — Demografia e escolaridade da população
    
    ### Metodologia
    - Agregações nacionais e por rede/modalidade a partir dos Censos oficiais.
    - Séries históricas reconstruídas a partir de publicações e notas estatísticas do INEP.
    - Indicadores calculados ou reportados diretamente pelas fontes oficiais.
    - Atualização anual após divulgação dos Censos e do IDEB.
    
    ### Próximos passos do projeto
    - Pipelines ETL automatizados com Base dos Dados
    - Granularidade por UF e município
    - Mapas interativos
    - Análises de concentração de mercado privado
    - API pública de dados
    
    Consulte o arquivo `catalogo_fontes_educacao.csv` e a documentação completa no repositório.
    """)
    
    catalog_path = Path(__file__).parent.parent / "data" / "catalogo_fontes_educacao.csv"
    if catalog_path.exists():
        st.download_button(
            label="Baixar catálogo de fontes (CSV)",
            data=catalog_path.read_bytes(),
            file_name="catalogo_fontes_educacao.csv",
            mime="text/csv"
        )
    else:
        st.caption("Catálogo de fontes disponível no repositório.")

st.markdown("---")
st.caption("Atlas do Mercado de Educação no Brasil · Dados oficiais INEP/MEC · Construído como referência nacional de dados educacionais")
