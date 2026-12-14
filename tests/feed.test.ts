import { describe, expect, it } from "vitest";

import {
  assignStories,
  decodeEntities,
  detectTopics,
  parseFeed,
  similarity,
  tokenize,
  truncate,
  type IncomingArticle,
} from "../supabase/functions/ingest-feed/feed";

const RSS = `<?xml version="1.0"?>
<rss xmlns:media="http://search.yahoo.com/mrss/"><channel>
  <item>
    <title><![CDATA[MEC divulga resultado do Enem 2026]]></title>
    <link>https://g1.globo.com/educacao/noticia/enem.ghtml</link>
    <description><![CDATA[<img src="https://s2.glbimg.com/logo.svg"/><img src="https://s2.glbimg.com/foto.jpg" /> Notas saem &agrave;s 10h. ]]></description>
    <media:content url="https://s2.glbimg.com/capa.jpg" medium="image"/>
    <pubDate>Fri, 11 Dec 2026 13:00:00 -0300</pubDate>
  </item>
  <item>
    <title>Fundeb: repasse &amp; calend&#225;rio</title>
    <link>https://agenciabrasil.ebc.com.br/educacao/fundeb</link>
    <description>Fundeb: repasse &amp; calend&#225;rio - Estados recebem em janeiro.</description>
    <pubDate>data inválida</pubDate>
  </item>
  <item><title>Sem link</title></item>
  <item><title>Link estranho</title><link>javascript:alert(1)</link></item>
</channel></rss>`;

describe("parseFeed", () => {
  const items = parseFeed(RSS);

  it("lê título, link, resumo, imagem e data", () => {
    expect(items[0]).toEqual({
      title: "MEC divulga resultado do Enem 2026",
      url: "https://g1.globo.com/educacao/noticia/enem.ghtml",
      summary: "Notas saem às 10h.",
      imageUrl: "https://s2.glbimg.com/capa.jpg",
      publishedAt: "2026-12-11T16:00:00.000Z",
    });
  });

  it("decodifica entidades e tira o título repetido do resumo", () => {
    expect(items[1].title).toBe("Fundeb: repasse & calendário");
    expect(items[1].summary).toBe("Estados recebem em janeiro.");
    expect(items[1].publishedAt).toBeNull();
    expect(items[1].imageUrl).toBeNull();
  });

  it("descarta itens sem link http", () => {
    expect(items).toHaveLength(2);
  });

  it("usa a primeira imagem do resumo que não seja logo", () => {
    const [item] = parseFeed(RSS.replace(/<media:content[^>]*\/>/, ""));
    expect(item.imageUrl).toBe("https://s2.glbimg.com/foto.jpg");
  });

  it("lê a foto da Agência Brasil e ignora o pixel de rastreamento", () => {
    const xml = `<rss><channel><item>
      <title>Censo da pós-graduação</title>
      <link>https://agenciabrasil.ebc.com.br/educacao/censo</link>
      <imagem-destaque>https://imagens.ebc.com.br/foto.jpg?itok=1</imagem-destaque>
      <description>&lt;p&gt;&lt;strong&gt;O &lt;a href=&quot;#&quot;&gt;primeiro Censo&lt;/a&gt;, divulgado hoje.&lt;/strong&gt;&lt;img src=&quot;https://agenciabrasil.ebc.com.br/ebc.png?id=1&amp;o=rss&quot; style=&quot;width:1px; height:1px;&quot; /&gt;&lt;/p&gt;</description>
    </item></channel></rss>`;
    const [item] = parseFeed(xml);
    expect(item.imageUrl).toBe("https://imagens.ebc.com.br/foto.jpg?itok=1");
    expect(item.summary).toBe("O primeiro Censo, divulgado hoje.");

    const [withoutPhoto] = parseFeed(xml.replace(/<imagem-destaque>.*<\/imagem-destaque>/, ""));
    expect(withoutPhoto.imageUrl).toBeNull();
  });
});

