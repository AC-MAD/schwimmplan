/* SchwimmPlan Demo – läuft komplett im Browser. Keine Server, keine Cookies.
   Gespeichert wird nur im localStorage dieses Geräts. */
(function () {
  "use strict";

  var DRILLS = window.SCHWIMMPLAN_DRILLS || [];
  /* Review mode: drafts d13–d60, loaded only if drafts/review-drills.js is present. NOT validated. */
  var REVIEW = window.SP_REVIEW_DRILLS || [];
  var ALL = DRILLS.concat(REVIEW);
  var REVIEW_IDS = {}; REVIEW.forEach(function (d) { REVIEW_IDS[d.id] = true; });
  var reviewOn = false;
  var STORE_KEY = "schwimmplan.session.v1";
  var WARMUP = ["Wassergewöhnung", "Einschwimmen"];
  var COOLDOWN = ["Ausschwimmen", "Abschluss an Land"];

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function byId(id) { for (var i = 0; i < ALL.length; i++) if (ALL[i].id === id) return ALL[i]; return null; }
  function uniq(list) { var o = []; list.forEach(function (x) { if (o.indexOf(x) < 0) o.push(x); }); return o; }

  /* Karte (für Druck und Kartenseite) */
  /* Card design v2: illustration-free, B/W print-safe */
  function nr(id) { return String(id || "").replace(/^d/, ""); }
  function levelBadge(lv) {
    var cls = lv === "Anfänger" ? "lv-1" : (lv === "Fortgeschritten" ? "lv-3" : "lv-2");
    return '<span class="badge ' + cls + '" title="Niveau">' + esc(lv) + '</span>';
  }
  /* Schema v2: optional fields – badges only when values are actually present (no invented data) */
  function ageText(d) {
    var a = d.age_min, b = d.age_max;
    if (a == null && b == null) return "";
    if (a != null && b != null) return a === b ? a + " J." : a + "–" + b + " J.";
    return a != null ? "ab " + a + " J." : "bis " + b + " J.";
  }
  function optionalBadges(d) {
    var out = "";
    var age = ageText(d);
    if (age) out += '<span class="badge age" title="Alter">' + esc(age) + '</span>';
    if (d.risk_level) out += '<span class="badge risk risk-' + esc(d.risk_level) + '" title="Risiko (geprüft)">Risiko: ' + esc(d.risk_level) + '</span>';
    if (d.hamza_checked === true) out += '<span class="badge checked" title="Fachlich geprüft">✓ geprüft</span>';
    (d.visual_tags || []).forEach(function (t) { out += '<span class="badge tag">#' + esc(t) + '</span>'; });
    return out;
  }
  function cardHTML(d) {
    var mats = d.material.filter(function (m) { return m !== "keins"; });
    return '<article class="a6card v2" aria-label="Übungskarte ' + esc(d.id) + ': ' + esc(d.titel) + '">' +
      '<header class="c-head"><div class="c-nr" aria-hidden="true">' + esc(nr(d.id)) + '</div>' +
      '<div class="c-headtext"><h4>' + esc(d.titel) + '</h4>' +
      '<div class="c-badges"><span class="badge phase">' + esc(d.phase) + '</span>' + levelBadge(d.niveau) +
      '<span class="badge time">' + esc(d.dauer) + ' Min</span>' + optionalBadges(d) + '</div></div></header>' +
      '<div class="c-row"><span class="c-label">Gruppe</span> ' + esc(d.gruppe) + '</div>' +
      '<div class="c-row"><span class="c-label">Material</span> ' + (mats.length ? mats.map(function (m) { return '<span class="chk" aria-hidden="true"></span>' + esc(m); }).join(" ") : 'keins') + '</div>' +
      '<div class="c-block"><div class="c-label">Ziel</div><div>' + esc(d.ziel) + '</div></div>' +
      '<div class="c-block"><div class="c-label">Ablauf</div><div>' + esc(d.ablauf) + '</div></div>' +
      '<div class="c-safe" role="note"><div class="c-safe-title"><span aria-hidden="true">⚠</span> Sicherheit</div>' + esc(d.sicherheit) + '</div>' +
      '<div class="c-draft">' + (REVIEW_IDS[d.id] ? 'REVIEW-ENTWURF, nicht validiert · ' : '') + esc(d.status) + ' · Aufsichtspflicht vor Ort beachten · SchwimmPlan Demo · ' + esc(d.id) + '</div>' +
      '</article>';
  }
  function sheetsHTML(drills) {
    var out = "";
    for (var i = 0; i < drills.length; i += 4) {
      out += '<div class="sheet">' + drills.slice(i, i + 4).map(cardHTML).join("") + '</div>';
    }
    return out;
  }
  window.SchwimmPlanCards = { cardHTML: cardHTML, sheetsHTML: sheetsHTML };

  /* Ab hier nur auf demo.html */
  if (!document.getElementById("builder")) return;

  var state = { items: [], target: 60, gruppe: "", datum: "", bahnen: "", notizen: "" };

  function load() {
    try {
      var raw = window.localStorage.getItem(STORE_KEY);
      if (!raw) return;
      applyState(JSON.parse(raw));
    } catch (e) { /* localStorage nicht verfügbar – Demo läuft trotzdem */ }
  }
  function applyState(s) {
    if (!s || !Array.isArray(s.items)) return false;
    function str(v) { return typeof v === "string" ? v.slice(0, 2000) : ""; }
    state.items = s.items.filter(function (id, i, a) { return typeof id === "string" && !!byId(id) && a.indexOf(id) === i; });
    state.target = [45, 60, 90].indexOf(+s.target) >= 0 ? +s.target : 60;
    state.gruppe = str(s.gruppe); state.datum = str(s.datum);
    state.bahnen = str(s.bahnen); state.notizen = str(s.notizen);
    return true;
  }
  function save() {
    try { window.localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) {}
  }

  var el = {
    phase: document.getElementById("f-phase"),
    niveau: document.getElementById("f-niveau"),
    material: document.getElementById("f-material"),
    library: document.getElementById("library"),
    session: document.getElementById("session"),
    total: document.getElementById("totalbar"),
    warnings: document.getElementById("warnings"),
    target: document.getElementById("s-target"),
    gruppe: document.getElementById("s-gruppe"),
    datum: document.getElementById("s-datum"),
    bahnen: document.getElementById("s-bahnen"),
    notizen: document.getElementById("s-notizen"),
    printPlan: document.getElementById("print-plan"),
    printCards: document.getElementById("print-cards")
  };

  function fillSelect(sel, values) {
    values.forEach(function (v) {
      var o = document.createElement("option"); o.value = v; o.textContent = v; sel.appendChild(o);
    });
  }
  function visible() { return reviewOn ? ALL : DRILLS; }
  function rebuildFilters() {
    [el.phase, el.niveau, el.material].forEach(function (s) { while (s.options.length > 1) s.remove(1); s.value = ""; });
    fillSelect(el.phase, uniq(visible().map(function (d) { return d.phase; })));
    fillSelect(el.niveau, uniq(visible().map(function (d) { return d.niveau; })));
    fillSelect(el.material, uniq([].concat.apply([], visible().map(function (d) { return d.material; }))).sort());
  }
  rebuildFilters();

  var checkedOnly = false;
  function matches(d) {
    if (checkedOnly && d.hamza_checked !== true) return false;
    var p = el.phase.value, n = el.niveau.value, m = el.material.value;
    if (p && d.phase !== p) return false;
    if (n && !(d.niveau === n || d.niveau === "Gemischt")) return false;
    if (m && d.material.indexOf(m) < 0) return false;
    return true;
  }

  function renderLibrary() {
    var list = visible().filter(matches);
    if (!list.length) {
      el.library.innerHTML = checkedOnly && !visible().some(function (d) { return d.hamza_checked === true; })
        ? '<p class="empty">Noch keine Übung ist fachlich geprüft (0 von ' + visible().length + '). Alle Inhalte sind Entwürfe.</p>'
        : '<p class="empty">Keine Übung passt zu diesen Filtern.</p>';
      return;
    }
    el.library.innerHTML = list.map(function (d) {
      var inSession = state.items.indexOf(d.id) >= 0;
      return '<div class="drill">' +
        '<div class="title">' + esc(d.titel) + '</div>' +
        '<div class="meta">' + esc(d.phase) + ' · ' + esc(d.niveau) + ' · ' + d.dauer + ' Min · Material: ' + esc(d.material.join(", ")) + '</div>' +
        '<div>' + esc(d.ziel) + '</div>' +
        (optionalBadges(d) ? '<div class="lib-badges">' + optionalBadges(d) + '</div>' : '') +
        '<div class="draft">' + (REVIEW_IDS[d.id] ? '<span class="review-badge">REVIEW-ENTWURF ' + esc(d.id) + ' – nicht validiert</span> ' : '') + esc(d.status) + '</div>' +
        '<div class="actions"><button class="btn small primary" type="button" data-add="' + d.id + '" aria-label="' + esc(d.titel) + (inSession ? ' ist im Plan' : ' zum Plan hinzufügen') + '"' + (inSession ? ' disabled' : '') + '>' +
        (inSession ? 'Im Plan' : '+ Zum Plan') + '</button></div>' +
        '</div>';
    }).join("");
  }

  function total() { return state.items.reduce(function (s, id) { return s + byId(id).dauer; }, 0); }

  function renderSession() {
    var t = total();
    el.total.textContent = "Gesamt: " + t + " von " + state.target + " Minuten" +
      (t > state.target ? " – " + (t - state.target) + " Min zu viel" : (t < state.target ? " – noch " + (state.target - t) + " Min frei" : " – passt genau"));
    el.total.className = "totalbar" + (t > state.target ? " over" : "");

    var warn = [];
    if (state.items.length) {
      var phases = state.items.map(function (id) { return byId(id).phase; });
      if (!phases.some(function (p) { return WARMUP.indexOf(p) >= 0; })) warn.push("Kein Aufwärmteil (Wassergewöhnung oder Einschwimmen) im Plan.");
      else if (WARMUP.indexOf(phases[0]) < 0) warn.push("Die erste Übung ist kein Aufwärmteil.");
      if (!phases.some(function (p) { return COOLDOWN.indexOf(p) >= 0; })) warn.push("Kein Ausschwimmen im Plan.");
      else if (COOLDOWN.indexOf(phases[phases.length - 1]) < 0) warn.push("Die letzte Übung ist kein Ausschwimmen.");
    }
    if (t > state.target) warn.push("Der Plan ist länger als die Trainingszeit.");
    el.warnings.innerHTML = warn.map(function (w) { return "<li>" + esc(w) + "</li>"; }).join("");

    if (!state.items.length) {
      el.session.innerHTML = '<p class="empty">Noch keine Übungen. Links auswählen und „+ Zum Plan“ tippen.</p>';
    } else {
      el.session.innerHTML = state.items.map(function (id, i) {
        var d = byId(id);
        return '<div class="drill">' +
          '<div class="title"><span class="seq">' + (i + 1) + '.</span>' + esc(d.titel) + (REVIEW_IDS[id] ? ' <span class="review-badge">Review-Entwurf</span>' : '') + '</div>' +
          '<div class="meta">' + esc(d.phase) + ' · ' + d.dauer + ' Min · ' + esc(d.material.join(", ")) + '</div>' +
          '<div class="actions">' +
          '<button class="btn small ghost" type="button" data-up="' + i + '"' + (i === 0 ? ' disabled' : '') + ' aria-label="' + esc(d.titel) + ' nach oben">↑</button>' +
          '<button class="btn small ghost" type="button" data-down="' + i + '"' + (i === state.items.length - 1 ? ' disabled' : '') + ' aria-label="' + esc(d.titel) + ' nach unten">↓</button>' +
          '<button class="btn small ghost" type="button" data-remove="' + i + '" aria-label="' + esc(d.titel) + ' entfernen">Entfernen</button>' +
          '</div></div>';
      }).join("");
    }
  }

  var announcer = document.getElementById("sr-announce");
  function announce(msg) { if (announcer) { announcer.textContent = ""; setTimeout(function () { announcer.textContent = msg; }, 30); } }
  function focusSel(sel) { var n = document.querySelector(sel); if (n && !n.disabled) n.focus(); else { var h = document.getElementById("h-ses"); if (h) { h.setAttribute("tabindex", "-1"); h.focus(); } } }
  function renderAll() { renderLibrary(); renderSession(); save(); }

  function buildPrintPlan() {
    var t0 = 0;
    var rows = state.items.map(function (id, i) {
      var d = byId(id);
      var from = t0; t0 += d.dauer;
      return "<tr><td class='p-step'>" + (i + 1) + "</td>" +
        "<td class='p-time'>" + from + "–" + t0 + "<br><small>" + d.dauer + " Min</small></td>" +
        "<td><div class='p-title'>" + esc(d.titel) + " <span class='p-id'>" + esc(d.id) + "</span></div>" +
        "<div class='p-badges'><span class='badge phase'>" + esc(d.phase) + "</span>" + levelBadge(d.niveau) + "</div>" +
        (REVIEW_IDS[id] ? "<div class='p-review'>[REVIEW-ENTWURF, nicht validiert]</div>" : "") +
        "<div>" + esc(d.ablauf) + "</div><div class='p-mat'>Material: " + esc(d.material.join(", ")) + "</div></td>" +
        "<td class='p-safe'><span aria-hidden='true'>⚠</span> " + esc(d.sicherheit) + "</td></tr>";
    }).join("");
    var over = total() > state.target;
    el.printPlan.innerHTML =
      "<div class='p-head'><div><div class='p-kicker'>SchwimmPlan · Stundenbild</div>" +
      "<h2 class='p-h'>" + (state.gruppe ? esc(state.gruppe) : "Trainingsstunde") + "</h2></div>" +
      "<table class='p-meta'><tr><th>Datum</th><td>" + esc(state.datum || "________") + "</td><th>Bahnen/Bereich</th><td>" + esc(state.bahnen || "________") + "</td></tr>" +
      "<tr><th>Dauer</th><td class='plan-total'>" + total() + " / " + state.target + " Min" + (over ? " (zu lang!)" : "") + "</td><th>Übungen</th><td>" + state.items.length + "</td></tr></table></div>" +
      (state.notizen ? "<div class='p-notes'><strong>Notizen:</strong> " + esc(state.notizen) + "</div>" : "") +
      "<table class='p-table'><thead><tr><th>#</th><th>Zeit</th><th>Übung, Ablauf, Material</th><th>Sicherheit</th></tr></thead><tbody>" +
      rows + "</tbody></table>" +
      "<div class='p-foot'><div>Anwesend: ____ Kinder · Helfer:innen: ________ · Gezählt vor/nach: ☐ / ☐</div>" +
      "<div>Was lief gut / was ändern: _______________________________________________</div>" +
      "<div class='p-legal'>Demo-Inhalte: Entwurf – fachlich zu prüfen. Aufsichtspflicht und Bäderregeln vor Ort haben Vorrang. Erstellt mit SchwimmPlan (Demo).</div></div>";
  }

  function doPrint(mode) {
    if (!state.items.length) { alert("Bitte zuerst Übungen zum Plan hinzufügen."); return; }
    if (mode === "plan") buildPrintPlan();
    else el.printCards.innerHTML = sheetsHTML(state.items.map(byId));
    document.body.classList.remove("mode-plan", "mode-cards");
    document.body.classList.add(mode === "plan" ? "mode-plan" : "mode-cards");
    window.print();
  }

  /* Review toggle (only if review data is loaded) */
  var rt = document.getElementById("review-toggle");
  if (rt) {
    if (!REVIEW.length) { rt.parentNode.style.display = "none"; }
    rt.checked = false;
    rt.addEventListener("change", function () {
      reviewOn = rt.checked;
      document.body.classList.toggle("review-on", reviewOn);
      rebuildFilters(); renderLibrary();
    });
  }

  var ct = document.getElementById("checked-toggle");
  if (ct) {
    ct.checked = false;
    var cnt = document.getElementById("checked-count");
    if (cnt) cnt.textContent = String(DRILLS.concat(REVIEW).filter(function (d) { return d.hamza_checked === true; }).length);
    ct.addEventListener("change", function () { checkedOnly = ct.checked; renderLibrary(); });
  }

  /* Ereignisse */
  [el.phase, el.niveau, el.material].forEach(function (s) { s.addEventListener("change", renderLibrary); });
  document.getElementById("f-reset").addEventListener("click", function () {
    el.phase.value = ""; el.niveau.value = ""; el.material.value = ""; renderLibrary();
  });
  el.library.addEventListener("click", function (e) {
    var btn = e.target.closest ? e.target.closest("button") : e.target; if (!btn) return;
    var id = btn.getAttribute("data-add");
    if (id && state.items.indexOf(id) < 0) { state.items.push(id); renderAll(); announce(byId(id).titel + " hinzugefügt. Gesamt " + total() + " Minuten."); focusSel('[data-remove="' + (state.items.length - 1) + '"]'); }
  });
  el.session.addEventListener("click", function (e) {
    var t = e.target.closest ? e.target.closest("button") : e.target, i, next = null, msg = "";
    if (!t) return;
    if ((i = t.getAttribute("data-remove")) !== null) { msg = byId(state.items[+i]).titel + " entfernt."; state.items.splice(+i, 1); next = state.items.length ? '[data-remove="' + Math.min(+i, state.items.length - 1) + '"]' : null; }
    else if ((i = t.getAttribute("data-up")) !== null && +i > 0) { var a = state.items[+i]; state.items[+i] = state.items[+i - 1]; state.items[+i - 1] = a; next = '[data-up="' + (+i - 1) + '"]'; msg = byId(a).titel + " ist jetzt an Position " + (+i) + "."; }
    else if ((i = t.getAttribute("data-down")) !== null && +i < state.items.length - 1) { var b = state.items[+i]; state.items[+i] = state.items[+i + 1]; state.items[+i + 1] = b; next = '[data-down="' + (+i + 1) + '"]'; msg = byId(b).titel + " ist jetzt an Position " + (+i + 2) + "."; }
    else return;
    renderAll(); announce(msg); focusSel(next || "#h-ses");
  });
  el.target.addEventListener("change", function () { state.target = +el.target.value; renderAll(); });
  ["gruppe", "datum", "bahnen", "notizen"].forEach(function (k) {
    el[k].addEventListener("input", function () { state[k] = el[k].value; save(); });
  });
  document.getElementById("print-plan-btn").addEventListener("click", function () { doPrint("plan"); });
  document.getElementById("print-cards-btn").addEventListener("click", function () { doPrint("cards"); });
  document.getElementById("clear-btn").addEventListener("click", function () {
    if (!confirm("Plan und lokal gespeicherte Daten auf diesem Gerät löschen?")) return;
    try { window.localStorage.removeItem(STORE_KEY); } catch (e) {}
    state = { items: [], target: 60, gruppe: "", datum: "", bahnen: "", notizen: "" };
    el.target.value = "60"; el.gruppe.value = ""; el.datum.value = ""; el.bahnen.value = ""; el.notizen.value = "";
    renderLibrary(); renderSession();
  });

  /* Sicherung: Export / Import als JSON-Datei (bleibt lokal, kein Upload) */
  document.getElementById("export-btn").addEventListener("click", function () {
    var blob = new Blob([JSON.stringify(state, null, 1)], { type: "application/json" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "schwimmplan-" + (state.datum || new Date().toISOString().slice(0, 10)) + ".json";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    announce("Plan als Datei exportiert.");
  });
  document.getElementById("import-btn").addEventListener("click", function () { document.getElementById("import-file").click(); });
  document.getElementById("import-file").addEventListener("change", function (e) {
    var file = e.target.files && e.target.files[0]; if (!file) return;
    var r = new FileReader();
    r.onload = function () {
      var ok = false;
      try { ok = applyState(JSON.parse(r.result)); } catch (err) { ok = false; }
      e.target.value = "";
      if (!ok) { alert("Diese Datei ist kein gültiger SchwimmPlan-Export."); return; }
      el.target.value = String(state.target);
      el.gruppe.value = state.gruppe; el.datum.value = state.datum; el.bahnen.value = state.bahnen; el.notizen.value = state.notizen;
      renderAll(); announce("Plan importiert: " + state.items.length + " Übungen.");
    };
    r.readAsText(file);
  });

  load();
  el.target.value = String(state.target);
  el.gruppe.value = state.gruppe; el.datum.value = state.datum; el.bahnen.value = state.bahnen; el.notizen.value = state.notizen;
  renderLibrary(); renderSession();
})();
