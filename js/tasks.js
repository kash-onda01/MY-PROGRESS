/* Task Center : tâches avec priorité, catégorie, échéance, statut, couleur ; planification dans l'Agenda. */
(function () {
  "use strict";
  const MP = window.MP, D = MP.d, esc = MP.esc;
  const STATUSES = ["À faire", "En cours", "Terminée", "Reportée", "Ignorée"];
  const OPEN = ["À faire", "En cours", "Reportée"];
  const PRIOS = ["Urgente", "Haute", "Normale", "Basse"];
  const CATS = ["Personnel", "Études", "Sport", "Finances", "Maison", "Administratif", "Autre"];
  const st = { view: "open", cat: "", q: "" };

  const isOpen = (t) => OPEN.indexOf(t.status) >= 0;
  const byId = (id) => MP.db.tasks.find((t) => t.id === id);
  const prioRank = (t) => Math.max(0, PRIOS.indexOf(t.priority));
  function dueState(t) {
    if (!t.date || !isOpen(t)) return "";
    const today = D.today();
    return t.date < today ? "late" : t.date === today ? "today" : "";
  }
  const categories = () => Array.from(new Set(CATS.concat(MP.db.tasks.map((t) => t.category).filter(Boolean))));

  /* Retire les clôtures d'occurrence « Terminée / Ignorée » d'une tâche rouverte (les reports sont conservés). */
  function clearClosedOcc(id) {
    Object.keys(MP.db.occ).forEach((k) => {
      const r = MP.db.occ[k];
      if (r.type === "task" && r.id === id && (r.status === "Terminée" || r.status === "Ignorée")) delete MP.db.occ[k];
    });
  }

  function setStatus(t, status) {
    const was = t.status;
    if (status === was) return;
    t.status = status;
    if (status === "Terminée" || status === "Ignorée") t.closedAt = new Date().toISOString();
    else { delete t.closedAt; if (was === "Terminée" || was === "Ignorée") clearClosedOcc(t.id); }
    MP.save(); MP.refresh();
  }

  function form(t) {
    const edit = !!t;
    MP.form({ title: edit ? "Modifier la tâche" : "Nouvelle tâche", submit: edit ? "Enregistrer" : "Ajouter la tâche",
      fields: [
        { name: "title", label: "Titre", type: "text", value: edit ? t.title : "", required: true, maxlength: 120 },
        { name: "description", label: "Description", type: "textarea", value: edit ? t.description || "" : "" },
        { name: "priority", label: "Priorité", type: "select", options: PRIOS, value: edit ? t.priority : "Normale" },
        { name: "category", label: "Catégorie", type: "text", list: categories(), value: edit ? t.category || "" : "", placeholder: "Ex. Études", maxlength: 40 },
        { name: "date", label: "Date limite (facultative)", type: "date", value: edit ? t.date || "" : "" },
        { name: "color", label: "Couleur", type: "color", value: edit ? t.color || MP.color("tasks") : MP.color("tasks") },
        { name: "status", label: "Statut", type: "select", options: STATUSES, value: edit ? t.status : "À faire", visibleIf: () => edit }
      ],
      onSubmit(v) {
        if (edit) {
          const was = t.status;
          Object.assign(t, { title: v.title, description: v.description, priority: v.priority, category: v.category, date: v.date || "", color: v.color });
          if (v.status && v.status !== was) {
            t.status = v.status;
            if (v.status === "Terminée" || v.status === "Ignorée") t.closedAt = new Date().toISOString();
            else { delete t.closedAt; if (was === "Terminée" || was === "Ignorée") clearClosedOcc(t.id); }
          }
        } else {
          MP.db.tasks.push({ id: MP.uid(), title: v.title, description: v.description, priority: v.priority, category: v.category, date: v.date || "", color: v.color, status: "À faire", schedule: null, postponements: [], createdAt: new Date().toISOString() });
        }
        MP.save(); MP.toast(edit ? "Tâche modifiée" : "Tâche ajoutée"); MP.refresh();
      } });
  }

  function scheduleForm(t) {
    const cur = t.schedule || {};
    MP.form({ title: "Planifier « " + t.title + " »", submit: "Planifier dans l'agenda",
      intro: "La tâche apparaîtra dans l'Agenda à la date et à l'heure choisies.",
      fields: [
        { name: "date", label: "Date", type: "date", value: cur.date || t.date || D.today(), required: true },
        { name: "start", label: "Heure de début", type: "time", value: cur.start || "09:00", required: true },
        { name: "end", label: "Heure de fin", type: "time", value: cur.end || "10:00", required: true }
      ],
      extra: t.schedule ? [{ label: "Retirer du planning", cls: "danger", onClick(_v, rec) { t.schedule = null; MP.save(); MP.modal.close(rec); MP.toast("Retirée de l'agenda"); MP.refresh(); } }] : [],
      onSubmit(v) {
        if (v.end <= v.start) return "L'heure de fin doit être après l'heure de début.";
        const c = MP.agenda.conflicts(v.date, v.start, v.end, MP.agenda.keyOf("task", t.id, v.date));
        const apply = () => {
          t.schedule = { date: v.date, start: v.start, end: v.end };
          if (!isOpen(t)) { t.status = "À faire"; delete t.closedAt; clearClosedOcc(t.id); }
          MP.save(); MP.modal.closeAll(); MP.toast("Planifiée le " + D.fmt(v.date)); MP.refresh();
        };
        if (c.length) { MP.confirm({ title: "Conflit d'horaire", message: "Chevauche : " + c.map((x) => x.title).join(", ") + ". Planifier quand même ?", confirm: "Planifier quand même" }).then((ok) => { if (ok) apply(); }); return false; }
        apply(); return false;
      } });
  }

  function postponeForm(t) {
    const base = t.date && t.date >= D.today() ? t.date : D.today();
    MP.form({ title: "Reporter « " + t.title + " »", submit: "Reporter",
      fields: [{ name: "date", label: "Nouvelle date limite", type: "date", value: D.add(base, 1), required: true }],
      onSubmit(v) {
        const from = t.date || (t.schedule && t.schedule.date) || D.today();
        t.postponements = (t.postponements || []).concat([{ from, to: v.date, at: new Date().toISOString() }]);
        t.date = v.date;
        if (t.schedule) t.schedule.date = v.date;
        t.status = "Reportée"; delete t.closedAt;
        MP.save(); MP.toast("Reportée au " + D.fmt(v.date)); MP.refresh();
      } });
  }

  function remove(t) {
    MP.confirm({ title: "Supprimer la tâche", message: "Supprimer « " + t.title + " » ?" + (t.status === "Terminée" ? " Elle disparaîtra aussi de l'historique." : ""), danger: true, confirm: "Supprimer" }).then((ok) => {
      if (!ok) return;
      MP.db.tasks = MP.db.tasks.filter((x) => x.id !== t.id);
      MP.save(); MP.toast("Tâche supprimée"); MP.refresh();
    });
  }

  function row(t) {
    const open = isOpen(t), ds = dueState(t);
    const sched = t.schedule ? '<span class="pill page">' + MP.icon("calendar", 12) + " " + esc(D.short(t.schedule.date)) + " " + esc(t.schedule.start) + "</span>" : "";
    const due = t.date ? '<span class="pill ' + (ds === "late" ? "late" : ds === "today" ? "warn" : "") + '">' + MP.icon("flag", 12) + " " + esc(ds === "late" ? "En retard · " : "") + esc(D.fmt(t.date, { day: "numeric", month: "short" })) + "</span>" : "";
    const done = t.status === "Terminée";
    return '<div class="item task-row ' + (open ? "" : "is-closed") + '" style="--oc:' + esc(t.color || MP.color("tasks")) + '"><div class="row"><button type="button" class="check ' + (done ? "on" : "") + '" data-act="task-toggle" data-id="' + t.id + '" aria-label="' + (done ? "Rouvrir" : "Terminer") + " " + esc(t.title) + '">' + (done ? MP.icon("check", 16) : "") + '</button><div class="task-main"><div class="item-title ' + (open ? "" : "struck") + '">' + esc(t.title) + "</div>" + (t.description ? '<div class="item-sub">' + esc(t.description) + "</div>" : "") + '<div class="wrap mt-s"><span class="pill prio-' + esc(t.priority) + '">' + esc(t.priority) + "</span>" + (t.category ? '<span class="pill">' + esc(t.category) + "</span>" : "") + due + sched + (t.status !== "À faire" ? '<span class="status st-' + esc(t.status) + '">' + esc(t.status) + "</span>" : "") + (t.postponements && t.postponements.length ? '<span class="pill">' + MP.plural(t.postponements.length, "report") + "</span>" : "") + '</div></div><div class="btn-row task-actions">' +
      (open ? '<button class="icon-btn" data-act="task-progress" data-id="' + t.id + '" title="' + (t.status === "En cours" ? "Remettre à faire" : "Marquer en cours") + '" aria-label="Basculer en cours">' + MP.icon("play", 16) + '</button><button class="icon-btn" data-act="task-schedule" data-id="' + t.id + '" title="Planifier dans l\'agenda" aria-label="Planifier">' + MP.icon("calendar", 16) + '</button><button class="icon-btn" data-act="task-postpone" data-id="' + t.id + '" title="Reporter" aria-label="Reporter">' + MP.icon("arrow", 16) + '</button><button class="icon-btn" data-act="task-ignore" data-id="' + t.id + '" title="Ignorer" aria-label="Ignorer">' + MP.icon("x", 16) + "</button>" : "") +
      '<button class="icon-btn" data-act="task-edit" data-id="' + t.id + '" title="Modifier" aria-label="Modifier">' + MP.icon("edit", 16) + '</button><button class="icon-btn" data-act="task-del" data-id="' + t.id + '" title="Supprimer" aria-label="Supprimer">' + MP.icon("trash", 16) + "</button></div></div></div>";
  }

  function render() {
    const all = MP.db.tasks;
    const counts = { open: all.filter(isOpen).length, Terminée: all.filter((t) => t.status === "Terminée").length, Ignorée: all.filter((t) => t.status === "Ignorée").length, all: all.length };
    let list = all.filter((t) => st.view === "open" ? isOpen(t) : st.view === "all" ? true : t.status === st.view);
    if (st.cat) list = list.filter((t) => t.category === st.cat);
    if (st.q) { const q = st.q.toLowerCase(); list = list.filter((t) => (t.title + " " + (t.description || "")).toLowerCase().indexOf(q) >= 0); }
    list.sort((a, b) => (isOpen(a) ? 0 : 1) - (isOpen(b) ? 0 : 1) || prioRank(a) - prioRank(b) || (a.date || "9999").localeCompare(b.date || "9999") || String(a.createdAt).localeCompare(String(b.createdAt)));
    const cats = Array.from(new Set(all.map((t) => t.category).filter(Boolean)));
    const tabs = [["open", "À traiter"], ["Terminée", "Terminées"], ["Ignorée", "Ignorées"], ["all", "Toutes"]];
    return '<div class="card"><div class="row wrap"><div class="tabs" role="tablist">' + tabs.map((t) => '<button class="tab ' + (st.view === t[0] ? "active" : "") + '" role="tab" data-act="task-view" data-view="' + t[0] + '">' + t[1] + " <small>" + counts[t[0]] + "</small></button>").join("") + '</div><button class="primary" data-act="task-add">' + MP.icon("plus", 16) + " Nouvelle tâche</button></div>" +
      '<div class="row wrap mt-s"><input class="search" type="search" placeholder="Rechercher une tâche" value="' + esc(st.q) + '" data-input="task-search" aria-label="Rechercher une tâche">' + (cats.length ? '<div class="chips"><button class="chip ' + (st.cat ? "" : "active") + '" data-act="task-cat" data-cat="">Toutes catégories</button>' + cats.map((c) => '<button class="chip ' + (st.cat === c ? "active" : "") + '" data-act="task-cat" data-cat="' + esc(c) + '">' + esc(c) + "</button>").join("") + "</div>" : "") + "</div></div>" +
      '<div class="mt stack">' + (list.length ? list.map(row).join("") : '<div class="empty"><b>' + (all.length ? "Aucune tâche dans cette vue" : "Aucune tâche pour l'instant") + "</b>" + (all.length ? "Change de filtre ou ajoute une tâche." : "Ajoute une tâche, donne-lui une priorité et planifie-la dans l'Agenda.") + "</div>") + "</div>";
  }

  MP.tasks = { isOpen, dueState, edit: (id) => { const t = byId(id); if (t) form(t); }, add: () => form(null), STATUSES, PRIOS, OPEN };

  MP.act("task-add", () => form(null));
  MP.act("task-edit", (d) => { const t = byId(d.id); if (t) form(t); });
  MP.act("task-del", (d) => { const t = byId(d.id); if (t) remove(t); });
  MP.act("task-toggle", (d) => { const t = byId(d.id); if (t) setStatus(t, t.status === "Terminée" ? "À faire" : "Terminée"); });
  MP.act("task-progress", (d) => { const t = byId(d.id); if (t) setStatus(t, t.status === "En cours" ? "À faire" : "En cours"); });
  MP.act("task-ignore", (d) => { const t = byId(d.id); if (t) setStatus(t, "Ignorée"); });
  MP.act("task-schedule", (d) => { const t = byId(d.id); if (t) scheduleForm(t); });
  MP.act("task-postpone", (d) => { const t = byId(d.id); if (t) postponeForm(t); });
  MP.act("task-view", (d) => { st.view = d.view; MP.refresh(); });
  MP.act("task-cat", (d) => { st.cat = d.cat; MP.refresh(); });
  MP.act("task-search", (_d, el) => { st.q = el.value; const pos = el.selectionStart; MP.refresh(); const n = MP.$(".search"); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) { /* ignoré */ } } });

  MP.registerPage({ id: "tasks", order: 7, label: "Tâches", icon: "check", color: "tasks", title: "Task Center", subtitle: "Tes tâches, priorités et échéances.", render });
})();