describe("parseFeed com o formato do G1", () => {
  const xml = `<rss><channel><item> <title>4 em cada 10 já pensaram em desistir</title>
    <atom:subtitle>Censo da Capes ouviu mais de 431 mil pessoas.</atom:subtitle>
    <link>https://g1.globo.com/educacao/noticia/censo.ghtml</link>
    <description>  <![CDATA[ <img src="https://s2-g1.glbimg.com/foto.jpg" /><br /> ]]>    Sede da Capes em Brasília
Fulano/Agência Brasil
Quase 4 em cada 10 estudantes já pensaram em abandonar a formação.  </description>
  </item></channel></rss>`;

  it("usa a linha fina como resumo", () => {
    expect(parseFeed(xml)[0].summary).toBe("Censo da Capes ouviu mais de 431 mil pessoas.");
  });

  it("lê descrição com CDATA e texto solto sem deixar restos de marcação", () => {
    const [item] = parseFeed(xml.replace(/<atom:subtitle>.*<\/atom:subtitle>/, ""));
    expect(item.summary).toBe("Sede da Capes em Brasília Fulano/Agência Brasil Quase 4 em cada 10 estudantes já pensaram em abandonar a formação.");
    expect(item.imageUrl).toBe("https://s2-g1.glbimg.com/foto.jpg");
  });
});

describe("truncate", () => {
  it("não parte palavra e marca o corte", () => {
    expect(truncate("seis em cada dez alunos são brancos", 22)).toBe("seis em cada dez…");
    expect(truncate("curto", 22)).toBe("curto");
    expect(truncate("seis em cada dez alunos são brancos", 22).length).toBeLessThanOrEqual(22);
  });
});

describe("texto", () => {
  it("decodifica entidades numéricas e nomeadas", () => {
    expect(decodeEntities("&#233;&#xE7;&amp;&quot;&desconhecida;")).toBe('éç&"&desconhecida;');
  });

  it("tokeniza sem palavras curtas, repetidas ou vazias", () => {
    expect(tokenize("MEC divulga o resultado do Enem; resultado sai para todos")).toEqual(["divulga", "resultado", "enem", "todos"]);
  });

  it("mede a sobreposição de palavras", () => {
    expect(similarity(["enem", "resultado"], ["enem", "resultado"])).toBe(1);
    expect(similarity(["enem", "resultado"], ["enem", "gabarito"])).toBeCloseTo(1 / 3);
    expect(similarity([], ["enem"])).toBe(0);
  });

  it("reconhece os temas", () => {
    expect(detectTopics("Universidade federal abre vagas pelo Sisu")).toEqual(["superior"]);
    expect(detectTopics("Fundeb repassa verba para creches")).toEqual(["basica", "financiamento"]);
    expect(detectTopics("Previsão do tempo")).toEqual([]);
  });
});

function article(title: string, url: string, sourceId = 1): IncomingArticle {
  return { title, url, summary: "", imageUrl: null, publishedAt: "2026-12-11T12:00:00.000Z", sourceId };
}

describe("assignStories", () => {
  it("junta duas manchetes parecidas da mesma rodada em um assunto", () => {
    const result = assignStories(
      [
        article("MEC divulga resultado final do Enem 2026", "https://a/1", 1),
        article("Resultado final do Enem 2026 é divulgado pelo MEC", "https://b/1", 2),
        article("Fundeb terá novo calendário de repasses", "https://a/2", 1),
      ],
      [],
    );
    expect(result).toHaveLength(2);
    expect(result[0].kind).toBe("new");
    expect(result[0].articles.map((item) => item.url)).toEqual(["https://a/1", "https://b/1"]);
  });

  it("anexa a matéria nova a um assunto recente já gravado", () => {
    const result = assignStories(
      [article("Resultado final do Enem 2026 é divulgado pelo MEC", "https://b/1")],
      [{ id: 7, tokens: tokenize("MEC divulga resultado final do Enem 2026") }],
    );
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ kind: "existing", storyId: 7 });
  });

  it("não devolve assuntos antigos que não receberam matéria", () => {
    expect(assignStories([article("Fundeb terá novo calendário", "https://a/2")], [{ id: 7, tokens: ["enem", "resultado"] }])).toHaveLength(1);
  });
});
