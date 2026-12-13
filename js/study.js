/* Study Center : matières, cours, chapitres avec statut, progression et journal des chapitres étudiés. Aucune note scolaire. */
(function () {
  "use strict";
  const MP = window.MP, D = MP.d, esc = MP.esc;
  const STATUSES = ["Non commencé", "En cours", "À réviser", "Maîtrisé"];
  const SCOLOR = { "Non commencé": "#6d7791", "En cours": "#69a8ff", "À réviser": "#eac46b", "Maîtrisé": "#4fd1a1" };

  const subj = (id) => MP.db.subjects.find((s) => s.id === id);
  const course = (s, id) => s && s.courses.find((c) => c.id === id);
  const chap = (c, id) => c && c.chapters.find((x) => x.id === id);
  const scolor = (s) => s.color || MP.color("study");

  function counts(chapters) {
    const by = {}; STATUSES.forEach((x) => (by[x] = 0));
    chapters.forEach((c) => { by[c.status] = (by[c.status] || 0) + 1; });
    const total = chapters.length;
    return { total, by, mastered: by["Maîtrisé"], pct: MP.pct(by["Maîtrisé"], total) };
  }
  const chaptersOf = (s) => s.courses.reduce((a, c) => a.concat(c.chapters), []);

  /* Statistiques calculées depuis les données (utilisées par Statistiques et l'Accueil). */
  function stats() {
    const all = MP.db.subjects.reduce((a, s) => a.concat(chaptersOf(s)), []);
    return Object.assign(counts(all), { subjects: MP.db.subjects.map((s) => Object.assign({ id: s.id, name: s.name, color: scolor(s), courses: s.courses.length }, counts(chaptersOf(s)))) });
  }

  function addLog(s, c, ch, entry) {
    MP.db.studyLog.push(Object.assign({ id: MP.uid(), date: D.today(), at: new Date().toISOString(), subjectId: s.id, subjectName: s.name, courseName: c.name, chapterId: ch.id, chapterName: ch.name }, entry));
  }

  function changeStatus(s, c, ch, to, extra) {
    const from = ch.status;
    if (from === to && !(extra && extra.type === "session")) return;
    ch.status = to; ch.updatedAt = new Date().toISOString();
    addLog(s, c, ch, Object.assign({ type: "status", from, to }, extra || {}));
    MP.save();
  }

  /* ---------- Formulaires ---------- */
  function subjectForm(s) {
    const edit = !!s;
    MP.form({ title: edit ? "Modifier la matière" : "Nouvelle matière", submit: edit ? "Enregistrer" : "Ajouter la matière",
      fields: [
        { name: "name", label: "Nom de la matière", type: "text", value: edit ? s.name : "", required: true, maxlength: 60 },
        { name: "color", label: "Couleur", type: "color", value: edit ? scolor(s) : MP.color("study") },
        { name: "description", label: "Description (facultative)", type: "textarea", value: edit ? s.description || "" : "" }
      ],
      onSubmit(v) { if (edit) Object.assign(s, { name: v.name, color: v.color, description: v.description }); else MP.db.subjects.push({ id: MP.uid(), name: v.name, color: v.color, description: v.description, courses: [] }); MP.save(); MP.toast("Matière enregistrée"); MP.refresh(); } });
  }
  function courseForm(s, c) {
    const edit = !!c;
    MP.form({ title: edit ? "Modifier le cours" : "Nouveau cours · " + s.name, submit: edit ? "Enregistrer" : "Ajouter le cours",
      fields: [{ name: "name", label: "Nom du cours", type: "text", value: edit ? c.name : "", required: true, maxlength: 80 }, { name: "notes", label: "Notes (facultatives)", type: "textarea", value: edit ? c.notes || "" : "" }],
      onSubmit(v) { if (edit) Object.assign(c, { name: v.name, notes: v.notes }); else s.courses.push({ id: MP.uid(), name: v.name, notes: v.notes, chapters: [] }); MP.save(); MP.toast("Cours enregistré"); MP.refresh(); } });
  }
  function chapterForm(s, c, ch) {
    const edit = !!ch;
    MP.form({ title: edit ? "Modifier le chapitre" : "Nouveau chapitre · " + c.name, submit: edit ? "Enregistrer" : "Ajouter le chapitre",
      fields: [
        { name: "name", label: "Titre du chapitre", type: "text", value: edit ? ch.name : "", required: true, maxlength: 100 },
        { name: "status", label: "Statut", type: "select", options: STATUSES, value: edit ? ch.status : "Non commencé" },
        { name: "notes", label: "Notes personnelles", type: "textarea", value: edit ? ch.notes || "" : "" }
      ],
      onSubmit(v) {
        if (edit) { const from = ch.status; Object.assign(ch, { name: v.name, notes: v.notes }); if (v.status !== from) changeStatus(s, c, ch, v.status); }
        else { const n = { id: MP.uid(), name: v.name, status: v.status, notes: v.notes, createdAt: new Date().toISOString() }; c.chapters.push(n); if (v.status !== "Non commencé") addLog(s, c, n, { type: "status", from: "Non commencé", to: v.status }); }
        MP.save(); MP.toast("Chapitre enregistré"); MP.refresh();
      } });
  }
  function studiedForm(s, c, ch) {
    MP.form({ title: "J'ai étudié : " + ch.name, submit: "Enregistrer la session",
      intro: esc(s.name) + " › " + esc(c.name) + ". Enregistre ce que tu as fait aujourd'hui : il sera ajouté à l'historique.",
      fields: [
        { name: "minutes", label: "Durée en minutes (facultatif)", type: "number", min: 1, max: 600, step: 1 },
        { name: "status", label: "Statut après la session", type: "select", options: STATUSES, value: ch.status === "Non commencé" ? "En cours" : ch.status },
        { name: "note", label: "Remarque (facultative)", type: "textarea", value: "" }
      ],
      onSubmit(v) { changeStatus(s, c, ch, v.status, { type: "session", minutes: v.minutes ? Math.round(v.minutes) : null, note: v.note || "" }); MP.toast("Session enregistrée"); MP.refresh(); } });
  }
  function planForm(s, c, ch) {
    MP.form({ title: "Planifier une révision", submit: "Ajouter à l'agenda",
      intro: "Crée un événement dans l'Agenda pour « " + esc(ch.name) + " ».",
      fields: [
        { name: "date", label: "Date", type: "date", value: D.today(), required: true },
        { name: "start", label: "Heure de début", type: "time", value: "18:00", required: true },
        { name: "end", label: "Heure de fin", type: "time", value: "19:00", required: true }
      ],
      onSubmit(v) {
        if (v.end <= v.start) return "L'heure de fin doit être après l'heure de début.";
        const cl = MP.agenda.conflicts(v.date, v.start, v.end);
        const apply = () => { MP.db.events.push({ id: MP.uid(), title: "Réviser : " + ch.name, date: v.date, start: v.start, end: v.end, color: scolor(s), cat: "study", link: { kind: "chapter", s: s.id, c: c.id, ch: ch.id }, description: s.name + " › " + c.name }); MP.save(); MP.modal.closeAll(); MP.toast("Révision ajoutée à l'agenda"); MP.refresh(); };
        if (cl.length) { MP.confirm({ title: "Conflit d'horaire", message: "Chevauche : " + cl.map((x) => x.title).join(", ") + ". Ajouter quand même ?", confirm: "Ajouter quand même" }).then((ok) => { if (ok) apply(); }); return false; }
        apply(); return false;
      } });
  }
  function ask(title, message, fn) { MP.confirm({ title, message, danger: true, confirm: "Supprimer" }).then((ok) => { if (ok) { fn(); MP.save(); MP.toast("Supprimé"); MP.refresh(); } }); }

  /* ---------- Rendu ---------- */
  function segBar(c) {
    if (!c.total) return '<div class="progress"><span style="width:0"></span></div>';
    return '<div class="segbar" role="img" aria-label="' + esc(STATUSES.map((s) => c.by[s] + " " + s.toLowerCase()).join(", ")) + '">' + STATUSES.map((s) => (c.by[s] ? '<span style="width:' + (c.by[s] / c.total) * 100 + "%;background:" + SCOLOR[s] + '" title="' + esc(s + " : " + c.by[s]) + '"></span>' : "")).join("") + "</div>";
  }

  function chapterRow(s, c, ch) {
    return '<div class="chapter-row"><div class="chapter-name"><span class="dot" style="--dot:' + SCOLOR[ch.status] + '"></span><span>' + esc(ch.name) + (ch.notes ? '<small class="muted"> · ' + esc(ch.notes.length > 70 ? ch.notes.slice(0, 70) + "…" : ch.notes) + "</small>" : "") + '</span></div><div class="chapter-ctl"><select class="mini-select" data-change="study-status" data-s="' + s.id + '" data-c="' + c.id + '" data-ch="' + ch.id + '" aria-label="Statut de ' + esc(ch.name) + '">' + STATUSES.map((x) => '<option value="' + x + '"' + (x === ch.status ? " selected" : "") + ">" + x + "</option>").join("") + '</select><button class="secondary mini" data-act="study-studied" data-s="' + s.id + '" data-c="' + c.id + '" data-ch="' + ch.id + '">Étudié</button><button class="icon-btn" data-act="study-plan" data-s="' + s.id + '" data-c="' + c.id + '" data-ch="' + ch.id + '" title="Planifier dans l\'agenda" aria-label="Planifier ' + esc(ch.name) + '">' + MP.icon("calendar", 15) + '</button><button class="icon-btn" data-act="study-edit-ch" data-s="' + s.id + '" data-c="' + c.id + '" data-ch="' + ch.id + '" aria-label="Modifier ' + esc(ch.name) + '">' + MP.icon("edit", 15) + '</button><button class="icon-btn" data-act="study-del-ch" data-s="' + s.id + '" data-c="' + c.id + '" data-ch="' + ch.id + '" aria-label="Supprimer ' + esc(ch.name) + '">' + MP.icon("trash", 15) + "</button></div></div>";
  }

  function subjectCard(s) {
    const cs = counts(chaptersOf(s));
    return '<div class="card subject-card" style="--sc:' + esc(scolor(s)) + '"><div class="card-head"><div><h2><span class="dot" style="--dot:' + esc(scolor(s)) + '"></span>' + esc(s.name) + '</h2>' + (s.description ? '<p class="muted small">' + esc(s.description) + "</p>" : "") + '</div><div class="btn-row"><button class="icon-btn" data-act="study-edit-s" data-s="' + s.id + '" aria-label="Modifier ' + esc(s.name) + '">' + MP.icon("edit", 16) + '</button><button class="icon-btn" data-act="study-del-s" data-s="' + s.id + '" aria-label="Supprimer ' + esc(s.name) + '">' + MP.icon("trash", 16) + "</button></div></div>" +
      '<div class="row"><span class="muted small">' + MP.plural(s.courses.length, "cours", "cours") + " · " + MP.plural(cs.total, "chapitre") + " · " + cs.mastered + ' maîtrisé(s)</span><b>' + cs.pct + " %</b></div>" + segBar(cs) +
      '<div class="stack mt">' + s.courses.map((c) => '<details class="course" open><summary><span class="course-title">' + esc(c.name) + ' <small class="muted">' + c.chapters.length + ' chap.</small></span><span class="btn-row"><button class="icon-btn" data-act="study-edit-c" data-s="' + s.id + '" data-c="' + c.id + '" aria-label="Modifier le cours ' + esc(c.name) + '">' + MP.icon("edit", 15) + '</button><button class="icon-btn" data-act="study-del-c" data-s="' + s.id + '" data-c="' + c.id + '" aria-label="Supprimer le cours ' + esc(c.name) + '">' + MP.icon("trash", 15) + '</button></span></summary><div class="chapters">' + (c.notes ? '<p class="small muted">' + esc(c.notes) + "</p>" : "") + (c.chapters.length ? c.chapters.map((ch) => chapterRow(s, c, ch)).join("") : '<p class="muted small">Aucun chapitre pour l\'instant.</p>') + '<button class="secondary mini mt-s" data-act="study-add-ch" data-s="' + s.id + '" data-c="' + c.id + '">' + MP.icon("plus", 14) + " Chapitre</button></div></details>").join("") + "</div>" +
      '<button class="secondary mt" data-act="study-add-c" data-s="' + s.id + '">' + MP.icon("plus", 16) + " Ajouter un cours</button></div>";
  }

  function render() {
    const st = stats();
    const head = '<div class="card accent"><div class="card-head"><div><h2>Progression générale</h2><p class="muted small">Part des chapitres au statut « Maîtrisé ».</p></div><button class="primary" data-act="study-add-s">' + MP.icon("plus", 16) + " Nouvelle matière</button></div>" +
      (st.total ? '<div class="row"><span class="muted small">' + st.mastered + " chapitre(s) maîtrisé(s) sur " + st.total + '</span><b class="big-pct">' + st.pct + " %</b></div>" + segBar(st) + '<div class="legend">' + STATUSES.map((x) => '<span><i style="background:' + SCOLOR[x] + '"></i>' + x + " · " + st.by[x] + "</span>").join("") + "</div>" : '<p class="muted">Crée une matière, ajoute ses cours puis ses chapitres pour suivre ta progression.</p>') + "</div>";
    const list = MP.db.subjects.length ? '<div class="grid cols2 mt">' + MP.db.subjects.map(subjectCard).join("") + "</div>" : '<div class="empty mt"><b>Aucune matière</b>Commence par créer une matière, puis ajoute ses cours et ses chapitres.</div>';
    const logs = MP.db.studyLog.slice().sort((a, b) => b.at.localeCompare(a.at)).slice(0, 8);
    const recent = logs.length ? '<div class="card mt"><div class="card-head"><h2>Dernières activités d\'étude</h2><button class="secondary mini" data-act="goto" data-page="history">Tout l\'historique</button></div><div class="stack">' + logs.map((l) => '<div class="item row"><div><div class="item-title">' + esc(l.chapterName) + '</div><div class="item-sub">' + esc(l.subjectName) + " › " + esc(l.courseName) + " · " + esc(D.fmt(l.date, { day: "numeric", month: "short" })) + (l.minutes ? " · " + l.minutes + " min" : "") + '</div></div><span class="pill">' + esc(l.from === l.to ? l.to : l.from + " → " + l.to) + "</span></div>").join("") + "</div></div>" : "";
    return head + list + recent;
  }

  /* Session ajoutée depuis l'agenda (créneau d'étude terminé) : journal d'étude sans changer le statut du chapitre. */
  function logSession(sid, cid, chid, minutes, via, date) {
    const s = subj(sid), c = s && course(s, cid), ch = c && chap(c, chid); if (!ch) return false;
    addLog(s, c, ch, { type: "session", from: ch.status, to: ch.status, minutes: minutes && minutes > 0 ? Math.round(minutes) : null, note: "Créneau terminé dans l'agenda", via: via || null, date: date || D.today() });
    MP.save(); return true;
  }
  const byIds = (sid, cid, chid) => { const sb = subj(sid), c = sb && course(sb, cid), ch = c && chap(c, chid); return ch ? { s: sb, c, ch } : null; };
  /* Révision terminée (espacée ou carte) : journal d'étude, et retour au statut « À réviser » si le chapitre n'est plus maîtrisé. */
  function reviewLog(sid, cid, chid, remembered) {
    const o = byIds(sid, cid, chid); if (!o) return false;
    if (remembered) addLog(o.s, o.c, o.ch, { type: "session", from: o.ch.status, to: o.ch.status, minutes: null, note: "Révision espacée : je m'en souviens" });
    else changeStatus(o.s, o.c, o.ch, "À réviser", { note: "Révision espacée : à revoir" });
    if (remembered) { o.ch.reviewDates = (o.ch.reviewDates || []).concat(D.today()); }
    MP.save(); return true;
  }
  MP.study = { stats, STATUSES, SCOLOR, logSession, reviewLog, byIds };
  MP.act("goto", (d) => MP.go(d.page));
  MP.act("study-add-s", () => subjectForm(null));
  MP.act("study-edit-s", (d) => subjectForm(subj(d.s)));
  MP.act("study-del-s", (d) => { const s = subj(d.s); if (s) ask("Supprimer la matière", "Supprimer « " + s.name + " » avec ses cours et ses chapitres ? Les sessions déjà enregistrées restent dans l'historique.", () => { MP.db.subjects = MP.db.subjects.filter((x) => x.id !== s.id); }); });
  MP.act("study-add-c", (d) => courseForm(subj(d.s), null));
  MP.act("study-edit-c", (d) => { const s = subj(d.s); courseForm(s, course(s, d.c)); });
  MP.act("study-del-c", (d) => { const s = subj(d.s), c = course(s, d.c); if (c) ask("Supprimer le cours", "Supprimer « " + c.name + " » et ses chapitres ?", () => { s.courses = s.courses.filter((x) => x.id !== c.id); }); });
  MP.act("study-add-ch", (d) => { const s = subj(d.s); chapterForm(s, course(s, d.c), null); });
  MP.act("study-edit-ch", (d) => { const s = subj(d.s), c = course(s, d.c); chapterForm(s, c, chap(c, d.ch)); });
  MP.act("study-del-ch", (d) => { const s = subj(d.s), c = course(s, d.c), ch = chap(c, d.ch); if (ch) ask("Supprimer le chapitre", "Supprimer « " + ch.name + " » ?", () => { c.chapters = c.chapters.filter((x) => x.id !== ch.id); }); });
  MP.act("study-studied", (d) => { const s = subj(d.s), c = course(s, d.c); studiedForm(s, c, chap(c, d.ch)); });
  MP.act("study-plan", (d) => { const s = subj(d.s), c = course(s, d.c); planForm(s, c, chap(c, d.ch)); });
  MP.actions["study-status"] = (d, el) => { const s = subj(d.s), c = course(s, d.c), ch = chap(c, d.ch); if (ch) { changeStatus(s, c, ch, el.value); MP.toast("Statut mis à jour"); MP.refresh(); } };

  MP.registerPage({ id: "study", order: 4, label: "Études", icon: "book", color: "study", title: "Study Center", subtitle: "Matières, cours et chapitres, avec ta progression.", render });
})();
