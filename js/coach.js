/* Coach adaptatif du Sport Center : profil indépendant par exercice, calibration individuelle, progression adaptative.
   Tout est calculé localement, à partir de TES séries validées (db.workouts). Rien n'est inventé :
   - un exercice jamais réalisé est « à calibrer » (une série de calibration pendant la séance) ;
   - un exercice déjà connu et récent réutilise tes performances (pas de calibration inutile) ;
   - une variante plus difficile démarre prudemment à partir de ton niveau sur la variante plus facile ;
   - après chaque séance, la prochaine prescription est ajustée selon tes répétitions, ta difficulté ressentie, la qualité
     d'exécution, la charge, la douleur et la fatigue. Un seul levier change à la fois. Jamais d'échec musculaire imposé. */
(function () {
  "use strict";
  const MP = window.MP, D = MP.d, E = window.MP_EXERCISES, P = window.MP_PROGRAM;

  /* ---------- Constantes ---------- */
  const STALE_DAYS = 56;                       /* au-delà de 8 semaines sans l'exercice : nouvelle série de contrôle */
  const FEEL = [null, "Très facile", "Facile", "Adaptée", "Difficile", "Trop difficile"];
  const FEEL_SHORT = [null, "Très facile", "Facile", "Adaptée", "Difficile", "Trop dur"];
  const QUAL = { clean: "Propre", ok: "Correcte", poor: "Dégradée" };
  const RIR_FEEL = [null, 5, 3.5, 2.5, 1, 0];   /* répétitions en réserve estimées d'après la difficulté ressentie */
  const ZONE = { 1: [1.8, 3.0], 2: [2.3, 3.3], 3: [2.8, 3.8], 4: [2.3, 3.5] }; /* difficulté moyenne acceptable selon la phase */
  const r1 = (v) => Math.round(v * 10) / 10;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
  const phase = (n) => (n && P.phases[n - 1]) || null;
  const phRir = (n) => { const p = phase(n); return p && p.rirLo != null ? (p.rirLo + p.rirHi) / 2 : 2.5; };
  const legacyFeel = (eff) => (eff >= 1 ? (eff <= 3 ? 1 : eff <= 5 ? 2 : eff <= 7 ? 3 : eff <= 9 ? 4 : 5) : null);
  const setFeel = (s) => s.feel || legacyFeel(s.effort) || null;

  /* ---------- Stockage ---------- */
  const store = () => {
    const db = MP.db; if (!db.sport || typeof db.sport !== "object") db.sport = {};
    const s = db.sport;
    if (!s.profiles || typeof s.profiles !== "object" || Array.isArray(s.profiles)) s.profiles = {};
    if (!s.subs || typeof s.subs !== "object" || Array.isArray(s.subs)) s.subs = {};
    return s;
  };
  const get = (id) => store().profiles[id] || null;
  const newProfile = (id, unit, per) => ({ id, unit, per: !!per, est: null, estL: null, estR: null, tgt: null, load: null, prevLoad: null, tempo: 0, extraSets: 0, topRuns: 0, hardRuns: 0, degraded: 0, pain: null, suggest: null, sessions: 0, lastDate: null, lastDay: null, lastPhase: null, last: null, cals: [], adj: [] });

  /* ---------- Variantes : échelles de difficulté (du plus facile au plus difficile) ---------- */
  const LADDERS = [
    ["Incline_Push-Up", "Knee_Push-Up", "Pushups", "Tempo_Push-Up", "Weighted_Push-Up"],
    ["Pushups", "Archer_Push-Up_Assisted", "Archer_Push-Up", "Single-Arm_Push-Up"],
    ["Pushups", "Pseudo_Planche_Push-Up_Light", "Pseudo_Planche_Push-Up"],
    ["Pseudo_Planche_Lean", "Pseudo_Planche_Push-Up_Light"],
    ["Incline_Push-Up_Close-Grip", "Push-Ups_-_Close_Triceps_Position", "Diamond_Push-Up"],
    ["Chin-Up_Negative", "Chin-Up", "Weighted_Chin-Up"],
    ["Dead_Hang", "Chin-Up_Isometric_Hold"],
    ["One-Arm_Dumbbell_Row", "Renegade_Row"],
    ["Bodyweight_Squat", "Goblet_Squat", "Backpack_Squat"],
    ["Dumbbell_Rear_Lunge", "Split_Squat_with_Dumbbells", "Walking_Lunge", "Pistol_Squat_Assisted"],
    ["Butt_Lift_Bridge", "Loaded_Glute_Bridge", "Single_Leg_Glute_Bridge"],
    ["Standing_Dumbbell_Calf_Raise", "Single_Leg_Calf_Raise_Loaded"],
    ["Hamstring_Bridge", "Single_Leg_RDL", "Sliding_Leg_Curl"],
    ["Plank", "Plank_Loaded"], ["Plank", "Hollow_Body_Hold"],
    ["Leg_Raise_Floor", "Hanging_Knee_Raise", "Hanging_Leg_Raise"],
    ["Reverse_Crunch", "V-Up"], ["Crunches", "Weighted_Crunch"],
    ["Side_Lateral_Raise", "Lean-Away_Lateral_Raise"],
    ["Dumbbell_Bicep_Curl", "Stretch_Curl_Bottles"],
    ["Overhead_Press_Bottles", "Pike_Push-Up"]
  ];
  const usable = (id) => !!E.byId[id] && !E.byId[id].unavailable;
  function neighbours(id) {
    const out = { easier: [], harder: [] };
    LADDERS.forEach((l) => { const i = l.indexOf(id); if (i > 0 && usable(l[i - 1]) && out.easier.indexOf(l[i - 1]) < 0) out.easier.push(l[i - 1]); if (i >= 0 && i < l.length - 1 && usable(l[i + 1]) && out.harder.indexOf(l[i + 1]) < 0) out.harder.push(l[i + 1]); });
    return out;
  }
  const easier = (id) => neighbours(id).easier[0] || null;
  const harder = (id) => neighbours(id).harder[0] || null;

  /* Remplacements de variante choisis par l'utilisateur (ou acceptés après une proposition du coach) : original → variante. */
  function resolve(id) { const s = store().subs[id]; return s && usable(s) ? s : id; }
  const rootOf = (id) => { const k = Object.keys(store().subs).find((o) => store().subs[o] === id); return k || id; };
  function setSub(fromId, toId) { const st = store(), root = rootOf(fromId); if (!usable(toId) || toId === root) delete st.subs[root]; else st.subs[root] = toId; MP.save(); }

  /* ---------- Charges (bouteilles d'eau et sac de livres) ---------- */
  const ISO = { lbl: "kg par bouteille", s: 1.5, st: 0.5, cap: 5 };
  const LOAD = {
    Side_Lateral_Raise: ISO, "Lean-Away_Lateral_Raise": ISO, Reverse_Flyes: ISO, Single_Arm_Reverse_Fly: ISO, Floor_Fly_Bottles: ISO, Triceps_Kickback_Bottles: ISO,
    Dumbbell_Bicep_Curl: { lbl: "kg par bouteille", s: 2.5, st: 0.5, cap: 10 }, Hammer_Curls: { lbl: "kg par bouteille", s: 2.5, st: 0.5, cap: 10 },
    "Cross-Body_Hammer_Curl": { lbl: "kg", s: 2.5, st: 0.5, cap: 10 }, Concentration_Curl: { lbl: "kg", s: 2.5, st: 0.5, cap: 10 },
    Stretch_Curl_Bottles: { lbl: "kg par bouteille", s: 2.5, st: 0.5, cap: 5 }, Lying_Triceps_Extension: { lbl: "kg par bouteille", s: 2, st: 0.5, cap: 5 },
    External_Rotation_Side_Lying: { lbl: "kg (charge légère)", s: 0.5, st: 0.5, cap: 2 },
    Prone_YTW: { mode: "opt", lbl: "kg (facultatif, léger)", s: 0, st: 0.5, cap: 1.5 },
    Woodchop_Bottle: { lbl: "kg", s: 3, st: 1, cap: 10 },
    Floor_Press_Bottles: { lbl: "kg au total", s: 4, st: 1, cap: 20 }, Overhead_Press_Bottles: { lbl: "kg au total", s: 3, st: 1, cap: 12 },
    "Bent_Over_Two-Dumbbell_Row": { lbl: "kg au total", s: 5, st: 1, cap: 20 }, "One-Arm_Dumbbell_Row": { lbl: "kg", s: 5, st: 1, cap: 15 },
    Backpack_Pullover_Floor: { lbl: "kg", s: 4, st: 1, cap: 12 }, Overhead_Triceps_Extension: { lbl: "kg", s: 3, st: 1, cap: 12 },
    "Weighted_Push-Up": { lbl: "kg dans le sac", s: 3, st: 1, cap: 15 }, "Weighted_Chin-Up": { lbl: "kg dans le sac", s: 2, st: 1, cap: 10 },
    Goblet_Squat: { lbl: "kg", s: 5, st: 1, cap: 15 }, Backpack_Squat: { lbl: "kg dans le sac", s: 6, st: 2, cap: 25 }, Plie_Dumbbell_Squat: { lbl: "kg", s: 5, st: 1, cap: 15 },
    "Stiff-Legged_Dumbbell_Deadlift": { lbl: "kg", s: 5, st: 1, cap: 20 }, Good_Morning_Bag: { lbl: "kg", s: 5, st: 1, cap: 15 }, Single_Leg_RDL: { lbl: "kg", s: 3, st: 1, cap: 12 },
    Loaded_Glute_Bridge: { lbl: "kg", s: 5, st: 2, cap: 25 }, Standing_Dumbbell_Calf_Raise: { lbl: "kg", s: 5, st: 1, cap: 20 }, Single_Leg_Calf_Raise_Loaded: { lbl: "kg", s: 3, st: 1, cap: 15 },
    Weighted_Crunch: { lbl: "kg", s: 2, st: 1, cap: 8 }, Plank_Loaded: { lbl: "kg dans le sac", s: 3, st: 1, cap: 12 }, Wall_Sit_Loaded: { lbl: "kg", s: 5, st: 1, cap: 15 },
    Renegade_Row: { lbl: "kg par bouteille", s: 4, st: 1, cap: 10 },
    Walking_Lunge: { mode: "opt", lbl: "kg (facultatif)", s: 0, st: 1, cap: 15 }, Bottle_Rollout: false
  };
  function loadSpec(id) {
    const e = E.byId[id]; if (!e) return null;
    const t = LOAD[id]; if (t === false) return null; if (t) return Object.assign({ mode: "req" }, t);
    const eq = (e.eq || "").toLowerCase();
    if (/(sac|bouteille|livres)/.test(eq)) return /facultatif/.test(eq) ? { mode: "opt", lbl: "kg (facultatif)", s: 0, st: 1, cap: 20 } : { mode: "req", lbl: "kg au total", s: 3, st: 1, cap: 20 };
    return null; /* poids du corps */
  }

  /* ---------- Tempo ---------- */
  const TEMPO_OWN = { "Tempo_Push-Up": "Descente 4 s, pause 1 s (tempo propre à cet exercice)", "Chin-Up_Negative": "Descente lente de 4 à 5 s" };
  function tempoText(id, stage, timed) {
    if (timed) return "Position tenue sans bouger, respiration normale";
    if (TEMPO_OWN[id]) return TEMPO_OWN[id];
    return ["Descente 3 s, montée contrôlée", "Descente 4 s, montée contrôlée", "Descente 4 s + pause de 1 à 2 s dans la position difficile"][clamp(stage || 0, 0, 2)];
  }

  /* ---------- Valeurs d'une série (répétitions ou secondes, côté gauche / droit) ---------- */
  function sides(unit, s) {
    const L = unit === "s" ? s.secL : s.repsL, R = unit === "s" ? s.secR : s.repsR;
    if (L != null || R != null) return { L: L || 0, R: R || 0, sided: true };
    const v = unit === "s" ? s.seconds : s.reps;
    return v == null ? null : { L: v, R: v, sided: false };
  }
  /* Valeur de référence d'une série : pour un exercice unilatéral, le côté le plus faible (la progression suit le côté faible). */
  function weak(unit, s, per) { const x = sides(unit, s); if (!x) return null; return per && x.sided ? Math.min(x.L, x.R) : x.sided ? Math.max(x.L, x.R) : x.L; }
  function estOf(unit, v, feel, q) {
    let rir = feel ? RIR_FEEL[feel] : 2.5; if (q === "poor") rir = Math.min(rir, 0.5);
    return unit === "s" ? v * (1 + 0.1 * rir) : v + rir;
  }
  const ceilFor = (unit, hi) => (unit === "s" ? Math.round(hi * 1.5) : hi);
  const targetFromEst = (unit, est, rt, hi) => clamp(Math.round(unit === "s" ? est / (1 + 0.1 * rt) : est - rt), 1, ceilFor(unit, hi));

  /* ---------- Dernière séance d'un exercice (indication, jamais préremplie) ---------- */
  function lastSession(id, beforeId) {
    const ws = MP.db.workouts; let seen = beforeId == null;
    for (let i = ws.length - 1; i >= 0; i--) {
      const w = ws[i]; if (!seen) { if (w.id === beforeId) seen = true; continue; } if (w.test) continue;
      const e = (w.exercises || []).find((q) => q.id === id);
      if (e && e.sets && e.sets.length) { const lib = E.byId[id] || {}, unit = e.unit || lib.unit; return { date: w.date, unit, per: !!(e.per != null ? e.per : lib.per), sets: e.sets.map((q) => { const sd = sides(unit, q); return { v: weak(unit, q, !!lib.per), L: sd ? sd.L : null, R: sd ? sd.R : null, sided: !!(sd && sd.sided), load: q.load || null, feel: setFeel(q), quality: q.quality || null }; }) }; }
    }
    return null;
  }

  /* ---------- Prescription ---------- */
  function siblingEstimate(id) {
    const nb = neighbours(id).easier;
    for (let i = 0; i < nb.length; i++) { const p = get(nb[i]); if (p && p.est && p.lastDate) return { from: nb[i], est: p.est, load: p.load }; }
    return null;
  }
  /* ctx : { phase, lo, hi, sets, deload, test, date }  →  prescription adaptative pour cet exercice. */
  function prescribe(id, ctx) {
    ensure(); ctx = ctx || {};
    const lib = E.byId[id], pr = get(id), unit = lib.unit, per = !!lib.per, spec = loadSpec(id), ph = ctx.phase || null, rt = phRir(ph || 2);
    const lo = ctx.lo != null ? ctx.lo : lib.reps[0], hi = ctx.hi != null ? ctx.hi : lib.reps[1], date = ctx.date || D.today();
    const out = { id, unit, per, lo, hi, sets: ctx.sets || null, reps: null, load: spec && spec.s ? spec.s : null, loadSpec: spec, tempoStage: 0, tempo: tempoText(id, 0, unit === "s"), state: "cal", needsCal: true, check: false, notes: [], suggest: null, est: null, rir: ph ? P.phases[ph - 1].rir : "environ 2 à 3 répétitions en réserve", extra: 0 };
    if (ctx.test) { out.state = "test"; out.needsCal = false; out.load = null; return out; }
    if (!pr || pr.est == null) {
      const sib = siblingEstimate(id);
      if (sib) {
        out.state = "variant"; out.needsCal = false; out.est = null;
        out.reps = clamp(Math.round(unit === "s" ? (sib.est * 0.6) / (1 + 0.1 * rt) : sib.est * 0.6 - rt), 1, ceilFor(unit, hi));
        out.load = spec && sib.load != null && spec.mode !== "opt" ? sib.load : out.load;
        out.notes.push("Nouvelle variante : départ prudent à partir de ton niveau sur « " + E.byId[sib.from].name + " » (≈ " + Math.round(sib.est) + (unit === "s" ? " s" : " rép.") + "). Tes premières séries ajustent la suite.");
      } else {
        out.notes.push("Jamais réalisé : une série de calibration pendant la séance estimera ton niveau (pas un test maximal).");
      }
      return out;
    }
    out.est = pr.est; out.extra = pr.extraSets || 0; out.tempoStage = pr.tempo || 0; out.tempo = tempoText(id, pr.tempo, unit === "s");
    out.load = pr.load != null ? pr.load : out.load;
    const age = pr.lastDate ? D.diff(date, pr.lastDate) : 0;
    if (age > STALE_DAYS) {
      out.state = "stale"; out.needsCal = true; out.reps = pr.tgt;
      out.notes.push("Dernière fois il y a " + Math.round(age / 7) + " semaines : une série de contrôle vérifie ton niveau avant de continuer (niveau précédent ≈ " + Math.round(pr.est) + (unit === "s" ? " s" : " rép.") + ").");
      return out;
    }
    out.state = "known"; out.needsCal = false;
    out.reps = clamp(pr.tgt != null ? pr.tgt : targetFromEst(unit, pr.est, rt, hi), 1, ceilFor(unit, Math.max(hi, pr.tgt || 0)));
    if (unit !== "s") out.reps = Math.min(out.reps, hi);
    if (ctx.deload) { out.reps = Math.max(1, targetFromEst(unit, pr.est, 4, hi)); out.notes.push("Semaine allégée : on garde la charge, moins de séries et plus de marge (≈ 4 répétitions en réserve)."); }
    if (pr.pain && !ctx.deload) {
      const dd = D.diff(date, pr.pain.date);
      if (dd <= 21 && (pr.pain.clean || 0) < 2) {
        out.reps = Math.max(1, Math.round(out.reps * 0.8)); if (spec && out.load != null && spec.mode === "req") out.load = Math.max(spec.s || 0, r1(out.load - spec.st));
        out.notes.push("Douleur signalée le " + D.fmt(pr.pain.date, { day: "numeric", month: "short" }) + " : objectif et charge allégés. Arrête-toi à la moindre gêne.");
      }
    }
    if (!ctx.deload && !pr.pain && ph && pr.lastPhase && ph !== pr.lastPhase && pr.sessions >= 2) { out.check = true; out.notes.push("Nouvelle phase : la 1re série sert de point de contrôle pour réévaluer ton niveau."); }
    out.below = pr.tgt != null && pr.tgt < lo - 1; out.above = unit !== "s" && pr.tgt != null && pr.tgt >= hi && (pr.topRuns || 0) >= 1;
    if (pr.suggest && !(pr.suggest.later && D.diff(date, pr.suggest.later) < 7)) out.suggest = pr.suggest;
    return out;
  }

  function goalText(p, lib) {
    const u = lib.unit === "s" ? " s" : " rép.";
    if (p.state === "test") return lib.unit === "s" ? "durée maximale propre" : "maximum de répétitions propres";
    if (p.needsCal) return p.state === "stale" ? "série de contrôle, puis fourchette " + p.lo + "–" + p.hi + u : "à calibrer (1re série), fourchette " + p.lo + "–" + p.hi + u;
    const parts = [p.reps + u + (lib.per ? " par côté" : "") + " visées"];
    parts.push("fourchette " + p.lo + "–" + p.hi);
    if (p.loadSpec && p.load != null && p.load > 0) parts.push(p.load + " kg");
    return parts.join(" · ");
  }

  /* ---------- Apprentissage après chaque séance ---------- */
  function analyze(w, e) {
    const lib = E.byId[e.id]; if (!lib) return null;
    const unit = e.unit || lib.unit, per = e.per != null ? !!e.per : !!lib.per;
    const sets = (e.sets || []).filter((s) => weak(unit, s, per) > 0), painAny = (e.sets || []).some((s) => s.pain);
    if (!sets.length) return null;
    const pr = get(e.id), vals = sets.map((s) => weak(unit, s, per));
    const poor = sets.filter((s) => s.quality === "poor").length, feels = sets.map(setFeel).filter(Boolean), mf = feels.length ? avg(feels) : null;
    const loads = sets.map((s) => s.load).filter((v) => v > 0), loadUsed = loads.length ? Math.max.apply(null, loads) : null, mean = avg(vals);
    const L = pr && pr.last;
    const fatigue = !!(L && L.date !== w.date && mean != null && L.mean != null && mean <= L.mean - 1 && mf != null && L.mf != null && mf >= L.mf + 0.5 && Math.abs((loadUsed || 0) - (L.load || 0)) < 0.01);
    return { lib, unit, per, sets, vals, poor, feels, mf, loadUsed, mean, painAny, fatigue };
  }

  function apply(w, e, A, ctx) {
    const st = store(), id = e.id, lib = A.lib, unit = A.unit, per = A.per, sets = A.sets, vals = A.vals;
    let pr = st.profiles[id]; const first = !pr || pr.est == null; if (!pr) pr = st.profiles[id] = newProfile(id, unit, per);
    const ph = w.phase || null, rt = phRir(ph || 2), spec = loadSpec(id), isTest = !!w.test, deload = !!w.deload;
    const range = (e.presc && e.presc.lo != null) ? [e.presc.lo, e.presc.hi] : (Array.isArray(e.target) && e.target.length === 2 ? e.target : lib.reps), lo = range[0], hi = range[1];
    const res = { id, name: e.name || lib.name, cat: "ok", notes: [], suggest: null, first, loadUsed: A.loadUsed };
    const U = unit === "s" ? " s" : " rép.";
    const note = (k, t, from, to) => { t = t.replace(/\.{2,}$/, "."); pr.adj.push({ d: w.date, day: w.programDay || null, ph, k, t, from: from == null ? null : from, to: to == null ? null : to }); if (pr.adj.length > 60) pr.adj.shift(); res.notes.push(t); };
    const lead = sets.find((s) => s.cal) || sets.find((s) => s.chk) || sets[0];
    const feelLead = setFeel(lead) || (isTest ? 4 : null), sd = sides(unit, lead);
    const estL = estOf(unit, sd.L, feelLead, lead.quality), estR = estOf(unit, sd.R, feelLead, lead.quality), estNew = per ? Math.min(estL, estR) : estL;
    const loadUp = A.loadUsed != null && pr.load != null && A.loadUsed > pr.load + 0.01, loadChanged = A.loadUsed != null && pr.load != null && Math.abs(A.loadUsed - pr.load) > 0.01;
    const poorMajor = A.poor > 0 && A.poor >= Math.ceil(sets.length / 2);
    const tgtUsed = (e.presc && e.presc.reps) || pr.tgt || null;
    const meta = { date: w.date, mean: A.mean, mf: A.mf, load: A.loadUsed };

    /* journal de calibration / contrôle / test */
    const kind = isTest ? "test" : lead.cal ? "calibration" : lead.chk ? "contrôle" : first ? "historique" : null;
    const logCal = () => { if (!kind) return; pr.cals.push({ d: w.date, day: w.programDay || null, ph, name: e.name || lib.name, v: weak(unit, lead, per), L: sd.sided ? sd.L : null, R: sd.sided ? sd.R : null, load: lead.load || null, feel: setFeel(lead), q: lead.quality || null, est: r1(estNew), src: kind }); if (pr.cals.length > 20) pr.cals.shift(); };

    /* 1. douleur : on ne force rien */
    if (A.painAny) {
      res.cat = "pain"; pr.pain = { date: w.date, text: (e.note || "").slice(0, 140), clean: 0 }; pr.topRuns = 0; pr.hardRuns = 0;
      if (first) { pr.est = r1(estNew * 0.85); pr.estL = pr.est; pr.estR = pr.est; pr.tgt = targetFromEst(unit, pr.est, rt, hi); }
      const from = pr.tgt; if (pr.tgt != null) pr.tgt = Math.max(1, Math.round(pr.tgt * 0.8));
      if (spec && spec.mode === "req" && pr.load != null) pr.load = Math.max(spec.s || 0, r1(pr.load - spec.st));
      note("pain", "Douleur ou gêne signalée : objectif et charge allégés, pas de progression.", from, pr.tgt);
      const ez = easier(id); if (ez) pr.suggest = { kind: "variant-", to: ez, why: "douleur" };
      finish(); return res;
    }
    if (pr.pain) { pr.pain.clean = (pr.pain.clean || 0) + 1; if (pr.pain.clean >= 2) { note("pain-end", "Deux séances sans douleur : reprise normale.", null, null); pr.pain = null; } }

    /* 2. première donnée, calibration, contrôle de phase, test, ou charge changée par toi : on (ré)estime le niveau */
    const revert = loadUp && poorMajor;
    if (!revert && (first || lead.cal || lead.chk || isTest || loadChanged)) {
      pr.est = r1(estNew); pr.estL = r1(estL); pr.estR = r1(estR);
      if (A.loadUsed != null) { pr.prevLoad = pr.load; pr.load = A.loadUsed; }
      const from = pr.tgt; pr.tgt = targetFromEst(unit, pr.est, rt, hi); pr.topRuns = 0; pr.hardRuns = 0; pr.degraded = A.poor ? 1 : 0;
      if (first) note("init", (isTest ? "Niveau initial (évaluation) : " : lead.cal ? "Calibration : " : "Niveau initial : ") + "≈ " + Math.round(pr.est) + U + " propres au maximum → objectif " + pr.tgt + U + ".", null, pr.tgt);
      else if (lead.chk) note("check", "Point de contrôle : niveau ≈ " + Math.round(pr.est) + U + " → objectif " + pr.tgt + U + ".", from, pr.tgt);
      else if (loadChanged) note("load", "Charge notée : " + A.loadUsed + " kg → objectif " + pr.tgt + U + ".", from, pr.tgt);
      else note("est", "Niveau réévalué : ≈ " + Math.round(pr.est) + U + " → objectif " + pr.tgt + U + ".", from, pr.tgt);
      if (!isTest && ph && !deload) {
        if (pr.tgt < lo - 1) { const ez = easier(id); res.cat = "tooHard"; if (ez) pr.suggest = { kind: "variant-", to: ez, why: "trop difficile pour la fourchette prévue" }; }
        else if (unit !== "s" && estNew - rt > hi + 2) { res.cat = "veryEasy"; if (!(spec && spec.mode !== "opt" && (pr.load || 0) + spec.st <= spec.cap)) { const hz = harder(id); if (hz) pr.suggest = { kind: "variant+", to: hz, why: "trop facile pour la fourchette prévue" }; } }
      }
      finish(); logCal(); return res;
    }
    logCal();

    /* 3. séance allégée ou évaluation : on enregistre sans modifier la progression */
    if (deload) { res.cat = "deload"; note("deload", "Semaine allégée : progression en pause, charge conservée.", null, null); finish(); return res; }

    /* 4. verdict de la séance */
    const zone = ZONE[ph || 2] || ZONE[2], incomplete = sets.filter((s) => s.incomplete).length;
    let cat;
    if (poorMajor || revert) cat = "technique";
    else if (incomplete || (A.mf != null && A.mf >= 4.4) || sets.some((s) => s.feel === 5)) cat = "tooHard";
    else if (A.mf != null && A.mf > zone[1]) cat = "hard";
    else if (A.mf != null && A.mf <= 1.5) cat = "veryEasy";
    else if (A.mf != null && A.mf < zone[0]) cat = "easy";
    else cat = "ok";
    res.cat = cat;
    const hold = ctx.hold || A.fatigue;
    const lSpec = spec && spec.mode ? spec : null;
    const tgt0 = pr.tgt != null ? pr.tgt : targetFromEst(unit, pr.est, rt, hi);
    pr.tgt = tgt0;

    if (cat === "technique") {
      pr.topRuns = 0; pr.degraded++; pr.hardRuns = 0;
      if (revert) note("load-", "Avec " + A.loadUsed + " kg ta technique se dégrade : on reste à " + pr.load + " kg (une charge plus lourde n'est pas une progression si l'exécution se dégrade).", A.loadUsed, pr.load);
      else { const to = Math.max(1, pr.tgt - 1); note("hold", "Technique à consolider : on ne compte pas les répétitions dégradées, objectif " + (to < pr.tgt ? pr.tgt + " → " + to : "maintenu") + U + ".", pr.tgt, to); pr.tgt = to; }
      if (pr.degraded >= 2) { const ez = easier(id); if (ez && !pr.suggest) pr.suggest = { kind: "variant-", to: ez, why: "technique dégradée deux séances de suite" }; }
    } else if (cat === "tooHard" || cat === "hard") {
      pr.topRuns = 0; pr.degraded = 0; pr.hardRuns++;
      const dec = cat === "tooHard" ? 2 : 1, to = Math.max(1, pr.tgt - dec);
      if (to < pr.tgt) { note("reps-", "Séance " + (cat === "tooHard" ? "trop difficile" : "difficile") + " : objectif " + pr.tgt + " → " + to + U + ".", pr.tgt, to); pr.tgt = to; } else note("hold", "Séance " + (cat === "tooHard" ? "trop difficile" : "difficile") + " : objectif maintenu au plus bas.", pr.tgt, pr.tgt);
      if (pr.hardRuns >= 2 || (cat === "tooHard" && pr.tgt <= Math.max(1, lo - 2))) {
        if (lSpec && lSpec.mode === "req" && pr.load != null && pr.load > (lSpec.s || 0)) { const to2 = Math.max(lSpec.s || 0, r1(pr.load - lSpec.st)); note("load-", "Charge réduite : " + pr.load + " → " + to2 + " kg.", pr.load, to2); pr.prevLoad = pr.load; pr.load = to2; pr.tgt = clamp(Math.round(lo + (hi - lo) * 0.4), 1, hi); pr.hardRuns = 0; }
        else { const ez = easier(id); if (ez && !pr.suggest) pr.suggest = { kind: "variant-", to: ez, why: "difficile plusieurs séances de suite" }; }
      }
    } else { /* ok / easy / veryEasy */
      pr.hardRuns = 0; pr.degraded = 0;
      const metAll = !tgtUsed || vals.every((v) => v >= tgtUsed), topRef = Math.max(hi, tgtUsed || 0), atTop = unit !== "s" ? vals.every((v) => v >= hi) : vals.every((v) => v >= topRef);
      if (hold) { note("hold", "Performances en baisse avec plus de fatigue : on ne force pas, objectif maintenu.", pr.tgt, pr.tgt); pr.topRuns = 0; }
      else if (!metAll) { pr.topRuns = 0; }
      else {
        const inc = unit === "s" ? (cat === "veryEasy" ? 10 : cat === "easy" ? 7 : 5) : (cat === "veryEasy" ? 3 : cat === "easy" ? 2 : 1);
        if (pr.tgt < hi) { const to = Math.min(hi, pr.tgt + inc); note("reps+", "Objectif : " + pr.tgt + " → " + to + U + (cat === "ok" ? "" : " (séance " + (cat === "veryEasy" ? "très facile" : "facile") + ")") + ".", pr.tgt, to); pr.tgt = to; }
        if (atTop && pr.tgt >= Math.min(hi, ceilFor(unit, hi))) {
          pr.topRuns += cat === "veryEasy" ? 2 : 1;
          if (pr.topRuns >= 2) progressStep(pr, id, lo, hi, ph, unit, lSpec, note, w);
        } else pr.topRuns = 0;
      }
    }
    finish(); res.suggest = pr.suggest || null; return res;

    function finish() {
      pr.sessions++; pr.lastDate = w.date; pr.lastDay = w.programDay || null; pr.lastPhase = ph; pr.last = meta; pr.unit = unit; pr.per = per;
      if (pr.est != null && pr.tgt == null) pr.tgt = targetFromEst(unit, pr.est, rt, hi);
      res.suggest = pr.suggest || null;
    }
  }

  /* Progression : UN seul levier à la fois, dans l'ordre tempo → pause → (durée / charge / variante) → série en plus (sur proposition). */
  function progressStep(pr, id, lo, hi, ph, unit, lSpec, note, w) {
    pr.topRuns = 0;
    const U = unit === "s" ? " s" : " rép.", reset = () => clamp(Math.round(lo + (hi - lo) * 0.3), 1, hi);
    if (unit !== "s" && !TEMPO_OWN[id] && pr.tempo < 2) {
      pr.tempo++; const from = pr.tgt; pr.tgt = reset();
      note("tempo", pr.tempo === 1 ? "Haut de la fourchette atteint plusieurs séances : même charge, descente plus lente (4 s). Objectif " + pr.tgt + U + "." : "Haut de la fourchette atteint de nouveau : ajoute une pause de 1 à 2 s dans la position difficile. Objectif " + pr.tgt + U + ".", from, pr.tgt); return "tempo";
    }
    if (unit === "s") {
      const cap = Math.round(hi * 1.5);
      if (pr.tgt < cap) { const to = Math.min(cap, pr.tgt + 5); note("time+", "Durée visée : " + pr.tgt + " → " + to + " s.", pr.tgt, to); pr.tgt = to; return "time+"; }
    }
    if (lSpec && lSpec.mode === "req" && (pr.load || 0) + lSpec.st <= lSpec.cap) {
      const from = pr.load, to = r1((pr.load || lSpec.s || 0) + lSpec.st); pr.prevLoad = pr.load; pr.load = to;
      const t0 = pr.tgt; pr.tgt = reset(); pr.est = r1(Math.max(1, pr.est - (unit === "s" ? 0 : 2)));
      note("load+", "Haut de la fourchette atteint, technique propre : charge " + (from == null ? "" : from + " → ") + to + " kg. Objectif " + pr.tgt + U + ".", t0, pr.tgt); return "load+";
    }
    const hz = harder(id);
    if (hz && pr.degraded === 0 && pr.sessions >= 3) { if (!pr.suggest) { pr.suggest = { kind: "variant+", to: hz, why: "haut de la fourchette, technique maîtrisée" }; note("suggest", "Prêt pour une variante plus difficile : « " + E.byId[hz].name + " » (à accepter si tu le souhaites).", null, null); } return "variant+"; }
    if (!pr.extraSets && !pr.suggest) { pr.suggest = { kind: "sets+", why: "tous les leviers sont déjà utilisés" }; note("suggest", "Tous les leviers sont utilisés : une série en plus est proposée (facultatif).", null, null); return "sets+"; }
    return null;
  }

  function learnWorkout(w) {
    const exs = (w.exercises || []).filter((e) => e && E.byId[e.id]);
    const An = exs.map((e) => analyze(w, e));
    const nf = An.filter((a) => a && a.fatigue).length, n = An.filter(Boolean).length;
    const ctx = { hold: !!(w.energy && w.energy <= 3) || (nf >= 2 && nf >= n / 2) };
    return exs.map((e, i) => (An[i] ? apply(w, e, An[i], ctx) : e.pain ? applyPainOnly(w, e) : null)).filter(Boolean);
  }
  /* Exercice arrêté pour douleur avant la moindre série validée : on note la douleur et on allège la suite. */
  function applyPainOnly(w, e) {
    const lib = E.byId[e.id], st = store(), unit = lib.unit, per = !!lib.per, spec = loadSpec(e.id);
    let pr = st.profiles[e.id]; if (!pr) pr = st.profiles[e.id] = newProfile(e.id, unit, per);
    pr.pain = { date: w.date, text: (e.note || "").slice(0, 140), clean: 0 }; pr.topRuns = 0; pr.hardRuns = 0;
    const from = pr.tgt; if (pr.tgt != null) pr.tgt = Math.max(1, Math.round(pr.tgt * 0.8));
    if (spec && spec.mode === "req" && pr.load != null) pr.load = Math.max(spec.s || 0, r1(pr.load - spec.st));
    const ez = easier(e.id); if (ez) pr.suggest = { kind: "variant-", to: ez, why: "douleur" };
    const t = "Exercice arrêté pour douleur ou gêne : objectif et charge allégés, aucune progression.";
    pr.adj.push({ d: w.date, day: w.programDay || null, ph: w.phase || null, k: "pain", t, from: from == null ? null : from, to: pr.tgt }); if (pr.adj.length > 60) pr.adj.shift();
    return { id: e.id, name: e.name || lib.name, cat: "pain", notes: [t], suggest: pr.suggest || null, first: false, loadUsed: null };
  }

  /* Résultat d'une série de calibration : niveau estimé, objectif de travail et conseil si on est hors de la fourchette. */
  function calResult(id, set, ctx) {
    const lib = E.byId[id], unit = lib.unit, per = !!lib.per, rt = phRir(ctx.phase || 2), lo = ctx.lo, hi = ctx.hi, spec = loadSpec(id);
    const sd = sides(unit, set); if (!sd) return null;
    const f = set.feel || 3, est = r1(per ? Math.min(estOf(unit, sd.L, f, set.quality), estOf(unit, sd.R, f, set.quality)) : estOf(unit, sd.L, f, set.quality));
    const raw = unit === "s" ? est / (1 + 0.1 * rt) : est - rt, tgt = targetFromEst(unit, est, rt, hi);
    const out = { est, tgt, raw, lo, hi, state: raw < lo - 1 ? "tooHard" : (unit !== "s" && raw > hi + 2) || (unit === "s" && raw > Math.round(hi * 1.5) + 5) ? "tooEasy" : "ok", easier: easier(id), harder: harder(id), load: set.load || null, loadAdvice: null, loadSpec: spec };
    if (spec && spec.mode === "req" && set.load != null) {
      const step = spec.st;
      if (out.state === "tooEasy") { const k = clamp(Math.round((raw - hi) / 4), 1, 4); out.loadAdvice = Math.min(spec.cap, r1(set.load + k * step)); if (out.loadAdvice <= set.load) out.loadAdvice = null; }
      else if (out.state === "tooHard") { const k = clamp(Math.round((lo - raw) / 3), 1, 4); const v = Math.max(0.5, r1(set.load - k * step)); if (v < set.load) out.loadAdvice = v; }
    }
    return out;
  }

  /* ---------- Propositions du coach (acceptées ou reportées par l'utilisateur) ---------- */
  function acceptSuggest(id) {
    const pr = get(id); if (!pr || !pr.suggest) return false; const s = pr.suggest;
    if (s.kind === "sets+") pr.extraSets = 1;
    else if (s.to) setSub(id, s.to);
    pr.suggest = null; MP.save(); return true;
  }
  function dismissSuggest(id) { const pr = get(id); if (pr && pr.suggest) { pr.suggest.later = D.today(); MP.save(); } }
  function removeExtraSet(id) { const pr = get(id); if (pr) { pr.extraSets = 0; MP.save(); } }

  /* ---------- Migration : profils construits à partir de l'historique existant (une seule fois, données conservées) ---------- */
  let building = false;
  function rebuild() {
    building = true;
    try {
      const st = store(); st.profiles = {};
      MP.db.workouts.slice().sort((a, b) => a.date.localeCompare(b.date) || String(a.startedAt).localeCompare(String(b.startedAt))).forEach((w) => { try { learnWorkout(w); } catch (err) { console.error(err); } });
      st.coachV = 1;
    } finally { building = false; }
  }
  function ensure() { if (building) return; const st = store(); if (st.coachV === 1) return; rebuild(); MP.save(); }

  MP.coach = { FEEL, FEEL_SHORT, QUAL, STALE_DAYS, LADDERS, neighbours, easier, harder, resolve, rootOf, setSub, loadSpec, tempoText, sides, weak, estOf, setFeel, phRir, get, prescribe, goalText, lastSession, learnWorkout, calResult, acceptSuggest, dismissSuggest, removeExtraSet, rebuild, ensure, targetFromEst, ZONE };
})();
