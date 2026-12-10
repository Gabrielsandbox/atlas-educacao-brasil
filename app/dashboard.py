"""Atlas do Mercado de Educação no Brasil — Streamlit."""

from __future__ import annotations

import html
import re
from email.utils import parsedate_to_datetime
from urllib.request import Request, urlopen
from xml.etree import ElementTree as ET

import pandas as pd
import plotly.graph_objects as go
import streamlit as st

ACCENT = "#1FA9D8"
DEEP = "#007BAF"
FG = "#E8F4F8"
MUTED = "#8AA4B2"

SERIES_BASICA = [
    {"ano": "2021", "publica": 38_532_056, "privada": 8_136_345, "total": 46_668_401},
    {"ano": "2022", "publica": 38_382_028, "privada": 9_000_046, "total": 47_382_074},
    {"ano": "2023", "publica": 37_881_305, "privada": 9_423_327, "total": 47_304_632},
    {"ano": "2024", "publica": 37_571_090, "privada": 9_517_832, "total": 47_088_922},
    {"ano": "2025", "publica": 36_772_996, "privada": 9_245_384, "total": 46_018_380},
]
SERIES_SUPERIOR = [
    {"ano": "2015", "total": 8_033_000, "ead": 1_400_000, "presencial": 6_633_000},
    {"ano": "2018", "total": 8_600_000, "ead": 2_200_000, "presencial": 6_400_000},
    {"ano": "2020", "total": 8_700_000, "ead": 3_000_000, "presencial": 5_700_000},
    {"ano": "2022", "total": 9_200_000, "ead": 3_800_000, "presencial": 5_400_000},
    {"ano": "2023", "total": 9_977_217, "ead": 4_800_000, "presencial": 5_177_217},
    {"ano": "2024", "total": 10_226_873, "ead": 5_189_391, "presencial": 5_037_482},
    {"ano": "2025", "total": 10_639_174, "ead": 5_460_000, "presencial": 5_130_000},
]
IDEB = [
    {"etapa": "Anos iniciais", "y2023": 6.0, "y2025": 6.3, "meta": 6.0},
    {"etapa": "Anos finais", "y2023": 5.0, "y2025": 5.3, "meta": 5.5},
    {"etapa": "Ensino médio", "y2023": 4.3, "y2025": 4.5, "meta": 5.2},
]
UF = [
    {"uf": "SP", "matriculas": 7_800_000, "ideb": 6.6},
    {"uf": "MG", "matriculas": 4_200_000, "ideb": 6.6},
    {"uf": "BA", "matriculas": 3_100_000, "ideb": 5.7},
    {"uf": "RJ", "matriculas": 2_800_000, "ideb": 6.1},
    {"uf": "PR", "matriculas": 2_200_000, "ideb": 7.0},
    {"uf": "RS", "matriculas": 2_100_000, "ideb": 6.3},
    {"uf": "PE", "matriculas": 1_900_000, "ideb": 6.0},
    {"uf": "CE", "matriculas": 1_800_000, "ideb": 6.8},
    {"uf": "PA", "matriculas": 1_700_000, "ideb": 5.6},
    {"uf": "MA", "matriculas": 1_500_000, "ideb": 5.7},
    {"uf": "SC", "matriculas": 1_400_000, "ideb": 6.7},
    {"uf": "GO", "matriculas": 1_300_000, "ideb": 6.5},
    {"uf": "AM", "matriculas": 900_000, "ideb": 5.5},
    {"uf": "ES", "matriculas": 700_000, "ideb": 6.6},
    {"uf": "DF", "matriculas": 500_000, "ideb": 6.4},
]
WIRES = [
    ("Agência Brasil", "https://agenciabrasil.ebc.com.br/rss/educacao/feed.xml"),
    ("G1", "https://g1.globo.com/rss/g1/educacao/"),
]
STOP = {
    "para", "como", "mais", "sobre", "depois", "entre", "pelo", "pela", "uma",
    "que", "com", "dos", "das", "nos", "nas", "por", "nao", "seu", "sua",
}


def br(n: float, digits: int = 1) -> str:
    text = f"{n:,.{digits}f}"
    return text.replace(",", "X").replace(".", ",").replace("X", ".")


def mi(n: float, digits: int = 1) -> str:
    return f"{br(n / 1_000_000, digits)} mi"


def pct_shift(now: float, prev: float | None) -> tuple[str | None, str]:
    if prev is None or prev == 0:
        return None, "sem ano anterior"
    delta = (now - prev) / prev * 100
    sign = "+" if delta > 0 else ""
    return f"{delta:.1f}", f"{sign}{br(delta, 1)}% vs ano anterior"


