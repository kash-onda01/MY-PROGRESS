/* Hygiène Center : habitudes (créer / modifier / supprimer), fréquence, statut quotidien et historique. */
(function () {
  "use strict";
  const MP = window.MP, D = MP.d, esc = MP.esc;
  const MOMENTS = ["Matin", "Journée", "Soir"];
  const FREQS = [{ value: "daily", label: "Tous les jours" }, { value: "days", label: "Certains jours de la semaine" }, { value: "weekly", label: "Un nombre de fois par semaine" }];
  let viewDate = null;

  /* Premier lancement : habitudes de départ proposées (modifiables et supprimables). */
  function seed() {
    const db = MP.db; db.meta.seeded = db.meta.seeded || {};
    if (db.meta.seeded.habits) return;
    db.meta.seeded.habits = true;
    if (db.habits.length) return;
    const t = D.today(), mk = (name, moment, freq, extra) => Object.assign({ id: MP.uid(), name, moment, freq, from: t }, extra || {});
    db.habits.push(
      mk("Brossage des dents (matin)", "Matin", "daily"), mk("Lavage du visage", "Matin", "daily"), mk("Douche", "Matin", "daily"), mk("Déodorant", "Matin", "daily"),
      mk("Brossage des dents (soir)", "Soir", "daily"),
      mk("Entretien des cheveux", "Journée", "weekly", { perWeek: 2 }), mk("Entretien des vêtements", "Journée", "weekly", { perWeek: 1 })
    );
    MP.save();
  }

  const key = (id, date) => id + ":" + date;
  const rec = (h, date) => MP.db.habitLog[key(h.id, date)] || null;
  const weekDone = (h, date) => { const m = D.startOfWeek(date); let n = 0; for (let i = 0; i < 7; i++) { const r = rec(h, D.add(m, i)); if (r && r.status === "Terminée") n++; } return n; };

  /* Une habitude est « attendue » un jour donné selon sa fréquence. */
  function expectedOn(h, date) {
    if (date < (h.from || "0000-00-00")) return false;
    if (h.freq === "days") return (h.days || []).indexOf(D.weekday(date)) >= 0;
    if (h.freq === "weekly") { const r = rec(h, date); return !!r || weekDone(h, date) < (h.perWeek || 1); }
    return true;
  }
  const freqLabel = (h) => h.freq === "days" ? (h.days || []).slice().sort().map((d) => D.SHORT[d]).join(", ") || "Aucun jour" : h.freq === "weekly" ? MP.plural(h.perWeek || 1, "fois", "fois") + " par semaine" : "Tous les jours";

  function setStatus(h, date, status) {
    const k = key(h.id, date);
    if (!status) delete MP.db.habitLog[k];
    else MP.db.habitLog[k] = { habit: h.id, name: h.name, moment: h.moment, date, status, at: new Date().toISOString() };
    MP.save(); MP.refresh();
  }
  const toggle = (h, date, status) => { const r = rec(h, date); setStatus(h, date, r && r.status === status ? null : status); };

  /* Régularité sur les n derniers jours : { done, expected, pct } (null si rien d'attendu). */
  function regularity(h, n) {
    const today = D.today(), from = D.add(today, -(n - 1)), start = h.from && h.from > from ? h.from : from;
    let done = 0, expected = 0;
    if (h.freq === "weekly") {
      const per = h.perWeek || 1; let w = D.startOfWeek(start);
      while (w <= today) {
        const end = D.add(w, 6);
        if (end <= today || expected === 0 && done === 0 && D.startOfWeek(today) === w) {
          let c = 0; for (let i = 0; i < 7; i++) { const d = D.add(w, i); if (d >= start && d <= today) { const r = rec(h, d); if (r && r.status === "Terminée") c++; } }
          done += Math.min(c, per); expected += per;
        }
        w = D.add(w, 7);
      }
    } else {
      for (let d = start; d <= today; d = D.add(d, 1)) { if (!expectedOn(h, d)) continue; expected++; const r = rec(h, d); if (r && r.status === "Terminée") done++; }
    }
    return { done, expected, pct: expected ? Math.round((done / expected) * 100) : null };
  }

  /* Série en cours (jours attendus consécutifs terminés). Non calculée pour les habitudes hebdomadaires. */
  function streak(h) {
    if (h.freq === "weekly") return 0;
    let s = 0, d = D.today();
    const r0 = rec(h, d);
    if (!(r0 && r0.status === "Terminée")) d = D.add(d, -1);
    for (let i = 0; i < 400 && d >= (h.from || "0000-00-00"); i++, d = D.add(d, -1)) {
      if (!expectedOn(h, d)) continue;
      const r = rec(h, d);
      if (r && r.status === "Terminée") s++; else break;
    }
    return s;
  }

  /* Habitudes à traiter pour une date (utilisé par l'Accueil). */
  function dueOn(date) { return MP.db.habits.filter((h) => expectedOn(h, date)).map((h) => ({ habit: h, rec: rec(h, date) })); }

  function dots(h) {
    let out = "";
    for (let i = 6; i >= 0; i--) {
      const d = D.add(D.today(), -i), r = rec(h, d), exp = expectedOn(h, d);
      const cls = r && r.status === "Terminée" ? "done" : r && r.status === "Ignorée" ? "skip" : exp && d < D.today() ? "miss" : exp ? "due" : "off";
      out += '<i class="hdot ' + cls + '" title="' + esc(D.fmt(d, { weekday: "short", day: "numeric", month: "short" }) + " · " + (r ? r.status : exp ? (d < D.today() ? "Non fait" : "À faire") : "Non prévu")) + '"></i>';
    }
    return '<span class="hdots" aria-label="7 derniers jours">' + out + "</span>";
  }

  function dayRow(x, date) {
    const h = x.habit, r = x.rec, st = r ? r.status : "";
    return '<div class="item habit-row ' + (st ? "is-closed" : "") + '"><div class="row"><div class="row-left"><button type="button" class="check ' + (st === "Terminée" ? "on" : "") + '" data-act="hyg-done" data-id="' + h.id + '" data-date="' + date + '" aria-label="' + (st === "Terminée" ? "Annuler : " : "Terminer : ") + esc(h.name) + '">' + (st === "Terminée" ? MP.icon("check", 16) : "") + '</button><div><div class="item-title ' + (st ? "struck" : "") + '">' + esc(h.name) + '</div><div class="item-sub">' + esc(h.moment) + " · " + esc(freqLabel(h)) + (h.freq === "weekly" ? " · " + weekDone(h, date) + "/" + (h.perWeek || 1) + " cette semaine" : "") + '</div></div></div><div class="btn-row">' + (st === "Ignorée" ? '<span class="status st-Ignorée">Ignorée</span>' : "") + (st === "Terminée" ? '<span class="status st-Terminée">Terminée</span>' : "") + (st ? '<button class="secondary mini" data-act="hyg-clear" data-id="' + h.id + '" data-date="' + date + '">Annuler</button>' : '<button class="secondary mini" data-act="hyg-skip" data-id="' + h.id + '" data-date="' + date + '">Ignorer</button>') + "</div></div></div>";
  }

  function form(h) {
    const edit = !!h;
    const fields = [
      { name: "name", label: "Nom de l'habitude", type: "text", value: edit ? h.name : "", required: true, maxlength: 60 },
      { name: "moment", label: "Moment de la journée", type: "select", options: MOMENTS, value: edit ? h.moment : "Matin" },
      { name: "freq", label: "Fréquence", type: "select", options: FREQS, value: edit ? h.freq : "daily" },
      { name: "perWeek", label: "Nombre de fois par semaine", type: "number", min: 1, max: 7, step: 1, value: edit && h.perWeek ? h.perWeek : 2, visibleIf: (v) => v.freq === "weekly" }
    ];
    D.DAYS.forEach((d, i) => fields.push({ name: "d" + i, label: d, type: "checkbox", value: edit && h.days ? h.days.indexOf(i) >= 0 : i < 5, visibleIf: (v) => v.freq === "days" }));
    MP.form({ title: edit ? "Modifier l'habitude" : "Nouvelle habitude", submit: edit ? "Enregistrer" : "Ajouter", fields,
      onSubmit(v) {
        const days = D.DAYS.map((_, i) => i).filter((i) => v["d" + i]);
        if (v.freq === "days" && !days.length) return "Choisis au moins un jour.";
        if (v.freq === "weekly" && !(v.perWeek >= 1 && v.perWeek <= 7)) return "Choisis un nombre de fois entre 1 et 7.";
        const base = { name: v.name, moment: v.moment, freq: v.freq, days: v.freq === "days" ? days : [], perWeek: v.freq === "weekly" ? Math.round(v.perWeek) : undefined };
        if (edit) Object.assign(h, base); else MP.db.habits.push(Object.assign({ id: MP.uid(), from: D.today() }, base));
        MP.save(); MP.toast("Habitude enregistrée"); MP.refresh();
      } });
  }

  function render() {
    seed();
    const today = D.today(); if (!viewDate || viewDate > today) viewDate = today;
    const items = dueOn(viewDate), done = items.filter((x) => x.rec && x.rec.status === "Terminée").length, closed = items.filter((x) => x.rec).length;
    const groups = MOMENTS.map((m) => ({ m, list: items.filter((x) => x.habit.moment === m) })).filter((g) => g.list.length);
    const isToday = viewDate === today, canNext = viewDate < today;
    const mgmt = MP.db.habits.slice().sort((a, b) => MOMENTS.indexOf(a.moment) - MOMENTS.indexOf(b.moment) || a.name.localeCompare(b.name)).map((h) => {
      const r = regularity(h, 30), s = streak(h);
      return '<div class="item row"><div class="row-left"><div><div class="item-title">' + esc(h.name) + '</div><div class="item-sub">' + esc(h.moment) + " · " + esc(freqLabel(h)) + (r.pct != null ? " · " + r.pct + " % sur 30 j" : " · pas encore de données") + (s > 1 ? " · série de " + s : "") + "</div>" + dots(h) + '</div></div><div class="btn-row"><button class="icon-btn" data-act="hyg-edit" data-id="' + h.id + '" aria-label="Modifier ' + esc(h.name) + '">' + MP.icon("edit", 16) + '</button><button class="icon-btn" data-act="hyg-del" data-id="' + h.id + '" aria-label="Supprimer ' + esc(h.name) + '">' + MP.icon("trash", 16) + "</button></div></div>";
    }).join("");
    return '<div class="card accent"><div class="card-head"><div><span class="eyebrow">' + (isToday ? "Aujourd'hui" : "Jour sélectionné") + "</span><h2>" + esc(D.fmt(viewDate, { weekday: "long", day: "numeric", month: "long" })) + '</h2></div><div class="btn-row"><button class="icon-btn" data-act="hyg-prev" aria-label="Jour précédent">' + MP.icon("left", 18) + '</button><button class="secondary mini" data-act="hyg-today">Aujourd\'hui</button><button class="icon-btn" data-act="hyg-next" aria-label="Jour suivant"' + (canNext ? "" : " disabled") + ">" + MP.icon("right", 18) + "</button></div></div>" +
      (items.length ? '<div class="row"><span class="muted small">' + done + " sur " + items.length + " terminée(s)" + (closed - done ? " · " + (closed - done) + " ignorée(s)" : "") + '</span><b>' + MP.pct(closed, items.length) + ' %</b></div><div class="progress mt-s"><span style="width:' + MP.pct(closed, items.length) + '%"></span></div>' : "") +
      '</div><div class="mt stack-lg">' + (groups.length ? groups.map((g) => '<div><h3 class="group-title">' + esc(g.m) + '</h3><div class="stack">' + g.list.map((x) => dayRow(x, viewDate)).join("") + "</div></div>").join("") : '<div class="empty"><b>Rien à faire ce jour-là</b>Aucune habitude n\'est prévue. Ajoutes-en une ci-dessous.</div>') + "</div>" +
      '<div class="card mt"><div class="card-head"><div><h2>Mes habitudes</h2><p class="muted small">Chaque habitude a sa fréquence, son suivi quotidien et son historique.</p></div><button class="primary" data-act="hyg-add">' + MP.icon("plus", 16) + " Ajouter</button></div>" + (mgmt ? '<div class="stack">' + mgmt + "</div>" : '<div class="empty"><b>Aucune habitude</b>Ajoute ton brossage de dents, ta douche, ton soin du visage…</div>') + "</div>";
  }

  MP.hygiene = { expectedOn, dueOn, regularity, streak, rec, setStatus, freqLabel, seed };
  const find = (id) => MP.db.habits.find((h) => h.id === id);
  MP.act("hyg-done", (d) => { const h = find(d.id); if (h) toggle(h, d.date, "Terminée"); });
  MP.act("hyg-skip", (d) => { const h = find(d.id); if (h) setStatus(h, d.date, "Ignorée"); });
  MP.act("hyg-clear", (d) => { const h = find(d.id); if (h) setStatus(h, d.date, null); });
  MP.act("hyg-add", () => form(null));
  MP.act("hyg-edit", (d) => { const h = find(d.id); if (h) form(h); });
  MP.act("hyg-del", (d) => { const h = find(d.id); if (!h) return; MP.confirm({ title: "Supprimer l'habitude", message: "Supprimer « " + h.name + " » ? Ses suivis passés restent dans l'historique.", danger: true, confirm: "Supprimer" }).then((ok) => { if (!ok) return; MP.db.habits = MP.db.habits.filter((x) => x.id !== h.id); MP.save(); MP.toast("Habitude supprimée"); MP.refresh(); }); });
  MP.act("hyg-prev", () => { viewDate = D.add(viewDate || D.today(), -1); MP.refresh(); });
  MP.act("hyg-next", () => { if (viewDate < D.today()) { viewDate = D.add(viewDate, 1); MP.refresh(); } });
  MP.act("hyg-today", () => { viewDate = D.today(); MP.refresh(); });

  MP.registerPage({ id: "hygiene", order: 6, label: "Hygiène", icon: "sparkle", color: "hygiene", title: "Hygiène Center", subtitle: "Tes routines, jour après jour.", render });
})();
