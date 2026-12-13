/* Global History : historique reconstruit à la volée depuis les données sources (aucune copie stockée, donc aucun doublon).
   Sources : occurrences d'agenda traitées, séances de sport, tâches, habitudes, transactions, activités d'étude. */
(function () {
  "use strict";
  const MP = window.MP, D = MP.d, esc = MP.esc;
  const MODULES = [["agenda", "Agenda"], ["sport", "Sport"], ["study", "Études"], ["finance", "Finance"], ["hygiene", "Hygiène"], ["tasks", "Tâches"], ["journal", "Journal"]];
  const KINDS = ["Bilan du soir", "Session de focus", "Activité terminée", "Activité reportée", "Activité ignorée", "Séance de sport", "Tâche terminée", "Tâche reportée", "Tâche ignorée", "Habitude réalisée", "Habitude ignorée", "Transaction", "Chapitre étudié"];
  const st = { from: "", to: "", modules: [], kind: "", q: "", limit: 80 };

  const localDate = (iso) => D.iso(new Date(iso));
  const row = (k, v) => '<div class="hrow"><span>' + esc(k) + "</span><span>" + v + "</span></div>";
  const mname = (m) => (MODULES.find((x) => x[0] === m) || [0, m])[1];

  function workoutBody(w) {
    const n = w.exercises.reduce((a, e) => a + e.sets.length, 0), reps = w.exercises.reduce((a, e) => a + e.sets.reduce((b, s) => b + (s.reps || 0), 0), 0);
    let h = row("Durée", esc(Math.max(1, Math.round((w.durationSec || 0) / 60)) + " min")) + row("Séries réalisées", esc(n + " sur " + w.exercises.reduce((a, e) => a + e.plannedSets, 0) + " prévues")) + row("Répétitions réelles", esc(String(reps))) + (w.waterMl ? row("Eau bue", esc(w.waterMl + " ml")) : "") + (w.energy ? row("Ressenti", esc(w.energy + "/10")) : "") + (w.programDay ? row("Programme", esc("Jour " + w.programDay + (w.deload ? " · allégé" : ""))) : row("Type", "Séance libre")) + (w.note ? row("Remarque", esc(w.note)) : "");
    h += '<div class="hex">' + w.exercises.map((e) => '<div class="hx"><b>' + esc(e.name) + '</b> <small class="muted">' + esc(e.group) + " · prévu : " + e.plannedSets + " × " + esc(e.targetText || "") + "</small><div>" + (e.sets.length ? e.sets.map((s) => "S" + s.n + " : " + (s.reps != null ? s.reps + " rép." : s.seconds + " s") + (s.load ? " · " + s.load + " kg" : "") + (s.effort ? " · effort " + s.effort + "/10" : "")).map(esc).join('<br>') : '<span class="muted">Non réalisé</span>') + "</div>" + (e.note ? '<div class="small muted">« ' + esc(e.note) + " »</div>" : "") + "</div>").join("") + "</div>";
    return h;
  }

  function entries() {
    const db = MP.db, out = [];
    const add = (e) => { e.sort = (e.time || "") + "|" + (e.at || ""); out.push(e); };

    const linkedVia = new Set(); Object.keys(db.habitLog).forEach((k) => { if (db.habitLog[k].via) linkedVia.add(db.habitLog[k].via); }); db.studyLog.forEach((l) => { if (l.via) linkedVia.add(l.via); });
    Object.keys(db.occ).forEach((k) => {
      const r = db.occ[k];
      if (r.type === "task") return; /* couvert par les tâches */
      if (r.type === "workout" && r.status === "Terminée") return; /* couvert par les séances enregistrées */
      if (r.status === "Terminée" && (linkedVia.has(k) || db.workouts.some((w) => w.occKey === k))) return; /* créneau déjà couvert par la séance / l'habitude / la session d'étude qu'il a créée */
      const kind = r.status === "Terminée" ? "Activité terminée" : r.status === "Reportée" ? "Activité reportée" : "Activité ignorée";
      add({ key: "occ:" + k, date: r.date, time: r.start || "", at: r.at, module: r.module || "agenda", kind, status: r.status, title: r.title, color: r.color, sub: (r.start ? r.start + (r.end ? "–" + r.end : "") : "Toute la journée") + " · " + (r.kind || ""),
        body: row("Activité", esc(r.title)) + row("Date prévue", esc(D.fmt(r.date, { weekday: "long", day: "numeric", month: "long", year: "numeric" }))) + (r.start ? row("Horaire", esc(r.start + (r.end ? " – " + r.end : ""))) : "") + (r.moved ? row("Nouvelle occurrence", esc(D.fmt(r.moved.date, { weekday: "long", day: "numeric", month: "long" }) + (r.moved.start ? " à " + r.moved.start : ""))) : "") + row("Traitée le", esc(D.long(localDate(r.at)))) });
    });

    db.workouts.forEach((w) => add({ key: "w:" + w.id, date: w.date, time: w.startedAt ? new Date(w.startedAt).toTimeString().slice(0, 5) : "", at: w.endedAt, module: "sport", kind: "Séance de sport", status: "Terminée", title: w.title, color: MP.color("sport"), sub: w.exercises.reduce((a, e) => a + e.sets.length, 0) + " série(s) · " + Math.max(1, Math.round((w.durationSec || 0) / 60)) + " min" + (w.test ? " · évaluation" : ""), body: workoutBody(w) }));

    db.tasks.forEach((t) => {
      const c = t.color || MP.color("tasks");
      if ((t.status === "Terminée" || t.status === "Ignorée") && t.closedAt) add({ key: "t:" + t.id, date: localDate(t.closedAt), time: new Date(t.closedAt).toTimeString().slice(0, 5), at: t.closedAt, module: "tasks", kind: t.status === "Terminée" ? "Tâche terminée" : "Tâche ignorée", status: t.status, title: t.title, color: c, sub: [t.category, t.priority].filter(Boolean).join(" · "), body: row("Tâche", esc(t.title)) + (t.description ? row("Description", esc(t.description)) : "") + row("Priorité", esc(t.priority)) + (t.category ? row("Catégorie", esc(t.category)) : "") + (t.date ? row("Date limite", esc(D.long(t.date))) : "") + (t.postponements && t.postponements.length ? row("Reports", esc(String(t.postponements.length))) : "") });
      (t.postponements || []).forEach((p, i) => add({ key: "tp:" + t.id + ":" + i, date: localDate(p.at), time: new Date(p.at).toTimeString().slice(0, 5), at: p.at, module: "tasks", kind: "Tâche reportée", status: "Reportée", title: t.title, color: c, sub: D.short(p.from) + " → " + D.short(p.to), body: row("Tâche", esc(t.title)) + row("De", esc(D.long(p.from))) + row("Vers", esc(D.long(p.to))) }));
    });

    Object.keys(db.habitLog).forEach((k) => {
      const r = db.habitLog[k], hab = db.habits.find((h) => h.id === r.habit), nm = r.name || (hab && hab.name) || "Habitude";
      add({ key: "h:" + k, date: r.date, time: new Date(r.at).toTimeString().slice(0, 5), at: r.at, module: "hygiene", kind: r.status === "Terminée" ? "Habitude réalisée" : "Habitude ignorée", status: r.status, title: nm, color: MP.color("hygiene"), sub: r.moment || "", body: row("Habitude", esc(nm)) + row("Jour", esc(D.long(r.date))) + (r.moment ? row("Moment", esc(r.moment)) : "") });
    });

    db.transactions.forEach((t) => {
      const tr = MP.finance.isTransfer(t), sign = t.type === "income" ? "+ " : t.type === "expense" ? "− " : "";
      add({ key: "x:" + t.id, date: t.date, time: t.at ? new Date(t.at).toTimeString().slice(0, 5) : "", at: t.at, module: "finance", kind: "Transaction", status: "Enregistrée", title: (t.description || t.category || MP.finance.TYPES[t.type]), color: MP.color("finance"), sub: MP.finance.TYPES[t.type] + " · " + sign + MP.money(t.amount),
        body: row("Type", esc(MP.finance.TYPES[t.type])) + row("Montant", esc(MP.money(t.amount))) + (tr ? row("Comptes", esc(MP.finance.aname(t.from) + " → " + MP.finance.aname(t.to))) : row("Compte", esc(MP.finance.aname(t.to || t.from)))) + (t.category ? row("Catégorie", esc(t.category)) : "") + (t.description ? row("Description", esc(t.description)) : "") });
    });

    db.studyLog.forEach((l) => add({ key: "s:" + l.id, date: l.date, time: l.at ? new Date(l.at).toTimeString().slice(0, 5) : "", at: l.at, module: "study", kind: "Chapitre étudié", status: "Terminée", title: l.chapterName, color: MP.color("study"), sub: l.subjectName + " › " + l.courseName, body: row("Chapitre", esc(l.chapterName)) + row("Matière", esc(l.subjectName + " › " + l.courseName)) + row("Statut", esc(l.from === l.to ? l.to : l.from + " → " + l.to)) + (l.minutes ? row("Durée", esc(l.minutes + " min")) : "") + (l.note ? row("Remarque", esc(l.note)) : "") }));

    Object.keys(db.journal).forEach((d) => { const j = db.journal[d] || {}; add({ key: "j:" + d, date: d, time: j.at ? new Date(j.at).toTimeString().slice(0, 5) : "", at: j.at || "", module: "journal", kind: "Bilan du soir", status: "Enregistré", title: j.win || j.gratitude || "Bilan du soir", color: MP.color("journal"), sub: (j.mood ? ["😞", "🙁", "😐", "🙂", "😄"][j.mood - 1] + " humeur" : "") + (j.energy ? " · énergie " + j.energy + "/5" : ""), body: (j.mood ? row("Humeur", esc(["😞", "🙁", "😐", "🙂", "😄"][j.mood - 1] + " " + j.mood + " / 5")) : "") + (j.energy ? row("Énergie", esc(j.energy + " / 5")) : "") + (j.sleep ? row("Sommeil", esc(j.sleep + " h")) : "") + (j.win ? row("Victoire du jour", esc(j.win)) : "") + (j.gratitude ? row("Gratitude", esc(j.gratitude)) : "") + (j.note ? row("Note", esc(j.note)) : "") }); });
    db.focus.filter((f) => f.completed !== false).forEach((f) => add({ key: "f:" + f.id, date: f.date, time: f.at ? new Date(f.at).toTimeString().slice(0, 5) : "", at: f.at, module: "study", kind: "Session de focus", status: "Terminée", title: f.chapterName || "Concentration libre", color: MP.color("study"), sub: f.minutes + " min de concentration" + (f.subjectName ? " · " + f.subjectName : ""), body: row("Durée", esc(f.minutes + " min")) + (f.subjectName ? row("Matière", esc(f.subjectName)) : "") + (f.chapterName ? row("Chapitre", esc(f.chapterName)) : "") }));
    return out.sort((a, b) => b.date.localeCompare(a.date) || b.sort.localeCompare(a.sort));
  }

  const stClass = (s) => (s === "Terminée" ? "st-Terminée" : s === "Reportée" ? "st-Reportée" : s === "Ignorée" ? "st-Ignorée" : "");

  function filtered(all) {
    return all.filter((e) => (!st.from || e.date >= st.from) && (!st.to || e.date <= st.to) && (!st.modules.length || st.modules.indexOf(e.module) >= 0) && (!st.kind || e.kind === st.kind) && (!st.q || (e.title + " " + e.sub).toLowerCase().indexOf(st.q.toLowerCase()) >= 0));
  }

  function render() {
    const all = entries(), list = filtered(all), shown = list.slice(0, st.limit);
    const active = st.from || st.to || st.modules.length || st.kind || st.q;
    const filters = '<div class="card"><div class="form-grid hist-filters"><div class="field"><label for="hf">Du</label><input id="hf" type="date" value="' + esc(st.from) + '" data-change="hist-from"></div><div class="field"><label for="ht">Au</label><input id="ht" type="date" value="' + esc(st.to) + '" data-change="hist-to"></div><div class="field"><label for="hk">Type d\'événement</label><select id="hk" data-change="hist-kind"><option value="">Tous les types</option>' + KINDS.map((k) => '<option value="' + esc(k) + '"' + (st.kind === k ? " selected" : "") + ">" + esc(k) + "</option>").join("") + '</select></div><div class="field"><label for="hq">Recherche</label><input id="hq" type="search" class="search" placeholder="Titre, détail…" value="' + esc(st.q) + '" data-input="hist-q"></div></div><div class="chips mt-s" role="group" aria-label="Modules">' + MODULES.map((m) => '<button class="chip ' + (st.modules.indexOf(m[0]) >= 0 ? "active" : "") + '" style="--page:' + MP.color(m[0]) + ';--page-soft:' + MP.hexAlpha(MP.color(m[0]), 0.14) + '" data-act="hist-mod" data-m="' + m[0] + '" aria-pressed="' + (st.modules.indexOf(m[0]) >= 0) + '">' + m[1] + "</button>").join("") + (active ? '<button class="ghost mini" data-act="hist-reset">Effacer les filtres</button>' : "") + '</div><p class="muted small mt-s">' + list.length + " événement" + (list.length > 1 ? "s" : "") + (active ? " (sur " + all.length + ")" : "") + ".</p></div>";
    let body = "";
    if (!shown.length) body = '<div class="empty mt"><b>' + (all.length ? "Aucun événement pour ces filtres" : "Ton historique est vide") + "</b>" + (all.length ? "Élargis la période ou retire un filtre." : "Il se remplira avec tes activités terminées, séances, tâches, habitudes, transactions et sessions d'étude.") + "</div>";
    else {
      let day = "";
      body = '<div class="mt stack-lg">' + shown.map((e) => {
        let head = ""; if (e.date !== day) { day = e.date; head = '<h3 class="day-head">' + esc(D.fmt(e.date, { weekday: "long", day: "numeric", month: "long", year: "numeric" })) + "</h3>"; }
        return head + '<details class="hentry" style="--oc:' + esc(e.color) + '"><summary><span class="dot"></span><span class="hmain"><span class="item-title">' + esc(e.title) + '</span><span class="item-sub">' + esc(e.sub) + '</span></span><span class="hmeta"><span class="pill">' + esc(mname(e.module)) + '</span><span class="status ' + stClass(e.status) + '">' + esc(e.status) + '</span></span></summary><div class="hbody"><p class="small muted">' + esc(e.kind) + "</p>" + e.body + "</div></details>";
      }).join("") + "</div>" + (list.length > shown.length ? '<button class="secondary mt" data-act="hist-more">Afficher plus (' + (list.length - shown.length) + " restants)</button>" : "");
    }
    return filters + body;
  }

  MP.history = { entries, KINDS, MODULES };
  const keep = (el) => { const pos = el.selectionStart; MP.refresh(); const n = MP.$("#hq"); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) { /* ignoré */ } } };
  MP.act("hist-mod", (d) => { const i = st.modules.indexOf(d.m); if (i >= 0) st.modules.splice(i, 1); else st.modules.push(d.m); st.limit = 80; MP.refresh(); });
  MP.act("hist-reset", () => { st.from = st.to = st.kind = st.q = ""; st.modules = []; st.limit = 80; MP.refresh(); });
  MP.act("hist-more", () => { st.limit += 80; MP.refresh(); });
  MP.actions["hist-from"] = (_d, el) => { st.from = el.value; st.limit = 80; MP.refresh(); };
  MP.actions["hist-to"] = (_d, el) => { st.to = el.value; st.limit = 80; MP.refresh(); };
  MP.actions["hist-kind"] = (_d, el) => { st.kind = el.value; st.limit = 80; MP.refresh(); };
  MP.actions["hist-q"] = (_d, el) => { st.q = el.value; st.limit = 80; keep(el); };

  MP.registerPage({ id: "history", order: 9, label: "Historique", icon: "history", color: "history", title: "Global History", subtitle: "Tout ce que tu as fait, reconstruit à partir de tes données.", render });
})();