def row_at(rows: list[dict], year: str) -> dict | None:
    return next((row for row in rows if row["ano"] == year), None)


def row_before(rows: list[dict], year: str) -> dict | None:
    years = [row["ano"] for row in rows]
    if year not in years:
        return None
    index = years.index(year)
    return rows[index - 1] if index else None


def chart(fig: go.Figure) -> None:
    fig.update_layout(
        paper_bgcolor="rgba(0,0,0,0)",
        plot_bgcolor="rgba(0,0,0,0)",
        font=dict(color=FG),
        margin=dict(l=8, r=8, t=12, b=8),
        height=380,
        legend=dict(orientation="h", yanchor="bottom", y=1.02, x=0),
        hovermode="x unified",
    )
    fig.update_xaxes(gridcolor="rgba(255,255,255,0.06)", tickfont=dict(color=MUTED))
    fig.update_yaxes(gridcolor="rgba(255,255,255,0.06)", tickfont=dict(color=MUTED))
    st.plotly_chart(fig, use_container_width=True)


def metrics(items: list[tuple[str, str, str | None, str]]) -> None:
    cols = st.columns(len(items))
    for col, (label, value, delta, help_text) in zip(cols, items):
        col.metric(label, value, delta=delta, help=help_text)


def panorama(year: str) -> None:
    basica = row_at(SERIES_BASICA, year) or SERIES_BASICA[-1]
    prev_b = row_before(SERIES_BASICA, basica["ano"])
    superior = row_at(SERIES_SUPERIOR, year)
    prev_s = row_before(SERIES_SUPERIOR, year) if superior else None
    _, basica_help = pct_shift(basica["total"], prev_b["total"] if prev_b else None)
    if superior:
        sup_delta, sup_help = pct_shift(superior["total"], prev_s["total"] if prev_s else None)
        ead_share = superior["ead"] / superior["total"] * 100
        sup_value = mi(superior["total"], 2)
        ead_value = f"{br(ead_share, 1)}%"
        ead_help = mi(superior["ead"], 2)
    else:
        sup_delta, sup_help = None, "sem corte neste ano"
        sup_value, ead_value, ead_help = "—", "—", "série a partir de 2015"
    ideb = "6,3" if year == "2025" else "6,0" if year == "2023" else "—"
    b_delta, _ = pct_shift(basica["total"], prev_b["total"] if prev_b else None)
    metrics(
        [
            ("Educação básica", mi(basica["total"]), b_delta, basica_help),
            ("Ensino superior", sup_value, sup_delta if superior else None, sup_help),
            ("EaD no superior", ead_value, None, ead_help),
            ("IDEB anos iniciais", ideb, None, "meta 6,0 · divulgação 2023 e 2025"),
        ]
    )
    series_key = st.radio(
        "Série do superior",
        ["total", "ead", "presencial"],
        format_func=lambda key: {"total": "Total", "ead": "EaD", "presencial": "Presencial"}[key],
        horizontal=True,
    )
    frame = pd.DataFrame(SERIES_SUPERIOR)
    fig = go.Figure()
    fig.add_trace(
        go.Scatter(
            x=frame["ano"],
            y=frame[series_key] / 1e6,
            mode="lines",
            fill="tozeroy",
            name={"total": "Total", "ead": "EaD", "presencial": "Presencial"}[series_key],
            line=dict(color=ACCENT, width=2),
            fillcolor="rgba(31,169,216,0.25)",
        )
    )
    fig.update_yaxes(title="milhões")
    chart(fig)
    st.caption("INEP · Censo da Educação Superior. Anos anteriores a 2023 são reconstrução das notas estatísticas.")


def basica(year: str) -> None:
    row = row_at(SERIES_BASICA, year) or SERIES_BASICA[-1]
    prev = row_before(SERIES_BASICA, row["ano"])
    total_delta, total_help = pct_shift(row["total"], prev["total"] if prev else None)
    pub_delta, pub_help = pct_shift(row["publica"], prev["publica"] if prev else None)
    metrics(
        [
            (f"Total {row['ano']}", mi(row["total"], 2), total_delta, total_help),
            ("Rede pública", mi(row["publica"], 2), pub_delta, pub_help),
            ("Rede privada", mi(row["privada"], 2), None, f"{row['privada'] / row['total'] * 100:.0f}% do estoque"),
            ("Escolas", "178.766" if year == "2025" else "—", None, "cadastro do censo 2025"),
        ]
    )
    frame = pd.DataFrame(SERIES_BASICA)
    fig = go.Figure()
    for key, name, color in (("total", "Total", FG), ("publica", "Pública", ACCENT), ("privada", "Privada", DEEP)):
        fig.add_trace(go.Scatter(x=frame["ano"], y=frame[key] / 1e6, name=name, line=dict(color=color, width=2)))
    fig.update_yaxes(title="milhões")
    chart(fig)
    st.caption("Censo Escolar. Tempo integral já passa de um quarto das matrículas.")


