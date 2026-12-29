/* Gerador de código de barras Code 128 (conjunto B) em SVG, sem bibliotecas. */
(function (root) {
  'use strict';

  // Larguras de barra/espaço dos 107 símbolos do padrão Code 128.
  const PADROES = (
    '212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 ' +
    '221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 ' +
    '221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 ' +
    '212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 ' +
    '231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 ' +
    '231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 ' +
    '314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 ' +
    '112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 ' +
    '111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 ' +
    '214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 ' +
    '114131 311141 411131 211412 211214 211232 2331112'
  ).split(' ');

  const INICIO_B = 104;
  const FIM = 106;

  function simbolos(texto) {
    const valores = [...texto].map((c) => {
      const v = c.charCodeAt(0) - 32;
      if (v < 0 || v > 94) throw new Error('Caractere não suportado: ' + c);
      return v;
    });
    const soma = valores.reduce((s, v, i) => s + v * (i + 1), INICIO_B);
    return [INICIO_B, ...valores, soma % 103, FIM];
  }

  function svg(texto) {
    const margem = 10; // zona de silêncio exigida pelos leitores
    let x = margem;
    let barras = '';
    for (const s of simbolos(texto)) {
      [...PADROES[s]].forEach((largura, i) => {
        const w = Number(largura);
        if (i % 2 === 0) barras += `M${x} 0h${w}v40h-${w}z`;
        x += w;
      });
    }
    return `<svg class="barras" viewBox="0 0 ${x + margem} 40" preserveAspectRatio="none" ` +
      `shape-rendering="crispEdges" xmlns="http://www.w3.org/2000/svg">` +
      `<path fill="#000" d="${barras}"/></svg>`;
  }

  const api = { svg, simbolos };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Barcode = api;
})(this);
