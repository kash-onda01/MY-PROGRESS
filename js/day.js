/* Journée : humeur en un clic, bilan du soir, gratitude, ajout rapide en langage naturel, recherche globale, modèles de journée,
   mode « journée chargée », thèmes de saison et carte « Humeur » des statistiques.
   Tout est stocké dans db.journal[date] = { mood 1-5, energy 1-5, sleep (h), win, gratitude, note, at } et db.templates. */
(function () {
  "use strict";
  const MP = window.MP, D = MP.d, esc = MP.esc;
  const Day = (MP.day = {});
  const MOODS = ["😞", "🙁", "😐", "🙂", "😄"], MOOD_TXT = ["Très bas", "Bas", "Moyen", "Bien", "Super"];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* ===================== Journal ===================== */
  const getJ = (date) => MP.db.journal[date || D.today()] || {};
  function setJ(date, patch) {
    const j = Object.assign({}, getJ(date), patch);
    if (j.mood != null) j.mood = clamp(Math.round(MP.num(j.mood)), 1, 5);
    if (j.energy != null) j.energy = clamp(Math.round(MP.num(j.energy)), 1, 5);
    if (j.sleep != null && j.sleep !== "") j.sleep = clamp(Math.round(MP.num(j.sleep) * 2) / 2, 0, 16); else delete j.sleep;
    ["win", "gratitude"].forEach((k) => { j[k] = String(j[k] || "").slice(0, 160).trim(); if (!j[k]) delete j[k]; });
    j.note = String(j.note || "").slice(0, 600).trim(); if (!j.note) delete j.note;
    j.at = new Date().toISOString();
    MP.db.journal[date || D.today()] = j; MP.save(); return j;
  }
  Day.getJ = getJ; Day.setJ = setJ;

  MP.act("mood-set", (d) => { setJ(D.today(), { mood: Number(d.v) }); MP.refresh(); });
  MP.act("journal-open", (d) => journalModal(d && d.date ? d.date : D.today()));
  function chips(name, n, val, labels) { return '<div class="chips mood-chips" data-chips="' + name + '" role="group">' + Array.from({ length: n }, (_, i) => '<button type="button" class="chip ' + (val === i + 1 ? "active" : "") + '" data-v="' + (i + 1) + '" aria-pressed="' + (val === i + 1) + '" title="' + esc(labels ? labels[i] : String(i + 1)) + '">' + (labels === MOODS ? MOODS[i] : i + 1) + "</button>").join("") + "</div>"; }
  function journalModal(date) {
    const j = getJ(date), val = { mood: j.mood || 0, energy: j.energy || 0 };
    MP.modal.open({ title: "Bilan du soir · " + D.fmt(date, { weekday: "long", day: "numeric", month: "long" }), html:
      '<form id="jForm" novalidate><div class="field"><label>Comment as-tu vécu cette journée ?</label>' + chips("mood", 5, val.mood, MOODS) + '</div>' +
      '<div class="field"><label>Ton niveau d\'énergie</label>' + chips("energy", 5, val.energy) + '</div>' +
      '<div class="form-grid"><div class="field"><label for="jSleep">Heures de sommeil (nuit dernière)</label><input id="jSleep" type="number" min="0" max="16" step="0.5" value="' + esc(j.sleep != null ? j.sleep : "") + '" placeholder="Facultatif"></div></div>' +
      '<div class="field"><label for="jWin">Ma victoire du jour</label><input id="jWin" type="text" maxlength="160" value="' + esc(j.win || "") + '" placeholder="Ce dont je suis fier aujourd\'hui"></div>' +
      '<div class="field"><label for="jGrat">Une chose pour laquelle je suis reconnaissant</label><input id="jGrat" type="text" maxlength="160" value="' + esc(j.gratitude || "") + '" placeholder="Une ligne suffit"></div>' +
      '<div class="field"><label for="jNote">Note libre</label><textarea id="jNote" rows="3" maxlength="600">' + esc(j.note || "") + '</textarea></div>' +
      '<div class="modal-actions"><button type="button" class="ghost" data-modal-close>Annuler</button><button type="submit" class="primary">Enregistrer</button></div></form>',
      onOpen(ov) {
        ov.querySelectorAll(".mood-chips").forEach((g) => g.addEventListener("click", (e) => { const b = e.target.closest("button[data-v]"); if (!b) return; val[g.dataset.chips] = Number(b.dataset.v); g.querySelectorAll("button").forEach((x) => { const on = x === b; x.classList.toggle("active", on); x.setAttribute("aria-pressed", on); }); }));
        ov.querySelector("#jForm").addEventListener("submit", (e) => {
          e.preventDefault(); const q = (s) => ov.querySelector(s).value;
          const patch = { win: q("#jWin"), gratitude: q("#jGrat"), note: q("#jNote"), sleep: q("#jSleep") };
          if (val.mood) patch.mood = val.mood; if (val.energy) patch.energy = val.energy;
          if (!(patch.mood || patch.energy || patch.win.trim() || patch.gratitude.trim() || patch.note.trim() || patch.sleep !== "")) { MP.toast("Remplis au moins un champ.", "error"); return; }
          setJ(date, patch); MP.modal.closeAll(); MP.toast("Bilan enregistré"); MP.refresh();
        });
      } });
  }

  /* ===================== Ajout rapide (langage naturel) ===================== */
  const strip = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const WD = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"];
  const CATGUESS = [["study", /revis|etud|cours|exam|devoir|maths|math|chapitre|lecture|apprendre|exercice|physique|chimie|francais|anglais/], ["sport", /sport|muscu|pompes|traction|seance|footing|course a pied|gym|entrain|etirement/], ["hygiene", /douche|dents|hygiene|rasage|coupe de cheveux|lessive|menage/], ["finance", /payer|paiement|budget|facture|argent|loyer|depense|epargne|retrait/]];
  const TASKCAT = { study: "Études", sport: "Sport", finance: "Finances", hygiene: "Personnel", other: "Personnel" };
  const hm = (h, m) => String(h).padStart(2, "0") + ":" + String(m || 0).padStart(2, "0");
  function parseQuick(text, today) {
    today = today || D.today();
    const orig = String(text || "").trim(), low = strip(orig); if (!orig) return null;
    const cut = []; let date = null, start = "", end = "", dur = 0, m;
    const take = (re, fn) => { const mm = re.exec(low); if (!mm) return false; if (fn(mm) === false) return false; cut.push([mm.index, mm.index + mm[0].length]); return true; };
    const ok = (h, mi) => h >= 0 && h <= 23 && (mi == null || mi <= 59);
    /* plage « de 18h à 19h30 » */
    take(/\bde\s+(\d{1,2})\s?(?:h|:)\s?(\d{2})?\s*a\s+(\d{1,2})\s?(?:h|:)\s?(\d{2})?/, (x) => { const h1 = +x[1], m1 = +(x[2] || 0), h2 = +x[3], m2 = +(x[4] || 0); if (!ok(h1, m1) || !ok(h2, m2)) return false; start = hm(h1, m1); end = hm(h2, m2); });
    /* durée « pendant 1h30 », « 45 min » */
    if (!start) {
      take(/\bpendant\s+(\d{1,2})\s?(?:h|heures?)\s?(\d{2})?/, (x) => { dur = +x[1] * 60 + +(x[2] || 0); });
      if (!dur) take(/\b(?:pendant\s+)?(\d{1,3})\s?(?:min|minutes?)\b/, (x) => { dur = +x[1]; });
      take(/(?:\b(?:a|vers)\s+)?\b(\d{1,2})\s?(?:h|:)\s?(\d{2})?(?!\d)/, (x) => { if (!ok(+x[1], x[2] == null ? 0 : +x[2])) return false; start = hm(+x[1], +(x[2] || 0)); });
    }
    /* date */
    if (take(/\bapres[- ]?demain\b/, () => { date = D.add(today, 2); }));
    else if (take(/\bdemain\b/, () => { date = D.add(today, 1); }));
    else if (take(/\b(?:aujourd'?hui|ce soir|ce matin|cet apres[- ]?midi)\b/, () => { date = today; }));
    else if (take(/\bdans\s+(\d{1,3})\s+jours?\b/, (x) => { date = D.add(today, +x[1]); }));
    else if (take(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/, (x) => { const dd = +x[1], mo = +x[2]; if (dd < 1 || dd > 31 || mo < 1 || mo > 12) return false; let y = x[3] ? (+x[3] < 100 ? 2000 + +x[3] : +x[3]) : +today.slice(0, 4); let c = y + "-" + String(mo).padStart(2, "0") + "-" + String(dd).padStart(2, "0"); if (!x[3] && c < today) c = (y + 1) + c.slice(4); if (D.iso(D.parse(c)) !== c) return false; date = c; }));
    else if (take(new RegExp("\\b(?:(?:ce|le)\\s+)?(" + WD.join("|") + ")(?:\\s+prochain)?\\b"), (x) => { const diff = (WD.indexOf(x[1]) - D.weekday(today) + 7) % 7; date = D.add(today, diff === 0 ? 7 : diff); }));
    else if (take(/\ble\s+(\d{1,2})\b/, (x) => { const dd = +x[1]; if (dd < 1 || dd > 31) return false; let y = +today.slice(0, 4), mo = +today.slice(5, 7); if (dd < +today.slice(8)) { mo++; if (mo > 12) { mo = 1; y++; } } const c = y + "-" + String(mo).padStart(2, "0") + "-" + String(dd).padStart(2, "0"); if (D.iso(D.parse(c)) !== c) return false; date = c; }));
    /* titre : ce qui reste */
    cut.sort((a, b) => b[0] - a[0]); let t = orig; cut.forEach((c) => { t = t.slice(0, c[0]) + " " + t.slice(c[1]); });
    t = t.replace(/\b(?:à|a|le|pour|de|du|pendant|ce|vers)\s*$/i, "").replace(/^\s*(?:à|a|le|pour|de|du|pendant|ce)\s+(?=\S)/i, "").replace(/[,;]+/g, " ").replace(/\s+/g, " ").trim();
    t = t.replace(/\b(?:à|a|le|pour|de|du|pendant|ce|vers)\s*$/i, "").trim();
    if (!t) return null; t = t.charAt(0).toUpperCase() + t.slice(1);
    let cat = "other"; const ls = strip(t); for (const g of CATGUESS) if (g[1].test(ls)) { cat = g[0]; break; }
    if (start && !end) { const e = Math.min(1439, D.toMin(start) + (dur || 60)); end = D.fromMin(e); if (end <= start) end = ""; }
    return { title: t, date: date || (start ? today : ""), start, end, cat, kind: start ? "event" : "task" };
  }
  Day.parseQuick = parseQuick;
  function describeQuick(q) {
    if (!q) return "";
    return (q.kind === "event" ? "📅 Agenda" : "✅ Tâche") + " · " + (q.date ? D.fmt(q.date, { weekday: "short", day: "numeric", month: "short" }) : "sans date") + (q.start ? " · " + q.start + (q.end ? "–" + q.end : "") : "") + " · « " + q.title + " »";
  }
  function createQuick(q) {
    const db = MP.db, cats = MP.agenda.CATS;
    if (q.kind === "event") {
      const col = q.cat === "other" ? MP.color("agenda") : MP.color(cats[q.cat].module);
      const clash = MP.agenda.conflicts(q.date, q.start, q.end, null).map((o) => o.title);
      db.events.push({ id: MP.uid(), title: q.title, date: q.date, start: q.start, end: q.end, color: col, cat: q.cat, description: "", link: null });
      MP.save(); return clash;
    }
    db.tasks.push({ id: MP.uid(), title: q.title, description: "", priority: "Normale", category: TASKCAT[q.cat], date: q.date || "", color: MP.color("tasks"), status: "À faire", schedule: null, postponements: [], createdAt: new Date().toISOString() });
    MP.save(); return [];
  }
  document.addEventListener("input", (e) => { if (e.target && e.target.id === "qaInput") { const p = document.getElementById("qaPrev"); if (p) { const q = parseQuick(e.target.value); p.textContent = e.target.value.trim() ? (q ? "Compris : " + describeQuick(q) : "Ajoute un titre à ton idée.") : ""; } } });
  document.addEventListener("submit", (e) => {
    const f = e.target;
    if (f && f.id === "qaForm") {
      e.preventDefault(); const inp = f.querySelector("#qaInput"), q = parseQuick(inp.value);
      if (!q) { MP.toast("Écris par exemple : Réviser maths demain 18h", "error"); return; }
      const clash = createQuick(q); MP.toast("Ajouté : " + describeQuick(q) + (clash.length ? " (chevauche : " + clash.slice(0, 2).join(", ") + ")" : "")); MP.refresh();
    } else if (f && f.id === "grForm") {
      e.preventDefault(); const v = f.querySelector("input").value.trim(); if (!v) return; setJ(D.today(), { gratitude: v }); MP.toast("Gratitude notée 🙏"); MP.refresh();
    }
  });

  /* ===================== Modèles de journée ===================== */
  const BUILTIN = [
    { id: "b1", name: "Journée sérieuse", builtin: true, items: [{ title: "Révisions", start: "08:00", end: "10:00", cat: "study" }, { title: "Pause active", start: "10:00", end: "10:20", cat: "other" }, { title: "Révisions", start: "10:20", end: "12:00", cat: "study" }, { title: "Séance de sport", start: "17:00", end: "18:00", cat: "sport" }, { title: "Révisions du soir", start: "19:30", end: "21:00", cat: "study" }, { title: "Préparer demain", start: "21:00", end: "21:15", cat: "other" }] },
    { id: "b2", name: "Journée repos", builtin: true, items: [{ title: "Grasse matinée et petit-déjeuner", start: "08:30", end: "09:30", cat: "other" }, { title: "Marche ou étirements", start: "11:00", end: "11:45", cat: "sport" }, { title: "Temps libre / loisirs", start: "15:00", end: "17:00", cat: "other" }, { title: "Appeler la famille ou les amis", start: "18:00", end: "18:30", cat: "other" }] }
  ];
  const allTemplates = () => BUILTIN.concat(MP.db.templates.filter((t) => t && Array.isArray(t.items)));
  function applyTemplate(tpl, date) {
    const cats = MP.agenda.CATS; let clashes = 0;
    const items = tpl.items.filter((i) => i && i.title && /^\d{2}:\d{2}$/.test(i.start || ""));
    items.forEach((i) => { if (MP.agenda.conflicts(date, i.start, i.end || "", null).length) clashes++; });
    const go = () => {
      items.forEach((i) => { const cat = cats[i.cat] ? i.cat : "other"; MP.db.events.push({ id: MP.uid(), title: i.title, date, start: i.start, end: i.end || "", color: cat === "other" ? MP.color("agenda") : MP.color(cats[cat].module), cat, description: "", link: null }); });
      MP.save(); MP.modal.closeAll(); MP.toast(items.length + " créneaux ajoutés à l'agenda (" + tpl.name + ")"); MP.refresh();
    };
    if (clashes) MP.confirm({ title: "Créneaux déjà occupés", message: clashes + " créneau(x) du modèle chevauche(nt) ce que tu as déjà prévu ce jour-là. Les ajouter quand même ?", confirm: "Ajouter quand même" }).then((y) => { if (y) go(); }); else go();
  }
  function templatesModal() {
    const list = allTemplates();
    MP.modal.open({ title: "Modèles de journée", html:
      '<p class="muted small">Un modèle ajoute plusieurs créneaux d\'un coup à l\'agenda, pour le jour choisi.</p><div class="field"><label for="tplDate">Jour</label><input id="tplDate" type="date" value="' + D.today() + '"></div><div class="stack">' +
      list.map((t) => '<div class="item"><div class="row"><div><div class="item-title">' + esc(t.name) + '</div><div class="item-sub">' + t.items.map((i) => esc(i.start + " " + i.title)).join(" · ") + '</div></div></div><div class="btn-row mt-s"><button class="primary mini" data-tpl-use="' + t.id + '">Appliquer</button>' + (t.builtin ? "" : '<button class="ghost mini" data-tpl-del="' + t.id + '">Supprimer</button>') + "</div></div>").join("") +
      '</div><hr class="sep"><div class="btn-row"><button class="secondary" data-tpl-save>Enregistrer la journée d\'aujourd\'hui comme modèle</button></div>', onOpen(ov) {
        ov.addEventListener("click", (e) => {
          const u = e.target.closest("[data-tpl-use]"), x = e.target.closest("[data-tpl-del]"), s = e.target.closest("[data-tpl-save]");
          if (u) { const t = allTemplates().find((z) => z.id === u.dataset.tplUse), dt = ov.querySelector("#tplDate").value || D.today(); if (t) applyTemplate(t, dt); }
          if (x) { MP.db.templates = MP.db.templates.filter((z) => z.id !== x.dataset.tplDel); MP.save(); MP.modal.closeAll(); templatesModal(); }
          if (s) saveTemplateForm();
        });
      } });
  }
  function saveTemplateForm() {
    const occ = MP.agenda.occurrencesOn(D.today()).filter((o) => o.start && !o.closed && o.type !== "task");
    if (!occ.length) { MP.toast("Aucun créneau horaire prévu aujourd'hui : ajoute-en d'abord à l'agenda.", "error"); return; }
    MP.form({ title: "Enregistrer comme modèle", intro: occ.length + " créneau(x) d'aujourd'hui seront copiés (titre, horaires, catégorie).", fields: [{ name: "name", label: "Nom du modèle", type: "text", required: true, maxlength: 40 }], onSubmit: (v) => {
      MP.db.templates.push({ id: MP.uid(), name: v.name, items: occ.map((o) => ({ title: o.title, start: o.start, end: o.end || "", cat: o.cat && MP.agenda.CATS[o.cat] ? o.cat : "other" })) }); MP.save(); MP.toast("Modèle enregistré"); setTimeout(templatesModal, 50);
    } });
  }
  MP.act("tpl-open", () => templatesModal());

  /* ===================== Journée chargée ===================== */
  const busyOn = () => MP.db.settings.busyDay === D.today();
  MP.act("busy-toggle", () => { MP.db.settings.busyDay = busyOn() ? "" : D.today(); MP.save(); MP.refresh(); });
  function essentials() {
    const today = D.today(), rank = (t) => MP.tasks.PRIOS.indexOf(t.priority);
    const tasks = MP.db.tasks.filter((t) => MP.tasks.isOpen(t) && t.date && t.date <= today).sort((a, b) => rank(a) - rank(b) || a.date.localeCompare(b.date)).map((t) => ({ kind: "task", id: t.id, title: t.title, sub: t.priority + (t.date < today ? " · en retard" : "") }));
    const occ = MP.agenda.occurrencesOn(today).filter((o) => !o.closed && o.type !== "task" && o.start).map((o) => ({ kind: "occ", title: o.title, sub: o.start + (o.end ? "–" + o.end : "") }));
    const urgent = tasks.filter((t) => /Urgente|Haute/.test(t.sub));
    const pick = urgent.concat(occ).concat(tasks.filter((t) => urgent.indexOf(t) < 0));
    return pick.slice(0, 3);
  }
  function busyHTML() {
    const e = essentials();
    return '<div class="busy"><b>Journée chargée : 3 essentiels seulement</b>' + (e.length ? '<div class="stack mt-s">' + e.map((x) => '<div class="item row"><div class="row-left">' + (x.kind === "task" ? '<button type="button" class="check" data-act="task-toggle" data-id="' + x.id + '" aria-label="Terminer : ' + esc(x.title) + '"></button>' : "<span>📅</span>") + '<div><div class="item-title">' + esc(x.title) + '</div><div class="item-sub">' + esc(x.sub) + "</div></div></div></div>").join("") + "</div>" : '<p class="muted small mt-s">Rien d\'urgent aujourd\'hui. Respire.</p>') + '<p class="muted small mt-s">Le reste n\'est pas supprimé : il t\'attend dans l\'agenda et les tâches. Ton niveau et tes séries ne sont pas pénalisés.</p></div>';
  }

  /* ===================== Carte d'accueil « Ma journée » ===================== */
  function dayCard() {
    const j = getJ(), bz = busyOn();
    return '<div class="card day-card mb"><div class="card-head"><div><h2>Ma journée</h2><p class="muted small">Ajoute vite, note ton humeur, garde le cap.</p></div></div>' +
      '<form id="qaForm" class="qa" autocomplete="off"><input id="qaInput" type="text" maxlength="140" placeholder="Ex : Réviser maths demain 18h" aria-label="Ajout rapide"><button class="primary" type="submit">Ajouter</button></form><div id="qaPrev" class="qa-prev small muted" aria-live="polite"></div>' +
      '<div class="day-mood"><span class="small muted">Humeur du jour</span><div class="mood-row" role="group" aria-label="Humeur">' + MOODS.map((m, i) => '<button type="button" class="mood-btn ' + (j.mood === i + 1 ? "on" : "") + '" data-act="mood-set" data-v="' + (i + 1) + '" aria-pressed="' + (j.mood === i + 1) + '" title="' + MOOD_TXT[i] + '">' + m + "</button>").join("") + "</div></div>" +
      '<form id="grForm" class="qa"><input type="text" maxlength="160" value="' + esc(j.gratitude || "") + '" placeholder="Un point positif du jour…" aria-label="Gratitude du jour"><button class="secondary" type="submit">Noter</button></form>' +
      '<div class="btn-row mt-s"><button class="secondary mini" data-act="journal-open">🌙 Bilan du soir' + (MP.db.journal[D.today()] ? " ✓" : "") + '</button><button class="secondary mini" data-act="tpl-open">🗓️ Modèles de journée</button><button class="secondary mini" data-act="search-open">🔎 Rechercher</button><button class="' + (bz ? "primary" : "secondary") + ' mini" data-act="busy-toggle" aria-pressed="' + bz + '">' + (bz ? "Quitter la journée chargée" : "⚡ Journée chargée") + "</button></div>" + (bz ? busyHTML() : "") + "</div>";
  }
  const home = MP.pages.home, homeRender = home.render;
  home.render = function () { const out = homeRender(), mark = '<div class="grid cols-main">', i = out.indexOf(mark); return i < 0 ? out + dayCard() : out.slice(0, i) + dayCard() + out.slice(i); };

  /* ===================== Recherche globale ===================== */
  function searchAll(q) {
    const s = strip(q.trim()); if (s.length < 2) return [];
    const db = MP.db, out = [], has = (...v) => v.some((x) => x && strip(String(x)).indexOf(s) >= 0), add = (g, page, title, sub) => out.push({ g, page, title, sub: sub || "" });
    db.tasks.forEach((t) => { if (has(t.title, t.description, t.category)) add("Tâches", "tasks", t.title, t.status + (t.date ? " · " + D.short(t.date) : "")); });
    db.events.forEach((e) => { if (has(e.title, e.description)) add("Agenda", "agenda", e.title, D.short(e.date) + (e.start ? " · " + e.start : "")); });
    db.blocks.forEach((b) => { if (has(b.title)) add("Agenda", "agenda", b.title, "Bloc habituel · " + D.DAYS[b.day]); });
    db.transactions.forEach((t) => { if (has(t.description, t.category)) add("Finance", "finance", (t.description || t.category) + " · " + MP.money(t.amount), D.short(t.date)); });
    db.goals.forEach((g) => { if (has(g.name)) add("Finance", "finance", g.name, "Objectif"); });
    db.subjects.forEach((su) => { if (has(su.name)) add("Études", "study", su.name, "Matière"); (su.courses || []).forEach((c) => { if (has(c.name)) add("Études", "study", c.name, su.name); (c.chapters || []).forEach((ch) => { if (has(ch.name, ch.notes)) add("Études", "study", ch.name, su.name + " › " + c.name); }); }); });
    db.cards.forEach((c) => { if (has(c.q, c.a, c.front, c.back)) add("Cartes", "study", c.q || c.front || "Carte", c.a || c.back || ""); });
    db.habits.forEach((h) => { if (has(h.name)) add("Hygiène", "hygiene", h.name, "Habitude"); });
    Object.keys(db.journal).forEach((d) => { const j = db.journal[d]; if (has(j.win, j.gratitude, j.note)) add("Journal", "stats", j.win || j.gratitude || j.note, D.short(d)); });
    db.workouts.forEach((w) => { if (has(w.title)) add("Sport", "sport", w.title, "Séance du " + D.short(w.date)); });
    return out.slice(0, 40);
  }
  Day.searchAll = searchAll;
  function searchModal() {
    MP.modal.open({ title: "Recherche", cls: "search-modal", html: '<input id="gsInput" class="search" type="search" placeholder="Tâche, cours, dépense, note…" autocomplete="off" aria-label="Rechercher partout"><div id="gsOut" class="stack mt-s" aria-live="polite"><p class="muted small">Tape au moins 2 lettres. Raccourci : Ctrl + K.</p></div>', onOpen(ov) {
      const inp = ov.querySelector("#gsInput"), outEl = ov.querySelector("#gsOut");
      inp.addEventListener("input", () => {
        const r = searchAll(inp.value); if (inp.value.trim().length < 2) { outEl.innerHTML = '<p class="muted small">Tape au moins 2 lettres.</p>'; return; }
        outEl.innerHTML = r.length ? r.map((x) => '<button type="button" class="item gs-item" data-go="' + x.page + '"><span class="chip">' + esc(x.g) + '</span> <b>' + esc(x.title) + "</b><small class=\"muted\"> " + esc(x.sub) + "</small></button>").join("") : '<p class="muted small">Aucun résultat.</p>';
      });
      outEl.addEventListener("click", (e) => { const b = e.target.closest("[data-go]"); if (b) { MP.modal.closeAll(); MP.go(b.dataset.go); } });
    } });
  }
  MP.act("search-open", () => searchModal());
  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && (e.key === "k" || e.key === "K")) { e.preventDefault(); if (!MP.modal.top()) searchModal(); }
  });

  /* ===================== Thèmes de saison ===================== */
  function season() {
    const t = MP.db.settings.theme || "auto";
    if (t === "none") return "";
    if (t === "fetes" || t === "seche" || t === "pluie") return t;
    const d = new Date(), m = d.getMonth() + 1, day = d.getDate();
    if ((m === 12 && day >= 10) || (m === 1 && day <= 5)) return "fetes";
    if (m >= 6 && m <= 8) return "seche";
    if (m === 10 || m === 11 || (m >= 3 && m <= 5)) return "pluie";
    return "";
  }
  const PARTS = { fetes: ["❄️", "✨", "⭐"], seche: ["☀️", "✨", "🌾"], pluie: ["💧", "💧", "☁️"] };
  function applySeason() {
    const s = MP.db.settings.fx === false ? "" : season(); let layer = document.getElementById("seasonlayer");
    document.body.dataset.season = s || "";
    if (!s) { if (layer) layer.remove(); return; }
    if (layer && layer.dataset.s === s) return;
    if (layer) layer.remove();
    layer = document.createElement("div"); layer.id = "seasonlayer"; layer.dataset.s = s; layer.setAttribute("aria-hidden", "true");
    layer.innerHTML = Array.from({ length: 14 }, (_, i) => '<i style="left:' + ((i * 7.3 + 3) % 100) + "%;animation-delay:" + (-(i * 1.7) % 18) + "s;animation-duration:" + (14 + (i % 5) * 3) + 's;font-size:' + (12 + (i % 4) * 4) + 'px">' + PARTS[s][i % 3] + "</i>").join("");
    document.body.appendChild(layer);
  }
  Day.season = season; Day.applySeason = applySeason;

  /* ===================== Humeur dans les statistiques ===================== */
  function moodStats() {
    const db = MP.db, today = D.today(), days = Array.from({ length: 30 }, (_, i) => D.add(today, i - 29));
    const sportDays = new Set(db.workouts.map((w) => w.date));
    const rows = days.map((d) => { const j = db.journal[d] || {}, due = MP.hygiene.dueOn(d), allDone = due.length > 0 && due.every((x) => x.rec && x.rec.status === "Terminée"); return { d, mood: j.mood || 0, energy: j.energy || 0, sleep: j.sleep != null ? +j.sleep : null, sport: sportDays.has(d), habits: allDone, hasHabits: due.length > 0 }; });
    const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
    const cmp = (yes, no) => { const a = avg(yes.filter((r) => r.mood).map((r) => r.mood)), b = avg(no.filter((r) => r.mood).map((r) => r.mood)); return yes.filter((r) => r.mood).length >= 2 && no.filter((r) => r.mood).length >= 2 ? { yes: a, no: b, ny: yes.filter((r) => r.mood).length, nn: no.filter((r) => r.mood).length } : null; };
    return { rows, n: rows.filter((r) => r.mood).length, avg: avg(rows.filter((r) => r.mood).map((r) => r.mood)), sport: cmp(rows.filter((r) => r.sport), rows.filter((r) => !r.sport)), habits: cmp(rows.filter((r) => r.habits), rows.filter((r) => r.hasHabits && !r.habits)), sleep: cmp(rows.filter((r) => r.sleep != null && r.sleep >= 7), rows.filter((r) => r.sleep != null && r.sleep < 7)) };
  }
  Day.moodStats = moodStats;
  const f1 = (v) => v.toFixed(1).replace(".", ",");
  function moodCard() {
    const s = moodStats(), W = 300, H = 96, bw = W / 30;
    const bars = s.rows.map((r, i) => '<rect x="' + (i * bw + 1) + '" y="' + (70 - r.mood * 12) + '" width="' + (bw - 2) + '" height="' + (r.mood ? r.mood * 12 : 0) + '" rx="2" class="mc-bar m' + r.mood + '"><title>' + esc(D.short(r.d) + (r.mood ? " : " + MOOD_TXT[r.mood - 1] : " : pas de bilan")) + "</title></rect>" + (r.sport ? '<circle cx="' + (i * bw + bw / 2) + '" cy="78" r="2.4" class="mc-sport"/>' : "") + (r.habits ? '<rect x="' + (i * bw + 2) + '" y="84" width="' + (bw - 4) + '" height="3" rx="1.5" class="mc-hab"/>' : "")).join("");
    const line = (label, c) => (c ? '<li>' + label + " : humeur moyenne <b>" + f1(c.yes) + "</b> contre <b>" + f1(c.no) + "</b> (" + c.ny + " et " + c.nn + " jours).</li>" : "");
    const lines = line("Jours avec sport", s.sport) + line("Jours où toutes tes habitudes sont faites", s.habits) + line("Nuits de 7 h ou plus", s.sleep);
    const gr = Object.keys(MP.db.journal).filter((d) => MP.db.journal[d].gratitude).sort().reverse();
    return '<div class="card mt"><div class="card-head"><div><h2>Humeur et énergie</h2><p class="muted small">Tes 30 derniers jours, d\'après tes bilans et tes humeurs du jour</p></div><button class="secondary mini" data-act="journal-open">Bilan du soir</button></div>' +
      (s.n ? '<svg class="mood-chart" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Humeur des 30 derniers jours">' + bars + '</svg><p class="small muted">Barres = humeur · point = jour de sport · trait = habitudes toutes faites.</p><p class="small">Humeur moyenne : <b>' + MOODS[Math.round(s.avg) - 1] + " " + f1(s.avg) + " / 5</b> sur " + s.n + " jour" + (s.n > 1 ? "s" : "") + ".</p>" +
        (lines ? '<ul class="small mood-cmp">' + lines + '</ul><p class="small muted">Ce sont des comparaisons sur tes propres jours, pas des preuves de cause : plus il y a de jours enregistrés, plus c\'est fiable.</p>' : '<p class="small muted">Dès que tu auras assez de jours avec et sans sport, habitudes ou bon sommeil, la comparaison apparaîtra ici.</p>') : '<div class="empty"><b>Pas encore d\'humeur enregistrée</b>Touche un visage sur l\'accueil ou fais un bilan du soir : le graphique se remplit au fil des jours.</div>') +
      '<h3 class="mt">Gratitude</h3>' + (gr.length ? '<div class="stack">' + gr.slice(0, 5).map((d) => '<div class="item"><small class="muted">' + esc(D.fmt(d, { weekday: "short", day: "numeric", month: "short" })) + "</small><div>🙏 " + esc(MP.db.journal[d].gratitude) + "</div></div>").join("") + "</div>" + (gr.length > 5 ? '<button class="ghost mini mt-s" data-act="grat-all">Tout voir (' + gr.length + ")</button>" : "") : '<p class="muted small">Ta ligne de gratitude du jour apparaîtra ici.</p>') + "</div>";
  }
  MP.act("grat-all", () => { const gr = Object.keys(MP.db.journal).filter((d) => MP.db.journal[d].gratitude).sort().reverse(); MP.modal.open({ title: "Mon journal de gratitude", html: '<div class="stack">' + gr.map((d) => '<div class="item"><small class="muted">' + esc(D.long(d)) + "</small><div>🙏 " + esc(MP.db.journal[d].gratitude) + "</div></div>").join("") + "</div>" }); });
  const stats = MP.pages.stats, statsRender = stats.render;
  stats.render = function () { return statsRender() + moodCard(); };

  /* ===================== Crochet d'affichage ===================== */
  const prev = MP.onRender;
  MP.onRender = function (p, main) { applySeason(); if (prev) prev(p, main); };
})();
