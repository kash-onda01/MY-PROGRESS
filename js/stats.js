/* Statistics : toutes les statistiques de l'application, calculées uniquement à partir des données enregistrées.
   Aucune donnée n'est inventée : sans données, une page vide explique comment en produire. */
(function () {
  "use strict";
  const MP = window.MP, D = MP.d, esc = MP.esc, C = () => MP.charts;
  const ui = { tab: "sport", ex: "", a: "", b: "", days: 30, month: "" };
  const num = (v) => Math.round(v * 10) / 10;

  const empty = (t, s) => '<div class="empty"><b>' + esc(t) + "</b>" + esc(s || "") + "</div>";
  const kpi = (label, value, sub) => '<div class="card"><div class="kpi"><span class="label">' + esc(label) + '</span><span class="value">' + value + "</span>" + (sub ? '<span class="sub">' + esc(sub) + "</span>" : "") + "</div></div>";
  const card = (title, body, sub) => '<div class="card mt"><div class="card-head"><div><h2>' + esc(title) + "</h2>" + (sub ? '<p class="muted small">' + esc(sub) + "</p>" : "") + "</div></div>" + body + "</div>";

  /* ---------- Sport ---------- */
  const workouts = () => MP.db.workouts.slice().sort((a, b) => a.date.localeCompare(b.date) || String(a.startedAt).localeCompare(String(b.startedAt)));
  const setsOf = (w) => w.exercises.reduce((a, e) => a.concat(e.sets.map((s) => Object.assign({ ex: e }, s))), []);
  const repsOf = (w) => setsOf(w).reduce((a, s) => a + (s.reps || 0), 0);
  const labelOf = (w, i, all) => D.short(w.date) + (all.filter((x) => x.date === w.date).length > 1 ? " #" + (all.filter((x, j) => x.date === w.date && j <= i).length) : "");
  const wname = (w) => D.fmt(w.date, { day: "numeric", month: "short" }) + " · " + w.title;

  function exStats(w, id) {
    const e = w.exercises.find((x) => x.id === id); if (!e || !e.sets.length) return null;
    const timed = e.unit === "s", per = !!(e.per != null ? e.per : (MP.coach && window.MP_EXERCISES.byId[id] ? window.MP_EXERCISES.byId[id].per : false));
    const vals = e.sets.map((s) => (MP.coach && per ? MP.coach.weak(timed ? "s" : "reps", s, true) : timed ? s.seconds : s.reps) || 0);
    return { timed, sets: e.sets.length, total: vals.reduce((a, b) => a + b, 0), best: Math.max(...vals), load: Math.max(0, ...e.sets.map((s) => s.load || 0)), name: e.name };
  }

  function weeksList(n) { const out = [], mon = D.startOfWeek(D.today()); for (let i = n - 1; i >= 0; i--) out.push(D.add(mon, -7 * i)); return out; }

  function sportTab() {
    const ws = workouts(); if (!ws.length) return card("Sport", empty("Aucune séance enregistrée", "Termine une séance dans Sport Center : tes séries réelles alimenteront toutes ces statistiques."));
    const allSets = ws.reduce((a, w) => a.concat(setsOf(w)), []), reps = allSets.reduce((a, s) => a + (s.reps || 0), 0), eff = allSets.filter((s) => s.effort), fe = allSets.filter((s) => s.feel && !s.feelDef), minutes = ws.reduce((a, w) => a + (w.durationSec || 0), 0) / 60;
    let out = '<div class="grid cols4">' + kpi("Séances", ws.length) + kpi("Séries effectuées", allSets.length) + kpi("Répétitions réelles", reps.toLocaleString("fr-FR"), "Séries chronométrées exclues") + (eff.length || !fe.length ? kpi("Effort moyen ressenti", eff.length ? num(eff.reduce((a, s) => a + s.effort, 0) / eff.length) + " / 10" : "—", eff.length ? eff.length + " série(s) renseignée(s)" : "Aucune intensité saisie") : kpi("Difficulté moyenne ressentie", num(fe.reduce((a, s) => a + s.feel, 0) / fe.length) + " / 5", fe.length + " série(s) notée(s) par toi")) + "</div>";
    out += '<p class="muted small mt-s">Durée cumulée : ' + Math.round(minutes) + " min.</p>";
    const H = { card, kpi, empty, C: C(), ws };
    if (MP.coachStats) out += MP.coachStats.overview(H);

    out += card("Évolution des performances", C().line({ labels: ws.map((w, i) => labelOf(w, i, ws)), series: [{ name: "Répétitions par séance", color: MP.color("sport"), values: ws.map(repsOf) }], area: true, unit: "rép.", label: "Répétitions réelles par séance" }), "Total des répétitions réellement effectuées à chaque séance.");

    /* Progression par exercice */
    const exIds = []; ws.forEach((w) => w.exercises.forEach((e) => { if (e.sets.length && !exIds.find((x) => x.id === e.id)) exIds.push({ id: e.id, name: e.name }); }));
    exIds.sort((a, b) => a.name.localeCompare(b.name));
    if (!exIds.find((x) => x.id === ui.ex)) ui.ex = exIds.length ? exIds[0].id : "";
    const pts = ws.map((w, i) => ({ w, i, s: exStats(w, ui.ex) })).filter((p) => p.s);
    const timed = pts.length && pts[0].s.timed, unit = timed ? "s" : "rép.";
    out += card("Progression par exercice", '<div class="field" style="max-width:420px"><label for="stEx">Exercice</label><select id="stEx" data-change="st-ex">' + exIds.map((x) => '<option value="' + esc(x.id) + '"' + (x.id === ui.ex ? " selected" : "") + ">" + esc(x.name) + "</option>").join("") + "</select></div>" +
      (pts.length ? C().line({ labels: pts.map((p) => D.short(p.w.date)), series: [{ name: "Meilleure série", color: MP.color("sport"), values: pts.map((p) => p.s.best) }, { name: "Total de la séance", color: "#69a8ff", values: pts.map((p) => p.s.total) }], unit, label: "Progression de l'exercice" }) + '<div class="tablewrap mt-s"><table><thead><tr><th>Date</th><th>Séries</th><th>Meilleure série</th><th>Total</th><th>Charge max</th></tr></thead><tbody>' + pts.slice().reverse().map((p) => "<tr><td>" + esc(D.fmt(p.w.date, { day: "numeric", month: "short", year: "numeric" })) + "</td><td>" + p.s.sets + "</td><td>" + p.s.best + " " + unit + "</td><td>" + p.s.total + " " + unit + "</td><td>" + (p.s.load ? p.s.load + " kg" : "—") + "</td></tr>").join("") + "</tbody></table></div>" : empty("Pas encore de données pour cet exercice")), "Meilleure série et total réellement effectués, séance après séance.");

    if (MP.coachStats) out += MP.coachStats.html(H, ui.ex);

    /* Intensité ressentie */
    const effSessions = ws.map((w, i) => ({ w, i, e: setsOf(w).filter((s) => s.effort) })).filter((p) => p.e.length);
    const hist = Array.from({ length: 10 }, (_, k) => allSets.filter((s) => s.effort === k + 1).length);
    out += card("Intensité ressentie", effSessions.length ? C().line({ labels: effSessions.map((p) => D.short(p.w.date)), series: [{ name: "Effort moyen", color: "#ed91bd", values: effSessions.map((p) => num(p.e.reduce((a, s) => a + s.effort, 0) / p.e.length)) }], unit: "/ 10", label: "Effort moyen par séance" }) + '<h3 class="mt">Répartition des séries par effort</h3>' + C().bars({ labels: hist.map((_, k) => String(k + 1)), series: [{ name: "Séries", color: "#ed91bd", values: hist }], height: 170, unit: "série(s)", label: "Nombre de séries par niveau d'effort" }) : empty("Aucune intensité saisie", "Renseigne l'effort (1 à 10) pendant tes séances pour suivre ton ressenti."), "1 = très facile · 10 = impossible d'en faire une de plus.");

    /* Comparaison entre séances */
    if (!ws.find((w) => w.id === ui.a)) ui.a = ws.length > 1 ? ws[ws.length - 2].id : ws[0].id;
    if (!ws.find((w) => w.id === ui.b)) ui.b = ws[ws.length - 1].id;
    const A = ws.find((w) => w.id === ui.a), B = ws.find((w) => w.id === ui.b), opt = (sel) => ws.slice().reverse().map((w) => '<option value="' + w.id + '"' + (w.id === sel ? " selected" : "") + ">" + esc(wname(w)) + "</option>").join("");
    const ids = []; A.exercises.concat(B.exercises).forEach((e) => { if (!ids.find((x) => x.id === e.id)) ids.push({ id: e.id, name: e.name }); });
    const cell = (s) => (s ? s.sets + " × · " + s.total + (s.timed ? " s" : " rép.") + " · max " + s.best : "—");
    const rowsCmp = ids.map((x) => { const a = exStats(A, x.id), b = exStats(B, x.id), d = a && b && a.timed === b.timed ? b.total - a.total : null; return "<tr><td>" + esc(x.name) + "</td><td>" + esc(cell(a)) + "</td><td>" + esc(cell(b)) + '</td><td class="right ' + (d > 0 ? "pos" : d < 0 ? "neg" : "") + '">' + (d == null ? "—" : (d > 0 ? "+" : "") + d) + "</td></tr>"; }).join("");
    out += card("Comparaison entre séances", '<div class="form-grid"><div class="field"><label for="stA">Séance A</label><select id="stA" data-change="st-a">' + opt(ui.a) + '</select></div><div class="field"><label for="stB">Séance B</label><select id="stB" data-change="st-b">' + opt(ui.b) + '</select></div></div><div class="tablewrap mt-s"><table><thead><tr><th>Exercice</th><th>A</th><th>B</th><th class="right">Écart (total)</th></tr></thead><tbody>' + (rowsCmp || '<tr><td colspan="4" class="muted">Aucun exercice à comparer.</td></tr>') + '</tbody></table></div><p class="small muted mt-s">Répétitions totales : A = ' + repsOf(A) + " · B = " + repsOf(B) + " (" + (repsOf(B) - repsOf(A) > 0 ? "+" : "") + (repsOf(B) - repsOf(A)) + ").</p>");

    /* Comparaison entre semaines */
    const wk = weeksList(8), perWeek = wk.map((m) => { const list = ws.filter((w) => w.date >= m && w.date <= D.add(m, 6)); return { m, n: list.length, sets: list.reduce((a, w) => a + setsOf(w).length, 0), reps: list.reduce((a, w) => a + repsOf(w), 0) }; });
    const tw = perWeek[perWeek.length - 1], lw = perWeek[perWeek.length - 2], dl = (a, b) => (a - b > 0 ? "+" : "") + (a - b);
    out += card("Comparaison entre semaines", '<p class="small">Cette semaine : <b>' + tw.n + "</b> séance(s), <b>" + tw.sets + "</b> séries, <b>" + tw.reps + "</b> répétitions · semaine précédente : " + lw.n + " séance(s), " + lw.sets + " séries, " + lw.reps + " répétitions (" + dl(tw.n, lw.n) + " séance(s), " + dl(tw.reps, lw.reps) + " répétitions).</p>" + C().bars({ labels: perWeek.map((p) => D.short(p.m)), series: [{ name: "Répétitions", color: MP.color("sport"), values: perWeek.map((p) => p.reps) }], unit: "rép.", height: 200, label: "Répétitions par semaine", tip: (i, _j, v) => "Semaine du " + D.short(perWeek[i].m) + " : " + v + " rép. · " + perWeek[i].n + " séance(s)" }) + '<h3 class="mt">Séances par semaine</h3>' + C().bars({ labels: perWeek.map((p) => D.short(p.m)), series: [{ name: "Séances", color: "#69a8ff", values: perWeek.map((p) => p.n) }], unit: "séance(s)", height: 160, label: "Séances par semaine" }), "Huit dernières semaines, du lundi au dimanche.");

    /* Évaluations */
    const tests = ws.filter((w) => w.test);
    if (tests.length && MP.coachStats) out += MP.coachStats.tests(H, tests);
    else if (tests.length) {
      const ids2 = []; tests.forEach((w) => w.exercises.forEach((e) => { if (e.sets.length && !ids2.find((x) => x.id === e.id)) ids2.push({ id: e.id, name: e.name }); }));
      const first = tests[0], lastT = tests[tests.length - 1];
      out += card("Évaluations de performance", '<div class="tablewrap"><table><thead><tr><th>Exercice</th>' + tests.map((w) => "<th>" + esc(D.short(w.date)) + (w.programDay ? " · J" + w.programDay : "") + "</th>").join("") + (tests.length > 1 ? '<th class="right">Écart</th>' : "") + "</tr></thead><tbody>" + ids2.map((x) => { const vals = tests.map((w) => exStats(w, x.id)); const a = vals[0], b = vals[vals.length - 1], d = a && b && tests.length > 1 && a.timed === b.timed ? b.best - a.best : null; return "<tr><td>" + esc(x.name) + "</td>" + vals.map((s) => "<td>" + (s ? s.best + (s.timed ? " s" : " rép.") : "—") + "</td>").join("") + (tests.length > 1 ? '<td class="right ' + (d > 0 ? "pos" : d < 0 ? "neg" : "") + '">' + (d == null ? "—" : (d > 0 ? "+" : "") + d) + "</td>" : "") + "</tr>"; }).join("") + "</tbody></table></div>" + (tests.length === 1 ? '<p class="small muted mt-s">Refais l\'évaluation au jour 100 pour mesurer ta progression.</p>' : ""), "Un effort maximal propre par exercice, au jour 1 puis au jour 100.");
    }
    return out;
  }

  /* ---------- Études ---------- */
  function studyTab() {
    const s = MP.study.stats(); if (!s.total) return card("Études", empty("Aucun chapitre pour l'instant", "Crée une matière, un cours et des chapitres dans Study Center."));
    let out = '<div class="grid cols4">' + kpi("Matières", s.subjects.length) + kpi("Chapitres", s.total) + kpi("Maîtrisés", s.mastered, s.pct + " % du total") + kpi("À réviser", s.by["À réviser"]) + "</div>";
    out += '<div class="grid cols2">' + card("Progression par matière", C().hbars(s.subjects.map((x) => ({ label: x.name, value: x.mastered, max: x.total, text: x.total ? x.mastered + " / " + x.total + " · " + x.pct + " %" : "Aucun chapitre", color: x.color, tip: x.name + " : " + x.mastered + " chapitre(s) maîtrisé(s) sur " + x.total }))), "Chapitres au statut « Maîtrisé ».") +
      card("Répartition des chapitres", C().donut({ data: MP.study.STATUSES.map((k) => ({ label: k, value: s.by[k], color: MP.study.SCOLOR[k] })), center: "chapitres", unit: "chap.", fmt: (v) => String(Math.round(v)) })) + "</div>";
    const wk = weeksList(8), log = MP.db.studyLog;
    const mins = wk.map((m) => log.filter((l) => l.date >= m && l.date <= D.add(m, 6) && l.minutes).reduce((a, l) => a + l.minutes, 0)), acts = wk.map((m) => log.filter((l) => l.date >= m && l.date <= D.add(m, 6)).length);
    out += card("Activité d'étude par semaine", log.length ? C().bars({ labels: wk.map((m) => D.short(m)), series: [{ name: "Minutes étudiées", color: MP.color("study"), values: mins }], unit: "min", height: 200, label: "Minutes d'étude par semaine", tip: (i, _j, v) => "Semaine du " + D.short(wk[i]) + " : " + v + " min · " + acts[i] + " activité(s)" }) : empty("Aucune session enregistrée", "Utilise « Étudié » sur un chapitre pour suivre ton temps de travail."), "Minutes saisies lors des sessions d'étude.");
    return out;
  }

  /* ---------- Hygiène ---------- */
  function hygieneTab() {
    const hs = MP.db.habits; if (!hs.length) return card("Hygiène", empty("Aucune habitude", "Ajoute des habitudes dans Hygiène Center."));
    const n = ui.days, rows = hs.map((h) => ({ h, r: MP.hygiene.regularity(h, n) })), tracked = rows.filter((x) => x.r.expected);
    const tot = tracked.reduce((a, x) => a + x.r.expected, 0), done = tracked.reduce((a, x) => a + x.r.done, 0);
    let out = '<div class="chips">' + [7, 30, 90].map((d) => '<button class="chip ' + (ui.days === d ? "active" : "") + '" data-act="st-days" data-d="' + d + '">' + d + " jours</button>").join("") + "</div>";
    out += '<div class="grid cols3 mt-s">' + kpi("Régularité globale", tot ? Math.round((done / tot) * 100) + " %" : "—", tot ? done + " réalisée(s) sur " + tot + " prévue(s)" : "Pas encore de données") + kpi("Habitudes suivies", hs.length) + kpi("Meilleure série en cours", Math.max(0, ...hs.map(MP.hygiene.streak)) + " j") + "</div>";
    out += card("Régularité par habitude", tracked.length ? C().hbars(rows.map((x) => ({ label: x.h.name, value: x.r.done, max: x.r.expected, text: x.r.expected ? x.r.pct + " % · " + x.r.done + "/" + x.r.expected : "—", color: MP.color("hygiene"), tip: x.h.name + " : " + x.r.done + " réalisée(s) sur " + x.r.expected + " prévue(s)" }))) : empty("Pas encore de données", "Coche tes habitudes chaque jour pour voir ta régularité."), "Sur les " + n + " derniers jours (depuis la création de chaque habitude).");
    const labels = [], vals = [];
    for (let i = n - 1; i >= 0; i--) { const d = D.add(D.today(), -i); let e = 0, k = 0; hs.forEach((h) => { if (h.freq === "weekly") return; if (MP.hygiene.expectedOn(h, d)) { e++; const r = MP.hygiene.rec(h, d); if (r && r.status === "Terminée") k++; } }); labels.push(D.short(d)); vals.push(e ? Math.round((k / e) * 100) : null); }
    out += card("Évolution jour par jour", vals.some((v) => v != null) ? C().line({ labels, series: [{ name: "Habitudes réalisées", color: MP.color("hygiene"), values: vals }], unit: "%", area: true, fmt: (v) => Math.round(v) + " %", label: "Pourcentage d'habitudes quotidiennes réalisées" }) : empty("Pas encore de données"), "Habitudes quotidiennes et à jours fixes ; les habitudes hebdomadaires sont comptées dans la régularité ci-dessus.");
    return out;
  }

  /* ---------- Finance ---------- */
  function financeTab() {
    const F = MP.finance, b = F.balances(), months = F.monthsList();
    let out = '<div class="grid cols4">' + kpi("Argent liquide", MP.money(b.cash)) + kpi("Argent virtuel", MP.money(b.virtual)) + kpi("Épargne", MP.money(b.savings)) + kpi("Total disponible", MP.money(b.total)) + "</div>";
    if (!MP.db.transactions.length) return out + card("Finance", empty("Aucune transaction", "Ajoute des revenus et des dépenses dans Finance Center pour voir leur évolution."));
    const last = months.slice(-12), sums = last.map((m) => F.summary(m));
    out += card("Revenus et dépenses par mois", C().bars({ labels: last.map(D.monthLabel), series: [{ name: "Revenus", color: "#4fd1a1", values: sums.map((s) => s.income) }, { name: "Dépenses", color: "#ef6b7b", values: sums.map((s) => s.expense) }], unit: "FCFA", fmt: (v) => MP.charts.compact(v), tip: (i, j, v) => D.monthLabel(last[i]) + " · " + (j ? "Dépenses" : "Revenus") + " : " + MP.money(v), label: "Revenus et dépenses par mois" }), "Les transferts, dépôts et retraits ne sont pas comptés : ce ne sont ni des revenus ni des dépenses.");
    const ser = F.series();
    out += card("Évolution des soldes", C().line({ labels: ser.map((p) => D.short(p.date)), series: [{ name: "Total", color: MP.color("finance"), values: ser.map((p) => p.total) }, { name: "Liquide", color: "#4fd1a1", values: ser.map((p) => p.cash) }, { name: "Virtuel", color: "#69a8ff", values: ser.map((p) => p.virtual) }, { name: "Épargne", color: "#a18eff", values: ser.map((p) => p.savings) }], unit: "FCFA", fmt: (v) => MP.charts.compact(v), tip: (i, s, v) => D.long(ser[i].date) + " · " + s.name + " : " + MP.money(v), label: "Évolution des soldes" }), "Soldes en fin de journée, aux dates où tu as enregistré une opération.");
    if (!months.includes(ui.month)) ui.month = months[months.length - 1];
    const cats = F.expenseByCategory(ui.month), pal = ["#eac46b", "#ef6b7b", "#69a8ff", "#4fd1a1", "#a18eff", "#ed91bd", "#54d0c8", "#f2a65a", "#9aa4bb", "#7bd88f"];
    const data = Object.keys(cats).sort((x, y) => cats[y] - cats[x]).map((k, i) => ({ label: k, value: cats[k], color: pal[i % pal.length] }));
    out += card("Dépenses par catégorie", '<div class="chips mb-s">' + months.slice(-12).map((m) => '<button class="chip ' + (ui.month === m ? "active" : "") + '" data-act="st-month" data-m="' + m + '">' + esc(D.monthLabel(m)) + "</button>").join("") + "</div>" + (data.length ? C().donut({ data, center: "dépensés", unit: "FCFA", fmt: (v) => MP.charts.compact(v), label: "Dépenses par catégorie" }) : empty("Aucune dépense ce mois-là")), "Dépenses réelles du mois sélectionné.");
    out += card("Synthèse mensuelle", '<div class="tablewrap"><table><thead><tr><th>Mois</th><th class="right">Revenus</th><th class="right">Dépenses</th><th class="right">Différence</th><th class="right">Mis en épargne</th></tr></thead><tbody>' + months.slice().reverse().map((m) => { const s = F.summary(m); return "<tr><td>" + esc(D.parse(m + "-01").toLocaleDateString("fr-FR", { month: "long", year: "numeric" })) + '</td><td class="right pos">' + esc(MP.money(s.income)) + '</td><td class="right neg">' + esc(MP.money(s.expense)) + '</td><td class="right ' + (s.net < 0 ? "neg" : "pos") + '">' + esc(MP.money(s.net)) + '</td><td class="right">' + esc(MP.money(s.saved)) + "</td></tr>"; }).join("") + "</tbody></table></div>");
    return out;
  }

  function render() {
    const tabs = [["sport", "Sport"], ["study", "Études"], ["hygiene", "Hygiène"], ["finance", "Finance"]];
    const body = ui.tab === "sport" ? sportTab() : ui.tab === "study" ? studyTab() : ui.tab === "hygiene" ? hygieneTab() : financeTab();
    return '<div class="tabs" role="tablist">' + tabs.map((t) => '<button class="tab ' + (ui.tab === t[0] ? "active" : "") + '" role="tab" aria-selected="' + (ui.tab === t[0]) + '" data-act="st-tab" data-tab="' + t[0] + '">' + t[1] + "</button>").join("") + '</div><div class="mt">' + body + "</div>";
  }

  MP.act("st-tab", (d) => { ui.tab = d.tab; MP.refresh(); });
  MP.act("st-days", (d) => { ui.days = Number(d.d); MP.refresh(); });
  MP.act("st-month", (d) => { ui.month = d.m; MP.refresh(); });
  MP.actions["st-ex"] = (_d, el) => { ui.ex = el.value; MP.refresh(); };
  MP.actions["st-a"] = (_d, el) => { ui.a = el.value; MP.refresh(); };
  MP.actions["st-b"] = (_d, el) => { ui.b = el.value; MP.refresh(); };

  MP.registerPage({ id: "stats", order: 8, label: "Statistiques", icon: "chart", color: "stats", title: "Statistics", subtitle: "Tes progrès, calculés à partir de tes données réelles.", render });
})();
