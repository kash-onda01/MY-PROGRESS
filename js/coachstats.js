/* Statistiques du coach du Sport Center : évolution par exercice (jamais de mélange entre mouvements), records, volume,
   durées de gainage, phases, calibrations, prescriptions adaptatives et évaluation jour 1 / jour 100.
   Tout vient des séries réellement enregistrées et du profil de chaque exercice ; aucune donnée n'est inventée. */
(function () {
  "use strict";
  const MP = window.MP, D = MP.d, esc = MP.esc, E = window.MP_EXERCISES, P = window.MP_PROGRAM, K = () => MP.coach;
  const r1 = (v) => Math.round(v * 10) / 10;
  const sum = (a) => a.reduce((x, y) => x + y, 0);
  const mean = (a) => (a.length ? sum(a) / a.length : null);
  const table = (head, rows, cls) => '<div class="tablewrap' + (cls ? " " + cls : "") + '"><table><thead><tr>' + head.map((h) => "<th>" + esc(h) + "</th>").join("") + "</tr></thead><tbody>" + rows.join("") + "</tbody></table></div>";
  const tr = (cells) => "<tr>" + cells.map((c) => "<td>" + c + "</td>").join("") + "</tr>";
  const fdate = (d) => D.fmt(d, { day: "numeric", month: "short" });
  const nameOf = (id) => (E.byId[id] ? E.byId[id].name : id);

  /* Une séance d'un exercice : valeurs par série (côté faible pour les exercices unilatéraux), gauche / droite, charge, ressenti, exécution. */
  function exSeries(w, id) {
    const e = w.exercises.find((x) => x.id === id); if (!e || !e.sets.length) return null;
    const lib = E.byId[id] || {}, unit = e.unit || lib.unit, per = !!(e.per != null ? e.per : lib.per);
    const rows = e.sets.map((s) => { const sd = K().sides(unit, s); return { v: K().weak(unit, s, per) || 0, L: sd && sd.sided ? sd.L : null, R: sd && sd.sided ? sd.R : null, load: s.load || 0, feel: s.feelDef ? null : K().setFeel(s), q: s.quality || null }; });
    return { w, unit, per, timed: unit === "s", rows, best: Math.max.apply(null, rows.map((r) => r.v)), total: sum(rows.map((r) => r.v)), load: Math.max.apply(null, rows.map((r) => r.load)), sided: rows.some((r) => r.L != null), bestL: Math.max.apply(null, rows.map((r) => (r.L != null ? r.L : r.v))), bestR: Math.max.apply(null, rows.map((r) => (r.R != null ? r.R : r.v))) };
  }
  const history = (ws, id) => ws.map((w) => exSeries(w, id)).filter(Boolean);

  /* 1. Progression générale sur 100 jours */
  function overview(h) {
    const S = MP.sport; if (!S || !S.startDate()) return "";
    const n = S.dayNumber(D.today()); if (n == null || n < 1) return "";
    const cur = Math.min(P.days, n);
    let planned = 0, done = 0, missed = 0; const per = P.phases.map((p) => ({ p, plannedTotal: 0, plannedPast: 0, done: 0 }));
    for (let d = 1; d <= P.days; d++) {
      const s = S.sessionFor(d); if (!s || s.rest) continue; const ph = per[s.phase.n - 1]; ph.plannedTotal++;
      if (d <= cur) { const st = S.dayStatus(d); ph.plannedPast++; planned++; if (st === "done") { done++; ph.done++; } else if (st === "missed") missed++; }
    }
    const body = '<div class="grid cols4">' + h.kpi("Jour", cur + " / " + P.days, Math.round((cur / P.days) * 100) + " % du programme") + h.kpi("Séances réalisées", done + " / " + planned, "prévues jusqu'à aujourd'hui") + h.kpi("Séances manquées", missed, "rattrapables depuis Sport") + h.kpi("Régularité", planned ? Math.round((done / planned) * 100) + " %" : "—", "réalisées / prévues") + "</div>" +
      '<div class="progress mt-s"><span style="width:' + (cur / P.days) * 100 + '%"></span></div>' +
      '<div class="mt-s">' + h.C.hbars(per.map((x) => ({ label: "Phase " + x.p.n + " · " + x.p.name, value: x.done, max: Math.max(1, x.plannedTotal), text: x.done + " / " + x.plannedTotal + " séances", color: x.p.color, tip: "Phase " + x.p.n + " : " + x.done + " séance(s) réalisée(s) sur " + x.plannedTotal + " prévues" }))) + "</div>";
    return h.card("Progression générale des 100 jours", body, "Séances du programme réellement réalisées ; les jours de repos ne comptent pas comme manqués.");
  }

  /* 2. Records personnels */
  function records(h) {
    const best = {};
    h.ws.forEach((w) => { w.exercises.forEach((e) => { const x = exSeries(w, e.id); if (!x) return; const b = best[e.id] || (best[e.id] = { id: e.id, rec: null, load: 0, loadDate: null }); x.rows.forEach((r) => { if (!b.rec || r.v > b.rec.v) b.rec = Object.assign({ date: w.date, unit: x.unit }, r); if (r.load > b.load) { b.load = r.load; b.loadDate = w.date; } }); }); });
    const list = Object.keys(best).map((k) => best[k]).filter((b) => b.rec).sort((a, b) => nameOf(a.id).localeCompare(nameOf(b.id)));
    if (!list.length) return "";
    const rows = list.map((b) => { const r = b.rec, u = r.unit === "s" ? " s" : " rép."; return tr([esc(nameOf(b.id)), "<b>" + (r.L != null ? "G " + r.L + " / D " + r.R : r.v) + u + "</b>" + (r.load ? " × " + r.load + " kg" : ""), b.load ? b.load + " kg" : "—", esc(fdate(r.date))]); });
    return h.card("Records personnels", table(["Exercice", "Meilleure série", "Charge max", "Date"], rows), "Un record par exercice : les mouvements ne sont jamais mélangés. Pour un exercice unilatéral, la série compte par son côté le plus faible.");
  }

  /* 3. Évolution détaillée de l'exercice choisi (côtés gauche / droite, charges, ressenti, qualité) */
  function exerciseCard(h, id) {
    if (!id) return "";
    const hs = history(h.ws, id); if (!hs.length) return "";
    const lib = E.byId[id] || {}, timed = hs[0].timed, unit = timed ? "s" : "rép.", C = h.C, labels = hs.map((x) => D.short(x.w.date));
    const sided = hs.some((x) => x.sided);
    const series = sided ? [{ name: "Gauche", color: MP.color("sport"), values: hs.map((x) => x.bestL) }, { name: "Droite", color: "#69a8ff", values: hs.map((x) => x.bestR) }] : [{ name: "Meilleure série", color: MP.color("sport"), values: hs.map((x) => x.best) }];
    let out = C.line({ labels, series, unit, label: "Meilleure série par séance : " + nameOf(id) });
    if (hs.some((x) => x.load > 0)) out += '<h3 class="mt-s">Charge utilisée</h3>' + C.line({ labels, series: [{ name: "Charge max", color: "#eac46b", values: hs.map((x) => x.load || null) }], unit: "kg", label: "Charge maximale par séance" });
    const rows = hs.slice(-10).reverse().map((x) => { const feels = x.rows.map((r) => r.feel).filter(Boolean), q = x.rows.filter((r) => r.q); return tr([esc(fdate(x.w.date)), x.rows.map((r) => (r.L != null ? "G" + r.L + "/D" + r.R : r.v)).join(" · ") + (timed ? " s" : ""), x.load ? x.load + " kg" : "—", feels.length ? r1(mean(feels)) + " / 5" : "—", q.length ? Math.round((q.filter((r) => r.q === "clean").length / q.length) * 100) + " %" : "—"]); });
    out += '<h3 class="mt-s">10 dernières séances</h3>' + table(["Date", "Séries", "Charge", "Difficulté moy.", "Exécution propre"], rows);
    return h.card("Évolution détaillée · " + nameOf(id), out, "Données de cet exercice uniquement. La difficulté moyenne ne compte que les séries notées par toi.");
  }

  /* 4. Répétitions par semaine, volume, séries par groupe musculaire */
  function weekly(h) {
    const mon = D.startOfWeek(D.today()), weeks = []; for (let i = 9; i >= 0; i--) weeks.push(D.add(mon, -7 * i));
    const per = weeks.map((m) => { const list = h.ws.filter((w) => w.date >= m && w.date <= D.add(m, 6)); let reps = 0, sets = 0, vol = 0; const groups = {}; list.forEach((w) => w.exercises.forEach((e) => e.sets.forEach((s) => { sets++; if (e.unit !== "s") { reps += s.reps || 0; if (s.load) vol += (s.reps || 0) * s.load; } groups[e.group] = (groups[e.group] || 0) + 1; }))); return { m, n: list.length, reps, sets, vol: Math.round(vol), groups }; });
    if (!sum(per.map((x) => x.sets))) return "";
    const C = h.C, labels = per.map((x) => D.short(x.m));
    let out = C.bars({ labels, series: [{ name: "Répétitions", color: MP.color("sport"), values: per.map((x) => x.reps) }], unit: "rép.", label: "Répétitions par semaine" });
    out += '<h3 class="mt-s">Séries par semaine</h3>' + C.bars({ labels, series: [{ name: "Séries", color: "#69a8ff", values: per.map((x) => x.sets) }], unit: "séries", label: "Séries par semaine" });
    if (sum(per.map((x) => x.vol)) > 0) out += '<h3 class="mt-s">Volume chargé (charge × répétitions)</h3>' + C.bars({ labels, series: [{ name: "Volume", color: "#eac46b", values: per.map((x) => x.vol) }], unit: "kg·rép.", label: "Volume chargé par semaine" });
    const g4 = {}; per.slice(-4).forEach((x) => Object.keys(x.groups).forEach((k) => (g4[k] = (g4[k] || 0) + x.groups[k])));
    const gl = Object.keys(g4).sort((a, b) => g4[b] - g4[a]);
    if (gl.length) { const mx = g4[gl[0]]; out += '<h3 class="mt-s">Séries par groupe musculaire (4 dernières semaines)</h3>' + C.hbars(gl.map((k) => ({ label: k, value: g4[k], max: mx, text: g4[k] + " séries", color: MP.color("sport"), tip: k + " : " + g4[k] + " séries" }))); }
    return h.card("Volume d'entraînement", out, "Répétitions et séries réellement validées, par semaine (séries chronométrées exclues des répétitions).");
  }

  /* 5. Durées de gainage et de tenues (gauche / droite séparés) */
  function holds(h) {
    const ids = []; h.ws.forEach((w) => w.exercises.forEach((e) => { const lib = E.byId[e.id] || {}; if ((e.unit || lib.unit) === "s" && e.sets.length && ids.indexOf(e.id) < 0) ids.push(e.id); }));
    if (!ids.length) return "";
    const out = ids.slice(0, 6).map((id) => { const hs = history(h.ws, id); if (!hs.length) return ""; const sided = hs.some((x) => x.sided), labels = hs.map((x) => D.short(x.w.date)); return "<h3 class=\"mt-s\">" + esc(nameOf(id)) + "</h3>" + h.C.line({ labels, series: sided ? [{ name: "Gauche", color: MP.color("sport"), values: hs.map((x) => x.bestL) }, { name: "Droite", color: "#69a8ff", values: hs.map((x) => x.bestR) }] : [{ name: "Meilleure durée", color: MP.color("sport"), values: hs.map((x) => x.best) }], unit: "s", label: "Durée tenue : " + nameOf(id) }); }).join("");
    return h.card("Gainage et tenues", out, "Durées tenues proprement, exercice par exercice ; les côtés gauche et droit sont suivis séparément.");
  }

  /* 6. Comparaison des phases */
  function phases(h) {
    const rows = P.phases.map((p) => {
      const list = h.ws.filter((w) => w.phase === p.n && !w.test); if (!list.length) return null;
      const sets = [].concat.apply([], list.map((w) => [].concat.apply([], w.exercises.map((e) => e.sets.map((s) => ({ e, s }))))));
      const feels = sets.filter((x) => !x.s.feelDef && K().setFeel(x.s)).map((x) => K().setFeel(x.s)), q = sets.filter((x) => x.s.quality);
      return tr([esc("Phase " + p.n + " · " + p.name), String(list.length), String(sets.length), String(sum(sets.map((x) => (x.e.unit === "s" ? 0 : x.s.reps || 0)))), feels.length ? r1(mean(feels)) + " / 5" : "—", q.length ? Math.round((q.filter((x) => x.s.quality === "clean").length / q.length) * 100) + " %" : "—"]);
    }).filter(Boolean);
    if (!rows.length) return "";
    return h.card("Comparaison des phases", table(["Phase", "Séances", "Séries", "Répétitions", "Difficulté moy.", "Exécution propre"], rows), "Séances du programme classées par phase (évaluations exclues).");
  }

  /* 7. Historique de calibration */
  function calibrations(h) {
    const pr = MP.db.sport.profiles || {}, all = [];
    Object.keys(pr).forEach((id) => (pr[id].cals || []).forEach((c) => all.push(Object.assign({ id }, c))));
    if (!all.length) return "";
    all.sort((a, b) => b.d.localeCompare(a.d));
    const rows = all.slice(0, 15).map((c) => { const u = (E.byId[c.id] || {}).unit === "s" ? " s" : " rép."; return tr([esc(fdate(c.d)), esc(nameOf(c.id)), esc(c.src), (c.L != null ? "G " + c.L + " / D " + c.R : c.v) + u + (c.load ? " × " + c.load + " kg" : ""), "≈ " + Math.round(c.est) + u]); });
    return h.card("Historique de calibration", table(["Date", "Exercice", "Type", "Série réalisée", "Niveau estimé"], rows), "Chaque exercice est calibré individuellement (première fois, nouvelle variante, point de contrôle de phase, évaluation).");
  }

  /* 8. Évolution des prescriptions adaptatives */
  function adaptive(h, id) {
    const pr = MP.db.sport.profiles || {}; let out = "";
    const p = id && pr[id];
    if (p && p.adj && p.adj.length) out += "<h3>" + esc(nameOf(id)) + "</h3>" + table(["Date", "Jour", "Ajustement"], p.adj.slice(-12).reverse().map((a) => tr([esc(fdate(a.d)), a.day ? "J" + a.day : "—", esc(a.t)])));
    const glob = []; Object.keys(pr).forEach((k) => (pr[k].adj || []).forEach((a) => glob.push(Object.assign({ id: k }, a))));
    glob.sort((a, b) => b.d.localeCompare(a.d));
    if (glob.length) out += '<h3 class="mt-s">Derniers ajustements, tous exercices</h3>' + table(["Date", "Exercice", "Ajustement"], glob.slice(0, 12).map((a) => tr([esc(fdate(a.d)), esc(nameOf(a.id)), esc(a.t)])));
    if (!out) return "";
    return h.card("Évolution des prescriptions adaptatives", out, "Ce que ton coach a changé après tes séances (objectif, charge, tempo, variante), avec la raison.");
  }

  /* 9. Difficulté ressentie (5 niveaux, séries notées par toi uniquement) */
  function feel(h) {
    let tot = 0, def = 0; const cnt = [0, 0, 0, 0, 0, 0];
    h.ws.forEach((w) => w.exercises.forEach((e) => e.sets.forEach((s) => { if (!s.feel) return; tot++; if (s.feelDef) def++; else cnt[s.feel]++; })));
    const ex = cnt.slice(1).reduce((a, b) => a + b, 0); if (!tot) return "";
    const mx = Math.max.apply(null, cnt.slice(1));
    return h.card("Difficulté ressentie des séries", ex ? h.C.hbars([1, 2, 3, 4, 5].map((k) => ({ label: K().FEEL[k], value: cnt[k], max: mx || 1, text: cnt[k] + " séries", color: ["#4fd1a1", "#8ae0c0", "#69a8ff", "#eac46b", "#ff7a85"][k - 1], tip: K().FEEL[k] + " : " + cnt[k] + " séries" }))) : "", ex + " série(s) notée(s) par toi ; " + def + " laissée(s) sur « Adaptée » par défaut (non comptées ici).");
  }

  /* 10. Évaluation jour 1 / jour 100 : pompes, squats, tractions en supination, gainage face, gainage latéral gauche et droit */
  function tests(h, tests) {
    if (!tests.length) return "";
    const tplIds = (P.templates.TEST ? P.templates.TEST.ex : []).map((en) => (typeof en === "string" ? en : en.id));
    const ids = tplIds.slice(); tests.forEach((w) => w.exercises.forEach((e) => { if (e.sets.length && ids.indexOf(e.id) < 0) ids.push(e.id); }));
    let legacy = false;
    const rowsFor = (id) => {
      const lib = E.byId[id] || {}, vals = tests.map((w) => exSeries(w, id)); if (!vals.some(Boolean)) return [];
      const u = lib.unit === "s" ? " s" : " rép.", pick = (x, side) => (!x ? null : x.sided ? (side === "L" ? x.bestL : x.bestR) : (legacy = legacy || !!lib.per, x.best));
      const mk = (label, side) => { const v = vals.map((x) => pick(x, side)), a = v.find((q) => q != null), b = v.slice().reverse().find((q) => q != null), d = v.length > 1 && a != null && b != null ? b - a : null; return tr([esc(label)].concat(v.map((q) => (q == null ? "—" : q + u))).concat(tests.length > 1 ? ['<span class="' + (d > 0 ? "pos" : d < 0 ? "neg" : "") + '">' + (d == null ? "—" : (d > 0 ? "+" : "") + d) + "</span>"] : [])); };
      return lib.per ? [mk(lib.name + " · gauche", "L"), mk(lib.name + " · droite", "R")] : [mk(lib.name || id, "")];
    };
    const rows = [].concat.apply([], ids.map(rowsFor));
    return h.card("Évaluations de performance", table(["Exercice"].concat(tests.map((w) => D.short(w.date) + (w.programDay ? " · J" + w.programDay : ""))).concat(tests.length > 1 ? ["Écart"] : []), rows) + (legacy ? '<p class="small muted mt-s">Une valeur identique à gauche et à droite vient d\'une ancienne saisie à valeur unique (avant le suivi gauche / droite).</p>' : "") + (tests.length === 1 ? '<p class="small muted mt-s">Refais l\'évaluation au jour 100 pour mesurer ta progression : mêmes exercices, comparables à ceux du jour 1.</p>' : ""), "Un effort maximal propre par exercice, au jour 1 puis au jour 100 : pompes, squats, tractions en supination, gainage de face, gainage latéral gauche et droit.");
  }

  MP.coachStats = {
    exSeries, history,
    /* Cartes affichées sous « Progression par exercice » (h = { card, kpi, empty, C, ws }) */
    html(h, exId) { return exerciseCard(h, exId) + records(h) + weekly(h) + holds(h) + phases(h) + calibrations(h) + adaptive(h, exId) + feel(h); },
    overview, tests
  };
})();
