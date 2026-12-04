'use strict';
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const fs = require('node:fs');

const scoring = require('../public/scoring.js');
const model = JSON.parse(fs.readFileSync(path.join(__dirname, '../public/questions.json'), 'utf8'));

const all = (answer) => {
  const r = {};
  model.domains.forEach((d) => d.questions.forEach((q) => { r[q.id] = answer; }));
  return r;
};

test('el modelo tiene 6 dominios y 24 preguntas con id único', () => {
  assert.strictEqual(model.domains.length, 6);
  const ids = model.domains.flatMap((d) => d.questions.map((q) => q.id));
  assert.strictEqual(ids.length, 24);
  assert.strictEqual(new Set(ids).size, 24);
});

test('cada pregunta tiene peso 1–3, mapeo a los tres marcos y recomendación', () => {
  model.domains.forEach((d) => d.questions.forEach((q) => {
    assert.ok([1, 2, 3].includes(q.weight), `${q.id}: peso inválido`);
    ['text', 'nist', 'iso', 'cobit', 'recommendation'].forEach((k) => assert.ok(q[k], `${q.id}: falta ${k}`));
  }));
});

test('los pesos máximos por dominio coinciden con la documentación', () => {
  const expected = { ACC: 9, BKP: 10, RED: 7, PAR: 8, DAT: 9, PER: 6 };
  model.domains.forEach((d) => {
    assert.strictEqual(d.questions.reduce((s, q) => s + q.weight, 0), expected[d.id], d.id);
  });
});

test('todo "Sí" da 100 y OPTIMIZADO; todo "No" da 0 e INICIAL', () => {
  const top = scoring.evaluate(model, all('yes'));
  assert.strictEqual(top.score, 100);
  assert.strictEqual(top.level.label, 'OPTIMIZADO');
  assert.strictEqual(top.gaps.length, 0);

  const bottom = scoring.evaluate(model, all('no'));
  assert.strictEqual(bottom.score, 0);
  assert.strictEqual(bottom.level.label, 'INICIAL');
});

test('todo "Parcial" da 50 (EN DESARROLLO)', () => {
  const r = scoring.evaluate(model, all('partial'));
  assert.strictEqual(r.score, 50);
  assert.strictEqual(r.level.label, 'EN DESARROLLO');
});

test('reproduce el ejemplo documentado: Control de Accesos = 22', () => {
  const acc = model.domains.find((d) => d.id === 'ACC');
  const score = scoring.domainScore(acc, { a1: 'partial', a2: 'no', a3: 'no', a4: 'partial' }, model.answers);
  assert.strictEqual(score, 22);
});

test('preguntas sin responder cuentan como "No"', () => {
  assert.strictEqual(scoring.evaluate(model, {}).score, 0);
});

test('límites de la escala de madurez', () => {
  const lv = (s) => scoring.levelFor(s, model.levels).label;
  assert.strictEqual(lv(30), 'INICIAL');
  assert.strictEqual(lv(31), 'EN DESARROLLO');
  assert.strictEqual(lv(55), 'EN DESARROLLO');
  assert.strictEqual(lv(56), 'GESTIONADO');
  assert.strictEqual(lv(75), 'GESTIONADO');
  assert.strictEqual(lv(76), 'OPTIMIZADO');
});

test('las brechas críticas (peso 3 respondidas "No") aparecen primero', () => {
  const r = all('yes');
  r.c2 = 'no';   // peso 1
  r.a2 = 'no';   // peso 3 → crítica
  const result = scoring.evaluate(model, r);
  assert.strictEqual(result.gaps[0].id, 'a2');
  assert.strictEqual(result.gaps[0].critical, true);
});
