// Gera src/data/brasil-ufs.json: o contorno dos 27 estados como caminhos SVG.
//
// Fonte: IBGE, API de malhas territoriais (v3), malha do Brasil dividida por
// UF na qualidade mínima. Rode de novo só se o IBGE mudar a malha:
//
//   node scripts/build-brasil-map.mjs
//
// Projeção: equirretangular com a longitude corrigida pelo cosseno da
// latitude média do país. Para um mapa do tamanho de um cartão, a distorção
// não aparece.

import { writeFile } from "node:fs/promises";

const SOURCE =
  "https://servicodados.ibge.gov.br/api/v3/malhas/paises/BR?formato=application/vnd.geo+json&qualidade=minima&intrarregiao=UF";

// Código do IBGE de cada UF.
const UF = {
  11: "RO", 12: "AC", 13: "AM", 14: "RR", 15: "PA", 16: "AP", 17: "TO",
  21: "MA", 22: "PI", 23: "CE", 24: "RN", 25: "PB", 26: "PE", 27: "AL", 28: "SE", 29: "BA",
  31: "MG", 32: "ES", 33: "RJ", 35: "SP", 41: "PR", 42: "SC", 43: "RS",
  50: "MS", 51: "MT", 52: "GO", 53: "DF",
};

const WIDTH = 600;
const MEAN_LATITUDE = -14;

const response = await fetch(SOURCE, { headers: { accept: "application/vnd.geo+json" } });
if (!response.ok) throw new Error(`IBGE respondeu ${response.status}`);
const collection = await response.json();
if (collection.features?.length !== 27) throw new Error(`Esperava 27 estados, vieram ${collection.features?.length}`);

const polygonsOf = (geometry) => (geometry.type === "MultiPolygon" ? geometry.coordinates : [geometry.coordinates]);

let west = Infinity, east = -Infinity, south = Infinity, north = -Infinity;
for (const feature of collection.features) {
  for (const polygon of polygonsOf(feature.geometry)) {
    for (const [lon, lat] of polygon[0]) {
      west = Math.min(west, lon); east = Math.max(east, lon);
      south = Math.min(south, lat); north = Math.max(north, lat);
    }
  }
}

const squeeze = Math.cos((MEAN_LATITUDE * Math.PI) / 180);
const scale = WIDTH / ((east - west) * squeeze);
const height = Math.ceil((north - south) * scale);
const round = (value) => Math.round(value * 10) / 10;
const project = ([lon, lat]) => [round((lon - west) * squeeze * scale), round((north - lat) * scale)];

/** Área com sinal e centroide de um anel já projetado. */
function centroid(ring) {
  let area = 0, x = 0, y = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    const [x0, y0] = ring[i];
    const [x1, y1] = ring[i + 1];
    const cross = x0 * y1 - x1 * y0;
    area += cross; x += (x0 + x1) * cross; y += (y0 + y1) * cross;
  }
  return { area: Math.abs(area / 2), x: x / (3 * area), y: y / (3 * area) };
}

const ufs = collection.features
  .map((feature) => {
    const uf = UF[feature.properties.codarea];
    if (!uf) throw new Error(`UF desconhecida: ${feature.properties.codarea}`);
    let d = "";
    let main = { area: 0, x: 0, y: 0 };
    for (const polygon of polygonsOf(feature.geometry)) {
      for (const [index, ring] of polygon.entries()) {
        const points = ring.map(project);
        // Ilhas menores que um pixel não aparecem e só pesam no arquivo.
        const shape = centroid(points);
        if (index === 0 && shape.area < 1 && polygonsOf(feature.geometry).length > 1) break;
        if (index === 0 && shape.area > main.area) main = shape;
        d += `M${points.map(([x, y]) => `${x} ${y}`).join("L")}Z`;
      }
    }
    return { uf, d, x: round(main.x), y: round(main.y) };
  })
  .sort((a, b) => a.uf.localeCompare(b.uf));

const output = {
  fonte: "IBGE, malhas territoriais (API v3), Brasil por UF, qualidade mínima.",
  largura: WIDTH,
  altura: height,
  ufs,
};
await writeFile(new URL("../src/data/brasil-ufs.json", import.meta.url), `${JSON.stringify(output)}\n`);
console.log(`${ufs.length} estados, ${WIDTH}x${height}, ${JSON.stringify(output).length} bytes`);
