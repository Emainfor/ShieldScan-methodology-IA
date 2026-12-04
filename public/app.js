/*
 * ShieldScan — interfaz de la edición comunitaria.
 * Sin dependencias, sin trackers, sin envío de datos.
 * Solo se usa textContent para mostrar contenido (nunca innerHTML).
 */
(function () {
  'use strict';

  var ANSWER_LABELS = { yes: 'Sí', partial: 'Parcial', no: 'No' };
  var model = null;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }

  function allQuestions() {
    var list = [];
    model.domains.forEach(function (d) { list = list.concat(d.questions); });
    return list;
  }

  function readResponses() {
    var data = {};
    allQuestions().forEach(function (q) {
      var checked = document.querySelector('input[name="' + q.id + '"]:checked');
      if (checked) data[q.id] = checked.value;
    });
    return data;
  }

  function updateProgress() {
    var total = allQuestions().length;
    var done = Object.keys(readResponses()).length;
    document.getElementById('progress-bar').style.width = Math.round((done / total) * 100) + '%';
    document.getElementById('progress-text').textContent = done + ' de ' + total + ' respondidas';
  }

  function renderForm() {
    var form = document.getElementById('assessment');
    model.domains.forEach(function (d) {
      var fs = el('fieldset', 'card domain');
      fs.appendChild(el('legend', null, d.icon + ' ' + d.name));

      d.questions.forEach(function (q) {
        var row = el('div', 'question');
        var head = el('div', 'q-head');
        head.appendChild(el('span', 'q-id', q.id));
        head.appendChild(el('span', 'q-text', q.text));
        if (q.weight === 3) head.appendChild(el('span', 'badge', 'Crítica'));
        row.appendChild(head);

        var refs = el('div', 'refs', 'NIST ' + q.nist + ' · ISO ' + q.iso + ' · COBIT ' + q.cobit);
        row.appendChild(refs);

        var opts = el('div', 'options');
        ['yes', 'partial', 'no'].forEach(function (value) {
          var label = el('label', 'opt opt-' + value);
          var input = document.createElement('input');
          input.type = 'radio';
          input.name = q.id;
          input.value = value;
          input.addEventListener('change', updateProgress);
          label.appendChild(input);
          label.appendChild(el('span', null, ANSWER_LABELS[value]));
          opts.appendChild(label);
        });
        row.appendChild(opts);
        fs.appendChild(row);
      });
      form.appendChild(fs);
    });
  }

  function renderResults(result) {
    document.getElementById('score').textContent = result.score;
    var levelEl = document.getElementById('level');
    levelEl.textContent = result.level.label;
    levelEl.className = 'level lvl-' + result.level.id;
    document.getElementById('risk').textContent = 'Riesgo: ' + result.level.risk;
    document.getElementById('action').textContent = 'Plazo sugerido: ' + result.level.action;

    var dl = document.getElementById('domain-list');
    dl.textContent = '';
    result.domains.forEach(function (d) {
      var li = el('li');
      li.appendChild(el('span', 'd-name', d.icon + ' ' + d.name));
      var bar = el('div', 'bar');
      var fill = el('div', 'fill lvl-' + d.level.id);
      fill.style.width = d.score + '%';
      bar.appendChild(fill);
      li.appendChild(bar);
      li.appendChild(el('span', 'd-score', d.score + '/100'));
      dl.appendChild(li);
    });

    var gl = document.getElementById('gap-list');
    gl.textContent = '';
    if (result.gaps.length === 0) {
      gl.appendChild(el('li', null, 'Respondiste "Sí" en todo. Siguiente paso: verificar con evidencia que cada control funciona.'));
    }
    result.gaps.slice(0, 8).forEach(function (g) {
      var li = el('li', g.critical ? 'critical' : '');
      li.appendChild(el('strong', null, (g.critical ? '⚠ ' : '') + g.text));
      li.appendChild(el('div', 'muted', g.domain + ' · respuesta: ' + ANSWER_LABELS[g.answer] + ' · peso ' + g.weight));
      li.appendChild(el('div', null, g.recommendation));
      gl.appendChild(li);
    });

    var section = document.getElementById('results');
    section.hidden = false;
    section.scrollIntoView({ behavior: 'smooth' });
  }

  function calculate() {
    var responses = readResponses();
    var missing = allQuestions().length - Object.keys(responses).length;
    var err = document.getElementById('form-error');
    if (missing > 0) {
      err.textContent = 'Faltan ' + missing + ' preguntas por responder. Las que queden sin respuesta cuentan como "No".';
      err.hidden = false;
    } else {
      err.hidden = true;
    }
    renderResults(window.ShieldScoring.evaluate(model, responses));
  }

  function downloadJson() {
    var payload = {
      tool: 'ShieldScan Community Edition',
      methodologyVersion: model.version,
      date: new Date().toISOString(),
      responses: readResponses(),
      result: window.ShieldScoring.evaluate(model, readResponses())
    };
    var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'shieldscan-resultado.json';
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }

  function reset() {
    document.getElementById('assessment').reset();
    document.getElementById('results').hidden = true;
    document.getElementById('form-error').hidden = true;
    updateProgress();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  document.addEventListener('DOMContentLoaded', function () {
    fetch('questions.json')
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (data) {
        model = data;
        renderForm();
        updateProgress();
        document.getElementById('btn-calc').addEventListener('click', calculate);
        document.getElementById('btn-reset').addEventListener('click', reset);
        document.getElementById('btn-print').addEventListener('click', function () { window.print(); });
        document.getElementById('btn-json').addEventListener('click', downloadJson);
      })
      .catch(function () {
        var err = document.getElementById('form-error');
        err.textContent = 'No se pudieron cargar las preguntas. Si abriste el archivo directo, usá un servidor local (ver README).';
        err.hidden = false;
      });
  });
})();
