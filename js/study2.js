/* Études, suite : mode focus (la plante qui pousse), révision espacée, cartes de révision (boîtes de Leitner) et objectifs d'heures par matière.
   Tout reste local. Les sessions de focus sont enregistrées dans db.focus ; les cartes dans db.cards ; la session en cours dans db.game.focusActive. */
(function () {
  "use strict";
  const MP = window.MP, D = MP.d, esc = MP.esc;
  const S2 = (MP.study2 = {});
  const MIN = 60000;

  const chapters = () => { const out = []; MP.db.subjects.forEach((s) => s.courses.forEach((c) => c.chapters.forEach((ch) => out.push({ sid: s.id, cid: c.id, chid: ch.id, label: s.name + " › " + c.name + " › " + ch.name, s, c, ch })))); return out; };
  const chapterOptions = (blank) => [{ value: "", label: blank || "— Aucun chapitre —" }].concat(chapters().map((x) => ({ value: x.sid + "|" + x.cid + "|" + x.chid, label: x.label })));
  const ref = (v) => { if (!v) return null; const p = v.split("|"); return MP.study.byIds(p[0], p[1], p[2]) ? { sid: p[0], cid: p[1], chid: p[2] } : null; };
  const fmt = (ms) => { const t = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0"); };
  const glyph = (n, e, s, c) => MP.game.glyph(n, e, s, c);

  /* ===================== Mode focus ===================== */
  const active = () => MP.db.game.focusActive || null;
  function refName(r) { const o = r && MP.study.byIds(r.sid, r.cid, r.chid); return o ? o.s.name + " › " + o.ch.name : "Concentration libre"; }

  function record(a, success, elapsedMin) {
    const o = a.ref && MP.study.byIds(a.ref.sid, a.ref.cid, a.ref.chid);
    MP.db.focus.push({ id: MP.uid(), date: D.today(), at: new Date().toISOString(), planned: a.minutes, minutes: success ? a.minutes : Math.max(0, Math.floor(elapsedMin)), completed: !!success, subjectId: a.ref ? a.ref.sid : null, subjectName: o ? o.s.name : null, chapterId: a.ref ? a.ref.chid : null, chapterName: o ? o.ch.name : null });
    delete MP.db.game.focusActive; MP.save();
  }
  function start(minutes, r) {
    if (active()) return;
    MP.db.game.focusActive = { startedAt: Date.now(), minutes, ref: r }; MP.save(); pill(); openFocus();
  }
  function finish(success, late) {
    const a = active(); if (!a) return;
    const el = (Date.now() - a.startedAt) / MIN;
    if (success && late) { record(a, false, 0); MP.toast("Session terminée pendant ton absence : elle n'est pas comptée.", "error"); }
    else { record(a, success, el); if (success) { if (MP.fx) MP.fx.confetti(innerWidth / 2, innerHeight / 3, 50); MP.toast("🌳 Session terminée : ta plante a fleuri !"); } else MP.toast("🥀 Ta plante a fané : session abandonnée (non comptée)."); }
    if (focusRec) MP.modal.close(focusRec);
    pill(); if (MP.page === "study" || MP.page === "home" || MP.page === "rewards") MP.refresh();
  }

  let focusRec = null, tickId = null;
  function tick() {
    const a = active(); pill();
    if (!a) { clearInterval(tickId); tickId = null; return; }
    const left = a.startedAt + a.minutes * MIN - Date.now();
    if (left <= 0) { finish(true, left < -5 * MIN); return; }
    if (focusRec) paint(a, left);
  }
  function ensureTick() { if (!tickId) tickId = setInterval(tick, 1000); }
  function pill() {
    let el = document.getElementById("focusPill"); const a = active();
    if (!a) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement("button"); el.id = "focusPill"; el.type = "button"; el.className = "focus-pill"; el.dataset.act = "focus-open"; document.body.appendChild(el); }
    el.innerHTML = "🌱 <b>" + fmt(a.startedAt + a.minutes * MIN - Date.now()) + "</b>";
    ensureTick();
  }
  function paint(a, left) {
    const total = a.minutes * MIN, p = Math.max(0, Math.min(1, 1 - left / total));
    const pl = document.querySelector(".focus-plant"), clk = document.getElementById("focusClock"), bar = document.getElementById("focusFill"), st = document.getElementById("focusStage");
    if (pl) pl.style.transform = "scale(" + (0.32 + 0.68 * p).toFixed(3) + ")";
    if (clk) clk.textContent = fmt(left); if (bar) bar.style.width = Math.round(p * 100) + "%";
    if (st) st.textContent = p < 0.25 ? "Une graine germe…" : p < 0.5 ? "La pousse sort de terre…" : p < 0.8 ? "Elle grandit à vue d'œil…" : "Presque en fleur !";
  }
  function openFocus() {
    if (focusRec) return;
    const a = active();
    if (!a) {
      focusRec = MP.modal.open({ title: "Mode focus", cls: "modal-sm", onClose() { focusRec = null; }, html: '<p class="muted small">Plante une graine et reste concentré : elle pousse pendant que tu étudies. Si tu abandonnes, elle fane (la session n\'est pas comptée).</p><form id="focusForm" novalidate><div class="field"><label for="fcCh">Chapitre travaillé (facultatif)</label><select id="fcCh" name="ch">' + chapterOptions().map((o) => '<option value="' + esc(o.value) + '">' + esc(o.label) + "</option>").join("") + '</select></div><div class="field"><label>Durée</label><div class="chips" id="fcDur">' + [15, 25, 45, 60].map((m) => '<button type="button" class="chip' + (m === 25 ? " active" : "") + '" data-m="' + m + '">' + m + " min</button>").join("") + '</div></div><div class="field"><label for="fcCustom">Ou une durée libre (minutes)</label><input id="fcCustom" name="custom" type="number" min="1" max="240" placeholder="ex : 35"></div><div class="actions"><span class="spacer"></span><button type="submit" class="primary">🌱 Planter et commencer</button></div></form>',
        onOpen(ov) {
          let m = 25; ov.querySelectorAll("#fcDur .chip").forEach((b) => b.addEventListener("click", () => { m = Number(b.dataset.m); ov.querySelectorAll("#fcDur .chip").forEach((x) => x.classList.toggle("active", x === b)); ov.querySelector("#fcCustom").value = ""; }));
          ov.querySelector("#focusForm").addEventListener("submit", (e) => { e.preventDefault(); const f = e.target, c = Number(f.custom.value); const minutes = c >= 1 && c <= 240 ? Math.round(c) : m; const r = ref(f.ch.value); MP.modal.close(focusRec); start(minutes, r); });
        } });
      return;
    }
    focusRec = MP.modal.open({ title: "Mode focus", cls: "modal-sm focus-modal", onClose() { focusRec = null; }, html: '<div class="focus-stage"><div class="focus-ground"><div class="focus-plant">' + glyph("sprout", "🌱", 150, "") + '</div><span class="focus-mound"></span></div><div class="focus-clock" id="focusClock">' + fmt(a.startedAt + a.minutes * MIN - Date.now()) + '</div><p class="muted" id="focusStage"></p><p class="small"><b>' + esc(refName(a.ref)) + '</b></p><div class="progress"><span id="focusFill" style="width:0"></span></div></div><div class="actions"><button type="button" class="ghost" data-act="focus-abandon">Abandonner</button><span class="spacer"></span><button type="button" class="secondary" data-modal-close>Réduire (continue en arrière-plan)</button></div>',
      onOpen() { paint(a, a.startedAt + a.minutes * MIN - Date.now()); } });
    ensureTick();
  }
  MP.act("focus-open", () => { if (!focusRec) openFocus(); });
  MP.act("focus-abandon", () => MP.confirm({ title: "Abandonner la session", message: "Ta plante va faner et la session ne sera pas comptée. Continuer ?", confirm: "Abandonner", danger: true }).then((y) => { if (y) finish(false); }));

  /* ===================== Révision espacée ===================== */
  const INTERVALS = [3, 7, 21, 45];
  function dueReviews() {
    const today = D.today(), out = [];
    chapters().forEach((x) => {
      if (x.ch.status !== "Maîtrisé") return;
      const logs = MP.db.studyLog.filter((l) => l.chapterId === x.chid && l.to === "Maîtrisé" && l.type === "status").map((l) => l.date).sort();
      const mastered = logs.length ? logs[logs.length - 1] : (x.ch.updatedAt ? D.iso(new Date(x.ch.updatedAt)) : today);
      const revs = (x.ch.reviewDates || []).filter((d) => d >= mastered).sort(), last = revs.length ? revs[revs.length - 1] : mastered, n = revs.length;
      const due = D.add(last, INTERVALS[Math.min(n, INTERVALS.length - 1)]);
      if (due <= today) out.push(Object.assign({ due, late: D.diff(today, due), n }, x));
    });
    return out.sort((a, b) => a.due.localeCompare(b.due));
  }
  S2.dueReviews = dueReviews;
  function reviewsCard() {
    const list = dueReviews();
    return '<div class="card"><div class="card-head"><div><h2>Révision espacée</h2><p class="muted small">Un chapitre « Maîtrisé » revient après 3, 7, 21 puis 45 jours pour que tu ne l\'oublies pas.</p></div></div>' +
      (list.length ? '<div class="stack">' + list.slice(0, 6).map((x) => '<div class="item row"><div><div class="item-title">' + esc(x.ch.name) + '</div><div class="item-sub">' + esc(x.s.name + " › " + x.c.name) + " · " + (x.late > 0 ? "en retard de " + MP.plural(x.late, "jour") : "à revoir aujourd'hui") + '</div></div><div class="row"><button class="primary mini" data-act="rev-ok" data-v="' + esc(x.sid + "|" + x.cid + "|" + x.chid) + '">Je m\'en souviens</button><button class="secondary mini" data-act="rev-ko" data-v="' + esc(x.sid + "|" + x.cid + "|" + x.chid) + '">À revoir</button></div></div>').join("") + "</div>" : '<div class="empty"><b>Rien à réviser aujourd\'hui</b>' + (chapters().some((x) => x.ch.status === "Maîtrisé") ? "Tes chapitres maîtrisés reviendront ici au bon moment." : "Passe un chapitre au statut « Maîtrisé » : il reviendra ici dans 3 jours.") + "</div>") + "</div>";
  }
  MP.act("rev-ok", (d) => { const r = ref(d.v); if (r && MP.study.reviewLog(r.sid, r.cid, r.chid, true)) { MP.toast("Bien joué ! Prochaine révision plus tard."); MP.refresh(); } });
  MP.act("rev-ko", (d) => { const r = ref(d.v); if (r && MP.study.reviewLog(r.sid, r.cid, r.chid, false)) { MP.toast("Chapitre remis au statut « À réviser »."); MP.refresh(); } });

  /* ===================== Cartes de révision (boîtes de Leitner) ===================== */
  const BOX = [0, 1, 3, 7, 16];
  const dueCards = () => MP.db.cards.filter((c) => c.due <= D.today());
  S2.dueCards = dueCards;
  function cardForm(c) {
    MP.form({ title: c ? "Modifier la carte" : "Nouvelle carte", fields: [
      { name: "ch", label: "Chapitre (facultatif)", type: "select", options: chapterOptions(), value: c && c.chapterId ? c.subjectId + "|" + c.courseId + "|" + c.chapterId : "" },
      { name: "q", label: "Question", type: "textarea", rows: 2, value: c ? c.q : "", required: true },
      { name: "a", label: "Réponse", type: "textarea", rows: 3, value: c ? c.a : "", required: true }
    ], onSubmit: (v) => {
      const r = ref(v.ch), base = { subjectId: r ? r.sid : null, courseId: r ? r.cid : null, chapterId: r ? r.chid : null, q: v.q, a: v.a };
      if (c) Object.assign(c, base); else MP.db.cards.push(Object.assign({ id: MP.uid(), box: 1, due: D.today(), created: D.today(), reviews: 0 }, base));
      MP.save(); MP.refresh(); if (manageRec) { MP.modal.close(manageRec); manage(); }
    } });
  }
  let manageRec = null;
  function manage() {
    const list = MP.db.cards;
    manageRec = MP.modal.open({ title: "Mes cartes (" + list.length + ")", cls: "modal-lg", onClose() { manageRec = null; }, html: '<div class="actions"><button class="primary" data-act="card-add">+ Nouvelle carte</button></div>' + (list.length ? '<div class="stack mt">' + list.map((c) => '<div class="item row"><div><div class="item-title">' + esc(c.q) + '</div><div class="item-sub">Boîte ' + c.box + " · prochaine révision : " + esc(D.short(c.due)) + '</div></div><div class="row"><button class="secondary mini" data-act="card-edit" data-id="' + c.id + '">Modifier</button><button class="ghost mini" data-act="card-del" data-id="' + c.id + '">Supprimer</button></div></div>').join("") + "</div>" : '<div class="empty mt"><b>Aucune carte</b>Crée une carte : une question d\'un côté, la réponse de l\'autre.</div>') });
  }
  MP.act("card-add", () => cardForm(null));
  MP.act("card-edit", (d) => { const c = MP.db.cards.find((x) => x.id === d.id); if (c) cardForm(c); });
  MP.act("card-del", (d) => MP.confirm({ title: "Supprimer la carte", message: "Supprimer définitivement cette carte ?", confirm: "Supprimer", danger: true }).then((y) => { if (y) { MP.db.cards = MP.db.cards.filter((x) => x.id !== d.id); MP.save(); MP.refresh(); if (manageRec) { MP.modal.close(manageRec); manage(); } } }));
  MP.act("card-manage", () => manage());
  function reviewCards() {
    const queue = dueCards().sort(() => Math.random() - 0.5).slice(0, 20); if (!queue.length) { MP.toast("Aucune carte à réviser aujourd'hui."); return; }
    let i = 0, ok = 0, rec;
    const show = (ov) => {
      const body = ov.querySelector("#cardBody");
      if (i >= queue.length) { body.innerHTML = '<div class="center"><div class="rv-done">' + glyph("trophy", "🏆", 110, "ar-bob") + "</div><h3>Session terminée !</h3><p class=\"muted\">" + ok + " carte" + (ok > 1 ? "s" : "") + " sue" + (ok > 1 ? "s" : "") + " sur " + queue.length + '.</p><div class="actions"><span class="spacer"></span><button class="primary" data-modal-close>Terminer</button></div></div>'; if (MP.fx) MP.fx.confetti(innerWidth / 2, innerHeight / 3, 40); return; }
      const c = queue[i];
      body.innerHTML = '<div class="rv-count muted small">Carte ' + (i + 1) + " sur " + queue.length + " · boîte " + c.box + '</div><div class="flip" id="flip"><div class="flip-in"><div class="flip-face front"><b>' + esc(c.q).replace(/\n/g, "<br>") + '</b><small class="muted">Touche pour retourner</small></div><div class="flip-face back">' + esc(c.a).replace(/\n/g, "<br>") + '</div></div></div><div class="actions" id="rvActs"><span class="spacer"></span><button class="primary" id="rvShow">Voir la réponse</button></div>';
      const flip = body.querySelector("#flip"), acts = body.querySelector("#rvActs");
      const reveal = () => { flip.classList.add("on"); acts.innerHTML = '<button class="secondary" id="rvKo">↺ À revoir</button><span class="spacer"></span><button class="primary" id="rvOk">✓ Je savais</button>'; acts.querySelector("#rvKo").onclick = () => answer(false); acts.querySelector("#rvOk").onclick = () => answer(true); };
      flip.addEventListener("click", () => { if (!flip.classList.contains("on")) reveal(); }); body.querySelector("#rvShow").onclick = reveal;
      const answer = (good) => { c.reviews = (c.reviews || 0) + 1; if (good) { ok++; c.box = Math.min(5, (c.box || 1) + 1); c.due = D.add(D.today(), BOX[c.box - 1]); } else { c.box = 1; c.due = D.today(); } MP.db.game.reviews[D.today()] = (MP.db.game.reviews[D.today()] || 0) + 1; MP.save(); i++; show(ov); };
    };
    rec = MP.modal.open({ title: "Révision des cartes", cls: "modal-sm", onClose() { MP.refresh(); }, html: '<div id="cardBody"></div>', onOpen(ov) { show(ov); } });
  }
  MP.act("card-review", () => reviewCards());
  function cardsCard() {
    const n = MP.db.cards.length, due = dueCards().length;
    return '<div class="card"><div class="card-head"><div><h2>Cartes de révision</h2><p class="muted small">Question d\'un côté, réponse de l\'autre. Une carte réussie revient de plus en plus tard.</p></div></div><div class="row wrap"><div class="kpi-mini"><b>' + due + "</b><small>à réviser</small></div><div class=\"kpi-mini\"><b>" + n + "</b><small>cartes</small></div><span class=\"spacer\"></span>" + (due ? '<button class="primary" data-act="card-review">Réviser (' + due + ")</button>" : "") + '<button class="secondary" data-act="card-manage">Mes cartes</button><button class="secondary" data-act="card-add">+ Carte</button></div></div>';
  }

  /* ===================== Objectifs d'heures par matière ===================== */
  function weekMinutes() {
    const wk = D.startOfWeek(D.today()), end = D.add(wk, 6), by = {};
    MP.db.studyLog.forEach((l) => { if (l.date >= wk && l.date <= end && l.type === "session" && l.minutes) by[l.subjectId] = (by[l.subjectId] || 0) + MP.num(l.minutes); });
    MP.db.focus.forEach((f) => { if (f.completed !== false && f.date >= wk && f.date <= end && f.subjectId) by[f.subjectId] = (by[f.subjectId] || 0) + MP.num(f.minutes); });
    return by;
  }
  function goalsCard() {
    const goals = MP.db.settings.weeklyHours || {}, by = weekMinutes(), subs = MP.db.subjects.filter((s) => goals[s.id] > 0);
    return '<div class="card"><div class="card-head"><div><h2>Objectifs de la semaine</h2><p class="muted small">Temps chronométré (mode focus ou créneaux d\'agenda avec durée).</p></div><button class="secondary mini" data-act="goals-edit">Définir</button></div>' +
      (subs.length ? '<div class="stack">' + subs.map((s) => { const m = Math.round(by[s.id] || 0), g = Math.round(goals[s.id] * 60), p = Math.min(100, MP.pct(m, g)); return '<div><div class="row"><b>' + esc(s.name) + '</b><span class="muted small">' + Math.floor(m / 60) + " h " + String(m % 60).padStart(2, "0") + " / " + goals[s.id] + ' h</span></div><div class="progress"><span style="width:' + p + "%;background:" + esc(s.color || MP.color("study")) + '"></span></div>' + (m >= g ? '<small class="pos">Objectif atteint ✓</small>' : "") + "</div>"; }).join("") + "</div>" : '<div class="empty"><b>Aucun objectif</b>' + (MP.db.subjects.length ? "Fixe un nombre d'heures par semaine pour chaque matière." : "Crée d'abord une matière.") + "</div>") + "</div>";
  }
  MP.act("goals-edit", () => {
    if (!MP.db.subjects.length) { MP.toast("Crée d'abord une matière."); return; }
    const goals = MP.db.settings.weeklyHours || {};
    MP.form({ title: "Objectifs d'heures par semaine", intro: "Laisse vide pour ne pas fixer d'objectif.", fields: MP.db.subjects.map((s) => ({ name: "g_" + s.id, label: s.name + " (heures par semaine)", type: "number", min: 0, max: 80, value: goals[s.id] || "" })), onSubmit: (v) => { const o = {}; MP.db.subjects.forEach((s) => { const x = v["g_" + s.id]; if (x > 0) o[s.id] = Math.round(x * 4) / 4; }); MP.db.settings.weeklyHours = o; MP.save(); MP.refresh(); } });
  });

  /* ===================== Carte « Mode focus » et intégration à la page Études ===================== */
  function focusCard() {
    const a = active(), wk = D.startOfWeek(D.today()), list = MP.db.focus.filter((f) => f.date >= wk), ok = list.filter((f) => f.completed !== false), mins = Math.round(MP.sum(ok, (f) => MP.num(f.minutes))), dead = list.length - ok.length;
    return '<div class="card focus-card"><div class="card-head"><div><h2>Mode focus</h2><p class="muted small">Une plante pousse pendant que tu étudies. Abandonne, et elle fane.</p></div></div><div class="row wrap"><div class="fc-plant">' + glyph("sprout", "🌱", 74, "ar-bob") + '</div><div class="kpi-mini"><b>' + ok.length + "</b><small>plantes (semaine)</small></div><div class=\"kpi-mini\"><b>" + mins + "</b><small>minutes</small></div>" + (dead ? '<div class="kpi-mini"><b>' + dead + "</b><small>fanée" + (dead > 1 ? "s" : "") + "</small></div>" : "") + '<span class="spacer"></span><button class="primary" data-act="focus-open">' + (a ? "🌱 Reprendre la session" : "🌱 Planter une graine") + "</button></div></div>";
  }
  const page = MP.pages.study, base = page.render;
  page.render = function () {
    const out = base(), top = '<div class="grid cols2 mt">' + focusCard() + reviewsCard() + "</div>" + '<div class="grid cols2 mt">' + cardsCard() + goalsCard() + "</div>";
    const m = out.match(/<div class="grid cols2 mt">|<div class="empty mt">/); if (!m) return out + top;
    return out.slice(0, m.index) + top + out.slice(m.index);
  };
  MP.study2.dueSummary = () => ({ reviews: dueReviews().length, cards: dueCards().length });
  MP.study2.start = start; MP.study2.active = active; MP.study2.finish = finish; MP.study2.openFocus = openFocus;
  window.addEventListener("load", () => { pill(); });
  setTimeout(() => { if (MP.db && active()) { pill(); tick(); } }, 400);
})();