def superior(year: str) -> None:
    row = row_at(SERIES_SUPERIOR, year)
    prev = row_before(SERIES_SUPERIOR, year) if row else None
    if row:
        total_delta, total_help = pct_shift(row["total"], prev["total"] if prev else None)
        metrics(
            [
                ("Total", mi(row["total"], 2), total_delta, total_help),
                ("EaD", mi(row["ead"], 2), None, f"{br(row['ead'] / row['total'] * 100, 1)}% das matrículas"),
                ("Presencial", mi(row["presencial"], 2), None, "voltou a crescer em 2025"),
                ("Rede privada", "80,5%" if year == "2025" else "—", None, "corte divulgado para 2025"),
            ]
        )
    else:
        st.info("O Censo Superior não tem corte para este ano na série publicada.")
    frame = pd.DataFrame(SERIES_SUPERIOR)
    fig = go.Figure()
    fig.add_bar(x=frame["ano"], y=frame["presencial"] / 1e6, name="Presencial", marker_color=DEEP)
    fig.add_bar(x=frame["ano"], y=frame["ead"] / 1e6, name="EaD", marker_color=ACCENT)
    fig.update_layout(barmode="stack")
    fig.update_yaxes(title="milhões")
    chart(fig)
    st.caption("Semipresencial estreou com cerca de 51 mil matrículas. Ingressantes em 2025: 5,18 milhões.")


def profissional() -> None:
    metrics(
        [
            ("Matrículas 2025", mi(3_187_976, 2), "+68,4%", "desde 2021"),
            ("Integração com o médio", "20,1%", None, "dobrou na rede pública"),
            ("Rede federal", "15,4%", None, "Institutos e Cefets"),
            ("Base 2021", mi(1_892_458, 2), None, "ponto de partida da série"),
        ]
    )
    frame = pd.DataFrame(
        [{"rede": "Estadual", "valor": 81.7}, {"rede": "Federal", "valor": 15.4}, {"rede": "Municipal", "valor": 2.8}]
    )
    fig = go.Figure(go.Bar(y=frame["rede"], x=frame["valor"], orientation="h", marker_color=ACCENT))
    fig.update_xaxes(title="%")
    chart(fig)
    st.caption("Censo Escolar 2025. A Plataforma Nilo Peçanha acompanha a Rede Federal.")


def qualidade() -> None:
    metrics(
        [
            ("Anos iniciais", "6,3", "+0,3", "meta 6,0"),
            ("Anos finais", "5,3", "+0,3", "meta 5,5"),
            ("Ensino médio", "4,5", "+0,2", "meta 5,2"),
            ("Pública, anos iniciais", "6,1", None, "abaixo do total"),
        ]
    )
    frame = pd.DataFrame(IDEB)
    fig = go.Figure()
    fig.add_bar(x=frame["etapa"], y=frame["y2023"], name="2023", marker_color=DEEP)
    fig.add_bar(x=frame["etapa"], y=frame["y2025"], name="2025", marker_color=ACCENT)
    fig.add_trace(go.Scatter(x=frame["etapa"], y=frame["meta"], name="Meta", mode="lines+markers", line=dict(color=FG)))
    fig.update_yaxes(range=[0, 10])
    chart(fig)
    st.caption("INEP · IDEB. A meta dos anos iniciais foi a única superada no agregado nacional.")


def financiamento() -> None:
    metrics(
        [
            ("Receita FUNDEB", "R$ 325,5 bi", None, "estimativa de abertura"),
            ("União", "R$ 56,5 bi", None, "VAAF, VAAT e VAAR"),
            ("VAAF mínimo", "R$ 5.670", None, "VAAT R$ 8.021"),
            ("PROUNI", "456 mil", None, "FIES 158 mil"),
        ]
    )
    fig = go.Figure(go.Bar(y=["FUNDEB"], x=[269.0], name="Entes federados", orientation="h", marker_color=DEEP))
    fig.add_bar(y=["FUNDEB"], x=[56.5], name="Complementação da União", orientation="h", marker_color=ACCENT)
    fig.update_layout(barmode="stack")
    fig.update_xaxes(title="R$ bilhões")
    chart(fig)
    st.caption("MEC / MF. Estimativa de abertura, não o fechamento auditado.")


