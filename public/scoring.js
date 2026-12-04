/*
 * ShieldScan — motor de scoring (edición comunitaria)
 * Implementa exactamente la fórmula documentada en docs/scoring-engine.md.
 * Funciona en el navegador (window.ShieldScoring) y en Node (require).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.ShieldScoring = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /**
   * Score de un dominio: REDONDEAR( SUMA(valor × peso) / SUMA(pesos) × 100 )
   * Una pregunta sin responder cuenta como "no" (0).
   */
  function domainScore(domain, responses, answerValues) {
    var total = 0;
    var max = 0;
    domain.questions.forEach(function (q) {
      var value = answerValues[responses[q.id]];
      total += (typeof value === 'number' ? value : 0) * q.weight;
      max += q.weight;
    });
    return max === 0 ? 0 : Math.round((total / max) * 100);
  }

  /** Nivel de madurez para un score 0–100. */
  function levelFor(score, levels) {
    for (var i = 0; i < levels.length; i++) {
      if (score >= levels[i].min && score <= levels[i].max) return levels[i];
    }
    return levels[levels.length - 1];
  }

  /**
   * Evalúa todas las respuestas.
   * @param {object} model     contenido de questions.json
   * @param {object} responses { a1: "yes" | "partial" | "no", ... }
   */
  function evaluate(model, responses) {
    var domains = model.domains.map(function (d) {
      var score = domainScore(d, responses, model.answers);
      return { id: d.id, name: d.name, icon: d.icon, score: score, level: levelFor(score, model.levels) };
    });

    var sum = domains.reduce(function (acc, d) { return acc + d.score; }, 0);
    var global = Math.round(sum / domains.length);

    var gaps = [];
    model.domains.forEach(function (d) {
      d.questions.forEach(function (q) {
        var r = responses[q.id];
        if (r !== 'yes') {
          gaps.push({
            id: q.id, domain: d.name, text: q.text, weight: q.weight,
            answer: r || 'no', critical: q.weight === 3 && r !== 'partial',
            recommendation: q.recommendation
          });
        }
      });
    });
    // Primero lo crítico, después por peso, después "no" antes que "parcial".
    gaps.sort(function (a, b) {
      if (a.critical !== b.critical) return a.critical ? -1 : 1;
      if (a.weight !== b.weight) return b.weight - a.weight;
      return (a.answer === 'no' ? 0 : 1) - (b.answer === 'no' ? 0 : 1);
    });

    return {
      score: global,
      level: levelFor(global, model.levels),
      domains: domains,
      weakDomains: domains.filter(function (d) { return d.score < 60; }),
      gaps: gaps
    };
  }

  return { domainScore: domainScore, levelFor: levelFor, evaluate: evaluate };
});
