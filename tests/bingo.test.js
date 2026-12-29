// Rodar com: node --test
const test = require('node:test');
const assert = require('node:assert');
const Bingo = require('../js/bingo.js');
const Barcode = require('../js/barcode.js');

test('gera cartelas únicas, nas faixas certas, e continua a numeração', () => {
  const a = Bingo.gerarCartelas(500, [], 'ABC', true);
  const todas = a.concat(Bingo.gerarCartelas(100, a, 'ABC', true));
  assert.strictEqual(new Set(todas.map((c) => Bingo.assinatura(c.grade))).size, 600);
  assert.strictEqual(todas[599].codigo, 'ABC-0600');
  for (const { grade } of todas) {
    assert.strictEqual(grade[2][2], 0);
    grade.forEach((l) => l.forEach((n, c) => {
      if (n) assert.ok(n >= c * 15 + 1 && n <= c * 15 + 15);
    }));
    assert.strictEqual(new Set(grade.flat()).size, 25);
  }
});

test('detecta a vitória em cada modo', () => {
  const [{ grade }] = Bingo.gerarCartelas(1, [], 'ABC', true);
  const tudo = grade.flat().filter(Boolean);
  assert.strictEqual(Bingo.faltam(grade, tudo, 'cheia').length, 0);
  assert.strictEqual(Bingo.faltam(grade, tudo.slice(1), 'cheia').length, 1);
  assert.strictEqual(Bingo.faltam(grade, grade[0], 'horizontal').length, 0);
  assert.strictEqual(Bingo.faltam(grade, grade.map((l) => l[0]), 'linha').length, 0);
  assert.strictEqual(Bingo.faltam(grade, [grade[0][0], grade[0][4], grade[4][0], grade[4][4]], 'cantos').length, 0);
});

test('calcula o dígito verificador do Code 128', () => {
  assert.deepStrictEqual(Barcode.simbolos('A'), [104, 33, 34, 106]);
});
