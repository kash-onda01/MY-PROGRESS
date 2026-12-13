/* Agenda & planning : moteur d'occurrences (blocs, événements, tâches planifiées, séances, reports) + vues jour / semaine / mois. */
(function () {
  "use strict";
  const MP = window.MP, D = MP.d, esc = MP.esc;
  const CLOSED = ["Terminée", "Reportée", "Ignorée"];
  const keyOf = (type, id, date) => type + ":" + id + ":" + date;

  /* Catégories d'un créneau : chaque catégorie correspond à un module (couleur, filtres de l'historique, actions liées). */
  const CATS = {
    sport: { label: "Sport", module: "sport", emoji: "🏋️" },
    study: { label: "Études", module: "study", emoji: "📚" },
    hygiene: { label: "Hygiène", module: "hygiene", emoji: "🧼" },
    finance: { label: "Finances", module: "finance", emoji: "💰" },
    other: { label: "Perso / autre", module: "agenda", emoji: "📌" }
  };
  const EMO = { sport: "🏋️", study: "📚", hygiene: "🧼", finance: "💰", tasks: "✅" };
  const emo = (o) => (EMO[o.module] ? EMO[o.module] + " " : "");
  const catOf = (x) => (x && CATS[x.cat] ? x.cat : "other");
  const cc = (x) => (catOf(x) === "other" ? x.color || MP.color("agenda") : MP.color(CATS[catOf(x)].module));

  /* ---------- Occurrences ---------- */
  function planned(date) {
    const db = MP.db, wd = D.weekday(date), out = [];
    const mk = (x, type, kind) => { const cat = catOf(x); return { type, id: x.id, date, start: x.start || "", end: x.end || "", title: x.title, color: cat === "other" ? (x.color || MP.color("agenda")) : MP.color(CATS[cat].module), kind: cat === "other" ? kind : CATS[cat].label + " · " + kind.toLowerCase(), module: CATS[cat].module, cat, link: x.link || null, description: x.description }; };
    db.blocks.forEach((b) => { if (b.day === wd && date >= (b.from || "0000-00-00")) out.push(mk(b, "block", "Bloc habituel")); });
    db.events.forEach((e) => { if (e.date === date) out.push(mk(e, "event", "Événement")); });
    db.extras.forEach((x) => {
      if (x.date !== date) return;
      const cat = CATS[x.cat] ? x.cat : null;
      out.push({ type: "extra", id: x.id, date, start: x.start || "", end: x.end || "", title: x.title, color: cat && cat !== "other" ? MP.color(CATS[cat].module) : (x.color || MP.color("agenda")), kind: (x.kind || "Activité") + " (reportée)", module: cat ? CATS[cat].module : (x.module || "agenda"), cat: cat || undefined, link: x.link || null, srcType: x.srcType, srcId: x.srcId, description: x.description });
    });
    db.tasks.forEach((t) => {
      if (t.schedule && t.schedule.date === date && t.status !== "Terminée" && t.status !== "Ignorée") out.push({ type: "task", id: t.id, date, start: t.schedule.start || "", end: t.schedule.end || "", title: t.title, color: t.color || MP.color("tasks"), kind: "Tâche planifiée", module: "tasks", description: t.description });
    });
    /* Si tu as posé toi-même un créneau de sport ce jour-là, il sert à démarrer la séance : on n'ajoute pas en plus l'horaire automatique du programme. */
    const slot = out.some((o) => o.cat === "sport" && (o.type === "block" || o.type === "event" || (o.type === "extra" && o.srcType !== "workout")));
    if (!slot && MP.sport && MP.sport.plannedOccurrence) { const w = MP.sport.plannedOccurrence(date); if (w) out.push(w); }
    out.forEach((o) => { o.key = keyOf(o.type, o.id, o.date); });
    return out.filter((o) => !MP.db.occ[o.key]);
  }

  let idxRev = -1, idxMap = null;
  function closedIndex() {
    if (idxRev !== MP.rev || !idxMap) {
      idxMap = {};
      Object.keys(MP.db.occ).forEach((k) => { const r = MP.db.occ[k]; (idxMap[r.date] = idxMap[r.date] || []).push(Object.assign({ key: k }, r)); });
      idxRev = MP.rev;
    }
    return idxMap;
  }

  function sortOcc(a, b) { return (a.start || "00:00").localeCompare(b.start || "00:00") || String(a.title).localeCompare(String(b.title)); }
  function occurrencesOn(date) {
    const closed = (closedIndex()[date] || []).map((r) => Object.assign({}, r, { closed: true }));
    return planned(date).concat(closed).sort(sortOcc);
  }

  function openStatus(o) {
    if (o.closed || CLOSED.indexOf(o.status) >= 0) return { label: o.status, cls: "st-" + o.status };
    const today = D.today();
    if (o.date > today) return { label: "À venir", cls: "" };
    if (o.date < today) return { label: "À confirmer", cls: "st-late" };
    if (!o.start) return { label: "Aujourd'hui", cls: "" };
    const now = D.nowHM();
    if (now < o.start) return { label: "À venir", cls: "" };
    if (!o.end || now < o.end) return { label: "En cours", cls: "st-now" };
    return { label: "À confirmer", cls: "st-late" };
  }

  function find(key) { const p = key.split(":"), date = p[p.length - 1]; return occurrencesOn(date).find((o) => o.key === key); }

  function conflicts(date, start, end, ignoreKey) {
    if (!start || !end) return [];
    const s = D.toMin(start), e = D.toMin(end);
    return occurrencesOn(date).filter((o) => !o.closed && o.key !== ignoreKey && o.start && o.end && MP.overlap(s, e, D.toMin(o.start), D.toMin(o.end)));
  }

  function snapshot(o) { return { type: o.type, id: o.id, date: o.date, start: o.start || "", end: o.end || "", title: o.title, color: o.color, kind: o.kind, module: o.module, cat: o.cat || null, link: o.link || null, description: o.description || "", srcType: o.srcType || null, srcId: o.srcId || null }; }

  /* Clôture d'une occurrence : Terminée, Ignorée ou Reportée (to = {date,start,end}). Source de vérité des statuts. */
  function close(o, status, opts) {
    opts = opts || {};
    const rec = Object.assign(snapshot(o), { status, at: new Date().toISOString() });
    if (status === "Reportée" && opts.to) {
      rec.moved = { date: opts.to.date, start: opts.to.start || "", end: opts.to.end || "" };
      if (o.type === "task") {
        const t = MP.db.tasks.find((x) => x.id === o.id);
        if (t) { t.schedule = { date: opts.to.date, start: opts.to.start || "", end: opts.to.end || "" }; t.postponements = (t.postponements || []).concat([{ from: o.date, to: opts.to.date, at: new Date().toISOString() }]); t.status = "Reportée"; }
      } else {
        const x = { id: MP.uid(), title: o.title, date: opts.to.date, start: opts.to.start || "", end: opts.to.end || "", color: o.color, kind: o.type === "extra" ? (o.kind || "").replace(" (reportée)", "") : o.kind, module: o.module, cat: o.cat || undefined, link: o.link || null, description: o.description || "", srcType: o.srcType || o.type, srcId: o.srcId || o.id, srcDate: o.date };
        MP.db.extras.push(x);
        rec.moved.extraId = x.id;
      }
    }
    if (o.type === "task" && (status === "Terminée" || status === "Ignorée")) {
      const t = MP.db.tasks.find((x) => x.id === o.id);
      if (t) { t.status = status; t.closedAt = new Date().toISOString(); }
    }
    MP.db.occ[o.key || keyOf(o.type, o.id, o.date)] = rec;
    MP.save();
    return rec;
  }

  function reopen(o) {
    const rec = MP.db.occ[o.key]; if (!rec) return false;
    if (rec.moved && rec.moved.extraId) {
      const ex = MP.db.extras.find((x) => x.id === rec.moved.extraId);
      const exKey = keyOf("extra", rec.moved.extraId, rec.moved.date);
      if (MP.db.occ[exKey]) return false;
      MP.db.extras = MP.db.extras.filter((x) => x !== ex);
    }
    if (o.type === "task") {
      const t = MP.db.tasks.find((x) => x.id === o.id);
      if (t) { if (rec.status === "Reportée") return false; t.status = "À faire"; delete t.closedAt; }
    }
    if (o.cat === "hygiene" && o.link && o.link.kind === "habit") { const hk = o.link.id + ":" + o.date, hr = MP.db.habitLog[hk]; if (hr && hr.via === o.key) delete MP.db.habitLog[hk]; }
    if (o.cat === "study") MP.db.studyLog = MP.db.studyLog.filter((l) => l.via !== o.key);
    delete MP.db.occ[o.key]; MP.save(); return true;
  }

  /* Occurrences non traitées (jours passés récents + aujourd'hui terminées sans statut). */
  function pending(days) {
    const out = [];
    for (let i = days; i >= 0; i--) {
      const d = D.add(D.today(), -i);
      occurrencesOn(d).forEach((o) => { if (!o.closed && openStatus(o).label === "À confirmer") out.push(o); });
    }
    return out;
  }

  /* ---------- Détail et actions ---------- */
  function periodLabel(o) { return o.start ? o.start + (o.end ? " – " + o.end : "") : "Toute la journée"; }

  function moveForm(o) {
    const next = D.add(o.date, o.date < D.today() ? D.diff(D.today(), o.date) : 1);
    MP.form({ title: "Reporter « " + o.title + " »", submit: "Reporter",
      intro: "L'occurrence du " + esc(D.long(o.date)) + " est conservée avec le statut « Reportée » et une nouvelle occurrence est créée à la date choisie.",
      fields: [
        { name: "date", label: "Nouvelle date", type: "date", value: next, required: true },
        { name: "start", label: "Heure de début", type: "time", value: o.start || "" },
        { name: "end", label: "Heure de fin", type: "time", value: o.end || "" }
      ],
      onSubmit(v) {
        if (v.end && !v.start) return "Indique aussi l'heure de début.";
        if (v.start && v.end && v.end <= v.start) return "L'heure de fin doit être après l'heure de début.";
        if (v.date === o.date && v.start === (o.start || "") && v.end === (o.end || "")) return "Choisis une autre date ou un autre horaire.";
        const c = conflicts(v.date, v.start, v.end);
        const go = () => { close(o, "Reportée", { to: v }); MP.modal.closeAll(); MP.toast("Reportée au " + D.fmt(v.date)); MP.refresh(); };
        if (c.length) { MP.confirm({ title: "Conflit d'horaire", message: "Chevauche : " + c.map((x) => x.title).join(", ") + ". Reporter quand même ?", confirm: "Reporter quand même" }).then((ok) => { if (ok) go(); }); return false; }
        go(); return false;
      } });
  }

  /* Effets d'une activité terminée sur les autres modules (une seule source de vérité : les modules concernés). */
  function afterDone(o) {
    if (o.cat === "hygiene" && o.link && o.link.kind === "habit" && MP.hygiene) {
      const h = MP.db.habits.find((x) => x.id === o.link.id);
      if (h && !MP.hygiene.rec(h, o.date)) { MP.hygiene.setStatus(h, o.date, "Terminée"); const r = MP.db.habitLog[h.id + ":" + o.date]; if (r) { r.via = o.key; MP.save(); } }
    }
    if (o.cat === "study" && o.link && o.link.kind === "chapter" && MP.study && MP.study.logSession) {
      const mins = o.start && o.end ? D.toMin(o.end) - D.toMin(o.start) : null;
      MP.study.logSession(o.link.s, o.link.c, o.link.ch, mins, o.key, o.date);
    }
  }
  function linkLabel(o) {
    if (!o.link) return "";
    if (o.link.kind === "habit") { const h = MP.db.habits.find((x) => x.id === o.link.id); return h ? "Habitude : " + h.name : ""; }
    const sb = MP.db.subjects.find((x) => x.id === o.link.s), c = sb && sb.courses.find((x) => x.id === o.link.c), ch = c && c.chapters.find((x) => x.id === o.link.ch);
    return ch ? "Chapitre : " + sb.name + " › " + c.name + " › " + ch.name : "";
  }
  function setStatus(o, status) {
    close(o, status);
    if (status === "Terminée") afterDone(o);
    MP.modal.closeAll(); MP.toast(status === "Terminée" ? "Terminée" : "Ignorée"); MP.refresh();
  }

  function openOcc(key) {
    const o = find(key); if (!o) { MP.toast("Occurrence introuvable."); return; }
    const st = openStatus(o), closed = !!o.closed;
    let extra = "";
    if (o.type === "workout" || o.srcType === "workout") {
      const info = MP.sport && MP.sport.sessionInfoForDate(o.type === "workout" ? o.id : o.srcId);
      if (info) extra = '<div class="note"><b>' + esc(info.title) + "</b> · " + esc(info.focus || "") + "<br>" + info.items.map((x) => esc(x.name) + " (" + x.sets + " × " + esc(x.target) + ")").join(" · ") + "</div>";
    }
    const canDone = o.module !== "sport";
    const html = '<div class="occ-detail" style="--oc:' + esc(o.color) + '"><div class="row"><div class="wrap"><span class="dot"></span><span class="pill">' + esc(o.kind) + '</span></div><span class="status ' + st.cls + '">' + esc(st.label) + "</span></div>" +
      '<h3 class="mt-s">' + emo(o) + esc(o.title) + '</h3><p class="muted">' + esc(D.fmt(o.date, { weekday: "long", day: "numeric", month: "long", year: "numeric" })) + " · " + esc(periodLabel(o)) + "</p>" +
      (o.description ? "<p>" + esc(o.description) + "</p>" : "") + (linkLabel(o) ? '<p class="small muted">' + esc(linkLabel(o)) + "</p>" : "") + extra +
      (o.moved ? '<p class="small muted">Reportée au ' + esc(D.fmt(o.moved.date)) + (o.moved.start ? " à " + esc(o.moved.start) : "") + ".</p>" : "") +
      '<div class="actions" id="occActions"></div></div>';
    MP.modal.open({ title: closed ? "Occurrence traitée" : "Occurrence", html, onOpen(ov) {
      const a = ov.querySelector("#occActions");
      const add = (label, cls, fn, icon) => { const b = document.createElement("button"); b.type = "button"; b.className = cls; b.innerHTML = (icon ? MP.icon(icon, 16) + " " : "") + esc(label); b.addEventListener("click", fn); a.appendChild(b); };
      if (!closed) {
        if (o.module === "sport" && MP.sport) add("Démarrer la séance", "primary", () => { MP.modal.closeAll(); MP.sport.startForOccurrence(o); }, "play");
        if (canDone) add("Terminer", "primary", () => setStatus(o, "Terminée"), "check");
        if (o.module !== "agenda" && o.module !== "tasks" && o.type !== "workout") add("Ouvrir " + (CATS[o.cat] ? CATS[o.cat].label : o.module), "ghost", () => { MP.modal.closeAll(); MP.go(o.module); });
        add("Reporter", "secondary", () => moveForm(o), "arrow");
        add("Ignorer", "secondary", () => setStatus(o, "Ignorée"));
        if (o.type === "event") add("Modifier", "ghost", () => { MP.modal.closeAll(); eventForm(MP.db.events.find((e) => e.id === o.id)); }, "edit");
        if (o.type === "block") add("Modifier le bloc", "ghost", () => { MP.modal.closeAll(); blockForm(MP.db.blocks.find((b) => b.id === o.id)); }, "edit");
        if (o.type === "task" && MP.tasks) add("Modifier la tâche", "ghost", () => { MP.modal.closeAll(); MP.tasks.edit(o.id); }, "edit");
        if (o.type === "event") add("Supprimer", "danger", () => delEvent(o.id));
        if (o.type === "block") add("Supprimer le bloc", "danger", () => delBlock(o.id));
        if (o.type === "extra") add("Supprimer", "danger", () => { MP.db.extras = MP.db.extras.filter((x) => x.id !== o.id); MP.save(); MP.modal.closeAll(); MP.refresh(); });
      } else {
        const can = !(o.type === "workout") && !(o.status === "Terminée" && o.module === "sport") && !(o.type === "task" && o.status === "Reportée");
        if (can) add("Annuler ce statut", "secondary", () => { if (reopen(o)) { MP.modal.closeAll(); MP.toast("Statut annulé"); MP.refresh(); } else MP.toast("Impossible : l'occurrence reportée a déjà été traitée."); });
      }
    } });
  }

  /* ---------- Formulaire unique : événement ponctuel ou bloc hebdomadaire, avec catégorie ---------- */
  const DEFAULT_TITLE = { sport: "Séance de sport", study: "Session d'étude", hygiene: "Routine hygiène", finance: "Point finances", other: "" };
  const defTimes = (cat) => {
    const st = cat === "sport" ? (MP.db.settings.sportStart || "17:00") : ({ study: "18:00", hygiene: "07:30", finance: "12:00" }[cat] || "08:00");
    const dur = cat === "sport" ? (MP.db.settings.sportDuration || 60) : cat === "hygiene" ? 20 : 60;
    return [st, D.fromMin(Math.min(1439, D.toMin(st) + dur))];
  };
  const chapterOptions = () => { const o = [{ value: "", label: "— Aucun lien —" }]; MP.db.subjects.forEach((s) => s.courses.forEach((c) => c.chapters.forEach((ch) => o.push({ value: [s.id, c.id, ch.id].join("|"), label: s.name + " › " + c.name + " › " + ch.name })))); return o; };
  const habitOptions = () => [{ value: "", label: "— Aucun lien —" }].concat(MP.db.habits.map((h) => ({ value: h.id, label: h.name })));
  const linkValue = (x) => (!x || !x.link ? "" : x.link.kind === "habit" ? x.link.id : [x.link.s, x.link.c, x.link.ch].join("|"));
  function readLink(v) {
    if (v.cat === "study" && v.studyLink) { const p = v.studyLink.split("|"); return { kind: "chapter", s: p[0], c: p[1], ch: p[2] }; }
    if (v.cat === "hygiene" && v.habitLink) return { kind: "habit", id: v.habitLink };
    return null;
  }

  function itemForm(opt) {
    const item = opt.item || null, edit = !!item, fixed = edit ? opt.kind : null, cat0 = edit ? catOf(item) : opt.cat || "other";
    const kindOf = (v) => fixed || v.repeat, dt = defTimes(cat0);
    const fields = [
      { name: "cat", label: "Catégorie", type: "select", options: Object.keys(CATS).map((k) => ({ value: k, label: CATS[k].emoji + " " + CATS[k].label })), value: cat0 },
      { name: "title", label: "Titre", type: "text", value: edit ? item.title : DEFAULT_TITLE[cat0] || "", required: true, maxlength: 80 }
    ];
    if (!edit) fields.push({ name: "repeat", label: "Répétition", type: "select", options: [{ value: "once", label: "Une seule fois" }, { value: "weekly", label: "Chaque semaine (bloc hebdomadaire)" }], value: opt.kind === "weekly" ? "weekly" : "once" });
    fields.push(
      { name: "date", label: "Date", type: "date", value: edit && fixed === "once" ? item.date : opt.date || D.today(), visibleIf: (v) => kindOf(v) === "once" },
      { name: "day", label: "Jour de la semaine", type: "select", options: D.DAYS.map((d, i) => ({ value: String(i), label: d })), value: String(edit && fixed === "weekly" ? item.day : opt.day != null ? opt.day : D.weekday(D.today())), visibleIf: (v) => edit && kindOf(v) === "weekly" },
      { name: "preset", label: "Choisir plusieurs jours d'un coup", type: "select", options: [{ value: "", label: "Raccourci…" }, { value: "all", label: "Tous les jours" }, { value: "week", label: "Du lundi au vendredi" }, { value: "end", label: "Samedi et dimanche" }, { value: "none", label: "Tout décocher" }], value: "", visibleIf: (v) => !edit && kindOf(v) === "weekly" },
      ...D.DAYS.map((d, i) => ({ name: "d" + i, label: d, type: "checkbox", value: String(i) === String(edit && fixed === "weekly" ? item.day : opt.day != null ? opt.day : D.weekday(D.today())), visibleIf: (v) => !edit && kindOf(v) === "weekly" })),
      { name: "from", label: "À partir du", type: "date", value: edit && fixed === "weekly" ? item.from || D.today() : D.today(), visibleIf: (v) => kindOf(v) === "weekly" },
      { name: "start", label: "Heure de début", type: "time", value: edit ? item.start || "" : dt[0] },
      { name: "end", label: "Heure de fin", type: "time", value: edit ? item.end || "" : dt[1] },
      { name: "color", label: "Couleur", type: "color", value: edit && item.color ? item.color : MP.color("agenda"), visibleIf: (v) => v.cat === "other" },
      { name: "studyLink", label: "Chapitre travaillé (facultatif)", type: "select", options: chapterOptions(), value: linkValue(item), visibleIf: (v) => v.cat === "study" },
      { name: "habitLink", label: "Habitude liée (facultatif)", type: "select", options: habitOptions(), value: linkValue(item), visibleIf: (v) => v.cat === "hygiene" },
      { name: "hintSport", type: "note", html: "Ce créneau sert à <b>démarrer ta séance</b> : celle du programme si c'est un jour d'entraînement, sinon une séance libre. Il est validé quand tu enregistres une vraie séance.", visibleIf: (v) => v.cat === "sport" },
      { name: "hintStudy", type: "note", html: "Quand tu <b>termines</b> ce créneau, une session est ajoutée à ton chapitre (durée du créneau) dans Études et dans l'historique.", visibleIf: (v) => v.cat === "study" },
      { name: "hintHyg", type: "note", html: "Quand tu <b>termines</b> ce créneau, l'habitude liée est cochée pour ce jour dans Hygiène.", visibleIf: (v) => v.cat === "hygiene" },
      { name: "description", label: "Description (facultative)", type: "textarea", value: edit ? item.description || "" : "" }
    );
    MP.form({ title: edit ? (fixed === "weekly" ? "Modifier le bloc hebdomadaire" : "Modifier l'événement") : "Ajouter à l'agenda", submit: edit ? "Enregistrer" : "Ajouter", fields,
      onChange(v, form) {
        const pr = form.elements.preset; if (!pr || !pr.value) return;
        const set = { all: [0, 1, 2, 3, 4, 5, 6], week: [0, 1, 2, 3, 4], end: [5, 6], none: [] }[pr.value] || [];
        for (let i = 0; i < 7; i++) { const c = form.elements["d" + i]; if (c) c.checked = set.indexOf(i) >= 0; }
        pr.value = "";
      },
      onSubmit(v) {
        const kind = fixed || v.repeat, cat = CATS[v.cat] ? v.cat : "other";
        if (kind === "once" && !v.date) return "Choisis une date.";
        if (kind === "weekly" && (!v.start || !v.end)) return "Un bloc hebdomadaire a besoin d'une heure de début et de fin.";
        const days = kind === "weekly" && !edit ? [0, 1, 2, 3, 4, 5, 6].filter((i) => v["d" + i]) : [];
        if (kind === "weekly" && !edit && !days.length) return "Coche au moins un jour de la semaine.";
        if (v.end && !v.start) return "Indique aussi l'heure de début.";
        if (v.start && v.end && v.end <= v.start) return "L'heure de fin doit être après l'heure de début.";
        const common = { title: v.title, color: cat === "other" ? (v.color || MP.color("agenda")) : MP.color(CATS[cat].module), start: v.start || "", end: v.end || "", description: v.description || "", cat, link: readLink(Object.assign({}, v, { cat })) };
        let clash = [], save;
        if (kind === "once") {
          clash = conflicts(v.date, v.start, v.end, edit ? keyOf("event", item.id, v.date) : null).map((o) => o.title);
          save = () => { if (edit) Object.assign(item, common, { date: v.date }); else MP.db.events.push(Object.assign({ id: MP.uid(), date: v.date }, common)); MP.save(); MP.modal.closeAll(); MP.toast("Événement enregistré"); MP.refresh(); };
        } else {
          const dayList = edit ? [Number(v.day)] : days, sm = D.toMin(v.start), em = D.toMin(v.end);
          dayList.forEach((day) => {
            MP.db.blocks.forEach((x) => { if ((!edit || x.id !== item.id) && x.day === day && MP.overlap(sm, em, D.toMin(x.start), D.toMin(x.end)) && clash.indexOf(x.title) < 0) clash.push(x.title); });
            let d = v.from; for (let i = 0; i < 70 && clash.length < 4; i++, d = D.add(d, 1)) { if (D.weekday(d) !== day) continue; if (i > 56) break; conflicts(d, v.start, v.end, edit ? keyOf("block", item.id, d) : null).forEach((o) => { if (o.type !== "block" && clash.indexOf(o.title) < 0) clash.push(o.title); }); }
          });
          save = () => {
            if (edit) Object.assign(item, common, { day: dayList[0], from: v.from }); else dayList.forEach((day) => MP.db.blocks.push(Object.assign({ id: MP.uid(), day, from: v.from }, common)));
            MP.save(); MP.modal.closeAll(); MP.toast(edit ? "Bloc enregistré" : dayList.length > 1 ? dayList.length + " blocs créés (" + dayList.map((i) => D.DAYS[i].slice(0, 3).toLowerCase()).join(", ") + ")" : "Bloc enregistré"); MP.refresh();
          };
        }
        if (clash.length) { MP.confirm({ title: "Conflit d'horaire", message: "Ce créneau chevauche : " + clash.join(", ") + ". L'enregistrer quand même ?", confirm: "Enregistrer quand même" }).then((ok) => { if (ok) save(); }); return false; }
        save(); return false;
      } });
  }
  const blockForm = (b, presetDay) => itemForm({ kind: "weekly", item: b, day: presetDay });
  const eventForm = (e, presetDate) => itemForm({ kind: "once", item: e, date: presetDate });
  function delEvent(id) { const e = MP.db.events.find((x) => x.id === id); if (!e) return; MP.confirm({ title: "Supprimer l'événement", message: "Supprimer « " + e.title + " » ? Les occurrences déjà traitées restent dans l'historique.", danger: true, confirm: "Supprimer" }).then((ok) => { if (!ok) return; MP.db.events = MP.db.events.filter((x) => x.id !== id); MP.save(); MP.modal.closeAll(); MP.toast("Événement supprimé"); MP.refresh(); }); }
  function delBlock(id) { const b = MP.db.blocks.find((x) => x.id === id); if (!b) return; MP.confirm({ title: "Supprimer le bloc", message: "Supprimer le bloc « " + b.title + " » (" + D.DAYS[b.day] + ") ? Les occurrences déjà traitées restent dans l'historique.", danger: true, confirm: "Supprimer" }).then((ok) => { if (!ok) return; MP.db.blocks = MP.db.blocks.filter((x) => x.id !== id); MP.save(); MP.modal.closeAll(); MP.toast("Bloc supprimé"); MP.refresh(); }); }

  /* ---------- Rendu des vues ---------- */
  const st = { view: window.innerWidth < 700 ? "day" : "week", focus: D.today() };
  const PXH = 54;

  function layout(items) {
    const list = items.filter((o) => o.start).map((o) => { const s = D.toMin(o.start), e = o.end ? D.toMin(o.end) : s + 30; return { o, s, e: Math.max(e, s + 20), lane: 0, lanes: 1 }; }).sort((a, b) => a.s - b.s || a.e - b.e);
    let cluster = [], end = -1;
    const flush = () => { const m = cluster.reduce((a, x) => Math.max(a, x.lane + 1), 1); cluster.forEach((x) => (x.lanes = m)); cluster = []; };
    list.forEach((it) => { if (it.s >= end && cluster.length) { flush(); end = -1; } const used = cluster.filter((c) => c.e > it.s).map((c) => c.lane); let l = 0; while (used.indexOf(l) >= 0) l++; it.lane = l; cluster.push(it); end = Math.max(end, it.e); });
    if (cluster.length) flush();
    return list;
  }

  function occButton(o, style, compact) {
    const s = openStatus(o);
    return '<button type="button" class="occ ' + (o.closed ? "is-closed st-c-" + o.status : "") + '" data-act="agenda-occ" data-key="' + esc(o.key) + '" style="' + style + ";--oc:" + esc(o.color) + '" title="' + esc(o.title + " · " + periodLabel(o) + " · " + s.label) + '"><b>' + emo(o) + esc(o.title) + "</b>" + (compact ? "" : "<small>" + esc(periodLabel(o)) + (o.closed ? " · " + esc(o.status) : "") + "</small>") + "</button>";
  }

  function timeGrid(dates) {
    const gs = Math.min(MP.db.settings.gridStart, 23), ge = Math.max(MP.db.settings.gridEnd, gs + 1);
    const data = dates.map((d) => occurrencesOn(d));
    let lo = gs * 60, hi = ge * 60;
    data.forEach((arr) => arr.forEach((o) => { if (o.start) { lo = Math.min(lo, Math.floor(D.toMin(o.start) / 60) * 60); hi = Math.max(hi, Math.min(1440, Math.ceil(((o.end ? D.toMin(o.end) : D.toMin(o.start) + 30) / 60)) * 60)); } }));
    const h0 = lo / 60, h1 = hi / 60, H = (h1 - h0) * PXH, today = D.today(), now = D.toMin(D.nowHM());
    const head = dates.map((d) => '<div class="tg-colhead ' + (d === today ? "is-today" : "") + '"><button type="button" class="linklike" data-act="agenda-pick" data-date="' + d + '">' + D.SHORT[D.weekday(d)] + " <b>" + D.parse(d).getDate() + "</b></button></div>").join("");
    const allday = dates.map((d, i) => '<div class="tg-ad">' + data[i].filter((o) => !o.start).map((o) => occButton(o, "", true)).join("") + "</div>").join("");
    const hours = Array.from({ length: h1 - h0 }, (_, i) => '<div class="tg-hour" style="top:' + i * PXH + 'px">' + String(h0 + i).padStart(2, "0") + ":00</div>").join("");
    const cols = dates.map((d, i) => {
      const L = layout(data[i]);
      const items = L.map((x) => { const top = ((x.s - lo) / 60) * PXH, ht = Math.max(((x.e - x.s) / 60) * PXH, 24), w = 100 / x.lanes; return occButton(x.o, "top:" + top.toFixed(1) + "px;height:" + ht.toFixed(1) + "px;left:calc(" + (x.lane * w).toFixed(2) + "% + 2px);width:calc(" + w.toFixed(2) + "% - 4px)", ht < 40); }).join("");
      const nowLine = d === today && now >= lo && now <= hi ? '<div class="tg-now" style="top:' + (((now - lo) / 60) * PXH).toFixed(1) + 'px"></div>' : "";
      return '<div class="tg-col ' + (d === today ? "is-today" : "") + '" data-date="' + d + '">' + items + nowLine + "</div>";
    }).join("");
    return '<div class="tgrid" style="--cols:' + dates.length + ";--ph:" + PXH + 'px"><div class="tg-row tg-headrow"><div class="tg-gutter"></div>' + head + '</div><div class="tg-row tg-adrow"><div class="tg-gutter small faint">Journée</div>' + allday + '</div><div class="tg-row tg-bodyrow" style="height:' + H + 'px"><div class="tg-gutter tg-hours">' + hours + "</div>" + cols + "</div></div>";
  }

  function monthView() {
    const f = D.parse(st.focus), first = new Date(f.getFullYear(), f.getMonth(), 1), off = (first.getDay() + 6) % 7, n = new Date(f.getFullYear(), f.getMonth() + 1, 0).getDate(), today = D.today();
    let cells = "";
    for (let i = 0; i < off; i++) cells += '<div class="mcell empty-cell"></div>';
    for (let k = 1; k <= n; k++) {
      const d = D.iso(new Date(f.getFullYear(), f.getMonth(), k)), items = occurrencesOn(d), open = items.filter((o) => !o.closed).length;
      cells += '<button type="button" class="mcell ' + (d === today ? "is-today " : "") + (d === st.focus ? "is-focus" : "") + '" data-act="agenda-pick" data-date="' + d + '"><span class="mnum">' + k + "</span>" + items.slice(0, 3).map((o) => '<span class="mitem ' + (o.closed ? "is-closed" : "") + '" style="--oc:' + esc(o.color) + '">' + esc(o.start || "") + " " + emo(o) + esc(o.title) + "</span>").join("") + (items.length > 3 ? '<span class="mmore">+' + (items.length - 3) + " autres</span>" : "") + (items.length && !open ? '<span class="mdone">✓</span>' : "") + "</button>";
    }
    return '<div class="month"><div class="mhead">' + D.SHORT.map((x) => "<div>" + x + "</div>").join("") + "</div><div class=\"mgrid\">" + cells + "</div></div>";
  }

  function heading() {
    if (st.view === "month") return D.parse(st.focus).toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
    if (st.view === "week") { const m = D.startOfWeek(st.focus); return D.fmt(m, { day: "numeric", month: "short" }) + " – " + D.fmt(D.add(m, 6), { day: "numeric", month: "short", year: "numeric" }); }
    return D.fmt(st.focus, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  }

  function render() {
    let body;
    if (st.view === "day") body = timeGrid([st.focus]);
    else if (st.view === "week") { const m = D.startOfWeek(st.focus); body = timeGrid(Array.from({ length: 7 }, (_, i) => D.add(m, i))); }
    else body = monthView();
    const blocks = MP.db.blocks.slice().sort((a, b) => a.day - b.day || a.start.localeCompare(b.start));
    const events = MP.db.events.filter((e) => e.date >= D.today()).sort((a, b) => a.date.localeCompare(b.date) || (a.start || "").localeCompare(b.start || ""));
    return '<div class="card agenda-bar"><div class="row wrap"><div class="btn-row"><button class="icon-btn" data-act="agenda-prev" aria-label="Précédent">' + MP.icon("left", 18) + '</button><button class="secondary mini" data-act="agenda-today">Aujourd\'hui</button><button class="icon-btn" data-act="agenda-next" aria-label="Suivant">' + MP.icon("right", 18) + '</button></div><h2 class="agenda-title">' + esc(heading()) + '</h2><div class="tabs" role="tablist">' + [["day", "Jour"], ["week", "Semaine"], ["month", "Mois"]].map((t) => '<button class="tab ' + (st.view === t[0] ? "active" : "") + '" role="tab" data-act="agenda-view" data-view="' + t[0] + '">' + t[1] + "</button>").join("") + '</div></div><div class="btn-row mt-s"><button class="primary" data-act="agenda-add-event">' + MP.icon("plus", 16) + ' Événement</button><button class="secondary" data-act="agenda-add-block">' + MP.icon("plus", 16) + ' Bloc hebdomadaire</button></div><div class="quick-add"><span class="muted small">Ajouter vite :</span>' + Object.keys(CATS).map((k) => '<button type="button" class="chip qa" data-act="agenda-quick" data-cat="' + k + '" style="--qc:var(--c-' + CATS[k].module + ')">' + CATS[k].emoji + " " + CATS[k].label + "</button>").join("") + "</div></div>" +
      '<div class="card mt agenda-body">' + body + "</div>" +
      (st.view === "month" ? '<div class="card mt"><div class="card-head"><h2>' + esc(D.fmt(st.focus)) + '</h2><button class="secondary mini" data-act="agenda-view" data-view="day">Voir en détail</button></div>' + dayList(st.focus) + "</div>" : "") +
      '<div class="grid cols2 mt"><div class="card"><div class="card-head"><h2>Blocs hebdomadaires</h2><button class="secondary mini" data-act="agenda-add-block">' + MP.icon("plus", 14) + ' Ajouter</button></div>' + (blocks.length ? '<div class="stack">' + blocks.map((b) => '<div class="item row" style="--oc:' + esc(cc(b)) + '"><div class="row-left"><span class="dot" style="--dot:' + esc(cc(b)) + '"></span><div><div class="item-title">' + esc(b.title) + '</div><div class="item-sub">' + D.DAYS[b.day] + " · " + esc(b.start) + " – " + esc(b.end) + '</div></div></div><div class="btn-row"><button class="icon-btn" data-act="agenda-edit-block" data-id="' + b.id + '" aria-label="Modifier ' + esc(b.title) + '">' + MP.icon("edit", 16) + '</button><button class="icon-btn" data-act="agenda-del-block" data-id="' + b.id + '" aria-label="Supprimer ' + esc(b.title) + '">' + MP.icon("trash", 16) + "</button></div></div>").join("") + "</div>" : '<div class="empty"><b>Aucun bloc hebdomadaire</b>Ajoute tes cours, ta routine ou ton sport habituel.</div>') + '</div><div class="card"><div class="card-head"><h2>Événements à venir</h2><button class="secondary mini" data-act="agenda-add-event">' + MP.icon("plus", 14) + ' Ajouter</button></div>' + (events.length ? '<div class="stack">' + events.map((e) => '<div class="item row"><div class="row-left"><span class="dot" style="--dot:' + esc(cc(e)) + '"></span><div><div class="item-title">' + esc(e.title) + '</div><div class="item-sub">' + esc(D.fmt(e.date)) + (e.start ? " · " + esc(e.start) + (e.end ? " – " + esc(e.end) : "") : " · journée entière") + '</div></div></div><div class="btn-row"><button class="icon-btn" data-act="agenda-edit-event" data-id="' + e.id + '" aria-label="Modifier ' + esc(e.title) + '">' + MP.icon("edit", 16) + '</button><button class="icon-btn" data-act="agenda-del-event" data-id="' + e.id + '" aria-label="Supprimer ' + esc(e.title) + '">' + MP.icon("trash", 16) + "</button></div></div>").join("") + "</div>" : '<div class="empty"><b>Aucun événement à venir</b>Un rendez-vous, un examen, une sortie…</div>') + "</div></div>";
  }

  function dayList(date) {
    const items = occurrencesOn(date);
    if (!items.length) return '<div class="empty">Rien de prévu ce jour-là.</div>';
    return '<div class="stack">' + items.map((o) => { const s = openStatus(o); return '<button type="button" class="item row occ-row" style="--oc:' + esc(o.color) + '" data-act="agenda-occ" data-key="' + esc(o.key) + '"><div class="row-left"><span class="dot"></span><div><div class="item-title ' + (o.closed ? "struck" : "") + '">' + emo(o) + esc(o.title) + '</div><div class="item-sub">' + esc(periodLabel(o)) + " · " + esc(o.kind) + '</div></div></div><span class="status ' + s.cls + '">' + esc(s.label) + "</span></button>"; }).join("") + "</div>";
  }

  /* Ligne d'occurrence avec actions rapides, réutilisée par l'Accueil. */
  function occRow(o) {
    const s = openStatus(o), isSport = o.module === "sport";
    return '<div class="item occ-card" style="--oc:' + esc(o.color) + '"><div class="row"><button type="button" class="occ-main" data-act="agenda-occ" data-key="' + esc(o.key) + '"><span class="dot"></span><span><span class="item-title">' + emo(o) + esc(o.title) + '</span><span class="item-sub">' + esc(o.date !== D.today() ? D.fmt(o.date, { weekday: "short", day: "numeric", month: "short" }) + " · " : "") + esc(periodLabel(o)) + " · " + esc(o.kind) + '</span></span></button><span class="status ' + s.cls + '">' + esc(s.label) + '</span></div><div class="btn-row occ-actions">' +
      (isSport ? '<button class="primary mini" data-act="agenda-start" data-key="' + esc(o.key) + '">' + MP.icon("play", 14) + " Démarrer</button>" : '<button class="primary mini" data-act="agenda-done" data-key="' + esc(o.key) + '">' + MP.icon("check", 14) + " Terminer</button>") +
      '<button class="secondary mini" data-act="agenda-move" data-key="' + esc(o.key) + '">Reporter</button><button class="secondary mini" data-act="agenda-ignore" data-key="' + esc(o.key) + '">Ignorer</button></div></div>';
  }

  MP.agenda = { planned, occurrencesOn, openStatus, conflicts, close, reopen, find, pending, occRow, openOcc, periodLabel, keyOf, CLOSED, blockForm, eventForm, CATS, catOf };

  MP.act("agenda-occ", (d) => openOcc(d.key));
  MP.act("agenda-done", (d) => { const o = find(d.key); if (o) setStatus(o, "Terminée"); });
  MP.act("agenda-ignore", (d) => { const o = find(d.key); if (o) setStatus(o, "Ignorée"); });
  MP.act("agenda-move", (d) => { const o = find(d.key); if (o) moveForm(o); });
  MP.act("agenda-start", (d) => { const o = find(d.key); if (o && MP.sport) MP.sport.startForOccurrence(o); });
  MP.act("agenda-view", (d) => { st.view = d.view; MP.refresh(); });
  MP.act("agenda-today", () => { st.focus = D.today(); MP.refresh(); });
  const step = (dir) => { const f = D.parse(st.focus); if (st.view === "month") { f.setDate(1); f.setMonth(f.getMonth() + dir); st.focus = D.iso(f); } else st.focus = D.add(st.focus, dir * (st.view === "week" ? 7 : 1)); MP.refresh(); };
  MP.act("agenda-prev", () => step(-1)); MP.act("agenda-next", () => step(1));
  MP.act("agenda-pick", (d) => { st.focus = d.date; st.view = "day"; MP.refresh(); });
  MP.act("agenda-quick", (d) => itemForm({ kind: "once", cat: d.cat, date: st.focus }));
  MP.act("agenda-add-event", () => eventForm(null, st.focus));
  MP.act("agenda-add-block", () => blockForm(null, D.weekday(st.focus)));
  MP.act("agenda-edit-block", (d) => blockForm(MP.db.blocks.find((b) => b.id === d.id)));
  MP.act("agenda-del-block", (d) => delBlock(d.id));
  MP.act("agenda-edit-event", (d) => eventForm(MP.db.events.find((e) => e.id === d.id)));
  MP.act("agenda-del-event", (d) => delEvent(d.id));

  MP.registerPage({ id: "agenda", order: 2, label: "Agenda", icon: "calendar", color: "agenda", title: "Agenda & planning", subtitle: "Organise tes journées, ta semaine et ton mois.", render });
})();