def territorio() -> None:
    sort = st.radio("Ordenar", ["Matrículas", "IDEB"], horizontal=True)
    frame = pd.DataFrame(UF).sort_values("matriculas" if sort == "Matrículas" else "ideb", ascending=False)
    fig = go.Figure(
        go.Bar(
            y=frame["uf"],
            x=frame["matriculas"] / 1e6 if sort == "Matrículas" else frame["ideb"],
            orientation="h",
            marker_color=ACCENT,
        )
    )
    fig.update_yaxes(autorange="reversed")
    fig.update_layout(height=520)
    chart(fig)
    show = frame.copy()
    show["matrículas"] = show["matriculas"].map(lambda n: mi(n, 1))
    show["IDEB"] = show["ideb"].map(lambda n: br(n, 1))
    st.dataframe(show[["uf", "matrículas", "IDEB"]], hide_index=True, use_container_width=True)
    st.caption("Quinze UFs, ordem de grandeza. Não substitui a sinopse municipal do INEP.")


def _local(tag: str) -> str:
    return tag.rsplit("}", 1)[-1]


def _tokens(value: str) -> set[str]:
    plain = value.lower()
    plain = re.sub(r"[^a-z0-9áàâãéêíóôõúç\s]", " ", plain)
    return {word for word in plain.split() if len(word) > 3 and word not in STOP}


def _alike(left: set[str], right: set[str]) -> float:
    if not left or not right:
        return 0
    shared = len(left & right)
    return shared / (len(left | right) or 1)


def _topics(text: str) -> list[str]:
    hay = text.lower()
    topics = []
    if re.search(r"escola|alfabetiza|fundamental|médio|medio|creche", hay):
        topics.append("Básica")
    if re.search(r"universid|faculdade|enem|sisu|reitor|gradua", hay):
        topics.append("Superior")
    if re.search(r"técnico|tecnico|instituto federal|pronatec|profissional", hay):
        topics.append("Profissional")
    if re.search(r"fundeb|fies|orçamento|orcamento|repasse|financi", hay):
        topics.append("Financiamento")
    return topics


def _parse(xml_text: str, source: str) -> list[dict]:
    rows = []
    root = ET.fromstring(xml_text)
    for item in root.iter():
        if _local(item.tag) != "item":
            continue
        title = link = summary = image = ""
        published = ""
        for child in list(item):
            name = _local(child.tag)
            text = "".join(child.itertext()).strip()
            if name == "title" and not title:
                title = text
            elif name == "link" and not link:
                link = (child.text or "").strip() or text
            elif name in {"description", "subtitle"} and not summary:
                raw = html.unescape(text)
                images = re.findall(r'src="([^"]+)"', raw)
                image = next((src for src in images if not re.search(r"logo|icon|\.svg", src, re.I)), "")
                summary = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", raw)).strip()
            elif name == "pubDate":
                published = text
        if title and link:
            if summary.startswith(title):
                summary = summary[len(title) :].strip(" -—")
            rows.append(
                {
                    "title": title,
                    "url": link,
                    "summary": summary[:240],
                    "image": image,
                    "published": published,
                    "source": source,
                }
            )
        if len(rows) >= 24:
            break
    return rows


@st.cache_data(ttl=600, show_spinner=False)
def load_feed() -> list[dict]:
    rows: list[dict] = []
    errors: list[str] = []
    for name, url in WIRES:
        try:
            request = Request(url, headers={"User-Agent": "AtlasEducacao/1.0"})
            with urlopen(request, timeout=12) as response:
                rows.extend(_parse(response.read().decode("utf-8", "replace"), name))
        except Exception:
            errors.append(name)
    groups: list[dict] = []
    for row in rows:
        key = _tokens(row["title"])
        group = next((item for item in groups if _alike(item["keys"], key) >= 0.42), None)
        if group:
            group["items"].append(row)
            group["keys"] |= key
        else:
            groups.append({"keys": set(key), "items": [row]})
    stories = []
    for group in groups:
        items = group["items"]
        lead = items[0]
        seen = set()
        sources = []
        for item in items:
            if item["url"] in seen:
                continue
            seen.add(item["url"])
            sources.append({"name": item["source"], "url": item["url"], "title": item["title"]})
        stories.append(
            {
                "title": lead["title"],
                "summary": lead["summary"],
                "image": next((item["image"] for item in items if item["image"]), ""),
                "published": lead["published"],
                "topics": _topics(f"{lead['title']} {lead['summary']}"),
                "sources": sources,
            }
        )
    def stamp(value: str) -> float:
        try:
            return parsedate_to_datetime(value).timestamp()
        except Exception:
            return 0

    stories.sort(key=lambda story: stamp(story["published"]), reverse=True)
    return stories


