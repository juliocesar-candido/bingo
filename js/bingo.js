/* Regras do bingo (75 bolas). Sem acesso à tela, para poder ser testado. */
(function (root) {
  'use strict';

  const LETRAS = ['B', 'I', 'N', 'G', 'O'];

  const MODOS = {
    cheia: 'Cartela cheia',
    linha: 'Quina (linha, coluna ou diagonal)',
    horizontal: 'Linha horizontal',
    cantos: 'Quatro cantos',
  };

  function aleatorio(max) {
    const limite = Math.floor(0x100000000 / max) * max;
    const buf = new Uint32Array(1);
    do { globalThis.crypto.getRandomValues(buf); } while (buf[0] >= limite);
    return buf[0] % max;
  }

  function sortear(min, qtd) {
    const bolas = Array.from({ length: 15 }, (_, i) => min + i);
    for (let i = bolas.length - 1; i > 0; i--) {
      const j = aleatorio(i + 1);
      [bolas[i], bolas[j]] = [bolas[j], bolas[i]];
    }
    return bolas.slice(0, qtd).sort((a, b) => a - b);
  }

  // Grade 5x5 em linhas; 0 representa o espaço livre no centro.
  function gerarGrade(centroLivre) {
    const colunas = LETRAS.map((_, c) => sortear(c * 15 + 1, 5));
    const grade = Array.from({ length: 5 }, (_, l) => colunas.map((col) => col[l]));
    if (centroLivre) grade[2][2] = 0;
    return grade;
  }

  // Duas cartelas com os mesmos números empatariam sempre na cartela cheia.
  const assinatura = (grade) => grade.flat().filter(Boolean).sort((a, b) => a - b).join('-');

  function gerarCartelas(qtd, existentes, prefixo, centroLivre) {
    const usadas = new Set(existentes.map((c) => assinatura(c.grade)));
    let seq = existentes.reduce((m, c) => Math.max(m, c.num), 0);
    const novas = [];
    while (novas.length < qtd) {
      const grade = gerarGrade(centroLivre);
      const chave = assinatura(grade);
      if (usadas.has(chave)) continue;
      usadas.add(chave);
      seq++;
      novas.push({
        num: seq,
        codigo: `${prefixo}-${String(seq).padStart(4, '0')}`,
        grade,
        nome: '',
        telefone: '',
      });
    }
    return novas;
  }

  function padroes(modo) {
    const i = [0, 1, 2, 3, 4];
    const linhas = i.map((l) => i.map((c) => [l, c]));
    const colunas = i.map((c) => i.map((l) => [l, c]));
    const diagonais = [i.map((n) => [n, n]), i.map((n) => [n, 4 - n])];
    if (modo === 'horizontal') return linhas;
    if (modo === 'linha') return [...linhas, ...colunas, ...diagonais];
    if (modo === 'cantos') return [[[0, 0], [0, 4], [4, 0], [4, 4]]];
    return [linhas.flat()];
  }

  // Menor quantidade de números que ainda faltam para a cartela ganhar.
  function faltam(grade, sorteados, modo) {
    const marcados = sorteados instanceof Set ? sorteados : new Set(sorteados);
    let melhor = null;
    for (const p of padroes(modo)) {
      const resto = p.map(([l, c]) => grade[l][c]).filter((n) => n && !marcados.has(n));
      if (!melhor || resto.length < melhor.length) melhor = resto;
    }
    return melhor.sort((a, b) => a - b);
  }

  const letra = (n) => LETRAS[Math.floor((n - 1) / 15)];

  const api = { LETRAS, MODOS, gerarCartelas, gerarGrade, faltam, assinatura, letra };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Bingo = api;
})(this);
