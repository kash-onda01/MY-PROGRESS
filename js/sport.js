/* Sport Center : programme de calisthénie de 100 jours, séance guidée, bibliothèque d'exercices et carte musculaire.
   Règle essentielle : les répétitions prévues ne sont JAMAIS enregistrées comme réalisées. Seules les séries validées
   par l'utilisateur (avec ses chiffres réels) sont stockées dans db.workouts. Les statistiques sont dans Statistiques. */
(function () {
  "use strict";
  const MP = window.MP, D = MP.d, esc = MP.esc, P = window.MP_PROGRAM, E = window.MP_EXERCISES, AN = MP.anatomy;
  const imgSrc = (f) => (window.MP_IMG && window.MP_IMG[f]) || ("assets/exercises/" + f);
  const S = () => { const db = MP.db; if (!db.sport || typeof db.sport !== "object") db.sport = {}; if (!db.sport.weekPlan) db.sport.weekPlan = {}; if (db.sport.draft === undefined) db.sport.draft = null; return db.sport; };
  const ui = { tab: "today", group: "Pectoraux", region: null, sel: [], q: "", focus: null };

  /* ---------- Programme ---------- */
  const startDate = () => MP.db.settings.programStart || null;
  const dayNumber = (date) => (startDate() ? D.diff(date, startDate()) + 1 : null);
  const dateOfDay = (n) => D.add(startDate(), n - 1);
  const phaseOf = (n) => P.phases.find((p) => n >= p.from && n <= p.to) || null;
  const isDeload = (n) => P.deload.some((r) => n >= r[0] && n <= r[1]);
  const todayN = () => dayNumber(D.today());

  /* Mise à jour 1.6.0 : la nouvelle répartition (PUSH / PULL / LEGS & ABS / repos / UPPER / SHOULDERS & ARMS / repos) s'applique à partir de
     la date de la mise à jour. Les jours déjà écoulés d'un programme en cours gardent l'ancienne répartition (gabarits « legacy »), pour que
     le calendrier, l'agenda et l'historique des jours passés ne changent pas. Un programme pas encore commencé utilise directement la nouvelle. */
  function splitFrom() {
    const s = S();
    if (s.splitFrom === undefined) { const st = startDate(), t = D.today(); s.splitFrom = st && st <= t ? t : ""; MP.save(); }
    return s.splitFrom;
  }
  const isLegacy = (date) => { const f = splitFrom(); return !!f && date < f; };
  const mapIsValid = (map, legacy) => Object.keys(map || {}).every((i) => { const t = P.templates[map[i]]; return !!t && !!t.legacy === legacy; });

  /* Jours d'entraînement d'une phase : la version personnalisée la plus récente applicable à la date, sinon la version par défaut. */
  function planMap(phaseN, date) {
    const legacy = isLegacy(date), list = S().weekPlan[phaseN] || []; let m = null;
    list.forEach((v) => { if (v.from <= date && (!m || v.from >= m.from) && mapIsValid(v.map, legacy)) m = v; });
    return m ? m.map : (legacy ? P.weekLegacy : P.week)[phaseN] || {};
  }
  const rangeText = (e) => e.reps[0] + "–" + e.reps[1] + (e.unit === "s" ? " s" : " rép.") + (e.per ? " par côté" : "");
  /* own = nombre de séries propre à l'exercice dans le gabarit (nouveau programme) ; sinon repère de phase. Phase 1, 10 premiers jours : 2 séries au plus. */
  const setsFor = (n, phase, own, extra) => { let base = own || (phase.n === 1 ? (n <= 10 ? 2 : 3) : 3); if (phase.n === 1 && n <= 10) base = Math.min(base, 2); base += extra || 0; return isDeload(n) ? Math.max(1, base - 1) : base; };
  const C = () => MP.coach;
  const slimPr = (p) => ({ state: p.state, needsCal: !!p.needsCal, check: !!p.check, reps: p.reps, lo: p.lo, hi: p.hi, load: p.load, tempo: p.tempo, tempoStage: p.tempoStage || 0, notes: p.notes || [], suggest: p.suggest ? { kind: p.suggest.kind, to: p.suggest.to || null, why: p.suggest.why || "" } : null, est: p.est, extra: p.extra || 0 });

  /* Un exercice du gabarit devient un élément de séance : variante choisie (remplacement permanent éventuel), prescription adaptative
     calculée d'après TON profil pour cet exercice (calibration si jamais fait, niveau connu sinon), nombre de séries. */
  function mkItem(o, n, phase, test, date) {
    const root = test ? o.id : C().resolve(o.id), e = E.byId[root]; if (!e || e.unavailable) return null;
    const sub = root !== o.id, reps = sub ? e.reps : (o.reps || e.reps);
    const pr = C().prescribe(root, { phase: phase.n, lo: reps[0], hi: reps[1], deload: isDeload(n) && !test, test, date });
    const sets = test ? 1 : setsFor(n, phase, o.sets, pr.extra); pr.sets = sets;
    return { exId: root, name: e.name, group: e.m, unit: e.unit, per: !!e.per, reps, sets, target: test ? (e.unit === "s" ? "durée maximale propre" : "maximum de répétitions propres") : rangeText({ reps, unit: e.unit, per: e.per }), goal: C().goalText(pr, e), rest: (sub ? null : o.rest) || e.rest, cue: sub ? "" : o.cue || "", opt: !!o.opt, pr, subFrom: sub ? o.id : null };
  }

  function sessionFor(n) {
    const phase = phaseOf(n); if (!phase || !startDate()) return null;
    const date = dateOfDay(n), wd = D.weekday(date), test = P.testDays.indexOf(n) >= 0, legacy = isLegacy(date);
    const key = test ? "TEST" : planMap(phase.n, date)[wd] || null;
    if (!key) return { day: n, date, wd, phase, rest: true, deload: isDeload(n), legacy, text: (!legacy && P.recovery[wd]) || P.recovery.default };
    const tpl = P.templates[key];
    const items = tpl.ex.map((en) => mkItem(typeof en === "string" ? { id: en } : en, n, phase, test, date)).filter(Boolean);
    return { day: n, date, wd, phase, key, tpl, kind: tpl.kind || "", short: tpl.short || tpl.name, title: tpl.name, focus: tpl.focus, test, legacy, deload: isDeload(n) && !test, items };
  }

  const workoutsOfDay = (n) => MP.db.workouts.filter((w) => w.programDay === n && w.programStart === startDate());
  const occKeyOf = (n) => MP.agenda.keyOf("workout", String(n), dateOfDay(n));
  const occRecord = (n) => MP.db.occ[occKeyOf(n)] || null;

  function dayStatus(n) {
    const s = sessionFor(n); if (!s) return "none";
    if (s.rest) return "rest";
    if (workoutsOfDay(n).length) return "done";
    const r = occRecord(n); if (r) return r.status === "Reportée" ? (openOccFor(n) ? "moved" : "missed") : r.status === "Ignorée" ? "ignored" : "done";
    const t = D.today();
    return s.date > t ? "future" : s.date === t ? "today" : "missed";
  }

  function openOccFor(n) {
    const o = MP.agenda.find(occKeyOf(n)); if (o && !o.closed) return o;
    for (const x of MP.db.extras) { if (x.srcType === "workout" && String(x.srcId) === String(n)) { const e = MP.agenda.find("extra:" + x.id + ":" + x.date); if (e && !e.closed) return e; } }
    return null;
  }

  function plannedOccurrence(date) {
    const n = dayNumber(date); if (n == null || n < 1 || n > P.days) return null;
    const s = sessionFor(n); if (!s || s.rest) return null;
    const st = (MP.db.settings.sportTimes || {})[D.weekday(date)] || MP.db.settings.sportStart || "17:00", end = D.fromMin(D.toMin(st) + (MP.db.settings.sportDuration || 60));
    return { type: "workout", id: String(n), date, start: st, end: end > st ? end : "", title: "Jour " + n + " · " + s.title, color: MP.color("sport"), kind: s.test ? "Évaluation" : "Séance de sport", module: "sport" };
  }
  function sessionInfoForDate(id) { const s = sessionFor(Number(id)); return s && !s.rest ? { title: s.title, focus: s.focus, items: s.items } : null; }

  /* ---------- Séance guidée ---------- */
  let timer = null, tickId = null, runRec = null;
  const draft = () => S().draft;

  /* Série vierge : valeurs prévues par défaut « Adaptée » et « Propre » (marquées feelDef tant que tu n'y touches pas), charge proposée par le coach. */
  const initSet = (x, i, test) => {
    const p = x.pr || {}, spec = C().loadSpec(x.exId);
    return { reps: null, seconds: null, repsL: null, repsR: null, secL: null, secR: null, load: !test && spec && p.load ? p.load : null, effort: null, feel: test ? 4 : 3, quality: "clean", feelDef: true, incomplete: false, pain: false, cal: i === 0 && !test && !!p.needsCal, chk: i === 0 && !test && !!p.check, probe: i === 0 && !test && p.state === "variant", done: false };
  };
  function newEx(it, test, date, phaseN) {
    const pr = it.pr || C().prescribe(it.exId, { phase: phaseN || null, lo: it.reps[0], hi: it.reps[1], date, test });
    const x = { exId: it.exId, name: it.name, group: it.group, unit: it.unit, per: it.per, reps: it.reps, target: it.target, rest: it.rest, cue: it.cue || "", opt: !!it.opt, plannedSets: it.sets, subFrom: it.subFrom || null, pr: slimPr(pr), note: "" };
    x.sets = Array.from({ length: it.sets }, (_, i) => initSet(x, i, test));
    return x;
  }
  function buildDraft(o) {
    const date = D.today();
    return { id: MP.uid(), startedAt: Date.now(), activeMs: 0, openedAt: null, date, day: o.day || null, phase: o.phase || null, key: o.key || null, programStart: o.day ? startDate() : null, title: o.title, focus: o.focus || "", test: !!o.test, free: !!o.free, deload: !!o.deload, occKey: o.occKey || null, idx: 0, warm: o.warm || null,
      ex: o.items.map((it) => newEx(it, !!o.test, date, o.phase)) };
  }
  /* Séance en cours créée avant la mise à jour : on complète les champs manquants sans toucher aux séries déjà validées. */
  function fixDraft(dr) {
    dr.ex.forEach((x) => {
      if (!x.pr) { const p = C().prescribe(x.exId, { phase: dr.phase || null, lo: (x.reps || E.byId[x.exId].reps)[0], hi: (x.reps || E.byId[x.exId].reps)[1], date: dr.date, test: dr.test }); x.pr = slimPr(p); }
      x.sets.forEach((s) => {
        if (s.feel === undefined) { s.feel = C().setFeel(s) || 3; s.feelDef = !s.effort; }
        if (!s.quality) s.quality = "clean";
        ["repsL", "repsR", "secL", "secR"].forEach((k) => { if (s[k] === undefined) s[k] = null; });
        ["incomplete", "pain", "cal", "chk", "probe"].forEach((k) => { if (s[k] === undefined) s[k] = false; });
      });
    });
  }

  function startDay(n, occ) {
    if (!startDate()) { startForm(); return; }
    const s = sessionFor(n); if (!s || s.rest) { MP.toast("Pas de séance ce jour-là."); return; }
    const go = () => {
      const o = occ || openOccFor(n);
      S().draft = buildDraft({ day: n, phase: s.phase.n, key: s.key, title: "Jour " + n + " · " + s.title, focus: s.focus, test: s.test, deload: s.deload, items: s.items, warm: s.tpl.warm || null, occKey: o ? o.key : null });
      MP.save(); openRun();
    };
    const checks = [];
    if (draft()) { MP.toast("Une séance est déjà en cours : reprends-la ou abandonne-la."); MP.go("sport"); return; }
    if (workoutsOfDay(n).length) checks.push("Cette séance a déjà été réalisée. En faire une nouvelle ?");
    if (s.date > D.today()) checks.push("Cette séance est prévue le " + D.fmt(s.date) + ". La faire maintenant ?");
    const tn = todayN(), ts = tn >= 1 && tn <= P.days ? sessionFor(tn) : null;
    if (ts && ts.rest && s.date < D.today()) checks.push("Aujourd'hui est un jour de repos prévu au programme : rattraper cette séance maintenant écourte ta récupération. La faire quand même ?");
    if (checks.length) MP.confirm({ title: "Démarrer la séance", message: checks.join(" "), confirm: "Démarrer" }).then((ok) => { if (ok) go(); }); else go();
  }
  let freeOccKey = null;
  /* Un créneau de sport posé dans l'agenda (bloc / événement) démarre la séance du programme du jour s'il y en a une, sinon une séance libre. */
  const startForOccurrence = (o) => {
    if (o.type === "workout" || (o.type === "extra" && o.srcType === "workout")) return startDay(Number(o.type === "workout" ? o.id : o.srcId), o);
    const n = startDate() ? dayNumber(o.date) : null, s = n && n >= 1 && n <= P.days ? sessionFor(n) : null;
    if (s && !s.rest && !workoutsOfDay(n).length && !draft()) return startDay(n, o);
    freeOccKey = o.key; freeForm();
  };

  function freeForm() {
    if (draft()) { MP.toast("Une séance est déjà en cours."); return; }
    const body = AN.GROUPS.map((g) => { const list = E.list.filter((e) => e.m === g && !e.unavailable); return list.length ? '<details class="free-group"><summary>' + esc(g) + " <small class=\"muted\">" + list.length + "</small></summary>" + list.map((e) => '<label class="free-ex"><input type="checkbox" name="ex" value="' + e.id + '"> ' + esc(e.name) + ' <small class="muted">· ' + esc(rangeText(e)) + "</small></label>").join("") + "</details>" : ""; }).join("");
    MP.modal.open({ title: "Séance libre", cls: "modal-lg", html: '<form id="freeForm"><p class="muted small">Choisis les exercices de ta séance. Tu saisiras toi-même chaque série réalisée.</p><div class="field"><label for="freeSets">Séries par exercice</label><input id="freeSets" type="number" min="1" max="6" value="3" inputmode="numeric"></div><div class="free-list">' + body + '</div><p class="form-error" hidden></p><div class="actions"><span class="spacer"></span><button type="button" class="secondary" data-modal-close>Annuler</button><button type="submit" class="primary">Commencer</button></div></form>',
      onOpen(ov, rec) {
        ov.querySelector("#freeForm").addEventListener("submit", (e) => {
          e.preventDefault(); const ids = MP.$$('input[name="ex"]:checked', ov).map((x) => x.value), sets = Math.round(Number(MP.$("#freeSets", ov).value)), err = MP.$(".form-error", ov);
          if (!ids.length) { err.textContent = "Choisis au moins un exercice."; err.hidden = false; return; }
          if (!(sets >= 1 && sets <= 6)) { err.textContent = "Le nombre de séries doit être entre 1 et 6."; err.hidden = false; return; }
          const items = ids.map((id) => { const x = E.byId[id]; return { exId: id, name: x.name, group: x.m, unit: x.unit, per: !!x.per, reps: x.reps, sets, target: rangeText(x), rest: x.rest }; });
          S().draft = buildDraft({ title: "Séance libre", free: true, items, occKey: freeOccKey }); freeOccKey = null; MP.save(); MP.modal.close(rec); openRun();
        });
      } });
  }

  /* Hydratation : rappel toutes les 15 min pendant la séance (tant que la fenêtre est ouverte) + compteur de 250 ml. */
  const HYDRA_MIN = 15; let hydraId = null, lastNudge = 0;
  const hydraDue = (dr) => Date.now() - (dr.lastDrink || dr.startedAt) >= HYDRA_MIN * 60000;
  function hydraHTML(dr) {
    const ml = dr.water || 0, due = hydraDue(dr);
    return '<div class="hydra' + (due ? " due" : "") + '"><span class="hy-drop">💧</span><span><b>' + (ml ? ml + " ml bus" : "Hydratation") + "</b><small>" + (due ? "Pense à boire une gorgée d'eau !" : "Rappel toutes les " + HYDRA_MIN + " min · 250 ml ≈ 1/6 de ta bouteille de 1,5 L") + '</small></span><button type="button" class="secondary mini" data-act="run-drink">+ 250 ml</button></div>';
  }
  function startHydra() {
    clearInterval(hydraId); lastNudge = 0;
    hydraId = setInterval(() => { const dr = draft(); if (!dr || !runRec) { clearInterval(hydraId); return; } if (hydraDue(dr) && Date.now() - lastNudge > HYDRA_MIN * 60000) { lastNudge = Date.now(); const h = MP.$(".hydra"); if (h) h.classList.add("due"); MP.toast("💧 Pense à boire un peu d'eau."); } }, 30000);
  }
  /* Proposition du coach (variante plus difficile / plus facile) : jamais appliquée sans ton accord. */
  function suggestHTML(x) {
    const s = x.pr && x.pr.suggest; if (!s || !s.to || !E.byId[s.to]) return "";
    const up = s.kind === "variant+";
    return '<div class="hint-up">💡 ' + (up ? "Tu maîtrises bien cet exercice (" + esc(s.why) + "). Prêt pour une variante plus difficile : " : "Ton coach propose une variante plus accessible (" + esc(s.why) + ") : ") + "<b>" + esc(E.byId[s.to].name) + '</b>. <button type="button" class="secondary mini" data-act="run-swap-ask" data-to="' + esc(s.to) + '">Voir</button></div>';
  }

  /* Dernière fois : ce que tu as fait la dernière fois sur cet exercice (comme dans Hevy / Strong). Indication seulement, jamais pré-remplie. */
  function lastTime(exId) { return C().lastSession(exId); }
  const unitTxt = (unit) => (unit === "s" ? " s" : " rép.");
  const valTxt = (q) => (q.sided ? "G" + q.L + "/D" + q.R : q.v == null ? "–" : q.v);
  let wake = null;
  function keepAwake() {
    try {
      if (!navigator.wakeLock || document.visibilityState !== "visible") return;
      navigator.wakeLock.request("screen").then((l) => { wake = l; l.addEventListener("release", () => { if (wake === l) wake = null; }); }).catch(() => {});
    } catch (e) { /* non pris en charge : sans effet */ }
  }
  function letSleep() { try { if (wake) { const l = wake; wake = null; l.release().catch(() => {}); } } catch (e) { /* ignoré */ } }
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && runRec && !wake) keepAwake(); });

  function openRun() {
    const dr = draft(); if (!dr) return; fixDraft(dr);
    dr.openedAt = Date.now(); MP.save();
    runRec = MP.modal.open({ title: dr.title, cls: "modal-lg run-modal", sticky: true, noFocus: true, html: '<div id="run"></div>', onOpen(ov) { bindRun(ov.querySelector("#run")); renderRun(); startHydra(); keepAwake(); }, onClose() { pauseRun(); } });
  }
  function pauseRun() {
    const dr = draft(); clearInterval(tickId); tickId = null; timer = null; runRec = null; clearInterval(hydraId); hydraId = null; letSleep();
    if (dr && dr.openedAt) { dr.activeMs += Date.now() - dr.openedAt; dr.openedAt = null; MP.save(); }
    if (MP.page === "sport" || MP.page === "home") MP.refresh();
  }

  let saveT = null;
  const saveSoon = () => { clearTimeout(saveT); saveT = setTimeout(() => MP.save(), 500); };

  function bindRun(el) {
    el.addEventListener("input", (e) => {
      const dr = draft(), t = e.target, row = t.closest("[data-set]"); if (!dr || !row || !t.dataset.f || t.type === "checkbox") return;
      const s = dr.ex[dr.idx].sets[Number(row.dataset.set)], v = t.value === "" ? null : Number(String(t.value).replace(",", "."));
      s[t.dataset.f] = v != null && Number.isFinite(v) ? v : null; saveSoon();
    });
    el.addEventListener("change", (e) => {
      const dr = draft(), t = e.target; if (!dr) return;
      if (t.dataset.f === "note") { dr.ex[dr.idx].note = t.value; saveSoon(); return; }
      if (t.type === "checkbox" && t.dataset.f) {
        const row = t.closest("[data-set]"); if (!row) return; const i = Number(row.dataset.set);
        dr.ex[dr.idx].sets[i][t.dataset.f] = t.checked; saveSoon();
        if (t.dataset.f === "pain" && t.checked) painAsk(i);
      }
    });
    el.addEventListener("input", (e) => { const dr = draft(); if (dr && e.target.dataset.f === "note") { dr.ex[dr.idx].note = e.target.value; saveSoon(); } });
  }

  const fmtClock = (s) => Math.floor(s / 60) + ":" + String(Math.max(0, Math.round(s % 60))).padStart(2, "0");
  function beep() { try { const C = window.AudioContext || window.webkitAudioContext, c = new C(), o = c.createOscillator(), g = c.createGain(); o.connect(g); g.connect(c.destination); o.frequency.value = 880; g.gain.value = 0.08; o.start(); setTimeout(() => { o.stop(); c.close(); }, 280); if (navigator.vibrate) navigator.vibrate(200); } catch (e) { /* ignoré */ } }
  function startRest(sec) {
    timer = { end: Date.now() + sec * 1000, total: sec }; clearInterval(tickId);
    tickId = setInterval(() => {
      const bar = MP.$("#restbar"); if (!timer || !bar) { clearInterval(tickId); return; }
      const left = Math.ceil((timer.end - Date.now()) / 1000);
      if (left <= 0) { timer = null; clearInterval(tickId); beep(); renderRun(); return; }
      MP.$("#restClock").textContent = fmtClock(left); MP.$("#restFill").style.width = (100 - (left / timer.total) * 100) + "%";
    }, 250);
  }

  /* ---------- Séance guidée : objectif du coach, calibration, séries ---------- */
  function goalNow(x) {
    const p = x.pr || {}, u = unitTxt(x.unit);
    if (p.state === "test") return x.unit === "s" ? "durée maximale propre (sans aller à l'échec technique)" : "maximum de répétitions propres (sans aller à l'échec technique)";
    if (p.needsCal && !x.cal) return (p.state === "stale" ? "série de contrôle" : "série de calibration") + " : répétitions propres, pas un maximum";
    const parts = [(p.reps > 0 ? p.reps : "?") + u + (x.per ? " par côté" : "")];
    if (p.load > 0) parts.push(p.load + " kg");
    return parts.join(" · ");
  }

  function calResultHTML(x, r) {
    const u = unitTxt(x.unit), lo = x.reps[0], hi = x.reps[1];
    let msg = "<b>Niveau estimé : ≈ " + Math.round(r.est) + u + (x.per ? " par côté (côté le plus faible)" : "") + "</b> → objectif des séries suivantes : <b>" + r.tgt + u + "</b> (fourchette " + lo + "–" + hi + ").", btns = "";
    const sub = (id, lab) => '<button type="button" class="secondary mini" data-act="run-sub-next" data-to="' + esc(id) + '">' + esc(lab) + " « " + esc(E.byId[id].name) + " »</button>";
    if (r.state === "tooHard") { msg += " C'est exigeant pour la fourchette prévue : reste sur un travail propre" + (r.loadAdvice != null ? " (ou charge " + r.loadAdvice + " kg)" : "") + "."; if (r.easier) btns += sub(r.easier, "Adopter dès la prochaine séance :"); }
    else if (r.state === "tooEasy") { msg += " C'est facile pour la fourchette prévue." + (r.loadAdvice ? " Une charge de " + r.loadAdvice + " kg conviendrait mieux." : ""); if (r.harder) btns += sub(r.harder, "Adopter dès la prochaine séance :"); }
    if (r.loadAdvice) btns += '<button type="button" class="secondary mini" data-act="run-load-adv" data-v="' + r.loadAdvice + '">Utiliser ' + r.loadAdvice + " kg pour les séries suivantes</button>";
    return '<p class="small">' + msg + "</p>" + (btns ? '<div class="btn-row">' + btns + "</div>" : "");
  }

  function calPanel(x, lib, dr) {
    const p = x.pr || {}; if (dr.test || !(p.needsCal || p.check || p.state === "variant")) return "";
    const kind = p.state === "variant" ? "variant" : p.needsCal ? (p.state === "stale" ? "stale" : "cal") : "check";
    const title = { cal: "Calibration de cet exercice", stale: "Série de contrôle", variant: "Nouvelle variante : départ prudent", check: "Point de contrôle de la phase" }[kind];
    const spec = C().loadSpec(x.exId), nb = C().neighbours(x.exId), u = unitTxt(x.unit);
    if (x.cal) return '<div class="cal-panel done"><b>' + esc(title) + "</b>" + calResultHTML(x, x.cal) + "</div>";
    const how = (lib.how || []).slice(0, 2);
    const start = kind === "variant" ? "<b>Départ prudent :</b> " + (p.reps > 0 ? p.reps + u : "d'après ta variante plus facile") + " à la 1re série (calculé d'après ton niveau sur la variante plus facile) ; la suite s'ajuste d'après ton ressenti."
      : kind === "check" ? "<b>Contrôle :</b> fais ta 1re série normalement, avec une technique parfaite ; ton coach réévalue ton niveau pour cette phase."
        : spec && spec.mode === "req" && spec.s ? "<b>Difficulté de départ :</b> une charge que tu contrôles (repère : " + spec.s + " kg), ou la variante la plus facile si c'est trop dur."
          : "<b>Difficulté de départ :</b> la variante que tu maîtrises sans compensation ; si elle est trop dure, prends la variante plus facile.";
    const steps = [
      "<b>Démonstration :</b> regarde les photos et « Comment faire » plus bas.",
      how.length ? "<b>Points techniques :</b> " + how.map(esc).join(" ") : "",
      "<b>Matériel :</b> " + esc(lib.eq || "poids du corps") + ".", start,
      "<b>Une seule série</b> : seulement des " + (x.unit === "s" ? "secondes tenues proprement" : "répétitions propres") + ", arrête-toi dès que la technique se dégrade, jamais jusqu'à l'épuisement. Ce n'est <b>pas</b> un test maximal. Note ensuite la difficulté ressentie."
    ].filter(Boolean);
    const easy = nb.easier.map((id) => '<button type="button" class="secondary mini" data-act="run-swap-ask" data-to="' + esc(id) + '">Plus facile : ' + esc(E.byId[id].name) + "</button>").join("");
    const open = window.innerWidth > 700 ? " open" : "";
    return '<details class="cal-panel"' + open + "><summary><b>" + esc(title) + '</b> · <span class="muted">1 série propre, pas un maximum' + (open ? "" : " (touche pour les consignes)") + "</span></summary><ol>" + steps.map((t) => "<li>" + t + "</li>").join("") + "</ol>" + (lib.easy ? '<p class="small muted">Plus facile : ' + esc(lib.easy) + "</p>" : "") + (easy ? '<div class="btn-row">' + easy + "</div>" : "") + "</details>";
  }

  const segHTML = (label, cls, act, i, cur, arr, names, aria) => '<div><span class="seg-l">' + label + '</span><div class="seg ' + cls + '" role="radiogroup" aria-label="' + aria + '">' + arr.map((v) => '<button type="button" role="radio" aria-checked="' + (cur === v) + '" class="' + (cur === v ? "on" : "") + '" data-act="' + act + '" data-i="' + i + '" data-v="' + v + '">' + names[v] + "</button>").join("") + "</div></div>";

  function setRowHTML(dr, x, i, lt, spec) {
    const s = x.sets[i], timed = x.unit === "s", u = unitTxt(x.unit), p = x.pr || {};
    const badge = s.cal ? '<span class="pill">' + (p.state === "stale" ? "Contrôle" : "Calibration") + "</span>" : s.chk ? '<span class="pill">Point de contrôle</span>' : s.probe ? '<span class="pill">Nouvelle variante</span>' : "";
    if (s.done) {
      const sd = C().sides(x.unit, s), vt = sd ? (sd.sided ? "G " + sd.L + " · D " + sd.R : sd.L) + u : "–";
      return '<div class="set-row done" data-set="' + i + '"><div class="set-top"><b class="set-n">Série ' + (i + 1) + "</b>" + badge + '<span class="set-sum"><b>' + vt + "</b>" + (s.load ? " × " + s.load + " kg" : "") + " · " + C().FEEL_SHORT[s.feel || 3] + " · " + C().QUAL[s.quality || "clean"] + (s.incomplete ? " · interrompue" : "") + (s.pain ? " · douleur" : "") + '</span><button type="button" class="secondary mini" data-act="run-edit-set" data-i="' + i + '">Modifier</button></div></div>';
    }
    const prevS = lt && lt.sets.length ? lt.sets[i] || lt.sets[lt.sets.length - 1] : null;
    const known = p.reps > 0 && !(p.needsCal && !x.cal);
    const ph = known ? String(p.reps) : prevS && prevS.v != null && lt.unit === x.unit ? String(prevS.v) : "réel";
    const num = (f, label, step, pl) => "<label>" + label + '<input type="number" inputmode="' + (step === "1" ? "numeric" : "decimal") + '" min="0" step="' + step + '" data-f="' + f + '" value="' + (s[f] == null ? "" : s[f]) + '" placeholder="' + pl + '"></label>';
    let ins = x.per ? num(timed ? "secL" : "repsL", "Gauche" + (timed ? " (s)" : ""), "1", ph) + num(timed ? "secR" : "repsR", "Droite" + (timed ? " (s)" : ""), "1", ph) : num(timed ? "seconds" : "reps", timed ? "Durée (s)" : "Répétitions", "1", ph);
    if (spec && !dr.test) ins += num("load", "Charge · " + esc(spec.lbl), "0.5", spec.mode === "opt" ? "facultatif" : "kg");
    const goal = dr.test ? "maximum propre" : s.cal && !x.cal ? "calibration, pas un maximum" : known ? "objectif " + p.reps + u + (p.load > 0 ? " · " + p.load + " kg" : "") : "";
    const prev = prevS && lt.unit === x.unit ? '<span class="set-prev">Dernière fois : ' + valTxt(prevS) + (prevS.load ? "×" + prevS.load + " kg" : "") + "</span>" : "";
    return '<div class="set-row" data-set="' + i + '"><div class="set-top"><b class="set-n">Série ' + (i + 1) + "</b>" + badge + (goal ? '<span class="set-goal">' + esc(goal) + "</span>" : "") + prev + '</div><div class="set-ins">' + ins + "</div>" +
      segHTML("Difficulté ressentie", "feel", "run-feel", i, s.feel, [1, 2, 3, 4, 5], C().FEEL_SHORT, "Difficulté ressentie de la série " + (i + 1)) +
      segHTML("Exécution (répétitions propres seulement)", "q", "run-qual", i, s.quality, ["clean", "ok", "poor"], C().QUAL, "Qualité d'exécution de la série " + (i + 1)) +
      '<div class="set-foot"><div class="set-flags"><label><input type="checkbox" data-f="incomplete"' + (s.incomplete ? " checked" : "") + "> Série interrompue</label><label><input type=\"checkbox\" data-f=\"pain\"" + (s.pain ? " checked" : "") + '> Douleur / gêne</label></div><button type="button" class="primary mini" data-act="run-validate" data-i="' + i + '">' + MP.icon("check", 14) + " Valider</button></div></div>";
  }

  function renderRun() {
    const dr = draft(), host = MP.$("#run"); if (!dr || !host) return;
    const x = dr.ex[dr.idx], last = dr.idx === dr.ex.length - 1, lib = E.byId[x.exId] || {}, spec = C().loadSpec(x.exId);
    const chips = dr.ex.map((e, i) => { const n = e.sets.filter((s) => s.done).length; return '<button type="button" class="step ' + (i === dr.idx ? "cur" : "") + (n ? " has" : "") + '" data-act="run-goto" data-i="' + i + '" aria-label="Exercice ' + (i + 1) + " : " + esc(e.name) + (n ? ", " + n + " série(s) validée(s)" : "") + '">' + (i + 1) + (n ? " ✓" : "") + "</button>"; }).join("");
    const ph = dr.phase ? P.phases[dr.phase - 1] : null;
    const imgs = (lib.img || []).map((f, i) => '<figure><img src="' + imgSrc(f) + '" alt="' + esc(x.name + (i ? " : position d'arrivée" : " : position de départ")) + '" loading="lazy" onerror="this.closest(\'figure\').style.display=\'none\'"><figcaption>' + (i ? "Arrivée" : "Départ") + "</figcaption></figure>").join("");
    const lt = lastTime(x.exId);
    const rows = x.sets.map((_, i) => setRowHTML(dr, x, i, lt, spec)).join("");
    const rest = timer ? '<div class="restbar" id="restbar"><div class="row"><span>Repos</span><b id="restClock">' + fmtClock(Math.max(0, Math.ceil((timer.end - Date.now()) / 1000))) + '</b><button class="secondary mini" data-act="run-skiprest">Passer</button></div><div class="progress"><span id="restFill" style="width:' + (100 - ((timer.end - Date.now()) / 1000 / timer.total) * 100) + '%"></span></div></div>' : "";
    const warm = dr.idx === 0 && dr.warm && dr.warm.length ? '<details class="howto warm-up"' + (x.sets.some((s) => s.done) ? "" : " open") + "><summary>Échauffement (≈ 5 min) · à faire avant la première série</summary><ul>" + dr.warm.map((w) => "<li>" + esc(w) + "</li>").join("") + "</ul></details>" : "";
    const swapBtn = !dr.test && !x.sets.some((s) => s.done) ? '<button type="button" class="ghost mini" data-act="run-swap">Changer de variante</button>' : "";
    const pn = x.pr && x.pr.notes && x.pr.notes.length && !(x.pr.needsCal || x.pr.check || x.pr.state === "variant") ? '<p class="small muted coach-notes">' + x.pr.notes.map(esc).join(" ") + "</p>" : "";
    const tempoLine = !dr.test && x.pr && x.pr.tempo ? " · tempo : " + esc(x.pr.tempo) : "";
    host.innerHTML = '<div class="steps" role="group" aria-label="Exercices de la séance">' + chips + "</div>" + rest + hydraHTML(dr) + warm +
      '<div class="run-head"><div><span class="eyebrow">Exercice ' + (dr.idx + 1) + " sur " + dr.ex.length + "</span><h3>" + esc(x.name) + '</h3><div class="wrap mt-s">' + (x.opt ? '<span class="pill warn-pill">Facultatif : seulement si tu es bien récupéré</span>' : "") + (x.subFrom && E.byId[x.subFrom] ? '<span class="pill">Variante de « ' + esc(E.byId[x.subFrom].name) + " »</span>" : "") + '<span class="pill page">' + esc(x.group) + "</span>" + (lib.s && lib.s.length ? '<span class="pill">+ ' + esc(lib.s.join(", ")) + "</span>" : "") + "</div>" + (swapBtn ? '<div class="mt-s">' + swapBtn + "</div>" : "") + "</div></div>" +
      '<div class="run-plan"><b>Prévu :</b> ' + x.plannedSets + " série" + (x.plannedSets > 1 ? "s" : "") + " × " + esc(x.target) + " · repos " + x.rest + " s" + (ph && !dr.test ? " · " + esc(ph.rir) : "") + (dr.deload ? " · semaine allégée" : "") + '<br><b>Objectif du coach :</b> <span class="coach-goal">' + esc(goalNow(x)) + "</span>" + tempoLine + (lt && lt.unit === x.unit ? '<br><span class="last-time">Dernière fois (' + esc(D.fmt(lt.date, { day: "numeric", month: "short" })) + ") : <b>" + lt.sets.map((q) => valTxt(q) + (q.load ? "×" + q.load + " kg" : "")).join(" · ") + (x.unit === "s" ? " s" : " rép.") + "</b></span>" : "") + '<br><span class="muted small">Saisis ce que tu as réellement fait. Une série non validée n\'est pas enregistrée.</span></div>' + pn + (x.cue ? '<p class="cue">💡 ' + esc(x.cue) + "</p>" : "") + suggestHTML(x) +
      calPanel(x, lib, dr) +
      (imgs ? '<div class="frames">' + imgs + "</div>" + figNote(lib) : "") +
      (lib.how ? '<details class="howto"><summary>Comment faire · erreurs à éviter</summary><ol>' + lib.how.map((h) => "<li>" + esc(h) + "</li>").join("") + "</ol>" + (lib.err ? '<p class="small"><b>À éviter :</b></p><ul>' + lib.err.map((h) => "<li>" + esc(h) + "</li>").join("") + "</ul>" : "") + (lib.easy ? '<p class="small"><b>Plus facile :</b> ' + esc(lib.easy) + "</p>" : "") + whyHTML(lib, true) + "</details>" : "") +
      '<div class="sets">' + rows + '</div><div class="field mt-s"><label>Remarque sur cet exercice</label><textarea rows="2" data-f="note" placeholder="Technique, douleur, adaptation…">' + esc(x.note || "") + "</textarea></div>" +
      '<div class="actions"><button class="ghost" data-act="run-abandon">Abandonner</button><button class="secondary" data-act="run-pause">Mettre en pause</button><span class="spacer"></span><button class="secondary" data-act="run-prev"' + (dr.idx === 0 ? " disabled" : "") + ">Précédent</button>" + (last ? '<button class="primary" data-act="run-finish">Terminer la séance</button>' : '<button class="secondary" data-act="run-finish">Terminer maintenant</button><button class="primary" data-act="run-next">Exercice suivant</button>') + "</div>";
  }

  function validateSet(i) {
    const dr = draft(); if (!dr) return;
    const x = dr.ex[dr.idx], s = x.sets[i], timed = x.unit === "s";
    if (x.per) {
      const fl = timed ? "secL" : "repsL", fr = timed ? "secR" : "repsR";
      if (!(s[fl] > 0) || !(s[fr] > 0)) { MP.toast(timed ? "Indique la durée tenue de chaque côté, gauche et droite (en secondes)." : "Indique les répétitions de chaque côté, gauche et droite.", "error"); return; }
      s[fl] = Math.round(s[fl]); s[fr] = Math.round(s[fr]);
      if (timed) s.seconds = s.secL + s.secR; else s.reps = s.repsL + s.repsR;
    } else {
      const f = timed ? "seconds" : "reps";
      if (!(s[f] > 0)) { MP.toast(timed ? "Indique la durée réellement tenue (en secondes)." : "Indique le nombre de répétitions réellement effectuées.", "error"); return; }
      s[f] = Math.round(s[f]);
    }
    s.done = true;
    /* Calibration / point de contrôle / nouvelle variante : le résultat de cette 1re série ajuste l'objectif des séries suivantes. */
    if ((s.cal || s.chk || s.probe) && !s.pain && !dr.test) {
      const rs = C().calResult(x.exId, s, { phase: dr.phase || null, lo: x.reps[0], hi: x.reps[1] });
      if (rs) { x.cal = { est: rs.est, tgt: rs.tgt, state: rs.state, easier: rs.easier, harder: rs.harder, loadAdvice: rs.loadAdvice }; x.pr.reps = rs.tgt; }
    }
    MP.save();
    const allLast = dr.idx === dr.ex.length - 1 && x.sets.every((q) => q.done);
    if (!allLast) startRest(x.rest); else { timer = null; clearInterval(tickId); }
    renderRun();
  }

  /* Douleur ou gêne : on propose d'arrêter l'exercice, jamais de forcer. */
  function painAsk(i) {
    MP.confirm({ title: "Douleur ou gêne", message: "Ne force pas. Je te conseille d'arrêter cet exercice pour aujourd'hui : la douleur est notée et ton coach allégera la prochaine fois.", confirm: "Arrêter cet exercice", cancel: "Continuer prudemment" }).then((stop) => {
      const dr = draft(); if (!dr) return; const x = dr.ex[dr.idx], s = x.sets[i]; if (!s) return;
      if (!stop) { s.pain = true; MP.save(); return; }
      x.pain = true; s.pain = true;
      const has = x.per ? (x.unit === "s" ? s.secL > 0 && s.secR > 0 : s.repsL > 0 && s.repsR > 0) : (x.unit === "s" ? s.seconds : s.reps) > 0;
      if (has) validateSet(i); else s.pain = false;
      x.sets.forEach((q) => { if (!q.done) q.pain = false; });
      MP.save(); timer = null; clearInterval(tickId);
      MP.toast("Exercice arrêté : douleur notée, rien n'est forcé.");
      if (dr.idx < dr.ex.length - 1) dr.idx++; MP.save(); renderRun();
    });
  }

  /* ---------- Variantes ---------- */
  function swapOpen() {
    const dr = draft(); if (!dr) return; const x = dr.ex[dr.idx], lib = E.byId[x.exId], nb = C().neighbours(x.exId);
    if (x.sets.some((s) => s.done)) { MP.toast("Change de variante avant la première série de l'exercice.", "error"); return; }
    const btn = (id, tag) => '<button type="button" class="ex-card" data-act="run-swap-ask" data-to="' + esc(id) + '" data-modal-close>' + thumb(E.byId[id]) + '<span class="ex-card-body"><b>' + esc(E.byId[id].name) + "</b><small>" + tag + " · " + esc(rangeText(E.byId[id])) + "</small></span></button>";
    const seen = {}; seen[x.exId] = 1; let out = "";
    const add = (title, ids, tag) => { ids = ids.filter((id) => !seen[id] && E.byId[id] && !E.byId[id].unavailable); ids.forEach((id) => (seen[id] = 1)); if (ids.length) out += "<h3>" + title + '</h3><div class="ex-grid">' + ids.map((id) => btn(id, tag)).join("") + "</div>"; };
    add("Plus facile", nb.easier, "plus facile"); add("Plus difficile", nb.harder, "plus difficile");
    if (x.subFrom) add("Exercice d'origine du programme", [x.subFrom], "d'origine");
    add("Alternatives avec ton matériel", lib.alt || [], "alternative");
    MP.modal.open({ title: "Changer de variante", cls: "modal-lg", html: '<p class="muted small">« ' + esc(x.name) + " » : " + esc(lib.easy ? "plus facile = " + lib.easy : "choisis une variante maîtrisable") + ". Chaque exercice a son propre profil : une nouvelle variante démarre prudemment (jamais considérée comme équivalente).</p>" + (out || '<p class="muted">Aucune variante enregistrée pour cet exercice.</p>') });
  }
  function swapAsk(toId) {
    const dr = draft(); if (!dr) return; const x = dr.ex[dr.idx], e = E.byId[toId];
    if (!e || toId === x.exId) return;
    if (x.sets.some((s) => s.done)) { MP.toast("Change de variante avant la première série de l'exercice.", "error"); return; }
    const perm = !dr.free && !dr.test;
    MP.modal.open({ title: "Changer de variante", cls: "modal-sm", html: "<p>Remplacer <b>" + esc(x.name) + "</b> par <b>" + esc(e.name) + "</b> ?</p>" + (E.byId[toId].easy ? '<p class="small muted">Plus facile que celle-ci : ' + esc(E.byId[toId].easy) + "</p>" : "") + '<div class="btn-col mt">' + '<button type="button" class="primary" data-act="run-swap-do" data-to="' + esc(toId) + '" data-perm="0" data-modal-close>Cette séance seulement</button>' + (perm ? '<button type="button" class="secondary" data-act="run-swap-do" data-to="' + esc(toId) + '" data-perm="1" data-modal-close>Pour la suite aussi (dans mon programme)</button>' : "") + '<button type="button" class="ghost" data-modal-close>Annuler</button></div>' });
  }
  function swapDo(toId, perm) {
    const dr = draft(); if (!dr) return; const x = dr.ex[dr.idx], e = E.byId[toId]; if (!e || x.sets.some((s) => s.done)) return;
    const origin = x.subFrom || x.exId, pr = C().prescribe(toId, { phase: dr.phase || null, lo: e.reps[0], hi: e.reps[1], deload: dr.deload, test: false, date: dr.date });
    const sets = x.plannedSets; pr.sets = sets;
    const nx = newEx({ exId: toId, name: e.name, group: e.m, unit: e.unit, per: !!e.per, reps: e.reps, target: rangeText(e), rest: e.rest, cue: "", opt: x.opt, sets, pr, subFrom: toId === origin ? null : origin }, false, dr.date, dr.phase);
    dr.ex[dr.idx] = nx;
    if (perm && !dr.free) C().setSub(origin, toId);
    MP.save(); renderRun(); MP.toast(perm && !dr.free ? "Variante adoptée pour la suite" : "Variante changée pour cette séance");
  }
  function subNext(toId) {
    const dr = draft(); if (!dr || !E.byId[toId]) return; const x = dr.ex[dr.idx];
    C().setSub(x.subFrom || x.exId, toId); MP.toast("« " + E.byId[toId].name + " » sera proposée dès la prochaine séance");
  }
  function loadAdvice(v) {
    const dr = draft(); if (!dr) return; const x = dr.ex[dr.idx];
    x.sets.forEach((s) => { if (!s.done) s.load = v; }); x.pr.load = v; MP.save(); renderRun();
  }

  function finishRun() {
    const dr = draft(); if (!dr) return;
    const done = dr.ex.reduce((a, e) => a + e.sets.filter((s) => s.done).length, 0), painOnly = dr.ex.some((e) => e.pain);
    if (!done && !painOnly) { MP.confirm({ title: "Aucune série enregistrée", message: "Tu n'as validé aucune série : la séance ne sera pas ajoutée à l'historique. L'abandonner ?", danger: true, confirm: "Abandonner la séance" }).then((ok) => { if (ok) discardDraft(); }); return; }
    const elapsed = Math.round((dr.activeMs + (dr.openedAt ? Date.now() - dr.openedAt : 0)) / 1000);
    const reps = dr.ex.reduce((a, e) => a + e.sets.reduce((b, s) => b + (s.done && e.unit !== "s" ? s.reps || 0 : 0), 0), 0);
    MP.form({ title: "Bilan de la séance", submit: "Enregistrer la séance",
      intro: "<b>" + done + " série(s)</b> validée(s) · " + reps + " répétition(s) · " + Math.max(1, Math.round(elapsed / 60)) + " min. Seuls tes chiffres réels sont enregistrés ; ton coach en déduit la prochaine séance.",
      fields: [
        { name: "energy", label: "Ressenti général de la séance (1 à 10, facultatif)", type: "number", min: 1, max: 10, step: 1 },
        { name: "note", label: "Remarque", type: "textarea", value: "", placeholder: "Comment s'est passée la séance ?" }
      ],
      onSubmit(v) { saveWorkout(dr, elapsed, v); return false; } });
  }

  const outSet = (e, s, i) => {
    const o = { n: i + 1, reps: e.unit === "s" ? null : s.reps, seconds: e.unit === "s" ? s.seconds : null, load: s.load || null, effort: s.effort || null, feel: s.feel || 3, quality: s.quality || "clean" };
    if (s.feelDef) o.feelDef = true;
    if (e.per) { if (e.unit === "s") { o.secL = s.secL; o.secR = s.secR; } else { o.repsL = s.repsL; o.repsR = s.repsR; } }
    ["incomplete", "pain", "cal", "chk", "probe"].forEach((k) => { if (s[k]) o[k] = true; });
    return o;
  };

  function saveWorkout(dr, elapsed, v) {
    C().ensure();
    const w = { id: MP.uid(), date: dr.date, startedAt: new Date(dr.startedAt).toISOString(), endedAt: new Date().toISOString(), durationSec: elapsed, waterMl: dr.water || 0, programDay: dr.day, programStart: dr.programStart, phase: dr.phase, templateKey: dr.key, title: dr.title, occKey: dr.occKey || null, focus: dr.focus, test: dr.test, free: dr.free, deload: dr.deload, energy: v.energy ? Math.round(v.energy) : null, note: v.note || "",
      exercises: dr.ex.map((e) => {
        const o = { id: e.exId, name: e.name, group: e.group, unit: e.unit, per: e.per, plannedSets: e.plannedSets, target: e.reps || null, targetText: e.target, note: e.note || "", sets: e.sets.map((s, i) => (s.done ? outSet(e, s, i) : null)).filter(Boolean) };
        const p = e.pr || {}; o.presc = { sets: e.plannedSets, reps: p.reps || null, lo: e.reps ? e.reps[0] : null, hi: e.reps ? e.reps[1] : null, load: p.load || null, tempo: p.tempoStage || 0, state: p.state || null };
        if (e.subFrom) o.subFrom = e.subFrom; if (e.pain) o.pain = true;
        return o;
      }) };
    MP.db.workouts.push(w);
    let res = []; try { res = C().learnWorkout(w); } catch (err) { console.error(err); }
    res.forEach((r) => { const e = w.exercises.find((q) => q.id === r.id), pr = C().get(r.id); if (e && pr) e.coach = { cat: r.cat, notes: r.notes, tgt: pr.tgt, load: pr.load, est: pr.est, first: !!r.first }; });
    let occ = null; if (dr.occKey) occ = MP.agenda.find(dr.occKey); if (!occ && dr.day) occ = openOccFor(dr.day);
    if (occ && !occ.closed) MP.agenda.close(occ, "Terminée");
    S().draft = null; clearInterval(tickId); timer = null; MP.save(); MP.modal.closeAll(); MP.toast("Séance enregistrée"); MP.refresh();
    bilanOpen(w.id);
  }
  function discardDraft() { S().draft = null; clearInterval(tickId); timer = null; MP.save(); MP.modal.closeAll(); MP.toast("Séance abandonnée"); MP.refresh(); }

  /* ---------- Bilan de fin de séance ---------- */
  const CAT = { ok: ["Bien dosée", "ok"], easy: ["Plus facile que prévu", "up"], veryEasy: ["Très facile", "up"], hard: ["Plus difficile que prévu", "down"], tooHard: ["Trop difficile", "down"], technique: ["Technique à consolider", "down"], pain: ["Douleur signalée", "down"], deload: ["Séance allégée", "ok"] };
  const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
  function setsLine(e) {
    const lib = E.byId[e.id] || {}, unit = e.unit || lib.unit;
    const parts = e.sets.map((s) => { const sd = C().sides(unit, s); return sd ? (sd.sided ? "G" + sd.L + "/D" + sd.R : sd.L) : "–"; });
    const loads = e.sets.map((s) => s.load).filter((l) => l > 0);
    return parts.join(" · ") + (unit === "s" ? " s" : " rép.") + (loads.length ? " · " + Math.max.apply(null, loads) + " kg" : "");
  }
  function bilanInner(w) {
    const exs = w.exercises.filter((e) => e.sets.length || e.pain);
    const nSets = exs.reduce((a, e) => a + e.sets.length, 0), reps = exs.reduce((a, e) => a + (e.unit === "s" ? 0 : e.sets.reduce((b, s) => b + (s.reps || 0), 0)), 0);
    const rows = exs.map((e) => {
      const lib = E.byId[e.id] || {}, unit = e.unit || lib.unit, c = e.coach || {}, cat = CAT[c.cat] || CAT.ok;
      const vals = e.sets.map((s) => C().weak(unit, s, !!lib.per)).filter((v) => v != null), prev = C().lastSession(e.id, w.id);
      let cmp;
      if (!e.sets.length) cmp = "Exercice arrêté (douleur ou gêne)";
      else if (!prev) cmp = "Première fois : c'est ton point de départ";
      else { const d = mean(vals) - mean(prev.sets.map((q) => q.v).filter((v) => v != null)); cmp = d > 0.4 ? "▲ +" + (Math.round(d * 10) / 10) + (unit === "s" ? " s" : " rép.") + " en moyenne vs la dernière fois" : d < -0.4 ? "▼ " + (Math.round(d * 10) / 10) + (unit === "s" ? " s" : " rép.") + " en moyenne vs la dernière fois" : "= identique à la dernière fois"; }
      const pr = C().get(e.id), nextTxt = c.tgt != null ? "Prochaine fois : <b>" + c.tgt + (unit === "s" ? " s" : " rép.") + (lib.per ? " par côté" : "") + "</b>" + (c.load > 0 ? " · " + c.load + " kg" : "") : "";
      const sg = pr && pr.suggest && pr.suggest.kind === "sets+" ? '<button type="button" class="secondary mini" data-act="coach-accept" data-id="' + esc(e.id) + '">Ajouter 1 série</button>' : pr && pr.suggest && pr.suggest.to && E.byId[pr.suggest.to] ? '<button type="button" class="secondary mini" data-act="coach-accept" data-id="' + esc(e.id) + '">' + (pr.suggest.kind === "variant+" ? "Passer à" : "Essayer") + " « " + esc(E.byId[pr.suggest.to].name) + " »</button>" : "";
      const later = sg ? '<button type="button" class="ghost mini" data-act="coach-later" data-id="' + esc(e.id) + '">Plus tard</button>' : "";
      return '<div class="bilan-row ' + cat[1] + '"><div class="row wrap"><b>' + esc(e.name) + '</b><span class="pill bilan-' + cat[1] + '">' + cat[0] + "</span></div>" + (e.sets.length ? '<div class="small">' + setsLine(e) + "</div>" : "") + '<div class="small muted">' + cmp + "</div>" + (c.notes && c.notes.length ? '<ul class="small bilan-notes">' + c.notes.map((n) => "<li>" + esc(n) + "</li>").join("") + "</ul>" : "") + (nextTxt ? '<div class="small">' + nextTxt + "</div>" : "") + (sg ? '<div class="btn-row mt-s">' + sg + later + "</div>" : "") + "</div>";
    }).join("");
    const up = exs.filter((e) => e.coach && (e.coach.cat === "easy" || e.coach.cat === "veryEasy")).map((e) => e.name), down = exs.filter((e) => e.coach && ["hard", "tooHard", "technique", "pain"].indexOf(e.coach.cat) >= 0).map((e) => e.name);
    return '<p class="muted small">' + esc(w.title) + " · " + nSets + " série(s) · " + reps + " répétition(s) · " + Math.max(1, Math.round((w.durationSec || 0) / 60)) + " min</p>" +
      (up.length || down.length ? '<div class="note small">' + (up.length ? "<b>Devient plus facile :</b> " + up.map(esc).join(", ") + ". " : "") + (down.length ? "<b>Plus difficile que prévu / à consolider :</b> " + down.map(esc).join(", ") + "." : "") + "</div>" : "") +
      '<div class="bilan-list">' + (rows || '<p class="muted">Rien à analyser.</p>') + '</div><p class="tiny faint mt">Les ajustements sont des repères calculés à partir de tes chiffres réels : si quelque chose te semble faux, garde ta technique propre et ignore-les. Aucun exercice n\'est poussé à l\'échec.</p><div class="actions"><span class="spacer"></span><button type="button" class="primary" data-modal-close>Fermer</button></div>';
  }
  let bilanId = null;
  function bilanOpen(id) {
    const w = MP.db.workouts.find((q) => q.id === id); if (!w) return;
    bilanId = id;
    MP.modal.open({ title: "Bilan de la séance", cls: "modal-lg", noFocus: true, html: '<div id="bilan">' + bilanInner(w) + "</div>" });
  }
  function bilanRefresh() { const w = MP.db.workouts.find((q) => q.id === bilanId), h = MP.$("#bilan"); if (h && w) h.innerHTML = bilanInner(w); }

  /* ---------- Démarrage / organisation du programme ---------- */
  function startForm(restart) {
    MP.form({ title: restart ? "Recommencer le programme" : "Commencer le programme de 100 jours", submit: restart ? "Recommencer" : "Commencer",
      intro: "Le jour 1 est une séance d'évaluation : un effort maximal propre par exercice, à comparer avec le jour 100." + (restart ? " Tes séances déjà enregistrées sont conservées." : ""),
      fields: [{ name: "date", label: "Date du jour 1", type: "date", value: D.today(), required: true }],
      onSubmit(v) {
        if (v.date < D.today()) return "Choisis aujourd'hui ou une date à venir.";
        if (v.date > D.add(D.today(), 60)) return "Choisis une date dans les 60 prochains jours.";
        MP.db.settings.programStart = v.date; MP.save(); MP.toast("Programme lancé : jour 1 le " + D.fmt(v.date)); MP.refresh();
      } });
  }

  function planForm(phase) {
    const keys = Object.keys(P.templates).filter((k) => k.indexOf("P" + phase.n) === 0 && !P.templates[k].legacy);
    const cur = planMap(phase.n, D.today()), opts = [{ value: "", label: "Récupération" }].concat(keys.map((k) => ({ value: k, label: P.templates[k].name })));
    MP.form({ title: "Mes jours · phase " + phase.n + " · " + phase.name, submit: "Enregistrer",
      intro: "Choisis la séance de chaque jour de la semaine. Le changement s'applique à partir d'aujourd'hui ; les jours passés ne bougent pas. Garde au moins un jour de repos entre deux séances qui sollicitent les mêmes muscles.",
      fields: D.DAYS.map((d, i) => ({ name: "w" + i, label: d, type: "select", options: opts, value: cur[i] || "" })),
      extra: [{ label: "Rétablir le programme par défaut", cls: "ghost", onClick(_v, rec) { S().weekPlan[phase.n] = (S().weekPlan[phase.n] || []).filter((x) => x.from < D.today()); MP.save(); MP.modal.close(rec); MP.toast("Programme par défaut rétabli"); MP.refresh(); } }],
      onSubmit(v) {
        const map = {}; let n = 0; D.DAYS.forEach((_, i) => { if (v["w" + i]) { map[i] = v["w" + i]; n++; } });
        if (!n) return "Garde au moins un jour d'entraînement.";
        const used = Object.keys(map).map((k) => map[k]); if (new Set(used).size !== used.length) return "Chaque séance ne peut être placée qu'un seul jour par semaine.";
        const list = (S().weekPlan[phase.n] || []).filter((x) => x.from !== D.today()); list.push({ from: D.today(), map }); S().weekPlan[phase.n] = list;
        MP.save(); MP.toast("Jours d'entraînement enregistrés"); MP.refresh();
      } });
  }

  /* ---------- Exercices ---------- */
  const doseText = (e) => (e.unit === "s" ? "2–3 séries × " : "2–3 séries × ") + rangeText(e) + " · repos " + e.rest + " s";
  const thumb = (e, cls) => e && e.img && e.img.length ? '<img class="' + (cls || "thumb") + '" src="' + imgSrc(e.img[0]) + '" alt="" loading="lazy" onerror="this.style.visibility=\'hidden\'">' : '<span class="' + (cls || "thumb") + ' ph" aria-hidden="true">' + MP.icon("dumbbell", 22) + "</span>";
  /* Pourquoi cet exercice : justification, niveau de preuve et sources réellement consultées (bibliothèque étendue 1.6.0). */
  function whyHTML(e, compact) {
    if (!e || !e.why) return "";
    const lab = E.proofLabels && E.proofLabels[e.proof] ? '<span class="pill proof-' + esc(e.proof) + '">' + esc(E.proofLabels[e.proof]) + "</span>" : "";
    const src = (e.ev || []).map((k) => (E.sources || {})[k]).filter(Boolean).map((x) => '<a href="' + esc(x.u) + '" target="_blank" rel="noopener">' + esc(x.t) + "</a>");
    return '<div class="why-box"><b>Pourquoi cet exercice</b><p class="small">' + esc(e.why) + "</p>" + lab + (src.length && !compact ? '<ul class="src-list">' + src.map((x) => "<li>" + x + "</li>").join("") + "</ul>" : "") + "</div>";
  }
  const figNote = (e) => (e && e.fig ? '<p class="tiny faint">' + esc(e.fig) + "</p>" : "");

  /* Exercices du programme actuel (pour proposer « adopter cette variante dans mon programme »). */
  const programIds = () => { const o = {}; Object.keys(P.templates).forEach((k) => { const t = P.templates[k]; if (!t.legacy && k !== "TEST") t.ex.forEach((en) => (o[typeof en === "string" ? en : en.id] = 1)); }); return o; };

  /* Profil individuel de l'exercice : niveau estimé, objectif, charge, historique de calibration, dernières séries. */
  function profileHTML(id) {
    const e = E.byId[id], pr = C().get(id), u = unitTxt(e.unit), per = e.per ? " par côté" : "", lt = C().lastSession(id);
    let h = '<h3 class="mt">Ton profil sur cet exercice</h3><div class="note profile-box">';
    if (!pr || pr.est == null) {
      const nb = C().neighbours(id).easier.map((n) => C().get(n)).filter((p) => p && p.est);
      h += "Pas encore de donnée : une série de calibration pendant ta prochaine séance estimera ton niveau (jamais un test maximal)." + (nb.length ? " Ton niveau sur la variante plus facile servira de départ prudent." : "");
    } else {
      const rows = [["Niveau estimé", "≈ " + Math.round(pr.est) + u + per + " propres"], ["Objectif actuel", (pr.tgt || "?") + u + per], ["Séances enregistrées", String(pr.sessions || 0)]];
      if (pr.load > 0) rows.push(["Charge actuelle", pr.load + " kg"]);
      if (pr.tempo) rows.push(["Tempo", C().tempoText(id, pr.tempo, e.unit === "s")]);
      if (pr.extraSets) rows.push(["Séries", "+ " + pr.extraSets + " série (acceptée)"]);
      if (pr.lastDate) rows.push(["Dernière séance", D.fmt(pr.lastDate, { day: "numeric", month: "long", year: "numeric" })]);
      h += '<dl class="ex-facts">' + rows.map((r) => "<dt>" + esc(r[0]) + "</dt><dd>" + esc(r[1]) + "</dd>").join("") + "</dl>";
      if (pr.pain) h += '<p class="small warn-note">Douleur signalée le ' + esc(D.fmt(pr.pain.date, { day: "numeric", month: "long" })) + " : charge et objectif allégés jusqu'à deux séances sans douleur.</p>";
      if (pr.suggest && (pr.suggest.to || pr.suggest.kind === "sets+")) h += '<p class="small">💡 ' + (pr.suggest.kind === "sets+" ? "Le coach propose 1 série en plus (facultatif)." : (pr.suggest.kind === "variant+" ? "Prêt pour : " : "Proposition plus accessible : ") + "<b>" + esc(E.byId[pr.suggest.to].name) + "</b>") + " (" + esc(pr.suggest.why) + ").</p>";
    }
    if (lt && lt.sets.length) h += '<p class="small mt-s"><b>Dernière séance</b> (' + esc(D.fmt(lt.date, { day: "numeric", month: "short" })) + ") : " + lt.sets.map((q) => valTxt(q) + (q.load ? "×" + q.load + " kg" : "") + (q.feel ? " (" + C().FEEL_SHORT[q.feel].toLowerCase() + ")" : "")).join(" · ") + (e.unit === "s" ? " s" : " rép.") + "</p>";
    if (pr && pr.cals && pr.cals.length) h += '<details class="howto"><summary>Historique de calibration (' + pr.cals.length + ")</summary><ul>" + pr.cals.slice(-6).reverse().map((c) => "<li>" + esc(D.fmt(c.d, { day: "numeric", month: "short" })) + " · " + esc(c.src) + " : " + (c.L != null ? "G " + c.L + " / D " + c.R : c.v) + u + (c.load ? " × " + c.load + " kg" : "") + " → niveau ≈ " + Math.round(c.est) + "</li>").join("") + "</ul></details>";
    return h + "</div>";
  }

  function variantsHTML(id) {
    const nb = C().neighbours(id), root = C().rootOf(id), inProg = programIds()[root], sub = MP.db.sport.subs && MP.db.sport.subs[root];
    const chip = (t, label) => { const q = E.byId[t]; return '<div class="var-line"><button type="button" class="chip" data-act="sport-ex" data-id="' + esc(t) + '">' + esc(q.name) + "</button>" + (inProg ? '<button type="button" class="secondary mini" data-act="sport-sub" data-from="' + esc(id) + '" data-to="' + esc(t) + '">' + label + "</button>" : "") + "</div>"; };
    let h = "";
    if (nb.easier.length) h += "<h3 class=\"mt\">Variantes plus faciles pour ton matériel</h3>" + nb.easier.map((t) => chip(t, "Adopter dans mon programme")).join("");
    if (nb.harder.length) h += "<h3 class=\"mt\">Variantes plus difficiles</h3>" + nb.harder.map((t) => chip(t, "Adopter dans mon programme")).join("") + '<p class="tiny faint">Ne passe à plus difficile que si la technique est maîtrisée : une variante plus dure ne remplace jamais une technique propre.</p>';
    if (root !== id && sub === id) h += '<p class="mt-s"><button type="button" class="secondary mini" data-act="sport-sub" data-from="' + esc(id) + '" data-to="' + esc(root) + '">Revenir à « ' + esc(E.byId[root].name) + " » (exercice d'origine)</button></p>";
    return h;
  }

  function openExercise(id) {
    const e = E.byId[id]; if (!e) return;
    const imgs = (e.img || []).map((f, i) => '<figure><img src="' + imgSrc(f) + '" alt="' + esc(e.name + (i ? " : position d'arrivée" : " : position de départ")) + '" loading="lazy" onerror="this.closest(\'figure\').style.display=\'none\'"><figcaption>' + (i ? "Position d'arrivée" : "Position de départ") + "</figcaption></figure>").join("");
    const alts = (e.alt || []).filter((a) => E.byId[a]).map((a) => '<button class="chip" data-act="sport-ex" data-id="' + a + '">' + esc(E.byId[a].name) + "</button>").join("");
    const pr = C().get(id), spec = C().loadSpec(id);
    const loadTxt = spec ? (spec.mode === "opt" ? "facultative, légère" : "à calibrer") + " (repère " + (spec.s || spec.st) + " kg, par paliers de " + spec.st + " kg, jusqu'à " + spec.cap + " kg " + spec.lbl.replace(/^kg\s*/, "").replace(/^\(/, "").replace(/\)$/, "") + ")" : "poids du corps";
    MP.modal.open({ title: e.name, cls: "modal-lg", html: '<div class="ex-detail">' + (e.unavailable ? '<p class="note warn-note">' + esc(e.unavailable) + "</p>" : "") + '' + (imgs ? '<div class="frames">' + imgs + "</div>" + figNote(e) : '<p class="note small">Pas de photo pour cet exercice : suis la description ci-dessous.</p>') + '<div class="wrap mt-s"><span class="pill page">' + esc(e.m) + "</span>" + e.s.map((s) => '<span class="pill">' + esc(s) + "</span>").join("") + '<span class="pill">Niveau : ' + esc(e.lvl) + '</span></div><dl class="ex-facts"><dt>Matériel</dt><dd>' + esc(e.eq) + "</dd><dt>Indicatif</dt><dd>" + esc(doseText(e)) + "</dd><dt>Tempo</dt><dd>" + esc(C().tempoText(id, pr ? pr.tempo : 0, e.unit === "s")) + "</dd><dt>Charge recommandée</dt><dd>" + esc(loadTxt) + "</dd></dl><h3>Exécution</h3><ol>" + e.how.map((h) => "<li>" + esc(h) + "</li>").join("") + "</ol><h3>Erreurs à éviter</h3><ul>" + e.err.map((h) => "<li>" + esc(h) + "</li>").join("") + '</ul><div class="grid cols2"><div class="note"><b>Variante plus facile</b><br>' + esc(e.easy) + '</div><div class="note"><b>Variante plus difficile</b><br>' + esc(e.hard) + "</div></div>" + profileHTML(id) + variantsHTML(id) + (alts ? '<h3 class="mt">Alternatives</h3><div class="chips">' + alts + "</div>" : "") + whyHTML(e) + '<p class="tiny faint mt">Images (quand il y en a) : free-exercise-db (domaine public) ; certaines photos montrent un autre matériel (haltère, banc) : suis toujours la description écrite, adaptée à ton matériel. Les dosages sont des repères généraux, pas des prescriptions : choisis une variante maîtrisable et arrête en cas de douleur.</p></div>' });
  }

  function libraryHTML() {
    const g = ui.group, q = ui.q.toLowerCase();
    let prim = E.list.filter((e) => e.m === g), sec = E.list.filter((e) => e.m !== g && e.s.indexOf(g) >= 0);
    if (q) { const f = (e) => (e.name + " " + e.m + " " + e.s.join(" ") + " " + e.eq).toLowerCase().indexOf(q) >= 0; prim = prim.filter(f); sec = sec.filter(f); }
    const secCount = {}; prim.forEach((e) => e.s.forEach((s) => (secCount[s] = (secCount[s] || 0) + 1)));
    const secChips = Object.keys(secCount).sort((a, b) => secCount[b] - secCount[a]).map((s) => AN.GROUPS.indexOf(s) >= 0 ? '<button class="chip" data-act="sport-group" data-g="' + esc(s) + '">' + esc(s) + "</button>" : '<span class="pill">' + esc(s) + "</span>").join(" ");
    const shown = {}; prim.concat(sec).forEach((e) => (shown[e.id] = true));
    const alts = []; prim.forEach((e) => (e.alt || []).forEach((a) => { if (E.byId[a] && !shown[a] && !E.byId[a].unavailable && alts.indexOf(a) < 0) alts.push(a); }));
    const card = (e, tag) => '<button type="button" class="ex-card" data-act="sport-ex" data-id="' + e.id + '">' + thumb(e) + '<span class="ex-card-body"><b>' + esc(e.name) + '</b><small>' + esc(e.lvl) + " · " + esc(rangeText(e)) + " · repos " + e.rest + " s</small>" + (tag ? '<small class="faint">' + tag + "</small>" : "") + (e.unavailable ? '<small class="warn">Non réalisable avec ton matériel</small>' : "") + "</span></button>";
    const note = g === "Biceps" ? '<p class="small muted">Les avant-bras travaillent avec les exercices de biceps et de traction.</p>' : "";
    return '<div class="card mt"><div class="card-head"><div><span class="eyebrow">' + (ui.region ? esc(AN.frName(ui.region)) : "Groupe musculaire") + "</span><h2>" + esc(g) + '</h2></div><span class="pill page">' + prim.length + " exercice" + (prim.length > 1 ? "s" : "") + '</span></div>' + note +
      (secChips ? '<p class="small muted mt-s">Muscles secondaires sollicités avec ce groupe :</p><div class="chips">' + secChips + "</div>" : "") +
      (prim.length ? '<div class="ex-grid mt-s">' + prim.map((e) => card(e)).join("") + "</div>" : '<div class="empty mt-s">Aucun exercice principal pour ce filtre.</div>') +
      (sec.length ? '<h3 class="mt">Aussi sollicité en secondaire</h3><div class="ex-grid mt-s">' + sec.map((e) => card(e, "Principal : " + esc(e.m))).join("") + "</div>" : "") +
      (alts.length ? '<h3 class="mt">Alternatives proposées</h3><div class="chips mt-s">' + alts.map((a) => '<button class="chip" data-act="sport-ex" data-id="' + a + '">' + esc(E.byId[a].name) + "</button>").join("") + "</div>" : "") + "</div>";
  }

  function mapHTML() {
    return '<div class="card"><div class="card-head"><div><h2>Carte musculaire</h2><p class="muted small">Touche un muscle, face avant ou face arrière, pour voir ses exercices. Le groupe est en bleu clair, la zone choisie en bleu soutenu.</p></div></div><div class="chips" role="group" aria-label="Groupes musculaires">' + AN.GROUPS.map((g) => '<button class="chip ' + (ui.group === g ? "active" : "") + '" data-act="sport-group" data-g="' + esc(g) + '" aria-pressed="' + (ui.group === g) + '">' + esc(g) + "</button>").join("") + '</div><div class="anat-wrap"><div class="anat-labels"><span>Face avant</span><span>Face arrière</span></div>' + AN.svg({ group: ui.group, selected: ui.sel }) + '</div><input class="search" type="search" placeholder="Filtrer les exercices (nom, matériel…)" value="' + esc(ui.q) + '" data-input="sport-search" aria-label="Filtrer les exercices"><p class="tiny faint mt-s">Modèle anatomique : <a href="https://github.com/emmorts/body-muscles" target="_blank" rel="noopener">Body Muscles</a> (Ivan Vulović, maintenu par emmorts, Apache-2.0). Images d\'exercices : <a href="https://github.com/yuhonas/free-exercise-db" target="_blank" rel="noopener">free-exercise-db</a> (domaine public).</p></div>';
  }

  /* ---------- Pages ---------- */
  function draftCard() {
    const dr = draft(); if (!dr) return "";
    const n = dr.ex.reduce((a, e) => a + e.sets.filter((s) => s.done).length, 0), tot = dr.ex.reduce((a, e) => a + e.plannedSets, 0);
    return '<div class="card accent draft-card"><div class="row wrap"><div><span class="eyebrow">Séance en cours</span><h2>' + esc(dr.title) + '</h2><p class="muted small">' + n + " série(s) validée(s) sur " + tot + ' prévues. Rien n\'est perdu : tu peux reprendre quand tu veux.</p></div><div class="btn-row"><button class="primary" data-act="run-resume">' + MP.icon("play", 16) + ' Reprendre</button><button class="ghost" data-act="run-abandon-out">Abandonner</button></div></div></div>';
  }

  function itemsList(items) {
    return '<div class="stack">' + items.map((it, i) => { const e = E.byId[it.exId], p = it.pr || {}; const tags = (p.needsCal ? ' <span class="pill">à calibrer</span>' : p.state === "variant" ? ' <span class="pill">nouvelle variante</span>' : "") + (p.check ? ' <span class="pill">contrôle</span>' : "") + (it.subFrom ? ' <span class="pill">variante choisie</span>' : ""); return '<button type="button" class="item ex-line" data-act="sport-ex" data-id="' + it.exId + '">' + thumb(e, "thumb sm") + '<span class="ex-line-body"><span class="item-title">' + (i + 1) + ". " + esc(it.name) + (it.opt ? ' <span class="pill warn-pill">facultatif</span>' : "") + tags + '</span><span class="item-sub">' + it.sets + " série" + (it.sets > 1 ? "s" : "") + " × " + esc(it.goal || it.target) + " · repos " + it.rest + " s</span></span></button>"; }).join("") + "</div>";
  }

  /* Détails d'une séance du nouveau programme : muscles, échauffement, conseils de technique. */
  const pills = (a, cls) => (a || []).map((m) => '<span class="pill ' + (cls || "") + '">' + esc(m) + "</span>").join("");
  function musclesHTML(s) {
    const m = s.tpl && s.tpl.muscles; if (!m) return "";
    return '<div class="muscles"><span class="small muted">Muscles principaux</span><div class="wrap">' + pills(m.main, "page") + "</div>" + (m.sec && m.sec.length ? '<span class="small muted">Secondaires</span><div class="wrap">' + pills(m.sec) + "</div>" : "") + "</div>";
  }
  const listDetails = (title, arr) => (arr && arr.length ? '<details class="howto"><summary>' + esc(title) + "</summary><ul>" + arr.map((t) => "<li>" + esc(t) + "</li>").join("") + "</ul></details>" : "");
  const sessionExtras = (s) => (s.tpl ? listDetails("Échauffement (≈ 5 min)", s.tpl.warm) + listDetails("Conseils de technique pour cette séance", s.tpl.tips) : "");

  /* Semaine en cours, lundi à dimanche : séance prévue ou jour de repos, état, accès au détail. */
  function weekStrip() {
    const t = D.today(), mon = D.add(t, -D.weekday(t));
    const cells = D.SHORT.map((nm, i) => {
      const date = D.add(mon, i), n = dayNumber(date), s = n != null && n >= 1 && n <= P.days ? sessionFor(n) : null, cur = date === t;
      if (!s) return '<div class="wk-cell wk-none' + (cur ? " wk-cur" : "") + '"><small>' + nm + "</small><b>–</b><i></i></div>";
      const st = dayStatus(n), mark = { done: "✓", missed: "✗", ignored: "–", moved: "↷" }[st] || "";
      const tag = s.rest ? "REPOS" : s.test ? "TEST" : s.short, label = { done: "réalisée", rest: "repos", future: "à venir", today: "aujourd'hui", missed: "manquée", ignored: "ignorée", moved: "reportée" }[st] || "";
      return '<button type="button" class="wk-cell wk-' + st + (cur ? " wk-cur" : "") + (s.rest ? " wk-rest" : "") + '" data-act="sport-daydetail" data-n="' + n + '" aria-label="' + D.DAYS[i] + " : " + (s.rest ? "jour de repos" : esc(s.title)) + " · " + label + '"><small>' + nm + "</small><b>" + esc(tag) + "</b><i>" + mark + "</i></button>";
    }).join("");
    return '<div class="card mt"><div class="card-head"><h2>Cette semaine</h2></div><div class="wk-strip">' + cells + '</div><p class="tiny faint mt-s">Touche un jour pour voir sa séance. Jeudi et dimanche sont de vrais jours de repos : les muscles se construisent pendant la récupération.</p></div>';
  }
  const splitLine = (map) => D.SHORT.map((nm, i) => nm + " " + (map[i] && P.templates[map[i]] ? P.templates[map[i]].short : "repos")).join(" · ");

  function noProgramCard() {
    return '<div class="card accent"><h2>Programme de calisthénie · 100 jours</h2><p class="muted">Quatre phases de 25 jours, 5 séances par semaine (PUSH, PULL, LEGS &amp; ABS, UPPER BODY, SHOULDERS &amp; ARMS), jeudi et dimanche en repos, et une semaine allégée à la fin de chaque phase. Adapté à ton matériel uniquement : barre murale (tractions en supination), sac chargé de livres, bouteilles de 1,5 / 5 / 10 L, tapis et poids du corps.</p><p class="small muted">' + esc(splitLine(P.week[1])) + '</p><div class="grid cols2 mt-s">' + P.phases.map((p) => '<div class="item phase-item" style="--oc:' + p.color + '"><b>Jours ' + p.from + "–" + p.to + " · " + esc(p.name) + '</b><div class="item-sub">' + esc(p.goal) + "</div></div>").join("") + '</div><div class="btn-row mt"><button class="primary" data-act="sport-start">' + MP.icon("play", 16) + ' Commencer le programme</button><button class="secondary" data-act="sport-free">Séance libre</button></div></div>';
  }

  function todayTab() {
    let out = draftCard();
    const st = startDate();
    if (!st) return out + noProgramCard();
    const n = todayN();
    if (n < 1) return out + '<div class="card accent"><h2>Le programme commence bientôt</h2><p class="muted">Jour 1 le ' + esc(D.fmt(st, { weekday: "long", day: "numeric", month: "long" })) + '. Prépare ton matériel : barre, sac de livres, bouteilles et tapis.</p><div class="btn-row mt-s"><button class="secondary" data-act="sport-free">Séance libre</button><button class="ghost" data-act="sport-restart">Changer la date</button></div></div>';
    if (n > P.days) return out + '<div class="card accent"><h2>Programme terminé</h2><p class="muted">Tu as atteint le jour 100. Compare ton évaluation du jour 1 et celle du jour 100 dans Statistiques, puis recommence un nouveau cycle quand tu veux.</p><div class="btn-row mt-s"><button class="primary" data-act="sport-restart">Recommencer un cycle</button><button class="secondary" data-act="goto" data-page="stats">Voir les statistiques</button><button class="secondary" data-act="sport-free">Séance libre</button></div></div>';
    const s = sessionFor(n), ph = s.phase, done = workoutsOfDay(n).length > 0;
    const head = '<div class="card accent"><div class="row wrap"><div><span class="eyebrow">Phase ' + ph.n + " · " + esc(ph.name) + "</span><h2>Jour " + n + " sur " + P.days + '</h2></div><b class="big-pct">' + Math.round(((n - 1) / P.days) * 100) + ' %</b></div><div class="progress mt-s"><span style="width:' + ((n - 1) / P.days) * 100 + '%"></span></div><p class="muted small mt-s">' + esc(ph.goal) + '</p><div class="wrap"><span class="pill long">' + esc(ph.rir) + '</span><span class="pill long">Tempo : ' + esc(ph.tempo) + '</span><span class="pill long">Repos : ' + esc(ph.rest) + "</span></div></div>";
    let today;
    if (s.rest) {
      const nx = []; for (let i = n + 1; i <= P.days && !nx.length; i++) { const q = sessionFor(i); if (q && !q.rest) nx.push(q); }
      today = '<div class="card mt rest-card"><div class="card-head"><div><span class="eyebrow">' + esc(D.fmt(s.date, { weekday: "long" })) + '</span><h2>Aujourd\'hui : jour de repos</h2></div><span class="pill">Repos</span></div><p>' + esc(s.text) + "</p>" + (nx.length ? '<p class="small muted mt-s">Prochaine séance : <b>' + esc(nx[0].title) + "</b>, " + esc(D.fmt(nx[0].date)) + ".</p>" : "") + '<button class="secondary mini mt-s" data-act="sport-free">Faire quand même une séance libre</button></div>';
    }
    else today = '<div class="card mt"><div class="card-head"><div><span class="eyebrow">' + (s.test ? "Évaluation" : "Séance du jour") + "</span><h2>" + esc(s.title) + '</h2><p class="muted small">' + esc(s.focus) + "</p></div><div class='wrap'>" + (s.deload ? '<span class="pill warn-pill">Semaine allégée</span>' : "") + (done ? '<span class="status st-Terminée">Réalisée</span>' : "") + "</div></div>" + musclesHTML(s) + (s.test ? '<p class="note">Un effort maximal propre par exercice, sans aller à l\'échec technique. Tu referas cette évaluation au jour 100.</p>' : "") + (s.test ? "" : sessionExtras(s)) + '<h3 class="mt-s">Exercices</h3>' + itemsList(s.items) + '<div class="btn-row mt">' + (draft() ? '<button class="primary" data-act="run-resume">Reprendre la séance en cours</button>' : '<button class="primary" data-act="sport-day" data-n="' + n + '">' + MP.icon("play", 16) + (done ? " Refaire la séance" : " Démarrer la séance") + "</button>") + '<button class="secondary" data-act="sport-free">Séance libre</button></div></div>';
    const missed = []; for (let i = n - 1; i >= 1 && missed.length < 5; i--) { if (dayStatus(i) === "missed") missed.push(i); }
    const next = []; for (let i = n + 1; i <= P.days && next.length < 3; i++) { const q = sessionFor(i); if (q && !q.rest) next.push(q); }
    const missCard = missed.length ? '<div class="card mt"><div class="card-head"><h2>À rattraper</h2></div><div class="stack">' + missed.map((i) => { const q = sessionFor(i); return '<div class="item row"><div><div class="item-title">Jour ' + i + " · " + esc(q.title) + '</div><div class="item-sub">' + esc(D.fmt(q.date)) + '</div></div><div class="btn-row"><button class="secondary mini" data-act="sport-day" data-n="' + i + '">Faire maintenant</button><button class="ghost mini" data-act="sport-skipday" data-n="' + i + '">Ignorer</button></div></div>'; }).join("") + "</div></div>" : "";
    const nextCard = next.length ? '<div class="card mt"><div class="card-head"><h2>Prochaines séances</h2></div><div class="stack">' + next.map((q) => '<button type="button" class="item row" data-act="sport-daydetail" data-n="' + q.day + '"><div><div class="item-title">Jour ' + q.day + " · " + esc(q.title) + '</div><div class="item-sub">' + esc(D.fmt(q.date)) + (q.deload ? " · allégé" : "") + '</div></div>' + MP.icon("right", 16) + "</button>").join("") + "</div></div>" : "";
    const tips = '<div class="card mt"><h2>Conseils de la phase</h2><ul class="tips">' + ph.tips.map((t) => "<li>" + esc(t) + "</li>").join("") + "</ul></div>";
    return out + head + today + weekStrip() + missCard + nextCard + tips;
  }

  function dayCell(n) {
    const s = sessionFor(n), st = dayStatus(n), cur = n === todayN();
    const label = { done: "réalisée", rest: "récupération", future: "à venir", today: "aujourd'hui", missed: "manquée", ignored: "ignorée", moved: "reportée" }[st] || "";
    return '<button type="button" class="dcell d-' + st + (s && s.test ? " d-test" : "") + (s && s.deload ? " d-deload" : "") + (cur ? " d-cur" : "") + '" data-act="sport-daydetail" data-n="' + n + '" aria-label="Jour ' + n + (s && !s.rest ? " : " + esc(s.title) : "") + " · " + label + '">' + n + "</button>";
  }

  function programTab() {
    const st = startDate(); let out = "";
    out += '<div class="grid cols2">' + P.phases.map((p) => { const cur = st && todayN() >= p.from && todayN() <= p.to; const map = planMap(p.n, D.today()); const days = splitLine(map); return '<div class="card phase-card ' + (cur ? "is-current" : "") + '" style="--pc:' + p.color + '"><div class="card-head"><div><span class="eyebrow">Jours ' + p.from + "–" + p.to + "</span><h3>" + p.n + ". " + esc(p.name) + '</h3></div>' + (cur ? '<span class="status st-now">En cours</span>' : "") + '</div><p class="small muted">' + esc(p.goal) + '</p><p class="small"><b>' + Object.keys(map).length + " séances par semaine</b><br>" + esc(days) + '</p><div class="btn-row mt-s"><button class="secondary mini" data-act="sport-plan" data-p="' + p.n + '">Organiser mes jours</button></div></div>'; }).join("") + "</div>";
    if (!st) return out + '<div class="mt">' + noProgramCard() + "</div>";
    const cells = Array.from({ length: P.days }, (_, i) => dayCell(i + 1)).join("");
    out += '<div class="card mt"><div class="card-head"><div><h2>Calendrier des 100 jours</h2><p class="muted small">Jour 1 : ' + esc(D.fmt(st, { weekday: "long", day: "numeric", month: "long", year: "numeric" })) + '. Touche un jour pour voir sa séance.</p></div><button class="ghost mini" data-act="sport-restart">Changer la date ou recommencer</button></div><div class="dgrid">' + cells + '</div><div class="legend"><span><i class="lg d-done"></i>Réalisée</span><span><i class="lg d-today"></i>Aujourd\'hui</span><span><i class="lg d-missed"></i>Manquée</span><span><i class="lg d-future"></i>À venir</span><span><i class="lg d-rest"></i>Récupération</span><span><i class="lg d-test"></i>Évaluation</span><span><i class="lg d-deload"></i>Semaine allégée</span></div></div>';
    return out;
  }

  function dayDetail(n) {
    const s = sessionFor(n); if (!s) return;
    const ws = workoutsOfDay(n), st = dayStatus(n);
    let html = '<p class="muted">' + esc(D.fmt(s.date, { weekday: "long", day: "numeric", month: "long", year: "numeric" })) + " · phase " + s.phase.n + " · " + esc(s.phase.name) + "</p>";
    if (s.legacy) html += '<p class="tiny faint">Ancienne répartition (avant la mise à jour 1.6.0) : ce jour n\'a pas été modifié.</p>';
    if (s.rest) html += '<div class="wrap"><span class="pill">Jour de repos</span></div><p class="mt-s">' + esc(s.text) + "</p>";
    else {
      html += '<div class="wrap">' + (s.deload ? '<span class="pill warn-pill">Semaine allégée</span>' : "") + (s.test ? '<span class="pill">Évaluation</span>' : "") + '<span class="status ' + (st === "done" ? "st-Terminée" : st === "missed" ? "st-late" : "") + '">' + ({ done: "Réalisée", missed: "Manquée", ignored: "Ignorée", moved: "Reportée", today: "Aujourd'hui", future: "À venir" }[st] || "") + "</span></div><p class=\"muted small mt-s\">" + esc(s.focus) + "</p>" + musclesHTML(s) + (s.test ? "" : sessionExtras(s)) + '<h3 class="mt-s">Exercices</h3>' + itemsList(s.items);
      if (ws.length) html += '<div class="note mt">Réalisée : ' + ws.map((w) => esc(D.fmt(w.date, { day: "numeric", month: "short" })) + " · " + w.exercises.reduce((a, e) => a + e.sets.length, 0) + " séries").join(" ; ") + ".</div>";
      ws.filter((w) => w.exercises.some((e) => e.coach)).forEach((w) => { html += '<div class="mt-s"><button type="button" class="secondary mini" data-act="sport-bilan" data-id="' + esc(w.id) + '">Voir le bilan du ' + esc(D.fmt(w.date, { day: "numeric", month: "short" })) + "</button></div>"; });
      html += '<div class="actions"><span class="spacer"></span>' + (draft() ? "" : '<button class="primary" data-act="sport-day" data-n="' + n + '">' + (ws.length ? "Refaire" : "Démarrer") + " cette séance</button>") + "</div>";
    }
    MP.modal.open({ title: "Jour " + n + (s.rest ? " · jour de repos" : " · " + s.title), cls: "modal-lg", html });
  }

  function exercisesTab() { return '<div class="grid cols-lib">' + mapHTML() + "<div>" + libraryHTML().replace('class="card mt"', 'class="card"') + "</div></div>"; }

  function render() {
    const tabs = [["today", "Aujourd'hui"], ["program", "Programme"], ["exercises", "Exercices"]];
    const body = ui.tab === "today" ? todayTab() : ui.tab === "program" ? draftCard() + programTab() : draftCard() + exercisesTab();
    return '<div class="tabs sport-tabs" role="tablist">' + tabs.map((t) => '<button class="tab ' + (ui.tab === t[0] ? "active" : "") + '" role="tab" aria-selected="' + (ui.tab === t[0]) + '" data-act="sport-tab" data-tab="' + t[0] + '">' + t[1] + "</button>").join("") + '</div><div class="mt">' + body + "</div>";
  }

  MP.sport = { plannedOccurrence, sessionInfoForDate, startForOccurrence, sessionFor, dayNumber, dateOfDay, phaseOf, draft, workoutsOfDay, dayStatus, resume: () => openRun(), bilan: bilanOpen, isDeload, startDate };

  /* ---------- Actions ---------- */
  MP.act("sport-tab", (d) => { ui.tab = d.tab; MP.refresh(); });
  MP.act("sport-start", () => startForm(false));
  MP.act("sport-restart", () => startForm(true));
  MP.act("sport-free", () => { freeOccKey = null; freeForm(); });
  MP.act("sport-day", (d) => startDay(Number(d.n), null));
  MP.act("sport-daydetail", (d) => dayDetail(Number(d.n)));
  MP.act("sport-plan", (d) => planForm(P.phases[Number(d.p) - 1]));
  MP.act("sport-ex", (d) => openExercise(d.id));
  MP.act("sport-group", (d) => { ui.group = d.g; ui.region = null; ui.sel = []; MP.refresh(); });
  MP.act("anat-region", (d) => { ui.region = d.id; ui.group = AN.groupOf(d.id) || ui.group; const p = AN.pairOf(d.id); ui.sel = [d.id].concat(p && AN.exists(p) ? [p] : []); ui.focus = d.id; MP.refresh(); });
  MP.act("sport-search", (_d, el) => { ui.q = el.value; const pos = el.selectionStart; MP.refresh(); const n = MP.$(".search"); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) { /* ignoré */ } } });
  MP.act("sport-skipday", (d) => { const n = Number(d.n), s = sessionFor(n); if (!s) return; MP.confirm({ title: "Ignorer la séance", message: "Marquer le jour " + n + " (« " + s.title + " ») comme ignoré ? Elle sera conservée dans l'historique.", confirm: "Ignorer" }).then((ok) => { if (!ok) return; const o = openOccFor(n) || MP.agenda.find(occKeyOf(n)); if (o && !o.closed) MP.agenda.close(o, "Ignorée"); MP.refresh(); }); });
  MP.act("run-drink", () => { const dr = draft(); if (!dr) return; dr.water = (dr.water || 0) + 250; dr.lastDrink = Date.now(); MP.save(); renderRun(); if (MP.fx) MP.fx.hearts(MP.$(".hydra")); });
  MP.act("run-resume", () => { if (draft()) openRun(); });
  MP.act("run-abandon-out", () => MP.confirm({ title: "Abandonner la séance", message: "Les séries déjà validées de cette séance en cours seront perdues.", danger: true, confirm: "Abandonner" }).then((ok) => { if (ok) { S().draft = null; MP.save(); MP.toast("Séance abandonnée"); MP.refresh(); } }));
  MP.act("run-abandon", () => MP.confirm({ title: "Abandonner la séance", message: "Les séries déjà validées de cette séance seront perdues. Pour la reprendre plus tard, utilise plutôt « Mettre en pause ».", danger: true, confirm: "Abandonner" }).then((ok) => { if (ok) discardDraft(); }));
  MP.act("run-pause", () => { if (runRec) MP.modal.close(runRec); });
  MP.act("run-validate", (d) => validateSet(Number(d.i)));
  MP.act("run-edit-set", (d) => { const dr = draft(); if (!dr) return; const x = dr.ex[dr.idx], s = x.sets[Number(d.i)]; s.done = false; if (s.cal || s.chk || s.probe) delete x.cal; MP.save(); renderRun(); });
  MP.act("run-skiprest", () => { timer = null; clearInterval(tickId); renderRun(); });
  MP.act("run-next", () => { const dr = draft(); if (dr && dr.idx < dr.ex.length - 1) { dr.idx++; MP.save(); renderRun(); const m = MP.$(".run-modal .modal-body"); if (m) m.scrollTop = 0; } });
  MP.act("run-prev", () => { const dr = draft(); if (dr && dr.idx > 0) { dr.idx--; MP.save(); renderRun(); } });
  MP.act("run-goto", (d) => { const dr = draft(); if (dr) { dr.idx = Number(d.i); MP.save(); renderRun(); } });
  MP.act("run-finish", () => finishRun());
  const pickSeg = (el) => { el.parentElement.querySelectorAll("button").forEach((b) => { const on = b === el; b.classList.toggle("on", on); b.setAttribute("aria-checked", on ? "true" : "false"); }); };
  MP.act("run-feel", (d, el) => { const dr = draft(); if (!dr) return; const s = dr.ex[dr.idx].sets[Number(d.i)]; if (!s || s.done) return; s.feel = Number(d.v); s.feelDef = false; saveSoon(); pickSeg(el); });
  MP.act("run-qual", (d, el) => { const dr = draft(); if (!dr) return; const s = dr.ex[dr.idx].sets[Number(d.i)]; if (!s || s.done) return; s.quality = d.v; saveSoon(); pickSeg(el); });
  MP.act("run-swap", () => swapOpen());
  MP.act("run-swap-ask", (d) => swapAsk(d.to));
  MP.act("run-swap-do", (d) => swapDo(d.to, d.perm === "1"));
  MP.act("run-sub-next", (d) => subNext(d.to));
  MP.act("run-load-adv", (d) => loadAdvice(Number(d.v)));
  MP.act("coach-accept", (d) => { if (C().acceptSuggest(d.id)) { MP.toast("Proposition appliquée à tes prochaines séances"); bilanRefresh(); MP.refresh(); } });
  MP.act("coach-later", (d) => { C().dismissSuggest(d.id); bilanRefresh(); });
  MP.act("sport-bilan", (d) => bilanOpen(d.id));
  MP.act("sport-sub", (d) => {
    const to = E.byId[d.to], from = E.byId[d.from]; if (!to || !from) return;
    const back = C().rootOf(d.from) === d.to;
    MP.confirm({ title: back ? "Revenir à l'exercice d'origine" : "Adopter cette variante", message: back ? "Remettre « " + to.name + " » dans ton programme à la place de « " + from.name + " » ? Chaque exercice garde son propre profil." : "Utiliser « " + to.name + " » à la place de « " + from.name + " » dans toutes tes prochaines séances ? Cette variante démarrera prudemment (son propre profil, jamais considérée comme équivalente). Tu pourras revenir en arrière.", confirm: back ? "Revenir" : "Adopter" }).then((ok) => { if (!ok) return; C().setSub(d.from, d.to); MP.toast(back ? "Exercice d'origine rétabli" : "Variante adoptée"); MP.refresh(); });
  });

  document.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && e.target.matches && e.target.matches(".reg.act")) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent("click", { bubbles: true })); } });

  MP.registerPage({ id: "sport", order: 3, label: "Sport", icon: "dumbbell", color: "sport", title: "Sport Center", subtitle: "Programme de 100 jours, séances guidées et bibliothèque d'exercices.", render,
    after(main) { if (ui.focus) { const el = main.querySelector('[data-id="' + ui.focus + '"]'); if (el && el.focus) el.focus({ preventScroll: true }); ui.focus = null; } } });
})();
