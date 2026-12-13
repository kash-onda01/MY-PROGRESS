/* Animations de célébration (confettis, niveau, médaille, record, anneaux, pièces, coffre, cœurs, compteurs).
   Tout est dessiné en CSS / Web Animations : aucune image, aucun son, aucune requête réseau.
   Désactivable dans Paramètres > Préférences ; très réduites si le système demande « moins d'animations ». Les calques ne captent jamais les clics. */
(function () {
  "use strict";
  const MP = window.MP, D = MP.d, esc = MP.esc;
  const FX = (MP.fx = {});
  const COLORS = ["#ff6b6b", "#ffd24a", "#4fd1a1", "#69a8ff", "#d46bff", "#ff9a5c", "#ed91bd", "#54d0c8"];
  const reduced = () => { try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } };
  const on = () => !MP.db || MP.db.settings.fx !== false;
  const full = () => on() && !reduced();
  const layer = () => { let l = document.getElementById("fxlayer"); if (!l) { l = document.createElement("div"); l.id = "fxlayer"; l.setAttribute("aria-hidden", "true"); document.body.appendChild(l); } return l; };
  const rnd = (a, b) => a + Math.random() * (b - a);
  const kill = (el, ms) => setTimeout(() => { try { el.remove(); } catch (e) { /* ignoré */ } }, ms);
  const anim = (el, frames, opt) => { try { return el.animate(frames, opt); } catch (e) { return null; } };
  const centerOf = (el) => { if (!el || !el.getBoundingClientRect) return { x: innerWidth / 2, y: innerHeight / 3 }; const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };

  /* Confettis : n morceaux qui jaillissent d'un point puis retombent. */
  FX.confetti = (x, y, n) => {
    if (!full()) return; n = n || 36; const L = layer();
    for (let i = 0; i < n; i++) {
      const p = document.createElement("i"), w = rnd(6, 11), shape = Math.random();
      p.className = "cf"; p.style.cssText = "left:" + x + "px;top:" + y + "px;width:" + w + "px;height:" + (shape < 0.4 ? w : w * 0.5) + "px;background:" + COLORS[i % COLORS.length] + ";border-radius:" + (shape < 0.25 ? "50%" : "2px");
      L.appendChild(p);
      const dx = rnd(-220, 220), up = rnd(90, 260), dur = rnd(1100, 1900);
      anim(p, [{ transform: "translate(0,0) rotate(0deg)", opacity: 1 }, { transform: "translate(" + dx * 0.6 + "px," + -up + "px) rotate(" + rnd(120, 360) + "deg)", opacity: 1, offset: 0.35 }, { transform: "translate(" + dx + "px," + rnd(120, 340) + "px) rotate(" + rnd(400, 900) + "deg)", opacity: 0 }], { duration: dur, easing: "cubic-bezier(.2,.7,.4,1)", fill: "forwards" });
      kill(p, dur + 80);
    }
  };

  /* Pluie de confettis sur toute la largeur (niveau, journée parfaite). */
  FX.rain = (n) => {
    if (!full()) return; n = n || 60; const L = layer();
    for (let i = 0; i < n; i++) {
      const p = document.createElement("i"), w = rnd(6, 11); p.className = "cf"; p.style.cssText = "left:" + rnd(0, 100) + "vw;top:-20px;width:" + w + "px;height:" + w * 0.55 + "px;background:" + COLORS[i % COLORS.length];
      L.appendChild(p); const dur = rnd(1800, 3200), dx = rnd(-80, 80);
      anim(p, [{ transform: "translate(0,0) rotate(0)", opacity: 1 }, { transform: "translate(" + dx + "px," + (innerHeight + 40) + "px) rotate(" + rnd(300, 900) + "deg)", opacity: 0.9 }], { duration: dur, delay: rnd(0, 900), easing: "ease-in", fill: "forwards" });
      kill(p, dur + 1000);
    }
  };

  /* Points gagnés : pastille qui monte et s'efface. */
  FX.xp = (n, label) => {
    if (!on()) return; const L = layer(), el = document.createElement("div");
    el.className = "fx-xp"; el.innerHTML = "<b>+" + n + " XP</b>" + (label ? "<small>" + esc(label) + "</small>" : ""); L.appendChild(el);
    anim(el, reduced() ? [{ opacity: 0 }, { opacity: 1 }, { opacity: 1 }, { opacity: 0 }] : [{ transform: "translate(-50%,24px) scale(.6)", opacity: 0 }, { transform: "translate(-50%,0) scale(1.12)", opacity: 1, offset: 0.2 }, { transform: "translate(-50%,-8px) scale(1)", opacity: 1, offset: 0.7 }, { transform: "translate(-50%,-46px) scale(.95)", opacity: 0 }], { duration: 2100, easing: "ease-out", fill: "forwards" });
    kill(el, 2200);
    const art = document.querySelector("#hero .art"); if (art && full()) { art.classList.remove("ar-jump"); void art.getBoundingClientRect(); art.classList.add("ar-jump"); setTimeout(() => art.classList.remove("ar-jump"), 1000); }
  };

  /* Grande carte centrale (niveau, médaille, journée parfaite). */
  function banner(cls, html, ms, burst) {
    const L = layer(), el = document.createElement("div"); el.className = "fx-card " + cls; el.innerHTML = html; L.appendChild(el);
    anim(el, reduced() ? [{ opacity: 0 }, { opacity: 1 }, { opacity: 1 }, { opacity: 0 }] : [{ transform: "translate(-50%,-50%) scale(.3) rotate(-8deg)", opacity: 0 }, { transform: "translate(-50%,-50%) scale(1.12) rotate(2deg)", opacity: 1, offset: 0.22 }, { transform: "translate(-50%,-50%) scale(1) rotate(0)", opacity: 1, offset: 0.34 }, { transform: "translate(-50%,-50%) scale(1)", opacity: 1, offset: 0.88 }, { transform: "translate(-50%,-62%) scale(.9)", opacity: 0 }], { duration: ms || 3400, easing: "ease-out", fill: "forwards" });
    kill(el, (ms || 3400) + 100);
    if (burst && full()) { const c = centerOf(el); FX.confetti(c.x, c.y, 44); }
    try { if (navigator.vibrate && full()) navigator.vibrate(25); } catch (e) { /* ignoré */ }
  }
  FX.levelUp = (level, title) => { banner("lvlup", '<div class="fx-lvl-badge">' + level + '</div><span class="eyebrow">Niveau supérieur !</span><h3>' + esc(title) + "</h3><p>Tu passes au niveau " + level + ". Bravo !</p>", 3800, true); FX.rain(50); };
  FX.medal = (m) => banner("medal", '<div class="fx-medal-art">' + MP.game.glyph(m.art, m.emoji, 96, "") + '<i class="shine"></i></div><span class="eyebrow">Médaille débloquée</span><h3>' + esc(m.name) + "</h3><p>" + esc(m.desc) + "</p>", 3600, true);
  FX.perfect = () => { banner("perfect", '<div class="fx-sun">☀️</div><span class="eyebrow">Journée parfaite</span><h3>Tous tes anneaux sont fermés !</h3>', 3400, true); FX.rain(70); };
  FX.record = (p) => {
    if (!on()) return; const L = layer(), el = document.createElement("div"); el.className = "fx-record"; el.innerHTML = '<span class="fx-rec-ico">🏆</span><span><b>Nouveau record !</b><small>' + esc(p.name) + " : " + p.value + (p.timed ? " s" : " rép.") + " (avant : " + p.was + ")</small></span>"; L.appendChild(el);
    anim(el, reduced() ? [{ opacity: 0 }, { opacity: 1 }, { opacity: 1 }, { opacity: 0 }] : [{ transform: "translate(-50%,-90px) rotate(-3deg)", opacity: 0 }, { transform: "translate(-50%,0) rotate(2deg)", opacity: 1, offset: 0.14 }, { transform: "translate(-50%,0) rotate(-1.5deg)", offset: 0.2 }, { transform: "translate(-50%,0) rotate(1deg)", offset: 0.26 }, { transform: "translate(-50%,0) rotate(0)", opacity: 1, offset: 0.32 }, { transform: "translate(-50%,0)", opacity: 1, offset: 0.86 }, { transform: "translate(-50%,-90px)", opacity: 0 }], { duration: 3600, easing: "ease-out", fill: "forwards" });
    kill(el, 3700); const c = { x: innerWidth / 2, y: 70 }; FX.confetti(c.x, c.y, 28);
  };

  /* Anneau fermé : l'anneau pulse et des confettis jaillissent de son centre. */
  FX.ring = (name) => {
    if (!on()) return; const svg = document.querySelector("#gamePanel .rings, .game-panel .rings"); const c = centerOf(svg);
    if (svg && full()) { anim(svg, [{ transform: "scale(1)" }, { transform: "scale(1.14) rotate(6deg)" }, { transform: "scale(.97) rotate(-3deg)" }, { transform: "scale(1)" }], { duration: 800, easing: "ease-out" }); FX.confetti(c.x, c.y, 26); }
    MP.toast("Anneau « " + name + " » fermé !");
  };

  /* Pluie de pièces (revenu enregistré, objectif atteint). */
  FX.coins = (n) => {
    if (!full()) return; n = Math.min(n || 14, 30); const L = layer();
    for (let i = 0; i < n; i++) {
      const c = document.createElement("span"); c.className = "coin-fx"; c.textContent = "🪙"; c.style.cssText = "left:" + rnd(8, 92) + "vw;top:-30px;font-size:" + rnd(20, 34) + "px"; L.appendChild(c);
      const dur = rnd(1300, 2300); anim(c, [{ transform: "translateY(0) rotateY(0deg)", opacity: 1 }, { transform: "translateY(" + innerHeight * 0.55 + "px) rotateY(720deg)", opacity: 1, offset: 0.7 }, { transform: "translateY(" + innerHeight * 0.62 + "px) rotateY(900deg)", opacity: 0 }], { duration: dur, delay: rnd(0, 700), easing: "cubic-bezier(.3,0,.7,1)", fill: "forwards" });
      kill(c, dur + 900);
    }
  };

  /* Cœurs qui s'envolent (caresse du compagnon). */
  FX.hearts = (el) => {
    if (!full()) return; const c = centerOf(el), L = layer();
    for (let i = 0; i < 6; i++) { const h = document.createElement("span"); h.className = "heart-fx"; h.textContent = ["💜", "💖", "✨"][i % 3]; h.style.cssText = "left:" + (c.x + rnd(-30, 30)) + "px;top:" + (c.y - 10) + "px"; L.appendChild(h); const dur = rnd(900, 1500); anim(h, [{ transform: "translate(0,0) scale(.5)", opacity: 0 }, { transform: "translate(" + rnd(-20, 20) + "px,-30px) scale(1)", opacity: 1, offset: 0.25 }, { transform: "translate(" + rnd(-40, 40) + "px," + -rnd(80, 130) + "px) scale(1.1)", opacity: 0 }], { duration: dur, delay: i * 90, easing: "ease-out", fill: "forwards" }); kill(h, dur + 700); }
    const b = el.querySelector(".pet-body"); if (b) anim(b, [{ transform: "scale(1,1)" }, { transform: "scale(1.12,.88) translateY(6px)" }, { transform: "scale(.92,1.1) translateY(-14px)" }, { transform: "scale(1,1)" }], { duration: 650, easing: "ease-out" });
  };

  /* Coffre de défi : secousse, éclat et autocollant gagné. */
  FX.chest = (el, r) => {
    const c = centerOf(el); if (full()) { anim(el, [{ transform: "rotate(0)" }, { transform: "rotate(-14deg) scale(1.1)" }, { transform: "rotate(12deg) scale(1.1)" }, { transform: "rotate(-8deg)" }, { transform: "rotate(0)" }], { duration: 500 }); FX.confetti(c.x, c.y, 34); }
    FX.xp(r.xp, "Coffre ouvert");
    if (r.sticker) setTimeout(() => banner("medal", '<div class="fx-medal-art">' + MP.game.glyph(r.sticker, "⭐", 96, "") + '<i class="shine"></i></div><span class="eyebrow">Nouvel autocollant</span><h3>Ajouté à ta collection</h3>', 3000, false), 700);
  };

  /* Compteurs animés : tout élément [data-count] monte de 0 à sa valeur. */
  FX.countUp = (root) => {
    (root || document).querySelectorAll("[data-count]").forEach((el) => {
      const target = Number(el.dataset.count) || 0, fmt = (v) => new Intl.NumberFormat("fr-FR").format(Math.round(v));
      if (!full() || target === 0) { el.textContent = fmt(target); return; }
      const t0 = performance.now(), dur = 900 + Math.min(900, target / 10);
      const tick = (t) => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = fmt(target * e); if (k < 1 && document.contains(el)) requestAnimationFrame(tick); else el.textContent = fmt(target); };
      requestAnimationFrame(tick);
    });
  };

  /* ---------- Détection de ce qu'il faut fêter ---------- */
  let queue = [], playing = false;
  const play = () => {
    if (!on()) { queue = []; playing = false; const l = document.getElementById("fxlayer"); if (l) l.innerHTML = ""; return; }
    if (playing) return; const next = queue.shift(); if (!next) return; playing = true; next.run();
    setTimeout(() => { playing = false; play(); }, next.ms);
  };
  const enqueue = (ms, run) => { queue.push({ ms, run }); play(); };

  FX.check = () => {
    if (!MP.db || !MP.game || !MP.history) return;
    let s; try { s = MP.game.sync(); } catch (e) { console.error(e); return; }
    const g = MP.db.game, st = MP.game.state(), today = D.today();
    const income = MP.sum(MP.db.transactions.filter((t) => t.type === "income" && !MP.finance.isTransfer(t)), (t) => MP.num(t.amount));
    const cur = { xp: st.xp, level: st.level, prs: st.prs, day: today, rings: s.rings.closedCount, perfect: !!s.rings.perfect, tx: MP.db.transactions.length, income };
    const prev = g.seen;
    if (!on()) { queue = []; const l = document.getElementById("fxlayer"); if (l) l.innerHTML = ""; }
    if (!prev) { g.seen = cur; return; }
    const same = prev.day === today;
    if (on() && MP.ready) {
      const gain = cur.xp - prev.xp;
      if (gain > 0) {
        enqueue(2000, () => FX.xp(gain, MP.game.lastLabel ? MP.game.lastLabel() : ""));
        if (cur.level > prev.level) { const title = MP.game.titleOf(cur.level); enqueue(3900, () => FX.levelUp(cur.level, title)); }
      }
      s.newMedals.forEach((m) => enqueue(3700, () => FX.medal(m)));
      if (cur.prs > prev.prs) { const p = MP.game.prs().slice(-1)[0]; if (p) enqueue(3700, () => FX.record(p)); }
      if (same && cur.rings > prev.rings && !(cur.perfect && !prev.perfect)) { const done = s.rings.list.find((r) => r.closed && !r.rest) || s.rings.list[0]; enqueue(1500, () => FX.ring(done.label)); }
      if (cur.perfect && !(same && prev.perfect)) enqueue(3500, () => FX.perfect());
      if (cur.income > prev.income && cur.tx > prev.tx) enqueue(2600, () => FX.coins(16));
    }
    if (JSON.stringify(prev) !== JSON.stringify(cur)) { g.seen = cur; MP.save(); }
  };

  /* Le moteur est appelé après chaque affichage de page (une fois les données enregistrées). */
  const prevHook = MP.onRender;
  MP.onRender = function (p, main) { if (prevHook) prevHook(p, main); clearTimeout(FX._t); FX._t = setTimeout(FX.check, 260); };
})();
