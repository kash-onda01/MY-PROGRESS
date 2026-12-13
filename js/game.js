/* Moteur « Récompenses » : points (XP), niveaux, séries avec gel, médailles, quêtes de la semaine, anneaux du jour,
   calendrier de chaleur, résumé de semaine et compagnon.
   Principe : tout est CALCULÉ à partir des données déjà enregistrées (historique, séances, journal…), donc aucun doublon possible.
   Seuls sont stockés dans db.game : les gels utilisés, les médailles débloquées (avec leur date), les coffres réclamés, les bonus et autocollants,
   les jours parfaits, le nombre de cartes révisées par jour et « ce qui a déjà été fêté » (pour ne pas rejouer les animations). */
(function () {
  "use strict";
  const MP = window.MP, D = MP.d, esc = MP.esc;
  const G = (MP.game = {});
  const MOODS = ["😞", "🙁", "😐", "🙂", "😄"];

  /* ---------- Barème ---------- */
  const W = { "Activité terminée": 5, "Séance de sport": 40, "Tâche terminée": 10, "Habitude réalisée": 6, "Chapitre étudié": 12 };
  const TX_XP = 2, TX_CAP = 3, JOURNAL_XP = 8, PR_XP = 10;
  const lvlOfXp = (xp) => Math.max(1, Math.floor((1 + Math.sqrt(1 + (8 * xp) / 100)) / 2));
  const xpOfLvl = (l) => 50 * l * (l - 1);
  const TITLES = [[1, "Débutant"], [3, "Apprenti"], [5, "Régulier"], [8, "Motivé"], [12, "Costaud"], [16, "Expert"], [20, "Maître"], [30, "Légende"]];
  const titleOf = (l) => TITLES.filter((t) => l >= t[0]).pop()[1];

  /* ---------- Records personnels (dérivés des séances) ---------- */
  function prs() {
    const best = {}, out = [];
    MP.db.workouts.slice().sort((a, b) => a.date.localeCompare(b.date) || String(a.startedAt).localeCompare(String(b.startedAt))).forEach((w) => {
      const dayBest = {};
      w.exercises.forEach((e) => { const timed = e.unit === "s"; const v = Math.max(0, ...e.sets.map((s) => (timed ? s.seconds : s.reps) || 0)); if (v > 0) dayBest[e.id] = { v, timed, name: e.name, load: Math.max(0, ...e.sets.map((s) => s.load || 0)) }; });
      Object.keys(dayBest).forEach((id) => {
        const b = dayBest[id], key = id + "|" + (b.load || 0), prev = best[key];
        if (prev != null && b.v > prev) out.push({ date: w.date, wid: w.id, id, name: b.name, value: b.v, was: prev, timed: b.timed, load: b.load });
        if (prev == null || b.v > prev) best[key] = b.v;
      });
    });
    return out;
  }
  G.prs = prs;

  /* ---------- Événements d'XP ---------- */
  let cache = null;
  function build() {
    const db = MP.db, ev = [], active = new Set();
    const add = (date, xp, src, label, real) => { if (xp > 0) { ev.push({ date, xp, src, label }); if (real !== false) active.add(date); } };
    MP.history.entries().forEach((e) => { const x = W[e.kind]; if (x) add(e.date, x, e.module, e.title); });
    const txDay = {};
    db.transactions.forEach((t) => { txDay[t.date] = (txDay[t.date] || 0) + 1; if (txDay[t.date] <= TX_CAP) add(t.date, TX_XP, "finance", "Transaction"); });
    Object.keys(db.journal).forEach((d) => add(d, JOURNAL_XP, "journal", "Bilan du soir"));
    db.focus.filter((f) => f.completed !== false).forEach((f) => add(f.date, Math.max(1, Math.round(MP.num(f.minutes) * 0.4)), "study", "Mode focus"));
    Object.keys(db.game.reviews).forEach((d) => add(d, Math.min(15, MP.num(db.game.reviews[d])), "study", "Cartes révisées"));
    const P = prs(); P.forEach((p) => add(p.date, PR_XP, "sport", "Record : " + p.name));
    db.game.bonus.forEach((b) => add(b.date, MP.num(b.xp), "bonus", b.label, false));
    let xp = 0; const perDay = {};
    ev.forEach((e) => { xp += e.xp; perDay[e.date] = (perDay[e.date] || 0) + e.xp; });
    return { ev, active, xp, perDay, prs: P };
  }
  function base() {
    const k = MP.rev + "|" + D.today() + "|" + (MP.db && MP.db.meta.createdAt);
    if (!cache || cache.k !== k || cache.db !== MP.db) cache = { k, db: MP.db, v: build() };
    return cache.v;
  }

  /* ---------- Séries et gels ---------- */
  function freezePlan() {
    const A = base().active, F = MP.db.game.freezes, today = D.today(), plan = Object.assign({}, F);
    const ok = (d) => A.has(d) || plan[d];
    const wkFrozen = (d) => { const m = D.startOfWeek(d); for (let i = 0; i < 7; i++) if (plan[D.add(m, i)]) return true; return false; };
    for (let i = 8; i >= 1; i--) {
      const d = D.add(today, -i); if (ok(d)) continue;
      if (!ok(D.add(d, -1)) || wkFrozen(d)) continue;
      let later = false; for (let j = i - 1; j >= 0; j--) if (A.has(D.add(today, -j))) later = true;
      if (later) plan[d] = true;
    }
    return plan;
  }
  function streaks() {
    const A = base().active, plan = freezePlan(), today = D.today(), ok = (d) => A.has(d) || plan[d];
    let cur = 0, d = today; if (!ok(d)) d = D.add(d, -1);
    while (ok(d)) { if (A.has(d)) cur++; d = D.add(d, -1); }
    const dates = Array.from(A).sort(); let best = 0, run = 0;
    if (dates.length) for (let x = dates[0]; x <= today; x = D.add(x, 1)) { if (A.has(x)) { run++; best = Math.max(best, run); } else if (!plan[x]) run = 0; }
    const lastActive = dates.length ? dates[dates.length - 1] : null;
    const wk = D.startOfWeek(today); let wkFreeze = null; for (let i = 0; i < 7; i++) if (plan[D.add(wk, i)]) wkFreeze = D.add(wk, i);
    return { cur, best, active: A.has(today), lastActive, since: lastActive ? D.diff(today, lastActive) : null, weekFreeze: wkFreeze, plan };
  }

  /* ---------- Anneaux du jour ---------- */
  function rings(date) {
    date = date || D.today();
    const db = MP.db, out = {};
    const ws = db.workouts.filter((w) => w.date === date).length;
    const hasProg = !!(MP.sport.startDate && MP.sport.startDate()), rest = hasProg && !MP.sport.plannedOccurrence(date) && !ws;
    out.sport = { key: "sport", label: "Sport", value: ws, goal: 1, closed: ws >= 1 || rest, rest, text: ws ? ws + " séance" + (ws > 1 ? "s" : "") : rest ? "Jour de repos" : "0 / 1 séance", color: MP.color("sport") };
    let mins = 0; db.studyLog.filter((l) => l.date === date).forEach((l) => { mins += l.type === "session" ? MP.num(l.minutes) || 15 : 15; });
    db.focus.filter((f) => f.date === date && f.completed !== false).forEach((f) => (mins += MP.num(f.minutes)));
    const goal = Math.max(5, MP.num(db.settings.ringStudyMin) || 30);
    out.study = { key: "study", label: "Études", value: Math.round(mins), goal, closed: mins >= goal, text: Math.round(mins) + " / " + goal + " min", color: MP.color("study") };
    const due = MP.hygiene.dueOn(date).filter((x) => !(x.rec && x.rec.status === "Ignorée")), done = due.filter((x) => x.rec && x.rec.status === "Terminée").length;
    out.hygiene = { key: "hygiene", label: "Hygiène", value: done, goal: due.length || 1, na: !due.length, closed: !!due.length && done >= due.length, text: due.length ? done + " / " + due.length + " habitudes" : "Aucune habitude", color: MP.color("hygiene") };
    const list = [out.sport, out.study, out.hygiene], app = list.filter((r) => !r.na);
    out.closedCount = app.filter((r) => r.closed).length;
    out.perfect = app.length >= 2 && app.every((r) => r.closed) && app.some((r) => r.closed && !r.rest);
    out.list = list;
    return out;
  }

  /* ---------- Quêtes de la semaine ---------- */
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return Math.abs(h >>> 0); };
  const inWeek = (d, wk) => d >= wk && d <= D.add(wk, 6);
  const POOL = [
    { id: "sport", opts: [2, 3, 4], text: (n) => "Fais " + n + " séances de sport", m: (n, wk) => MP.db.workouts.filter((w) => inWeek(w.date, wk)).length },
    { id: "study", opts: [2, 3, 5], text: (n) => "Étudie " + n + " chapitres", m: (n, wk) => MP.history.entries().filter((e) => e.kind === "Chapitre étudié" && inWeek(e.date, wk)).length },
    { id: "habits", opts: [12, 16, 20], text: (n) => "Réalise " + n + " habitudes d'hygiène", m: (n, wk) => MP.history.entries().filter((e) => e.kind === "Habitude réalisée" && inWeek(e.date, wk)).length },
    { id: "tasks", opts: [3, 5, 7], text: (n) => "Termine " + n + " tâches", m: (n, wk) => MP.db.tasks.filter((t) => t.status === "Terminée" && t.closedAt && inWeek(D.iso(new Date(t.closedAt)), wk)).length },
    { id: "journal", opts: [3, 4, 5], text: (n) => "Écris " + n + " bilans du soir", m: (n, wk) => Object.keys(MP.db.journal).filter((d) => inWeek(d, wk)).length },
    { id: "focus", opts: [50, 75, 100], text: (n) => "Reste concentré " + n + " minutes (mode focus)", m: (n, wk) => Math.round(MP.sum(MP.db.focus.filter((f) => inWeek(f.date, wk) && f.completed !== false), (f) => MP.num(f.minutes))) },
    { id: "active", opts: [4, 5, 6], text: (n) => "Sois actif " + n + " jours dans la semaine", m: (n, wk) => { let c = 0; for (let i = 0; i < 7; i++) if (base().active.has(D.add(wk, i))) c++; return c; } },
    { id: "nospend", opts: [2, 3], need: () => MP.db.transactions.length > 0, text: (n) => "Passe " + n + " jours sans dépense", m: (n, wk) => { let c = 0; const today = D.today(); for (let i = 0; i < 7; i++) { const d = D.add(wk, i); if (d < today && !MP.db.transactions.some((t) => t.date === d && t.type === "expense")) c++; } return c; } }
  ];
  const STICKERS = ["star", "heart", "flame", "medal", "apple", "sun", "moon", "leaf", "cap", "bulb", "rocket", "duck", "cat", "piggy", "tooth", "kettle", "sneaker", "worm", "trophy", "calendar", "robot", "sprout", "cloud", "flag"];
  function quests(date) {
    const wk = D.startOfWeek(date || D.today()), seed = hash(wk), avail = POOL.filter((p) => !p.need || p.need());
    const order = avail.map((p, i) => ({ p, k: hash(wk + ":" + p.id) })).sort((a, b) => a.k - b.k).slice(0, 3);
    return order.map(({ p }) => {
      const target = p.opts[(seed + hash(p.id)) % p.opts.length], value = Math.min(target, p.m(target, wk)), key = wk + ":" + p.id;
      return { id: p.id, key, wk, text: p.text(target), target, value, done: value >= target, claimed: !!MP.db.game.claimed[key], xp: 30 };
    });
  }
  function claim(key) {
    const q = quests().find((x) => x.key === key); if (!q || !q.done || q.claimed) return null;
    const g = MP.db.game; g.claimed[key] = true; g.bonus.push({ date: D.today(), xp: q.xp, label: "Quête : " + q.text });
    const start = hash(key) % STICKERS.length; let st = null;
    for (let i = 0; i < STICKERS.length; i++) { const c = STICKERS[(start + i) % STICKERS.length]; if (g.stickers.indexOf(c) < 0) { st = c; break; } }
    if (st) g.stickers.push(st);
    MP.save(); return { xp: q.xp, sticker: st, text: q.text };
  }

  /* ---------- Médailles ---------- */
  function ctx() {
    const b = base(), db = MP.db, st = streaks(), ents = MP.history.entries();
    const cnt = (k) => ents.filter((e) => e.kind === k).length;
    const hdays = Array.from(new Set(Object.keys(db.habitLog).filter((k) => db.habitLog[k].status === "Terminée").map((k) => db.habitLog[k].date))).sort();
    let hbest = 0, hrun = 0, prev = null; hdays.forEach((d) => { hrun = prev && D.diff(d, prev) === 1 ? hrun + 1 : 1; hbest = Math.max(hbest, hrun); prev = d; });
    const mastered = db.subjects.some((s) => s.courses.some((c) => c.chapters.some((ch) => ch.status === "Maîtrisé")));
    const fin = MP.finance.balances();
    return { xp: b.xp, level: lvlOfXp(b.xp), workouts: db.workouts.length, best: st.best, hbest, chapters: cnt("Chapitre étudié"), mastered, focusMin: MP.sum(db.focus.filter((f) => f.completed !== false), (f) => MP.num(f.minutes)), tasks: cnt("Tâche terminée"), tx: db.transactions.length, savings: fin.savings > 0, journal: Object.keys(db.journal).length, perfect: Object.keys(db.game.perfect).length, prs: b.prs.length, reviews: MP.sum(Object.keys(db.game.reviews), (d) => MP.num(db.game.reviews[d])), envelopes: db.envelopes.length };
  }
  const MEDALS = [
    ["first", "Premier pas", "Gagne tes premiers points.", "star", "⭐", (c) => c.xp > 0],
    ["sport1", "Première sueur", "Termine ta 1re séance de sport.", "dumbbell", "💪", (c) => c.workouts >= 1],
    ["sport10", "Habitué", "10 séances de sport.", "kettle", "🏋️", (c) => c.workouts >= 10],
    ["sport30", "Machine", "30 séances de sport.", "sneaker", "👟", (c) => c.workouts >= 30],
    ["sport50", "Mi-parcours", "50 séances de sport.", "flame", "🔥", (c) => c.workouts >= 50],
    ["streak3", "Série de 3", "3 jours d'affilée.", "spark", "✨", (c) => c.best >= 3],
    ["streak7", "Semaine en feu", "7 jours d'affilée.", "flame", "🔥", (c) => c.best >= 7],
    ["streak14", "Inarrêtable", "14 jours d'affilée.", "rocket", "🚀", (c) => c.best >= 14],
    ["streak30", "Légende du mois", "30 jours d'affilée.", "trophy", "🏆", (c) => c.best >= 30],
    ["hyg7", "Sourire éclatant", "7 jours d'affilée avec une habitude d'hygiène.", "tooth", "🦷", (c) => c.hbest >= 7],
    ["study10", "Rat de bibliothèque", "10 chapitres étudiés.", "worm", "📚", (c) => c.chapters >= 10],
    ["master", "Maître du chapitre", "Un chapitre au statut « Maîtrisé ».", "cap", "🎓", (c) => c.mastered],
    ["focus", "Concentré", "5 heures de mode focus.", "sprout", "🌱", (c) => c.focusMin >= 300],
    ["tasks25", "Efficace", "25 tâches terminées.", "check", "✅", (c) => c.tasks >= 25],
    ["tx20", "Comptable en herbe", "20 transactions enregistrées.", "coinp", "🪙", (c) => c.tx >= 20],
    ["save", "Fourmi", "Un solde d'épargne positif.", "piggy", "🐷", (c) => c.savings],
    ["env3", "Budget en main", "3 enveloppes de budget.", "bill", "💵", (c) => c.envelopes >= 3],
    ["journal7", "Esprit clair", "7 bilans du soir.", "moon", "🌙", (c) => c.journal >= 7],
    ["perfect", "Journée parfaite", "Ferme tous tes anneaux dans la même journée.", "sun", "☀️", (c) => c.perfect >= 1],
    ["pr1", "Briseur de records", "Bats un record personnel.", "medal", "🥇", (c) => c.prs >= 1],
    ["pr10", "Record sur record", "10 records personnels battus.", "trophy", "🏅", (c) => c.prs >= 10],
    ["cards100", "Mémoire d'éléphant", "100 cartes révisées.", "bulb", "🧠", (c) => c.reviews >= 100],
    ["lvl5", "Niveau 5", "Atteins le niveau 5.", "medal", "🎖️", (c) => c.level >= 5],
    ["lvl10", "Niveau 10", "Atteins le niveau 10.", "crown", "👑", (c) => c.level >= 10]
  ].map((a) => ({ id: a[0], name: a[1], desc: a[2], art: a[3], emoji: a[4], test: a[5] }));
  function medals() {
    const c = ctx(), got = MP.db.game.medals;
    return MEDALS.map((m) => ({ id: m.id, name: m.name, desc: m.desc, art: m.art, emoji: m.emoji, unlocked: !!got[m.id] || !!m.test(c), date: got[m.id] || null }));
  }

  /* ---------- Compagnon ---------- */
  const STAGES = [[1, "Graine", "sprout", "🌱", 0.62], [3, "Pousse", "sprout", "🌿", 0.85], [6, "Mipi", "mipi", "🐣", 1], [10, "Mipi sportif", "lifter", "💪", 1], [15, "Mipi champion", "trophy", "🏆", 1]];
  const STAGES_MED = [[1, "Œuf", "egg", "🥚", 0.7], [3, "Œuf fêlé", "egg2", "🥚", 0.85], [6, "Dragonneau", "dragon", "🐲", 1], [10, "Dragon guerrier", "dragonK", "🐉", 1], [15, "Dragon royal", "dragonC", "🐲", 1]];
  function pet() {
    const l = lvlOfXp(base().xp), st = streaks(), med = MP.skin && MP.skin() === "medieval", stage = (med ? STAGES_MED : STAGES).filter((s) => l >= s[0]).pop(), since = st.since;
    const mood = st.active || since === 0 ? "happy" : since == null ? "new" : since <= 1 ? "ok" : "sleepy";
    const msg = { happy: "Il pète la forme grâce à toi !", ok: "Il t'attend tranquillement.", sleepy: "Il fait la sieste… un petit geste le réveille.", new: "Il vient d'éclore : fais une première action !" }[mood];
    return { name: MP.db.game.petName || "Mipi", stage: stage[1], art: stage[2], emoji: stage[3], scale: stage[4], mood, msg, crown: l >= 15 && !med, level: l };
  }
  const glyph = (name, emoji, size, cls) => (MP.skin && MP.skin() === "medieval" && MP.medieval && MP.medieval.ART[name] ? MP.medieval.art(name, size, cls || "") : (MP.skin ? MP.skin() === "cartoon" : document.body.classList.contains("cartoon")) && MP.cartoon && MP.cartoon.ART[name] ? MP.cartoon.art(name, size, cls || "") : '<span class="emo-g" style="font-size:' + Math.round(size * 0.7) + 'px" aria-hidden="true">' + emoji + "</span>");
  G.glyph = glyph;
  function petHTML(size) {
    const p = pet(), s = Math.round(size * p.scale);
    return '<div class="pet pet-' + p.mood + '" data-act="pet-pat" title="Caresse-le !" role="button" tabindex="0" aria-label="Caresser ' + esc(p.name) + '" style="width:' + size + "px;height:" + size + 'px"><div class="pet-body" style="width:' + s + "px;height:" + s + 'px">' + glyph(p.art, p.emoji, s, "") + "</div>" + (p.crown ? '<span class="pet-crown">👑</span>' : "") + (p.mood === "sleepy" ? '<span class="pet-z">z<i>z</i><b>Z</b></span>' : "") + '<span class="pet-shadow"></span></div>';
  }

  /* ---------- Résumé de semaine ---------- */
  function wrap(offset) {
    const wk = D.add(D.startOfWeek(D.today()), -7 * (offset || 0)), end = D.add(wk, 6), db = MP.db, b = base();
    const inW = (d) => d >= wk && d <= end, days = []; for (let i = 0; i < 7; i++) days.push(D.add(wk, i));
    const xpDay = days.map((d) => b.perDay[d] || 0), xp = MP.sum(xpDay), best = xpDay.indexOf(Math.max(...xpDay));
    const ws = db.workouts.filter((w) => inW(w.date)), reps = MP.sum(ws, (w) => MP.sum(w.exercises, (e) => MP.sum(e.sets, (s) => s.reps || 0))), mins = Math.round(MP.sum(ws, (w) => w.durationSec || 0) / 60);
    const exCount = {}; ws.forEach((w) => w.exercises.forEach((e) => { exCount[e.name] = (exCount[e.name] || 0) + e.sets.length; }));
    const fav = Object.keys(exCount).sort((a, c) => exCount[c] - exCount[a])[0] || null;
    const logs = db.studyLog.filter((l) => inW(l.date)), studyMin = Math.round(MP.sum(logs, (l) => (l.type === "session" ? MP.num(l.minutes) : 0)) + MP.sum(db.focus.filter((f) => inW(f.date) && f.completed !== false), (f) => MP.num(f.minutes)));
    const subj = {}; logs.forEach((l) => { subj[l.subjectName] = (subj[l.subjectName] || 0) + 1; }); const topSubj = Object.keys(subj).sort((a, c) => subj[c] - subj[a])[0] || null;
    const tx = db.transactions.filter((t) => inW(t.date) && !MP.finance.isTransfer(t)), spent = MP.sum(tx.filter((t) => t.type === "expense"), (t) => MP.num(t.amount)), earned = MP.sum(tx.filter((t) => t.type === "income"), (t) => MP.num(t.amount));
    const cat = {}; tx.filter((t) => t.type === "expense").forEach((t) => { const k = t.category || "Sans catégorie"; cat[k] = (cat[k] || 0) + MP.num(t.amount); }); const topCat = Object.keys(cat).sort((a, c) => cat[c] - cat[a])[0] || null;
    let hdone = 0, hdue = 0; days.filter((d) => d <= D.today()).forEach((d) => MP.hygiene.dueOn(d).forEach((x) => { if (x.rec && x.rec.status === "Ignorée") return; hdue++; if (x.rec && x.rec.status === "Terminée") hdone++; }));
    const moods = days.map((d) => db.journal[d]).filter((j) => j && j.mood).map((j) => j.mood), mood = moods.length ? MP.sum(moods) / moods.length : null;
    const tasks = db.tasks.filter((t) => t.status === "Terminée" && t.closedAt && inW(D.iso(new Date(t.closedAt)))).length;
    return { wk, end, offset: offset || 0, xp, activeDays: days.filter((d) => b.active.has(d)).length, bestDay: xp ? days[best] : null, bestXp: xpDay[best], workouts: ws.length, reps, mins, fav, studyMin, chapters: logs.length, topSubj, spent, earned, topCat, hdone, hdue, mood, tasks, prs: b.prs.filter((p) => inW(p.date)).length };
  }

  /* ---------- Rendu : anneaux, niveau, calendrier, cartes ---------- */
  function ringsSVG(r, size) {
    const R = [size * 0.43, size * 0.32, size * 0.21], sw = size * 0.085, c = size / 2;
    return '<svg class="rings" viewBox="0 0 ' + size + " " + size + '" width="' + size + '" height="' + size + '" role="img" aria-label="Anneaux du jour : ' + r.list.map((x) => x.label + " " + x.text).join(", ") + '">' + r.list.map((x, i) => {
      const L = 2 * Math.PI * R[i], p = Math.max(0, Math.min(1, x.value / x.goal)), done = x.na ? 0 : x.rest ? 1 : p;
      return '<circle cx="' + c + '" cy="' + c + '" r="' + R[i] + '" fill="none" stroke="' + x.color + '" stroke-opacity=".16" stroke-width="' + sw + '"/><circle class="ring-arc' + (x.closed ? " is-closed" : "") + '" cx="' + c + '" cy="' + c + '" r="' + R[i] + '" fill="none" stroke="' + x.color + '" stroke-width="' + sw + '" stroke-linecap="round" stroke-dasharray="' + L.toFixed(1) + '" style="--len:' + L.toFixed(1) + ";--off:" + (L * (1 - done)).toFixed(1) + ";--d:" + i * 0.18 + 's" transform="rotate(-90 ' + c + " " + c + ')"/>';
    }).join("") + "</svg>";
  }
  const ringLegend = (r) => '<ul class="ring-legend">' + r.list.map((x) => '<li style="--rc:' + x.color + '"><i></i><span><b>' + x.label + "</b><small>" + esc(x.text) + "</small></span>" + (x.closed ? '<em class="ring-ok" title="Anneau fermé">✓</em>' : "") + "</li>").join("") + "</ul>";

  function levelBlock() {
    const xp = base().xp, l = lvlOfXp(xp), a = xpOfLvl(l), b = xpOfLvl(l + 1), p = Math.round(((xp - a) / (b - a)) * 100);
    return { xp, level: l, title: titleOf(l), pct: p, into: xp - a, need: b - a, next: b - xp };
  }
  function streakBlock() {
    const s = streaks(), freeAvail = !s.weekFreeze;
    return '<div class="streak ' + (s.cur ? "on" : "") + '"><span class="flame">' + (s.cur ? "🔥" : "💤") + '</span><span><b>' + s.cur + "</b> jour" + (s.cur > 1 ? "s" : "") + " d'affilée<small>Record : " + s.best + " · " + (s.weekFreeze ? "🧊 gel utilisé le " + D.short(s.weekFreeze) : "🧊 1 gel disponible cette semaine") + "</small></span></div>";
  }
  function homePanel() {
    const r = rings(), lv = levelBlock(), p = pet();
    return '<div class="card game-panel" id="gamePanel"><div class="gp-rings">' + ringsSVG(r, 150) + ringLegend(r) + '</div><div class="gp-mid"><div class="lvl"><span class="lvl-badge">' + lv.level + '</span><span><b>' + esc(lv.title) + "</b><small>" + lv.xp + " XP · encore " + lv.next + " pour le niveau " + (lv.level + 1) + '</small></span></div><div class="xpbar" role="progressbar" aria-valuenow="' + lv.pct + '" aria-valuemin="0" aria-valuemax="100"><i style="--w:' + lv.pct + '%"></i></div>' + streakBlock() + '<div class="gp-actions"><button class="secondary mini" data-act="goto" data-page="rewards">Récompenses</button><button class="secondary mini" data-act="journal-open">🌙 Bilan du soir</button></div></div><div class="gp-pet">' + petHTML(128) + '<div class="pet-bubble"><b>' + esc(p.name) + "</b> · " + esc(p.stage) + "<small>" + esc(p.msg) + "</small></div></div></div>";
  }
  function heatmap(weeks) {
    weeks = weeks || 18; const b = base(), today = D.today(), mon = D.add(D.startOfWeek(today), -7 * (weeks - 1)); let cells = "";
    for (let w = 0; w < weeks; w++) { cells += '<div class="hm-col" style="--i:' + w + '">'; for (let i = 0; i < 7; i++) { const d = D.add(mon, w * 7 + i), x = b.perDay[d] || 0, lv = d > today ? -1 : x === 0 ? 0 : x < 20 ? 1 : x < 50 ? 2 : x < 100 ? 3 : 4; cells += '<i class="hm l' + lv + '" title="' + esc(D.fmt(d, { weekday: "short", day: "numeric", month: "short" }) + " : " + (d > today ? "à venir" : x + " XP")) + '"></i>'; } cells += "</div>"; }
    return '<div class="heat"><div class="hm-days"><span>L</span><span></span><span>M</span><span></span><span>V</span><span></span><span>D</span></div><div class="hm-grid">' + cells + '</div></div><div class="hm-legend"><small>Moins</small><i class="hm l0"></i><i class="hm l1"></i><i class="hm l2"></i><i class="hm l3"></i><i class="hm l4"></i><small>Plus</small></div>';
  }
  function questsCard() {
    const q = quests();
    return '<div class="card"><div class="card-head"><div><h2>Défis de la semaine</h2><p class="muted small">Du ' + esc(D.short(D.startOfWeek(D.today()))) + " au " + esc(D.short(D.add(D.startOfWeek(D.today()), 6))) + ' · 3 nouveaux défis chaque lundi</p></div></div><div class="stack">' + q.map((x) => '<div class="quest ' + (x.done ? "done" : "") + '"><div class="q-main"><b>' + esc(x.text) + '</b><div class="xpbar sm"><i style="--w:' + MP.pct(x.value, x.target) + '%"></i></div><small class="muted">' + x.value + " / " + x.target + "</small></div>" + (x.claimed ? '<span class="pill ok">Coffre ouvert</span>' : x.done ? '<button class="primary mini chest" data-act="quest-claim" data-key="' + esc(x.key) + '">🎁 Ouvrir (+' + x.xp + " XP)</button>" : '<span class="chest-lock" title="Termine le défi pour ouvrir le coffre">🔒</span>') + "</div>").join("") + "</div></div>";
  }
  function medalsCard() {
    const m = medals(), n = m.filter((x) => x.unlocked).length;
    return '<div class="card"><div class="card-head"><div><h2>Médailles</h2><p class="muted small">' + n + " sur " + m.length + ' débloquées</p></div></div><div class="medal-grid">' + m.map((x) => '<div class="medal ' + (x.unlocked ? "got" : "locked") + '" title="' + esc(x.desc) + '"><div class="medal-art">' + glyph(x.art, x.emoji, 58, "") + "</div><b>" + esc(x.name) + "</b><small>" + (x.unlocked ? (x.date ? "Obtenue le " + D.short(x.date) : "Obtenue") : esc(x.desc)) + "</small></div>").join("") + "</div></div>";
  }
  function collectionCard() {
    const st = MP.db.game.stickers;
    return '<div class="card"><div class="card-head"><div><h2>Collection d\'autocollants</h2><p class="muted small">' + st.length + " sur " + STICKERS.length + ' · ouvre les coffres des défis pour en gagner</p></div></div><div class="sticker-grid">' + STICKERS.map((s) => '<div class="sticker-slot ' + (st.indexOf(s) >= 0 ? "got" : "") + '">' + (st.indexOf(s) >= 0 ? glyph(s, "⭐", 54, "") : "<span>?</span>") + "</div>").join("") + "</div></div>";
  }
  function levelCard() {
    const lv = levelBlock(), p = pet(), r = rings();
    return '<div class="card game-panel gp-big"><div class="gp-pet">' + petHTML(160) + '<div class="pet-bubble"><b>' + esc(p.name) + "</b> · " + esc(p.stage) + "<small>" + esc(p.msg) + "</small></div></div>" +
      '<div class="gp-mid"><div class="lvl"><span class="lvl-badge xl">' + lv.level + '</span><span><b>Niveau ' + lv.level + " · " + esc(lv.title) + "</b><small>" + lv.xp + " XP au total</small></span></div>" +
      '<div class="xpbar xp-big" role="progressbar" aria-valuenow="' + lv.pct + '" aria-valuemin="0" aria-valuemax="100"><i style="--w:' + lv.pct + '%"></i><span>' + lv.into + " / " + lv.need + " XP</span></div>" + streakBlock() + '<div class="gp-actions"><button class="secondary mini" data-act="pet-rename">Renommer</button><button class="primary mini" data-act="wrap-open" data-off="0">✨ Résumé de ma semaine</button></div></div>' +
      '<div class="gp-rings">' + ringsSVG(r, 150) + ringLegend(r) + "</div></div>";
  }
  function xpGuide() {
    return '<details class="card xp-guide"><summary><h2>Comment gagner des points ?</h2></summary><ul class="small"><li>Séance de sport terminée : <b>40 XP</b> · record personnel battu : <b>+10 XP</b></li><li>Tâche terminée : <b>10 XP</b> · chapitre étudié : <b>12 XP</b> · habitude réalisée : <b>6 XP</b></li><li>Activité d\'agenda terminée : <b>5 XP</b> · bilan du soir : <b>8 XP</b></li><li>Mode focus : <b>0,4 XP par minute</b> · carte révisée : <b>1 XP</b> (15 max par jour)</li><li>Transaction enregistrée : <b>2 XP</b> (3 par jour maximum)</li><li>Coffre d\'un défi de la semaine : <b>30 XP</b> et un autocollant</li></ul><p class="muted small">Reporter ou ignorer une activité ne rapporte rien. Niveau suivant : 50 × niveau × (niveau − 1) points au total.</p></details>';
  }

  /* Records personnels et comparaison de départ / arrivée (jour 1 contre jour 100, ou premier contre dernier entraînement). */
  function recordsCard() {
    const list = prs().slice().reverse().slice(0, 8);
    return '<div class="card"><div class="card-head"><div><h2>Records personnels</h2><p class="muted small">Un record = tu fais mieux que ton meilleur résultat précédent sur cet exercice (à charge égale).</p></div></div>' +
      (list.length ? '<div class="stack">' + list.map((p) => '<div class="pr-row"><span>🏆</span><span><b>' + esc(p.name) + "</b><small>" + esc(D.fmt(p.date, { day: "numeric", month: "long" })) + " · avant : " + p.was + (p.timed ? " s" : " rép.") + (p.load ? " · charge " + p.load + " kg" : "") + '</small></span><b class="up">' + p.value + (p.timed ? " s" : " rép.") + "</b></div>").join("") + "</div>" : '<div class="empty"><b>Pas encore de record</b>Ils apparaîtront dès qu\'un exercice dépasse ton meilleur résultat précédent.</div>') + "</div>";
  }
  function compareCard() {
    const ws = MP.db.workouts.slice().sort((a, b) => a.date.localeCompare(b.date) || String(a.startedAt).localeCompare(String(b.startedAt)));
    if (ws.length < 2) return '<div class="card"><div class="card-head"><div><h2>Départ contre arrivée</h2></div></div><div class="empty"><b>Il faut au moins deux séances</b>La comparaison montre ta progression entre ta première séance (jour 1) et ta séance la plus avancée (jour 100 ou la plus récente).</div></div>';
    const A = ws.find((w) => w.programDay === 1) || ws[0], B = ws.slice().reverse().find((w) => w.programDay === 100) || ws[ws.length - 1];
    if (A.id === B.id) return "";
    const val = (e) => { const t = e.unit === "s"; return Math.max(0, ...e.sets.map((s) => (t ? s.seconds : s.reps) || 0)); };
    const rows = []; A.exercises.forEach((ea) => { const eb = B.exercises.find((e) => e.id === ea.id); if (!eb) return; const a = val(ea), b = val(eb); if (a > 0 && b > 0) rows.push({ name: ea.name, a, b, timed: ea.unit === "s", pct: Math.round(((b - a) / a) * 100) }); });
    const label = (w) => (w.programDay ? "Jour " + w.programDay : D.short(w.date));
    return '<div class="card"><div class="card-head"><div><h2>Départ contre arrivée</h2><p class="muted small">' + esc(label(A)) + " (" + esc(D.short(A.date)) + ") contre " + esc(label(B)) + " (" + esc(D.short(B.date)) + ") · meilleure série par exercice</p></div></div>" +
      (rows.length ? '<div class="tablewrap"><table class="cmp-table"><thead><tr><th>Exercice</th><th class="right">' + esc(label(A)) + '</th><th class="right">' + esc(label(B)) + '</th><th class="right">Évolution</th></tr></thead><tbody>' + rows.map((r) => "<tr><td>" + esc(r.name) + '</td><td class="right">' + r.a + (r.timed ? " s" : "") + '</td><td class="right">' + r.b + (r.timed ? " s" : "") + '</td><td class="right ' + (r.pct > 0 ? "pos" : r.pct < 0 ? "neg" : "") + '">' + (r.pct > 0 ? "+" : "") + r.pct + " %</td></tr>").join("") + "</tbody></table></div>" : '<div class="empty"><b>Aucun exercice en commun</b>Ces deux séances n\'ont pas d\'exercice identique à comparer.</div>') + "</div>";
  }

  function render() {
    return levelCard() + '<div class="grid cols2 mt">' + questsCard() + '<div class="card"><div class="card-head"><div><h2>Régularité</h2><p class="muted small">Chaque carré est un jour : plus il est foncé, plus tu as gagné de points.</p></div></div>' + heatmap(18) + "</div></div>" + '<div class="grid cols2 mt">' + recordsCard() + compareCard() + "</div>" + '<div class="mt">' + medalsCard() + '</div><div class="mt">' + collectionCard() + '</div><div class="mt">' + xpGuide() + "</div>";
  }

  /* ---------- Actions ---------- */
  MP.act("pet-pat", (_d, el) => { if (MP.fx) MP.fx.hearts(el); const p = pet(); MP.toast(p.name + " ronronne 💜"); });
  MP.act("pet-rename", () => MP.form({ title: "Renommer ton compagnon", fields: [{ name: "name", label: "Nom", value: MP.db.game.petName, required: true }], onSubmit: (v) => { MP.db.game.petName = v.name.slice(0, 20); MP.save(); MP.refresh(); } }));
  MP.act("quest-claim", (d, el) => { const r = claim(d.key); if (!r) return; if (MP.fx) MP.fx.chest(el, r); MP.refresh(); });
  MP.act("wrap-open", (d) => openWrap(Number(d.off) || 0));

  /* Résumé de semaine : diapositives illustrées avec compteurs animés. */
  function slidesOf(w) {
    const n = (v, label, cls) => '<div class="wr-num ' + (cls || "") + '"><b data-count="' + v + '">0</b><small>' + label + "</small></div>";
    const none = (t) => '<p class="muted">' + t + "</p>";
    return [
      { emoji: "🐣", art: "mipi", c: "home", t: "Ta semaine", h: "Du " + D.short(w.wk) + " au " + D.short(w.end), body: n(w.xp, "points gagnés") + n(w.activeDays, "jours actifs sur 7") + (w.prs ? n(w.prs, "records battus") : "") },
      { emoji: "👟", art: "sneaker", c: "sport", t: "Sport", h: w.workouts ? w.workouts + " séance" + (w.workouts > 1 ? "s" : "") : "Semaine sans séance", body: w.workouts ? n(w.reps, "répétitions") + n(w.mins, "minutes d'effort") + (w.fav ? '<p class="wr-line">Exercice préféré : <b>' + esc(w.fav) + "</b></p>" : "") : none("Pas de séance enregistrée cette semaine. La prochaine sera la bonne !") },
      { emoji: "📚", art: "worm", c: "study", t: "Études", h: w.chapters ? w.chapters + " activité" + (w.chapters > 1 ? "s" : "") + " d'étude" : "Pas d'étude enregistrée", body: w.studyMin || w.chapters ? n(w.studyMin, "minutes chronométrées") + (w.topSubj ? '<p class="wr-line">Matière phare : <b>' + esc(w.topSubj) + "</b></p>" : "") : none("Aucune session enregistrée cette semaine.") },
      { emoji: "🐷", art: "piggy", c: "finance", t: "Argent", h: w.spent || w.earned ? "Dépensé : " + MP.money(w.spent) : "Aucune opération", body: w.spent || w.earned ? n(w.earned, "FCFA reçus") + n(w.spent, "FCFA dépensés") + (w.topCat ? '<p class="wr-line">Plus gros poste : <b>' + esc(w.topCat) + "</b></p>" : "") : none("Aucune transaction cette semaine.") },
      { emoji: "🦷", art: "tooth", c: "hygiene", t: "Bien-être", h: w.hdue ? Math.round((w.hdone / w.hdue) * 100) + " % de tes habitudes" : "Habitudes", body: (w.hdue ? n(w.hdone, "habitudes réalisées sur " + w.hdue) : none("Aucune habitude prévue.")) + (w.mood != null ? '<p class="wr-line">Humeur moyenne : <b>' + MOODS[Math.max(0, Math.min(4, Math.round(w.mood) - 1))] + " " + w.mood.toFixed(1).replace(".", ",") + " / 5</b></p>" : "") + (w.tasks ? '<p class="wr-line">Tâches terminées : <b>' + w.tasks + "</b></p>" : "") },
      { emoji: "🏆", art: "trophy", c: "rewards", t: "Bilan", h: w.bestDay ? "Ton meilleur jour : " + D.fmt(w.bestDay, { weekday: "long", day: "numeric", month: "long" }) : "À toi de jouer", body: w.bestDay ? n(w.bestXp, "points ce jour-là") + '<p class="wr-line">Continue comme ça, ' + esc(MP.db.game.petName || "Mipi") + " est fier de toi.</p>" : none("Fais une première action pour remplir ta prochaine semaine.") }
    ];
  }
  function openWrap(off) {
    const w = wrap(off), S = slidesOf(w); let i = 0;
    const rec = MP.modal.open({ title: "Résumé de ma semaine", cls: "modal-wrap", html: '<div class="wrap-tabs"><button class="ghost mini' + (off === 0 ? " on" : "") + '" data-w="0">Cette semaine</button><button class="ghost mini' + (off === 1 ? " on" : "") + '" data-w="1">Semaine dernière</button></div><div class="wrap-stage"></div><div class="wrap-dots"></div><div class="actions"><button type="button" class="secondary" data-prev>Précédent</button><span class="spacer"></span><button type="button" class="primary" data-next>Suivant</button></div>', onOpen(ov) {
      const stage = ov.querySelector(".wrap-stage"), dots = ov.querySelector(".wrap-dots");
      const show = () => {
        const s = S[i]; stage.innerHTML = '<div class="wrap-slide" style="--wc:var(--c-' + s.c + ')"><div class="wr-art">' + G.glyph(s.art, s.emoji, 150, "ar-bob") + '</div><span class="eyebrow">' + esc(s.t) + "</span><h3>" + esc(s.h) + '</h3><div class="wr-body">' + s.body + "</div></div>";
        dots.innerHTML = S.map((_, k) => '<i class="' + (k === i ? "on" : "") + '"></i>').join("");
        ov.querySelector("[data-prev]").disabled = i === 0; const nx = ov.querySelector("[data-next]"); nx.textContent = i === S.length - 1 ? "Terminer" : "Suivant";
        if (MP.fx) MP.fx.countUp(stage);
      };
      ov.querySelector("[data-prev]").addEventListener("click", () => { if (i > 0) { i--; show(); } });
      ov.querySelector("[data-next]").addEventListener("click", () => { if (i < S.length - 1) { i++; show(); } else MP.modal.close(rec); });
      ov.querySelectorAll("[data-w]").forEach((b) => b.addEventListener("click", () => { MP.modal.close(rec); openWrap(Number(b.dataset.w)); }));
      show();
    } });
  }
  G.openWrap = openWrap;

  /* Mise à jour des états persistés (gels, médailles, jours parfaits) et détection de ce qu'il faut fêter. Appelée par fx.check(). */
  function sync() {
    const g = MP.db.game, today = D.today(); let changed = false;
    const plan = freezePlan(); Object.keys(plan).forEach((d) => { if (!g.freezes[d]) { g.freezes[d] = true; changed = true; } });
    const r = rings(today); if (r.perfect && !g.perfect[today]) { g.perfect[today] = true; changed = true; }
    const newMedals = []; const c = ctx(); MEDALS.forEach((m) => { if (!g.medals[m.id] && m.test(c)) { g.medals[m.id] = today; changed = true; newMedals.push(m); } });
    if (changed) MP.save();
    return { newMedals, rings: r };
  }

  Object.assign(G, { W, lvlOfXp, xpOfLvl, titleOf, base, streaks, rings, quests, claim, medals, MEDALS, pet, petHTML, wrap, homePanel, heatmap, levelBlock, sync, ringsSVG, STICKERS, MOODS, state: () => { const b = base(); return { xp: b.xp, level: lvlOfXp(b.xp), prs: b.prs.length }; } });

  MP.registerPage({ id: "rewards", order: 7.5, label: "Récompenses", icon: "target", color: "rewards", title: "Reward Center", subtitle: "Niveaux, séries, défis et médailles : tout vient de ce que tu fais vraiment.", render });
})();
