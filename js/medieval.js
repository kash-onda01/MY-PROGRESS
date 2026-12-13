/* Style médiéval : dessins originaux (SVG écrits à la main, aucun fichier externe) et mise en scène.
   Actif seulement si Paramètres > Préférences > Style = Médiéval. Purement décoratif : ne lit ni ne modifie aucune donnée. */
(function () {
  "use strict";
  const MP = window.MP;
  const skin = () => { const s = MP.db.settings; return s.skin === "medieval" || s.skin === "cartoon" || s.skin === "plain" ? s.skin : s.cartoon === false ? "plain" : "cartoon"; };
  MP.skin = skin;

  /* ---------- Briques de dessin ---------- */
  const K = "#2a1708";
  const o = (d, fill, x) => {
    x = x || ""; let st = K, sw = "3"; const m1 = /stroke="([^"]+)"/.exec(x), m2 = /stroke-width="([^"]+)"/.exec(x);
    if (m1) { st = m1[1]; x = x.replace(m1[0], ""); } if (m2) { sw = m2[1]; x = x.replace(m2[0], ""); }
    return '<path d="' + d + '" fill="' + fill + '" stroke="' + st + '" stroke-width="' + sw + '" stroke-linejoin="round" stroke-linecap="round" ' + x.trim() + "/>";
  };
  const E = (cx, cy, rx, ry, fill, sw) => '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="' + fill + '" stroke="' + K + '" stroke-width="' + (sw || 3) + '"/>';
  const C = (cx, cy, r, fill, sw) => E(cx, cy, r, r, fill, sw);
  const R = (x, y, w, h, r, fill, sw) => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + r + '" fill="' + fill + '" stroke="' + K + '" stroke-width="' + (sw || 3) + '" stroke-linejoin="round"/>';
  const L = (d, stroke, w) => '<path d="' + d + '" fill="none" stroke="' + stroke + '" stroke-width="' + (w || 2.5) + '" stroke-linecap="round" stroke-linejoin="round"/>';
  const dot = (cx, cy, r, f) => '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + (f || K) + '"/>';
  const shine = (cx, cy, rx, ry, rot) => '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="#fff" opacity=".4"' + (rot ? ' transform="rotate(' + rot + " " + cx + " " + cy + ')"' : "") + "/>";
  const STEEL = "url(#mg-steel)", GOLD = "url(#mg-gold)", RED = "url(#mg-red)", WOOD = "url(#mg-wood)", GREEN = "url(#mg-green)", PARCH = "url(#mg-parch)", BLUE = "url(#mg-blue)", PURPLE = "url(#mg-purple)", PINK = "url(#mg-pink)";
  const star = (cx, cy, r, f) => { let d = ""; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r; d += (i ? "L" : "M") + (cx + Math.cos(a) * rr).toFixed(1) + " " + (cy + Math.sin(a) * rr).toFixed(1); } return o(d + "Z", f || GOLD, 'stroke-width="2.5"'); };
  const spark = (cx, cy, r) => '<path d="M' + cx + " " + (cy - r) + " Q" + cx + " " + cy + " " + (cx + r) + " " + cy + " Q" + cx + " " + cy + " " + cx + " " + (cy + r) + " Q" + cx + " " + cy + " " + (cx - r) + " " + cy + " Q" + cx + " " + cy + " " + cx + " " + (cy - r) + ' Z" fill="#fff6c8" stroke="#e0a526" stroke-width="1.5"/>';

  const DEFS = '<svg id="mdefs" width="0" height="0" style="position:absolute" aria-hidden="true"><defs>' +
    [["steel", "#f1f5fa", "#aab9cb", "#6b7d93"], ["gold", "#ffe9a0", "#efb93c", "#b97a15"], ["red", "#ea6a5c", "#b92f2c", "#7c1a1b"], ["wood", "#b27a40", "#7d4b22", "#4e2e14"], ["green", "#a3dd88", "#56ac55", "#2f753b"], ["parch", "#fdf3d6", "#f0dca9", "#d9bd80"], ["blue", "#7db2ea", "#3f76bb", "#26497f"], ["purple", "#b99ce8", "#8057c0", "#5a3a92"], ["pink", "#ffaccb", "#e0568f", "#a8326a"]]
      .map((g) => '<linearGradient id="mg-' + g[0] + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + g[1] + '"/><stop offset=".55" stop-color="' + g[2] + '"/><stop offset="1" stop-color="' + g[3] + '"/></linearGradient>').join("") + "</defs></svg>";

  /* ---------- Dragon (mascotte évolutive) ---------- */
  function dragon(opt) {
    opt = opt || {};
    return o("M30 66 Q4 40 10 16 Q27 24 35 44 Q41 30 47 28 Q42 46 45 60 Z", PURPLE) + o("M90 66 Q116 40 110 16 Q93 24 85 44 Q79 30 73 28 Q78 46 75 60 Z", PURPLE) +
      o("M84 98 Q116 102 110 76 Q106 70 100 76 Q102 90 84 90 Z", GREEN) + o("M106 74 L116 68 L112 80 Z", GOLD, 'stroke-width="2"') +
      E(60, 82, 31, 28, GREEN) + E(60, 88, 19, 21, "#f6e3a1", 2.5) + L("M50 80 H70 M48 88 H72 M50 96 H70", "#d9bd6a", 2) +
      E(43, 108, 11, 6, GREEN) + E(77, 108, 11, 6, GREEN) + L("M37 108 V112 M43 109 V113 M49 108 V112", K, 2) + L("M71 108 V112 M77 109 V113 M83 108 V112", K, 2) +
      (opt.armor ? o("M38 76 Q60 66 82 76 L78 102 Q60 110 42 102 Z", STEEL) + L("M60 70 V106 M44 88 H76", "#b97a15", 4) + C(30, 74, 9, STEEL, 2.5) + C(90, 74, 9, STEEL, 2.5) : "") +
      E(60, 48, 29, 25, GREEN) + shine(48, 34, 11, 5, -20) + E(60, 59, 16, 11, "#bfe9a8", 2.5) + dot(55, 59, 1.8) + dot(65, 59, 1.8) +
      o("M40 30 L33 8 L50 24 Z", "#f6e3a1", 'stroke-width="2.5"') + o("M80 30 L87 8 L70 24 Z", "#f6e3a1", 'stroke-width="2.5"') +
      (opt.crown ? o("M42 28 L40 10 L52 20 L60 6 L68 20 L80 10 L78 28 Z", GOLD) + C(60, 18, 3, RED, 1.5) : o("M54 26 L60 13 L66 26 Z", GOLD, 'stroke-width="2.5"')) +
      '<circle cx="47" cy="44" r="8" fill="#fff" stroke="' + K + '" stroke-width="2.5"/><circle cx="73" cy="44" r="8" fill="#fff" stroke="' + K + '" stroke-width="2.5"/>' + dot(49, 45, 4.2) + dot(75, 45, 4.2) + dot(50.5, 43.5, 1.4, "#fff") + dot(76.5, 43.5, 1.4, "#fff") +
      L("M53 67 Q60 73 67 67", K, 2.8) + '<circle cx="36" cy="58" r="4.5" fill="#ff8aa5" opacity=".55"/><circle cx="84" cy="58" r="4.5" fill="#ff8aa5" opacity=".55"/>';
  }
  function egg(cracked) {
    return o("M60 10 Q94 38 92 76 Q90 110 60 110 Q30 110 28 76 Q26 38 60 10 Z", PARCH) + C(46, 74, 7, GREEN, 2) + C(74, 62, 6, GREEN, 2) + C(62, 92, 8, GREEN, 2) + C(50, 44, 5, GREEN, 2) + C(72, 86, 4, GREEN, 2) + shine(48, 36, 8, 14, 20) +
      (cracked ? o("M34 58 L46 52 L54 62 L64 50 L74 60 L86 52 L84 66 L34 66 Z", "#2a1708") + dot(50, 60, 2.6, "#fff") + dot(70, 60, 2.6, "#fff") + L("M60 12 L56 28 L66 38 L58 52", K, 2.5) : "");
  }

  /* ---------- Personnages et objets ---------- */
  const ART = {
    knight: () => o("M58 26 Q40 2 68 3 Q96 2 82 30 Q74 16 64 26 Z", RED) + o("M14 120 Q16 100 38 98 H82 Q104 100 106 120 Z", STEEL) + L("M24 112 H96", "#c68b1f", 4) +
      o("M30 66 Q30 26 60 23 Q90 26 90 66 L90 88 Q90 99 80 99 L40 99 Q30 99 30 88 Z", STEEL) + shine(46, 40, 11, 6, -25) + L("M60 24 V50", "#6b7d93", 3) +
      R(34, 52, 52, 17, 5, K, 2.5) + dot(49, 61, 3.8, "#fff") + dot(71, 61, 3.8, "#fff") + dot(50, 62, 1.8) + dot(72, 62, 1.8) +
      L("M44 78 H76 M46 84 H74 M49 90 H71", "#566a82", 2.5) + dot(36, 74, 2.2, "#c68b1f") + dot(84, 74, 2.2, "#c68b1f"),
    dragon: () => dragon(), dragonK: () => dragon({ armor: true }), dragonC: () => dragon({ armor: true, crown: true }), egg: () => egg(false), egg2: () => egg(true),
    wizard: () => o("M22 76 L64 4 L98 76 Z", BLUE) + E(60, 78, 46, 11, BLUE) + shine(52, 36, 6, 18, 25) + star(62, 46, 7) + star(78, 66, 4.5) + star(46, 64, 4) +
      o("M40 86 Q42 120 60 120 Q78 120 80 86 Q70 98 60 95 Q50 98 40 86 Z", "#f6f2ea") + E(60, 86, 19, 12, "#f6cfa3", 2.5) + dot(52, 85, 2.6) + dot(68, 85, 2.6) + C(60, 91, 3.4, "#e9a98a", 2) + L("M52 110 Q60 114 68 110", "#bdb6a6", 2),
    anvil: () => o("M12 46 H100 Q108 46 108 54 Q98 62 82 62 Q88 72 80 82 H94 V98 H26 V82 H40 Q32 72 38 62 Q20 62 12 54 Z", "url(#mg-steel)") + L("M22 52 H96", "#fff", 3) + R(30, 98, 60, 10, 3, "#5a3a1e") +
      '<g transform="rotate(-35 78 28)">' + R(74, 6, 8, 40, 2, WOOD, 2.5) + R(62, 0, 34, 16, 4, STEEL, 2.5) + "</g>" + spark(96, 38, 8) + spark(24, 30, 6) + spark(104, 62, 5),
    chest: () => R(16, 58, 88, 50, 8, WOOD) + L("M16 78 H104 M16 92 H104", "#4e2e14", 2) + o("M16 62 Q16 24 60 24 Q104 24 104 62 Z", WOOD) + shine(44, 36, 16, 5, -10) +
      R(50, 24, 20, 84, 3, GOLD, 2.5) + R(16, 56, 88, 10, 3, GOLD, 2.5) + R(52, 62, 16, 20, 4, GOLD, 2.5) + dot(60, 71, 2.8) + C(36, 18, 9, GOLD, 2.5) + C(62, 8, 9, GOLD, 2.5) + C(84, 18, 9, GOLD, 2.5) + L("M32 18 H40 M58 8 H66 M80 18 H88", "#b97a15", 2),
    scroll: () => R(30, 22, 62, 74, 2, PARCH, 2.5) + L("M40 42 H82 M40 54 H82 M40 66 H68", "#8a6a3a", 3) + R(22, 12, 78, 16, 8, PARCH) + R(22, 90, 78, 16, 8, PARCH) + E(28, 20, 4, 5, "#d9bd80", 2) + E(94, 98, 4, 5, "#d9bd80", 2) +
      C(80, 82, 13, RED, 3) + star(80, 82, 7, "#ffd9d0") + o("M72 92 L66 112 L76 106 L80 114 L84 94 Z", RED, 'stroke-width="2.5"'),
    potion: () => R(46, 4, 28, 14, 4, "#b88a55", 2.5) + o("M48 16 H72 V40 Q98 58 92 88 Q88 112 60 112 Q32 112 28 88 Q22 58 48 40 Z", "#e6f6ff", 'fill-opacity=".85"') +
      o("M31 82 Q60 70 89 82 Q87 108 60 109 Q33 108 31 82 Z", PINK, 'stroke-width="2.5"') + C(50, 92, 5, "#fff", 2) + C(68, 98, 3.4, "#fff", 2) + C(62, 84, 2.6, "#fff", 1.5) + shine(40, 62, 4, 12, 20) + L("M52 8 H68", "#7d4b22", 2),
    hourglass: () => R(20, 8, 80, 12, 5, WOOD) + R(20, 100, 80, 12, 5, WOOD) + L("M30 20 V100 M90 20 V100", "#7d4b22", 4) +
      o("M34 20 H86 Q86 50 64 60 Q86 70 86 100 H34 Q34 70 56 60 Q34 50 34 20 Z", "#e6f6ff", 'fill-opacity=".8"') + o("M40 22 H80 Q78 40 62 54 H58 Q42 40 40 22 Z", GOLD, 'stroke-width="2"') + o("M42 100 Q50 78 60 74 Q70 78 78 100 Z", GOLD, 'stroke-width="2"') + L("M60 56 V76", "#e0a526", 2),
    castle: () => R(16, 48, 24, 58, 2, STEEL) + R(80, 48, 24, 58, 2, STEEL) + R(36, 32, 48, 74, 2, STEEL) + o("M12 48 V38 H18 V44 H24 V38 H30 V44 H36 V38 H42 V48 Z", STEEL, 'stroke-width="2.5"') + o("M78 48 V38 H84 V44 H90 V38 H96 V44 H102 V38 H108 V48 Z", STEEL, 'stroke-width="2.5"') +
      o("M34 32 V20 H42 V26 H50 V20 H58 V26 H66 V20 H74 V26 H82 V20 H86 V32 Z", STEEL, 'stroke-width="2.5"') + o("M46 106 V82 Q60 64 74 82 V106 Z", WOOD) + L("M60 70 V106", "#4e2e14", 2) + R(24, 62, 8, 14, 4, K, 2) + R(88, 62, 8, 14, 4, K, 2) + L("M60 20 V4", K, 3) + o("M60 4 L82 10 L60 16 Z", RED, 'stroke-width="2.5"'),
    book: () => R(16, 16, 88, 90, 6, RED) + R(24, 20, 72, 82, 3, GOLD, 2) + R(30, 28, 60, 24, 3, RED, 2.5) + C(60, 40, 7, GOLD, 2.5) + L("M34 66 H86 M34 76 H86 M34 86 H70", "#b97a15", 3) + R(98, 40, 10, 24, 3, GOLD, 2.5) + L("M16 24 H104", "#7c1a1b", 2),
    shield: () => o("M24 16 H96 V58 Q96 92 60 110 Q24 92 24 58 Z", RED) + o("M32 24 H88 V58 Q88 84 60 100 Q32 84 32 58 Z", RED, 'stroke="#f2c14e" stroke-width="2.5"') + L("M60 24 V100 M32 54 H88", "#f2c14e", 8) + star(60, 54, 11) + shine(44, 36, 8, 14, 25),
    crown: () => o("M18 88 L12 34 L40 58 L60 22 L80 58 L108 34 L102 88 Z", GOLD) + R(18, 86, 84, 14, 4, GOLD, 2.5) + C(60, 40, 5.5, RED, 2) + C(26, 52, 4.5, BLUE, 2) + C(94, 52, 4.5, BLUE, 2) + C(40, 93, 3.4, RED, 1.5) + C(80, 93, 3.4, RED, 1.5) + shine(44, 62, 14, 4, -15),
    sword: () => '<g transform="rotate(40 60 60)">' + o("M54 10 L60 0 L66 10 V70 H54 Z", STEEL) + L("M60 6 V68", "#fff", 2) + R(38, 70, 44, 9, 4, GOLD, 2.5) + R(55, 78, 10, 24, 3, WOOD, 2.5) + C(60, 106, 6.5, GOLD, 2.5) + "</g>",
    torch: () => R(52, 56, 16, 54, 4, WOOD, 2.5) + R(46, 50, 28, 10, 3, STEEL, 2.5) + o("M60 6 Q82 30 74 48 Q68 54 60 54 Q52 54 46 48 Q38 30 60 6 Z", "#ff9d2e") + o("M60 24 Q72 38 68 48 Q64 52 60 52 Q56 52 52 48 Q48 38 60 24 Z", "#ffe06a", 'stroke-width="2"'),
    coin: () => C(60, 60, 40, GOLD) + '<circle cx="60" cy="60" r="30" fill="none" stroke="#b97a15" stroke-width="3"/>' + L("M60 40 V80 M44 52 H76", "#b97a15", 6) + shine(44, 40, 12, 5, -30),
    key: () => C(38, 38, 22, GOLD) + C(38, 38, 9, "#2a1708", 2) + R(54, 33, 52, 11, 4, GOLD, 2.5) + R(88, 44, 9, 18, 2, GOLD, 2.5) + R(100, 44, 8, 13, 2, GOLD, 2.5) + shine(30, 28, 8, 4, -30),
    heart: () => o("M60 106 Q12 70 16 42 Q20 18 42 22 Q56 24 60 40 Q64 24 78 22 Q100 18 104 42 Q108 70 60 106 Z", RED) + shine(38, 38, 8, 5, -30),
    starp: () => star(60, 62, 50) + shine(48, 44, 9, 4, -30),
    /* noms utilisés par les récompenses (voir game.js) */
    mipi: () => dragon(), lifter: () => dragon({ armor: true }), trophy: () => o("M32 16 H88 Q90 62 60 72 Q30 62 32 16 Z", GOLD) + o("M32 26 Q8 24 14 46 Q20 58 36 56", "none", 'stroke-width="3"') + o("M88 26 Q112 24 106 46 Q100 58 84 56", "none", 'stroke-width="3"') + R(53, 70, 14, 20, 3, GOLD, 2.5) + R(36, 90, 48, 14, 5, GOLD, 2.5) + star(60, 40, 12, "#fff3c0") + shine(44, 30, 5, 14, 20),
    sprout: () => o("M36 76 H84 L78 108 H42 Z", "#c2703a") + R(32, 70, 56, 12, 4, "#d98a4c", 2.5) + L("M60 70 V42", "#2f753b", 5) + o("M60 50 Q30 52 28 24 Q56 22 60 50 Z", GREEN) + o("M60 44 Q90 44 94 16 Q64 14 60 44 Z", GREEN),
    sneaker: () => ART.sword(), worm: () => ART.book(), piggy: () => o("M42 36 Q16 66 28 94 Q40 110 60 110 Q80 110 92 94 Q104 66 78 36 Z", "#d6a763") + R(40, 28, 40, 12, 5, RED, 2.5) + o("M44 28 Q60 8 76 28 Z", "#d6a763") + C(60, 74, 17, GOLD, 2.5) + L("M60 62 V86 M52 70 H68", "#b97a15", 4), tooth: () => ART.potion(),
    gear: () => ART.castle()
  };
  const art = (name, size, cls) => '<svg class="art mart ' + (cls || "") + '" viewBox="0 0 120 120" width="' + size + '" height="' + size + '" aria-hidden="true" focusable="false">' + (ART[name] ? ART[name]() : "") + "</svg>";

  /* ---------- Thèmes par page ---------- */
  const T = {
    home: { hero: "knight", scene: ["torch", "knight", "chest", "dragon", "scroll", "potion", "anvil"], empty: "scroll", lines: ["Messire, la journée t'attend !", "Un pas après l'autre, même en armure.", "Je monte la garde. Toi, tu avances.", "Aujourd'hui, une petite quête ou deux ?"] },
    agenda: { hero: "hourglass", scene: ["scroll", "hourglass", "torch", "scroll"], empty: "hourglass", lines: ["Le sablier ne ment jamais.", "Un bloc par créneau, et le chaos recule.", "L'almanach est à jour. Et toi ?"] },
    sport: { hero: "anvil", scene: ["sword", "anvil", "shield", "torch", "sword"], empty: "anvil", lines: ["On forge le corps comme on forge l'acier !", "Une série de plus ? L'enclume t'encourage.", "Bois de l'eau, étire-toi, et sois fier."] },
    study: { hero: "wizard", scene: ["book", "wizard", "scroll", "torch", "book"], empty: "wizard", lines: ["Un chapitre à la fois, c'est ainsi qu'on devient mage.", "Le grimoire s'ouvre devant toi.", "Réviser un peu chaque jour : la vraie magie."] },
    finance: { hero: "chest", scene: ["coin", "chest", "coin", "key", "coin"], empty: "chest", lines: ["Chaque FCFA compte, même les petits !", "Un trésor se bâtit pièce par pièce.", "Un transfert n'est pas une dépense."] },
    hygiene: { hero: "potion", scene: ["potion", "heart", "potion", "starp"], empty: "potion", lines: ["Une potion de propreté, et ça repart !", "Cocher une habitude, c'est déjà gagner.", "Un chevalier soigné est un chevalier fort."] },
    tasks: { hero: "scroll", scene: ["scroll", "sword", "scroll", "torch"], empty: "scroll", lines: ["Un parchemin de moins, un sourire de plus !", "Les petites quêtes d'abord ?", "Terminé ? Direct dans les chroniques !"] },
    rewards: { hero: "dragonC", scene: ["crown", "trophy", "shield", "dragon", "starp"], empty: "crown", lines: ["Les dragons aiment les héros réguliers.", "Ouvre ton coffre, vaillant !", "Chaque médaille raconte une victoire."] },
    stats: { hero: "shield", scene: ["shield", "book", "starp", "scroll"], empty: "shield", lines: ["De vrais chiffres, rien d'inventé !", "Les chroniques ne mentent pas.", "Je compte tout. Même ce que tu oublies."] },
    history: { hero: "hourglass", scene: ["hourglass", "scroll", "book", "torch"], empty: "hourglass", lines: ["Tout ce que tu as accompli, bien rangé.", "Le passé s'additionne, il ne s'efface pas."] },
    settings: { hero: "castle", scene: ["castle", "key", "shield", "torch"], empty: "castle", lines: ["Une petite réparation du château ?", "Pense à exporter ta sauvegarde, c'est ton coffre-fort."] }
  };
  const talk = {};
  let hero, ground;

  function ensure() {
    if (!document.getElementById("mdefs")) document.body.insertAdjacentHTML("afterbegin", DEFS);
    const top = document.querySelector(".topbar");
    if (top && !hero) { hero = document.createElement("div"); hero.id = "mhero"; top.appendChild(hero); }
    if (top && !document.getElementById("mhero")) { top.appendChild(hero); }
  }
  MP.act("med-talk", () => { const id = MP.page, th = T[id] || T.home; talk[id] = ((talk[id] || 0) + 1) % th.lines.length; const b = document.querySelector("#mhero .hero-bubble"); if (b) b.textContent = th.lines[talk[id]]; });


  /* ---------- Récompenses en livre à onglets (style médiéval seulement) ---------- */
  const BOOK = [{ t: "Aventure", e: "🐲", p: [0, 1] }, { t: "Records", e: "🏹", p: [2] }, { t: "Médailles", e: "🏅", p: [3] }, { t: "Collection", e: "📜", p: [4, 5] }];
  let bookTab = 0, dayMore = false;
  const rw = MP.pages.rewards;
  if (rw && rw.render) {
    const plain = rw.render;
    rw.render = function () {
      const html = plain();
      if (skin() !== "medieval") return html;
      const tpl = document.createElement("template"); tpl.innerHTML = html;
      const kids = Array.from(tpl.content.children);
      if (kids.length !== 6) return html;
      if (bookTab >= BOOK.length) bookTab = 0;
      const tabs = BOOK.map((b, i) => '<button type="button" class="book-tab' + (i === bookTab ? " on" : "") + '" data-act="book-tab" data-i="' + i + '" aria-pressed="' + (i === bookTab) + '"><span aria-hidden="true">' + b.e + "</span><b>" + b.t + "</b></button>").join("");
      const pages = BOOK.map((b, i) => '<section class="book-page" data-i="' + i + '"' + (i === bookTab ? "" : " hidden") + ">" + b.p.map((k) => kids[k].outerHTML).join("") + "</section>").join("");
      return '<div class="book"><div class="book-tabs" role="group" aria-label="Pages du livre">' + tabs + '</div><div class="book-body">' + pages + '<div class="book-nav"><button type="button" class="secondary mini" data-act="book-flip" data-d="-1">◀ Page précédente</button><span class="book-count"></span><button type="button" class="secondary mini" data-act="book-flip" data-d="1">Page suivante ▶</button></div></div></div>';
    };
  }
  function showPage(i) {
    const n = BOOK.length; bookTab = (i + n) % n;
    document.querySelectorAll(".book-page").forEach((el) => { const on = Number(el.dataset.i) === bookTab; el.hidden = !on; if (on) { el.classList.remove("flip"); void el.offsetWidth; el.classList.add("flip"); } });
    document.querySelectorAll(".book-tab").forEach((el) => { const on = Number(el.dataset.i) === bookTab; el.classList.toggle("on", on); el.setAttribute("aria-pressed", on); });
    const c = document.querySelector(".book-count"); if (c) c.textContent = "Page " + (bookTab + 1) + " sur " + n;
  }
  MP.act("book-tab", (d) => showPage(Number(d.i)));
  MP.act("book-flip", (d) => showPage(bookTab + Number(d.d)));

  /* Statistiques en livre : les onglets existants passent sur le côté, les actions d'origine ne changent pas. */
  const TAB_EMO = { Sport: "🏹", "Études": "📖", "Hygiène": "🧴", Finance: "💰" };
  function bookify(main) {
    const tb = main.querySelector(":scope > .tabs");
    if (!tb || main.querySelector(".book")) return;
    const rest = []; for (let n = tb.nextElementSibling; n; n = n.nextElementSibling) rest.push(n);
    const book = document.createElement("div"); book.className = "book";
    const body = document.createElement("div"); body.className = "book-body";
    const page = document.createElement("section"); page.className = "book-page flip"; rest.forEach((n) => page.appendChild(n)); body.appendChild(page);
    const tabs = document.createElement("div"); tabs.className = "book-tabs"; tabs.setAttribute("role", "tablist");
    Array.from(tb.querySelectorAll("button")).forEach((b) => {
      const txt = b.textContent.trim(), on = b.classList.contains("active");
      b.className = "book-tab" + (on ? " on" : ""); b.innerHTML = '<span aria-hidden="true">' + (TAB_EMO[txt] || "📜") + "</span><b>" + MP.esc(txt) + "</b>"; tabs.appendChild(b);
    });
    body.insertAdjacentHTML("beforeend", '<div class="book-nav"><button type="button" class="secondary mini" data-act="book-step" data-d="-1">◀ Page précédente</button><span class="book-count"></span><button type="button" class="secondary mini" data-act="book-step" data-d="1">Page suivante ▶</button></div>');
    book.append(body, tabs); tb.replaceWith(book);
    const list = Array.from(tabs.children), i = Math.max(0, list.findIndex((b) => b.classList.contains("on")));
    body.querySelector(".book-count").textContent = "Page " + (i + 1) + " sur " + list.length;
  }
  MP.act("book-step", (d, el) => {
    const tabs = Array.from(el.closest(".book").querySelectorAll(".book-tabs .book-tab")); if (!tabs.length) return;
    const i = Math.max(0, tabs.findIndex((b) => b.classList.contains("on"))); tabs[(i + Number(d.d) + tabs.length) % tabs.length].click();
  });

  /* Petit encart « Nouveau » sur l'accueil tant que le style Médiéval n'a pas été essayé ou refusé. */
  const hp = MP.pages.home;
  if (hp && hp.render) {
    const homeBase = hp.render;
    hp.render = function () {
      const out = homeBase(), s = MP.db.settings;
      if (s.skinNotice || skin() === "medieval") return out;
      return '<div class="card mb skin-news"><div class="row wrap"><div><span class="eyebrow">Nouveau</span><h2>Style Médiéval</h2><p class="muted small">Bois, parchemin, dragon qui grandit, pages de livre. Tu peux changer ou revenir quand tu veux : Paramètres › Préférences › Modifier › Style.</p></div><div class="btn-row"><button class="primary" data-act="skin-try">Essayer</button><button class="secondary" data-act="skin-hide">Non merci</button></div></div></div>' + out;
    };
  }
  MP.act("skin-try", () => { const s = MP.db.settings; s.skin = "medieval"; s.cartoon = false; s.skinNotice = true; MP.save(); MP.refresh(); MP.toast("Style Médiéval activé. Pour revenir : Paramètres › Préférences › Style.", "long"); });
  MP.act("skin-hide", () => { MP.db.settings.skinNotice = true; MP.save(); MP.refresh(); });

  const prev = MP.onRender;
  MP.onRender = function (p, main) {
    if (prev) { try { prev(p, main); } catch (err) { console.error(err); } }
    const med = skin() === "medieval";
    document.body.classList.toggle("medieval", med);
    const oldH = document.getElementById("mhero"); if (oldH) oldH.remove(); hero = null;
    document.querySelectorAll(".mscene").forEach((e) => e.remove());
    if (!med) return;
    ensure();
    if (p.id === "stats") bookify(main);
    if (document.querySelector(".book-page[data-i]")) showPage(bookTab);
    /* Accueil plus léger : l'ajout rapide reste visible, le reste de « Ma journée » se replie dans un parchemin. */
    const dc = main.querySelector(".day-card"), qp = dc && dc.querySelector("#qaPrev");
    if (dc && qp && !dc.querySelector(".mday-more")) {
      const rest = []; for (let n = qp.nextElementSibling; n; n = n.nextElementSibling) rest.push(n);
      if (rest.length) {
        const det = document.createElement("details"); det.className = "mday-more";
        det.open = dayMore || !!dc.querySelector('[data-act="busy-toggle"][aria-pressed="true"]');
        det.innerHTML = '<summary><span>Humeur, gratitude et plus…</span></summary>';
        const box = document.createElement("div"); box.className = "mday-box"; rest.forEach((n) => box.appendChild(n)); det.appendChild(box);
        det.addEventListener("toggle", () => { dayMore = det.open; });
        qp.after(det);
      }
    }
    const th = T[p.id] || T.home; if (talk[p.id] == null) talk[p.id] = Math.floor(Math.random() * th.lines.length);
    hero.innerHTML = '<button type="button" class="hero-btn" data-act="med-talk" aria-label="Faire parler le personnage"><span class="hero-bubble">' + MP.esc(th.lines[talk[p.id] % th.lines.length]) + "</span>" + art(th.hero, 112, "ar-bob") + "</button>";
    main.querySelectorAll(".empty").forEach((e) => { if (!e.querySelector(".mart")) e.insertAdjacentHTML("afterbegin", art(th.empty, 64, "ar-bob ar-empty")); });
    main.insertAdjacentHTML("beforeend", '<div class="mscene" aria-hidden="true">' + th.scene.map((n, i) => art(n, 78, "ar-bob").replace('class="art', 'style="animation-delay:' + (i * 0.35).toFixed(2) + 's" class="art')).join("") + "</div>");
  };

  MP.medieval = { ART, art, T, skin };
})();
