/* Accueil : tableau de bord du jour. Il n'affiche que des informations réelles, calculées depuis les autres modules.
   Les activités terminées ou ignorées en disparaissent (elles restent dans l'historique) ; les reportées apparaissent à leur nouvelle date. */
(function () {
  "use strict";
  const MP = window.MP, D = MP.d, esc = MP.esc;

  const greeting = () => { const h = new Date().getHours(), n = MP.db.settings.userName; return (h < 5 || h >= 18 ? "Bonsoir" : h < 12 ? "Bonjour" : "Bon après-midi") + (n ? ", " + n : "") + " !"; };

  function alerts() {
    const out = [], db = MP.db, today = D.today();
    const late = db.tasks.filter((t) => MP.tasks.isOpen(t) && t.date && t.date < today);
    if (late.length) out.push({ cls: "late", text: MP.plural(late.length, "tâche") + " en retard.", page: "tasks" });
    const pend = MP.agenda.pending(7);
    if (pend.length) out.push({ cls: "late", text: MP.plural(pend.length, "activité") + " passée(s) à confirmer (terminée, reportée ou ignorée).", anchor: "pending" });
    const b = MP.finance.balances();
    ["cash", "virtual", "savings"].forEach((a) => { if (b[a] < 0) out.push({ cls: "late", text: MP.finance.aname(a) + " est négatif (" + MP.money(b[a]) + "). Vérifie tes opérations.", page: "finance" }); });
    const hasData = db.tasks.length + db.transactions.length + db.workouts.length + db.subjects.length > 0;
    const last = db.meta.lastExport ? D.diff(today, D.iso(new Date(db.meta.lastExport))) : null;
    if (hasData && db.settings.backupReminder !== false && (last == null || last > 7)) out.push({ cls: "warn", text: last == null ? "Tu n'as encore jamais exporté de sauvegarde." : "Dernière sauvegarde il y a " + MP.plural(last, "jour") + ".", page: "settings", action: "Exporter" });
    const n = MP.sport.dayNumber(today);
    if (n != null && n >= 1 && n <= 100) { let missed = 0; for (let i = Math.max(1, n - 7); i < n; i++) if (MP.sport.dayStatus(i) === "missed") missed++; if (missed) out.push({ cls: "warn", text: MP.plural(missed, "séance") + " de la semaine à rattraper.", page: "sport" }); }
    return out;
  }

  function habitsCard(today) {
    const due = MP.hygiene.dueOn(today).filter((x) => !x.rec), all = MP.hygiene.dueOn(today), done = all.filter((x) => x.rec).length;
    return '<div class="card"><div class="card-head"><h2>Habitudes du jour</h2><button class="secondary mini" data-act="goto" data-page="hygiene">Ouvrir</button></div>' + (all.length ? '<div class="row"><span class="muted small">' + done + " sur " + all.length + ' traitée(s)</span><b>' + MP.pct(done, all.length) + ' %</b></div><div class="progress mt-s"><span style="width:' + MP.pct(done, all.length) + '%"></span></div>' : "") +
      (due.length ? '<div class="stack mt-s">' + due.slice(0, 8).map((x) => '<div class="item row"><div class="row-left"><button type="button" class="check" data-act="hyg-done" data-id="' + x.habit.id + '" data-date="' + today + '" aria-label="Terminer : ' + esc(x.habit.name) + '"></button><div><div class="item-title">' + esc(x.habit.name) + '</div><div class="item-sub">' + esc(x.habit.moment) + "</div></div></div></div>").join("") + (due.length > 8 ? '<p class="small muted">+ ' + (due.length - 8) + " autres dans Hygiène.</p>" : "") + "</div>" : '<p class="muted small mt-s">' + (all.length ? "Toutes tes habitudes du jour sont traitées." : "Aucune habitude prévue aujourd'hui.") + "</p>") + "</div>";
  }

  function tasksCard(today) {
    const open = MP.db.tasks.filter(MP.tasks.isOpen), rank = (t) => MP.tasks.PRIOS.indexOf(t.priority);
    const imp = open.filter((t) => t.priority === "Urgente" || t.priority === "Haute" || (t.date && t.date <= today)).sort((a, b) => (a.date || "9999").localeCompare(b.date || "9999") || rank(a) - rank(b)).slice(0, 6);
    return '<div class="card"><div class="card-head"><h2>À ne pas oublier</h2><button class="secondary mini" data-act="goto" data-page="tasks">Toutes les tâches</button></div>' + (imp.length ? '<div class="stack">' + imp.map((t) => '<div class="item row" style="--oc:' + esc(t.color || MP.color("tasks")) + '"><div class="row-left"><button type="button" class="check" data-act="task-toggle" data-id="' + t.id + '" aria-label="Terminer : ' + esc(t.title) + '"></button><div><div class="item-title">' + esc(t.title) + '</div><div class="item-sub">' + esc(t.priority) + (t.date ? " · " + (t.date < today ? "en retard · " : "") + esc(D.fmt(t.date, { day: "numeric", month: "short" })) : "") + "</div></div></div></div>").join("") + "</div>" : '<div class="empty"><b>Rien d\'urgent</b>' + (open.length ? MP.plural(open.length, "tâche") + " à traiter sans urgence." : "Aucune tâche en cours.") + "</div>") + "</div>";
  }

  function financeCard() {
    const b = MP.finance.balances();
    return '<div class="card accent"><div class="card-head"><h2>Total disponible</h2><button class="secondary mini" data-act="goto" data-page="finance">Finance</button></div><div class="big ' + (b.total < 0 ? "neg" : "") + '">' + esc(MP.money(b.total)) + '</div><div class="mini-accounts"><div><span class="muted small">Liquide</span><b>' + esc(MP.money(b.cash)) + '</b></div><div><span class="muted small">Virtuel</span><b>' + esc(MP.money(b.virtual)) + '</b></div><div><span class="muted small">Épargne</span><b>' + esc(MP.money(b.savings)) + "</b></div></div></div>";
  }

  function progressCard(today) {
    const db = MP.db, rows = [], n = MP.sport.dayNumber(today);
    if (n != null && n >= 1 && n <= 100) rows.push({ label: "Programme de 100 jours", value: n - 1, max: 100, text: "Jour " + n + " / 100", color: MP.color("sport") });
    else if (n != null && n > 100) rows.push({ label: "Programme de 100 jours", value: 100, max: 100, text: "Terminé", color: MP.color("sport") });
    const wk = D.startOfWeek(today), wkWorkouts = db.workouts.filter((w) => w.date >= wk && w.date <= D.add(wk, 6)).length;
    if (db.workouts.length) rows.push({ label: "Séances cette semaine", value: wkWorkouts, max: Math.max(wkWorkouts, 3), text: String(wkWorkouts), color: MP.color("sport") });
    const st = MP.study.stats(); if (st.total) rows.push({ label: "Chapitres maîtrisés", value: st.mastered, max: st.total, text: st.mastered + " / " + st.total, color: MP.color("study") });
    const doneT = db.tasks.filter((t) => t.status === "Terminée").length; if (db.tasks.length) rows.push({ label: "Tâches terminées", value: doneT, max: db.tasks.length, text: doneT + " / " + db.tasks.length, color: MP.color("tasks") });
    const hd = MP.hygiene.dueOn(today); if (hd.length) { const k = hd.filter((x) => x.rec).length; rows.push({ label: "Habitudes du jour", value: k, max: hd.length, text: k + " / " + hd.length, color: MP.color("hygiene") }); }
    return '<div class="card"><h2>Indicateurs de progression</h2>' + (rows.length ? '<div class="mt-s">' + MP.charts.hbars(rows) + "</div>" : '<p class="muted small mt-s">Tes indicateurs apparaîtront dès que tu auras des tâches, des séances, des chapitres ou des habitudes.</p>') + "</div>";
  }

  function render() {
    const today = D.today(), al = alerts();
    if (MP.study2) { const q = MP.study2.dueSummary(); if (q.reviews) al.push({ cls: "info", text: q.reviews + " chapitre" + (q.reviews > 1 ? "s" : "") + " à réviser aujourd'hui (révision espacée).", page: "study", btn: "Réviser" }); if (q.cards) al.push({ cls: "info", text: q.cards + " carte" + (q.cards > 1 ? "s" : "") + " de révision à passer aujourd'hui.", page: "study", btn: "Voir" }); }
    const open = MP.agenda.occurrencesOn(today).filter((o) => !o.closed), pend = MP.agenda.pending(7).filter((o) => o.date < today);
    const dr = MP.sport.draft();
    const phoneW = !!(window.matchMedia && window.matchMedia("(max-width: 860px)").matches);
    /* Sur téléphone, les alertes sont repliées sur une ligne : le programme du jour passe en premier. */
    const alertHTML = al.length ? '<details class="card mb alerts-card"' + (phoneW ? "" : " open") + '><summary><h2>Informations importantes</h2><span class="pill warn-pill">' + al.length + '</span></summary><div class="stack mt-s">' + al.map((a) => '<div class="item row alert-' + a.cls + '"><span>' + MP.icon("alert", 16) + " " + esc(a.text) + "</span>" + (a.page ? '<button class="secondary mini" data-act="goto" data-page="' + a.page + '">' + esc(a.action || "Voir") + "</button>" : "") + "</div>").join("") + "</div></details>" : "";
    const draftHTML = dr ? '<div class="card accent mb"><div class="row wrap"><div><span class="eyebrow">Séance en cours</span><h2>' + esc(dr.title) + '</h2></div><button class="primary" data-act="run-resume">' + MP.icon("play", 16) + " Reprendre</button></div></div>" : "";
    const program = '<div class="card accent"><div class="card-head"><div><span class="eyebrow">Programme du jour</span><h2>' + esc(D.fmt(today, { weekday: "long", day: "numeric", month: "long" })) + '</h2></div><button class="secondary mini" data-act="goto" data-page="agenda">Agenda</button></div>' + (open.length ? '<div class="stack">' + open.map(MP.agenda.occRow).join("") + "</div>" : '<div class="empty"><b>Plus rien à faire pour aujourd\'hui</b>Ajoute un bloc, un événement ou planifie une tâche dans l\'Agenda.</div>') + "</div>";
    const pendHTML = pend.length ? '<div class="card mt" id="pending"><div class="card-head"><div><h2>À confirmer</h2><p class="muted small">Activités passées sans statut : indique ce qu\'il s\'est passé.</p></div></div><div class="stack">' + pend.slice(0, 8).map(MP.agenda.occRow).join("") + (pend.length > 8 ? '<p class="small muted">+ ' + (pend.length - 8) + " autres…</p>" : "") + "</div></div>" : "";
    return alertHTML + draftHTML + '<div class="mb">' + MP.game.homePanel() + "</div>" + '<div class="grid cols-main"><div class="stack-lg">' + program + pendHTML + tasksCard(today) + '</div><div class="stack-lg">' + financeCard() + progressCard(today) + habitsCard(today) + "</div></div>";
  }

  MP.registerPage({ id: "home", order: 1, label: "Accueil", icon: "home", color: "home", title: greeting, subtitle: "Ton tableau de bord du jour.", render });
})();