def _when(value: str) -> str:
    try:
        return parsedate_to_datetime(value).strftime("%-d %b").lower()
    except Exception:
        return ""


def render_story(story: dict) -> None:
    st.markdown(f"**{story['title']}**")
    if story["summary"]:
        st.write(story["summary"])
    when = _when(story["published"])
    count = len(story["sources"])
    st.caption(f"{when} · {count} {'fonte' if count == 1 else 'fontes'}" if when else f"{count} fontes")
    for source in story["sources"]:
        st.markdown(f"[{source['name']}]({source['url']})")


def feed() -> None:
    st.caption("Agência Brasil e G1 Educação. Cada card abre a matéria.")
    query = st.text_input("Buscar na edição", placeholder="MEC, alfabetização, Enem")
    topic = st.radio("Recorte", ["Tudo", "Básica", "Superior", "Profissional", "Financiamento"], horizontal=True)
    try:
        stories = load_feed()
    except Exception:
        st.error("As fontes não responderam agora.")
        return
    if not stories:
        st.warning("A edição não carregou. Tente atualizar a página em alguns minutos.")
        return
    needle = query.strip().lower()
    visible = []
    for story in stories:
        if topic != "Tudo" and topic not in story["topics"]:
            continue
        hay = f"{story['title']} {story['summary']}".lower()
        if needle and needle not in hay:
            continue
        visible.append(story)
    if not visible:
        st.info("Nada com esse termo na edição de hoje.")
        return
    lead, *rest = visible[:13]
    render_story(lead)
    st.divider()
    columns = st.columns(3)
    for index, story in enumerate(rest):
        with columns[index % 3]:
            render_story(story)


def mercado() -> None:
    section = st.radio(
        "Recorte",
        ["Panorama", "Educação básica", "Ensino superior", "Profissional", "Qualidade", "Financiamento", "Território"],
        horizontal=True,
    )
    titles = {
        "Panorama": "A base encolhe. O superior bate recorde.",
        "Educação básica": "Queda de matrícula, não de cobertura.",
        "Ensino superior": "O produto que cresce é a distância.",
        "Profissional": "De 1,89 para 3,19 milhões em cinco anos.",
        "Qualidade": "Anos iniciais passaram a meta. O médio, não.",
        "Financiamento": "R$ 325,5 bilhões estimados para a básica pública.",
        "Território": "Onde está a matrícula, e onde o IDEB sobe.",
    }
    st.subheader(titles[section])
    if section in {"Panorama", "Educação básica", "Ensino superior"}:
        year = st.radio("Ano", ["2021", "2022", "2023", "2024", "2025"], index=4, horizontal=True)
    else:
        year = "2025"
    if section == "Panorama":
        panorama(year)
    elif section == "Educação básica":
        basica(year)
    elif section == "Ensino superior":
        superior(year)
    elif section == "Profissional":
        profissional()
    elif section == "Qualidade":
        qualidade()
    elif section == "Financiamento":
        financiamento()
    else:
        territorio()


def main() -> None:
    st.set_page_config(page_title="Atlas Educação", page_icon="◆", layout="wide")
    st.markdown(
        """
        <style>
        [data-testid="stMetric"] {
            background: #0a1f2e;
            border: 1px solid rgba(232,244,248,0.08);
            padding: 0.85rem 1rem;
            border-radius: 8px;
        }
        [data-testid="stMetricDelta"] svg { display: none; }
        </style>
        """,
        unsafe_allow_html=True,
    )
    st.sidebar.markdown("### Atlas")
    function = st.sidebar.radio("Função", ["Feed", "Mercado"], label_visibility="collapsed")
    st.sidebar.caption("Feed atualiza o mercado. Mercado guarda o número, com fonte.")
    if function == "Feed":
        st.title("O que mudou no mercado")
        feed()
    else:
        st.title("Mercado")
        mercado()


if __name__ == "__main__":
    main()
