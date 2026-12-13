/* Style cartoon : personnages et décors dessinés pour l'application (SVG originaux, aucun fichier externe).
   Purement décoratif : rien ici ne lit ni ne modifie les données. Désactivable dans Paramètres > Préférences. */
(function () {
  "use strict";
  const MP = window.MP;

  /* ---------- Briques de dessin ---------- */
  const O1 = 'class="ar-o ar-f1"', O2 = 'class="ar-o ar-f2"', OW = 'class="ar-o ar-fw"', ON = 'class="ar-o ar-nf"';
  const limb = (d, w) => { w = w || 9; return '<path d="' + d + '" class="ar-lo" stroke-width="' + (w + 5) + '"/><path d="' + d + '" class="ar-l1" stroke-width="' + w + '"/>'; };
  const eyes = (x1, x2, y, r, dx, dy) => { r = r || 8; dx = dx == null ? 1.5 : dx; dy = dy == null ? 1 : dy; return '<g class="ar-eye"><circle ' + OW + ' cx="' + x1 + '" cy="' + y + '" r="' + r + '"/><circle ' + OW + ' cx="' + x2 + '" cy="' + y + '" r="' + r + '"/><circle class="ar-fk" cx="' + (x1 + dx) + '" cy="' + (y + dy) + '" r="' + r * 0.45 + '"/><circle class="ar-fk" cx="' + (x2 + dx) + '" cy="' + (y + dy) + '" r="' + r * 0.45 + '"/></g>'; };
  const smile = (x, y, w) => '<path class="ar-o" fill="#7d1d3f" d="M' + (x - w) + " " + y + " Q" + x + " " + (y + w * 1.6) + " " + (x + w) + " " + y + ' Z"/>';
  const cheeks = (x1, x2, y) => '<circle cx="' + x1 + '" cy="' + y + '" r="5" fill="#ff7b9c" opacity=".55"/><circle cx="' + x2 + '" cy="' + y + '" r="5" fill="#ff7b9c" opacity=".55"/>';
  const feet = (x1, x2, y) => '<ellipse ' + O2 + ' cx="' + x1 + '" cy="' + y + '" rx="10" ry="5.5"/><ellipse ' + O2 + ' cx="' + x2 + '" cy="' + y + '" rx="10" ry="5.5"/>';
  const GOLD = "#ffcf40", GOLD2 = "#e09a12", SKY = "#8fd0ff", WATER = "#4f9bff", GREEN = "#2ecc8f", RED = "#ff5468", YEL = "#ffe27a";

  /* ---------- Personnages ---------- */
  const ART = {
    /* Mipi, la mascotte de l'accueil */
    mipi: () => limb("M48 98 L46 110", 9) + limb("M72 98 L74 110", 9) + feet(44, 76, 113) +
      limb("M28 70 Q8 66 12 42", 8) + '<circle ' + O2 + ' cx="12" cy="38" r="7"/>' + limb("M92 72 Q106 80 100 94", 8) +
      '<path ' + O1 + ' d="M56 33 Q50 16 64 12 Q62 24 68 33 Z"/><ellipse ' + O1 + ' cx="60" cy="66" rx="33" ry="35"/><ellipse cx="50" cy="48" rx="10" ry="5" fill="#fff" opacity=".35"/>' +
      eyes(48, 72, 58, 9) + smile(60, 76, 13) + cheeks(36, 84, 74),

    /* Tic, le réveil de l'agenda */
    clock: () => limb("M48 100 L44 112", 9) + limb("M72 100 L76 112", 9) + feet(42, 78, 114) +
      '<path ' + O2 + ' d="M26 32 A11 11 0 0 1 48 32 Z"/><path ' + O2 + ' d="M72 32 A11 11 0 0 1 94 32 Z"/><path ' + ON + ' d="M60 16 L60 26" stroke-width="5"/>' +
      limb("M25 68 Q10 76 16 90", 8) + limb("M95 66 Q108 62 106 52", 8) +
      '<rect ' + OW + ' x="92" y="30" width="24" height="26" rx="4"/><rect class="ar-o" fill="' + RED + '" x="92" y="30" width="24" height="8" rx="3"/><path ' + ON + ' d="M98 46 H110 M98 51 H106" stroke-width="2.5"/>' +
      '<circle ' + O1 + ' cx="60" cy="68" r="37"/><circle ' + OW + ' cx="60" cy="68" r="29"/>' +
      '<path ' + ON + ' d="M60 41 V46 M60 90 V95 M33 68 H38 M82 68 H87" stroke-width="3"/>' + eyes(51, 69, 60, 6.5, 1, 0.5) + '<path ' + ON + ' d="M50 77 Q60 87 70 77" stroke-width="3.2"/>',

    /* Rocky, le culturiste-haricot du sport */
    lifter: () => '<path ' + ON + ' d="M6 24 H114" stroke-width="7"/><rect ' + O2 + ' x="12" y="8" width="9" height="32" rx="3"/><rect ' + O2 + ' x="24" y="13" width="6" height="22" rx="2"/><rect ' + O2 + ' x="99" y="8" width="9" height="32" rx="3"/><rect ' + O2 + ' x="90" y="13" width="6" height="22" rx="2"/>' +
      limb("M38 64 Q20 50 32 26", 14) + limb("M82 64 Q100 50 88 26", 14) +
      '<rect class="ar-o" fill="#4a6bff" x="40" y="94" width="40" height="16" rx="6"/>' + limb("M50 108 L48 117", 11) + limb("M70 108 L72 117", 11) +
      '<path ' + O1 + ' d="M32 64 Q60 50 88 64 L82 100 Q60 108 38 100 Z"/><path ' + ON + ' d="M43 76 Q52 88 60 78 Q68 88 77 76" stroke-width="3"/>' +
      '<circle ' + O2 + ' cx="60" cy="42" r="16"/><path class="ar-o" fill="' + RED + '" d="M44 38 Q60 29 76 38 L76 43 Q60 35 44 43 Z"/><path class="ar-o" fill="' + RED + '" d="M76 40 L88 35 L86 45 Z"/>' +
      '<path ' + ON + ' d="M49 44 L58 47 M71 44 L62 47" stroke-width="3"/><circle class="ar-fk" cx="55" cy="51" r="2.6"/><circle class="ar-fk" cx="65" cy="51" r="2.6"/><rect ' + OW + ' x="54" y="56" width="12" height="6" rx="2"/><path ' + ON + ' d="M60 56 V62" stroke-width="2"/>' +
      '<path class="ar-o" fill="' + SKY + '" d="M100 50 Q94 58 100 62 Q106 58 100 50 Z" stroke-width="2"/>',

    /* Prof Bulbe, le penseur des études */
    scholar: () => limb("M48 100 L46 112", 9) + limb("M72 100 L74 112", 9) + feet(44, 76, 114) +
      '<ellipse ' + O1 + ' cx="60" cy="74" rx="31" ry="30"/>' +
      '<path class="ar-o" fill="#2a2a55" d="M34 44 L60 32 L86 44 L60 56 Z"/><path ' + ON + ' d="M86 44 V58" stroke-width="3"/><circle class="ar-fk" cx="86" cy="60" r="3"/>' +
      '<circle ' + OW + ' cx="48" cy="68" r="11"/><circle ' + OW + ' cx="72" cy="68" r="11"/><path ' + ON + ' d="M59 67 H61" stroke-width="3.5"/><circle class="ar-fk" cx="51" cy="65" r="4.2"/><circle class="ar-fk" cx="75" cy="65" r="4.2"/>' +
      '<path ' + ON + ' d="M52 91 Q58 87 64 91 Q70 95 78 90" stroke-width="3"/>' +
      limb("M30 82 Q28 96 44 96", 8) + '<circle ' + O2 + ' cx="46" cy="95" r="6.5"/>' +
      '<rect ' + O2 + ' x="76" y="84" width="26" height="20" rx="3"/><path ' + ON + ' d="M76 90 H102" stroke-width="2.5"/>' +
      '<circle ' + OW + ' cx="90" cy="38" r="2.6" stroke-width="2"/><circle ' + OW + ' cx="95" cy="30" r="3.6" stroke-width="2"/><ellipse ' + OW + ' cx="100" cy="14" rx="16" ry="11"/>' +
      '<circle class="ar-o" fill="' + YEL + '" cx="100" cy="12" r="6" stroke-width="2.5"/><rect class="ar-o" fill="#c9ced8" x="97" y="17" width="6" height="4" rx="1" stroke-width="2"/>',

    /* Pépito, la pièce cool des finances */
    coin: () => limb("M50 100 L47 112", 9) + limb("M70 100 L73 112", 9) + feet(44, 76, 114) +
      limb("M24 66 Q8 72 10 88", 8) + limb("M96 66 Q112 58 110 40", 8) + '<path class="ar-o" fill="#fff" d="M110 28 L113 36 L121 38 L113 41 L110 49 L107 41 L99 38 L107 36 Z" stroke-width="2"/>' +
      '<circle class="ar-o" fill="' + GOLD + '" cx="60" cy="64" r="38"/><circle cx="60" cy="64" r="30" fill="none" stroke="' + GOLD2 + '" stroke-width="3.5"/>' +
      '<path d="M32 50 Q36 38 48 34" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".85"/>' +
      '<rect class="ar-o" fill="#1b1334" x="36" y="52" width="22" height="14" rx="6"/><rect class="ar-o" fill="#1b1334" x="62" y="52" width="22" height="14" rx="6"/><path ' + ON + ' d="M58 57 H62" stroke-width="3"/><path d="M41 56 L46 56 M67 56 L72 56" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>' +
      '<path ' + ON + ' d="M46 78 Q58 90 76 74" stroke-width="3.5"/>',

    /* Bulle, le savon de l'hygiène */
    soap: () => limb("M48 98 L46 110", 9) + limb("M72 98 L74 110", 9) + feet(44, 76, 113) +
      limb("M30 70 Q12 66 14 50", 8) + limb("M90 70 Q108 74 106 90", 8) +
      '<rect ' + O1 + ' x="28" y="46" width="64" height="54" rx="20"/><path d="M38 62 Q36 54 44 54" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"/>' +
      '<circle ' + OW + ' cx="42" cy="46" r="11"/><circle ' + OW + ' cx="60" cy="38" r="14"/><circle ' + OW + ' cx="79" cy="46" r="11"/>' +
      eyes(47, 73, 68, 8.5) + smile(60, 82, 11) + cheeks(36, 84, 80) +
      '<circle class="ar-o" fill="rgba(160,220,255,.55)" cx="100" cy="24" r="9" stroke-width="2.5"/><circle class="ar-o" fill="rgba(160,220,255,.55)" cx="110" cy="44" r="5" stroke-width="2.2"/><circle class="ar-o" fill="rgba(160,220,255,.55)" cx="14" cy="30" r="7" stroke-width="2.4"/>',

    /* Cocher, le bloc-notes des tâches */
    clip: () => limb("M48 100 L46 113", 9) + limb("M72 100 L74 113", 9) + feet(44, 76, 115) +
      limb("M30 62 Q12 66 12 80", 8) + limb("M90 62 Q106 62 108 48", 8) +
      '<path class="ar-o" fill="' + YEL + '" d="M104 54 L112 26 L118 28 L110 56 Z" stroke-width="2.5"/>' +
      '<rect ' + O1 + ' x="28" y="22" width="64" height="80" rx="9"/><rect ' + OW + ' x="35" y="33" width="50" height="62" rx="4"/>' +
      '<rect class="ar-o" fill="#c9ced8" x="46" y="14" width="28" height="16" rx="5"/><circle class="ar-fk" cx="60" cy="21" r="3"/>' +
      eyes(49, 71, 50, 7) + '<path ' + ON + ' d="M52 64 Q60 72 68 64" stroke-width="3"/>' +
      '<path d="M41 82 L46 87 L55 76" fill="none" stroke="' + GREEN + '" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/><path ' + ON + ' d="M62 82 H80" stroke-width="3"/>',

    /* Barre, le graphique des statistiques */
    chart: () => '<rect ' + O2 + ' x="16" y="72" width="24" height="38" rx="4"/><rect ' + O1 + ' x="46" y="52" width="24" height="58" rx="4"/><rect ' + O1 + ' x="76" y="30" width="28" height="80" rx="4"/>' +
      eyes(84, 97, 48, 5.5, 1, 0.8) + '<path ' + ON + ' d="M84 62 Q90 69 97 62" stroke-width="3"/>' +
      '<path d="M14 58 L42 40 L62 46 L94 14" fill="none" stroke="' + GREEN + '" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M80 12 L96 12 L96 28" fill="none" stroke="' + GREEN + '" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>' +
      feet(28, 58, 113).replace(/rx="10"/g, 'rx="9"') + '<ellipse ' + O2 + ' cx="90" cy="113" rx="9" ry="5.5"/>',

    /* Sablier, l'historique */
    hourglass: () => limb("M30 54 Q12 60 14 76", 8) + limb("M90 54 Q108 60 106 76", 8) +
      '<path class="ar-o" fill="rgba(255,255,255,.9)" d="M36 18 H84 Q84 50 62 60 Q84 70 84 102 H36 Q36 70 58 60 Q36 50 36 18 Z"/>' +
      '<path ' + O1 + ' d="M43 22 H77 Q75 40 60 54 Q45 40 43 22 Z"/><path ' + O1 + ' d="M40 100 H80 Q77 86 60 80 Q43 86 40 100 Z"/>' +
      '<rect ' + O2 + ' x="26" y="8" width="68" height="10" rx="5"/><rect ' + O2 + ' x="26" y="102" width="68" height="10" rx="5"/>' +
      eyes(52, 68, 33, 5, 0.8, 0.6) + '<path ' + ON + ' d="M54 43 Q60 48 66 43" stroke-width="2.6"/>',

    /* Rouage, les paramètres */
    gear: () => [0, 1, 2, 3, 4, 5, 6, 7].map((i) => '<rect ' + O2 + ' x="52" y="8" width="16" height="22" rx="4" transform="rotate(' + i * 45 + ' 60 62)"/>').join("") +
      '<circle ' + O1 + ' cx="60" cy="62" r="38"/><circle cx="60" cy="62" r="30" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="3" stroke-dasharray="4 7"/>' +
      eyes(47, 73, 56, 8.5) + smile(60, 74, 12) + cheeks(36, 84, 72),

    /* ---------- Accessoires ---------- */
    coinp: () => '<circle class="ar-o" fill="' + GOLD + '" cx="60" cy="60" r="40"/><circle cx="60" cy="60" r="31" fill="none" stroke="' + GOLD2 + '" stroke-width="4"/><path d="M60 42 V78 M52 50 Q60 44 68 50 M52 70 Q60 76 68 70" fill="none" stroke="' + GOLD2 + '" stroke-width="4" stroke-linecap="round"/><path d="M30 44 Q34 34 44 30" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".85"/>',
    bubble: () => '<circle class="ar-o" fill="rgba(170,225,255,.16)" cx="60" cy="60" r="40"/><path d="M34 52 Q37 38 52 31" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".9"/><circle cx="82" cy="84" r="5" fill="#fff" opacity=".7"/>',
    dumbbell: () => '<g transform="rotate(-24 60 60)"><rect ' + O2 + ' x="32" y="52" width="56" height="16" rx="4"/><rect ' + O1 + ' x="14" y="32" width="20" height="56" rx="6"/><rect ' + O1 + ' x="86" y="32" width="20" height="56" rx="6"/><rect ' + O2 + ' x="4" y="42" width="10" height="36" rx="4"/><rect ' + O2 + ' x="106" y="42" width="10" height="36" rx="4"/></g>',
    star: () => '<path class="ar-o" fill="#ffd24a" d="M60 10 L74 44 L110 46 L82 69 L92 104 L60 84 L28 104 L38 69 L10 46 L46 44 Z"/>',
    spark: () => '<path class="ar-o" fill="#fff" d="M60 8 Q64 52 112 60 Q64 68 60 112 Q56 68 8 60 Q56 52 60 8 Z"/>',
    pencil: () => '<g transform="rotate(-35 60 60)"><rect class="ar-o" fill="#ff8aa8" x="6" y="50" width="14" height="20" rx="4"/><rect class="ar-o" fill="' + GOLD + '" x="20" y="50" width="64" height="20"/><path class="ar-o" fill="#f6d6b0" d="M84 50 L112 60 L84 70 Z"/><path class="ar-o" fill="#120c22" d="M103 56.5 L112 60 L103 63.5 Z" stroke-width="1.5"/></g>',
    bulb: () => '<circle class="ar-o" fill="' + YEL + '" cx="60" cy="48" r="30"/><path d="M50 42 Q52 34 60 32" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".9"/><rect class="ar-o" fill="#c9ced8" x="47" y="76" width="26" height="16" rx="4"/><path ' + ON + ' d="M52 84 H68" stroke-width="2.5"/><path d="M60 6 V0 M22 20 L16 14 M98 20 L104 14" stroke="#120c22" stroke-width="4" stroke-linecap="round"/>',
    check: () => '<circle class="ar-o" fill="' + GREEN + '" cx="60" cy="60" r="40"/><path d="M38 62 L54 78 L84 44" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>',
    bottle: () => '<rect ' + O1 + ' x="46" y="8" width="28" height="18" rx="5"/><path class="ar-o" fill="rgba(180,225,255,.85)" d="M42 30 Q42 24 50 24 H70 Q78 24 78 30 V104 Q78 112 70 112 H50 Q42 112 42 104 Z"/><path class="ar-o" fill="' + WATER + '" d="M43 70 Q52 64 60 70 Q68 76 77 70 V104 Q77 111 70 111 H50 Q43 111 43 104 Z" stroke-width="0"/>' + eyes(53, 67, 46, 5.5, 0.8, 0.6) + '<path ' + ON + ' d="M54 58 Q60 64 66 58" stroke-width="3"/><path d="M48 32 V52" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".8"/>',
    bag: () => '<path ' + ON + ' d="M44 38 Q60 10 76 38" stroke-width="6"/><rect ' + OW + ' x="42" y="24" width="36" height="16" rx="3"/><path ' + ON + ' d="M48 31 H72" stroke-width="2.4"/><rect ' + O1 + ' x="26" y="36" width="68" height="74" rx="20"/><path ' + ON + ' d="M28 60 Q60 80 92 60" stroke-width="3"/>' + eyes(48, 72, 80, 6.5, 1, 0.8) + '<path ' + ON + ' d="M52 95 Q60 102 68 95" stroke-width="3"/><circle ' + O2 + ' cx="60" cy="68" r="4"/>',
    brush: () => '<g transform="rotate(-30 60 60)"><rect ' + O1 + ' x="8" y="52" width="72" height="16" rx="8"/><rect ' + OW + ' x="76" y="46" width="30" height="28" rx="5"/><path d="M82 46 V38 M90 46 V38 M98 46 V38" stroke="#120c22" stroke-width="3" stroke-linecap="round"/><ellipse class="ar-o" fill="' + WATER + '" cx="92" cy="40" rx="14" ry="6" stroke-width="2.5"/></g>',
    note: () => '<path class="ar-o" fill="' + YEL + '" d="M20 20 H100 V76 L76 100 H20 Z"/><path class="ar-o" fill="#f0c94a" d="M100 76 L76 76 L76 100 Z" stroke-width="2.5"/><path ' + ON + ' d="M32 40 H88 M32 54 H80 M32 68 H62" stroke-width="3.4"/>',
    clockp: () => '<circle ' + O1 + ' cx="60" cy="60" r="40"/><circle ' + OW + ' cx="60" cy="60" r="31"/><path ' + ON + ' d="M60 60 V40 M60 60 L74 68" stroke-width="4"/>',
    bolt: () => '<path class="ar-o" fill="#ffd24a" d="M70 6 L26 66 H54 L44 114 L94 48 H64 Z"/>',
    drop: () => '<path class="ar-o" fill="' + SKY + '" d="M60 8 Q100 54 92 78 Q86 108 60 108 Q34 108 28 78 Q20 54 60 8 Z"/><path d="M44 78 Q46 90 56 94" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".85"/>',
    book: () => '<path class="ar-o" fill="' + WATER + '" d="M14 30 H62 V100 H14 Z"/><path class="ar-o" fill="#6bb0ff" d="M58 30 H106 V100 H58 Z"/><path ' + ON + ' d="M24 46 H52 M24 58 H48 M68 46 H96 M68 58 H92" stroke-width="3"/>'
  };

  /* Relief : chaque forme « ar-f1/f2/fp/fy » est doublée d'un calque de lumière (dégradé), ce qui donne du volume à tous les personnages. */
  const shade = (svg) => svg.replace(/<(circle|ellipse|rect|path)\b([^>]*?)class="ar-o ar-f([12py])"([^>]*?)\/>/g, (m, t, a, n, b) => m + "<" + t + a + 'class="ar-sh"' + b + "/>");
  const art = (name, size, cls) => '<svg class="art ' + (cls || "") + '" viewBox="0 0 120 120" width="' + size + '" height="' + size + '" aria-hidden="true" focusable="false">' + (ART[name] ? shade(ART[name]()) : "") + "</svg>";

  /* ---------- Thèmes par page : héros, décors de fond, scène du bas, textes ---------- */
  const THEMES = {
    home: { hero: "mipi", props: ["spark", "star", "coinp", "bubble", "dumbbell", "pencil", "clockp"], scene: ["clock", "lifter", "scholar", "mipi", "coin", "soap", "clip"], empty: "mipi",
      lines: ["Salut chef ! On attaque la journée ?", "Un pas après l'autre, même en pantoufles.", "Je surveille ton programme… et ton goûter.", "Aujourd'hui : on fait des choses, doucement mais sûrement !"] },
    agenda: { hero: "clock", props: ["clockp", "spark", "note", "star", "clockp", "spark"], scene: ["note", "clock", "clockp", "spark", "note"], empty: "clock",
      lines: ["Tic-tac ! Le temps file, ton agenda aussi.", "Un bloc par créneau, et le chaos recule.", "Je garde tes rendez-vous… et ma montre.", "Pas de panique : tout ce qui est reporté revient !"] },
    sport: { hero: "lifter", props: ["dumbbell", "bolt", "star", "drop", "dumbbell", "bolt"], scene: ["bottle", "lifter", "dumbbell", "bag", "drop"], empty: "lifter",
      lines: ["Une rép de plus ? Mon biceps croit en toi !", "Ta bouteille de 10 L, c'est un haltère VIP.", "Bois de l'eau, étire-toi, et sois fier de toi.", "Des vraies séries, des vrais chiffres. On ne triche pas !"] },
    study: { hero: "scholar", props: ["pencil", "bulb", "book", "spark", "pencil", "star"], scene: ["book", "scholar", "bulb", "pencil", "book"], empty: "scholar",
      lines: ["Hmmm… un chapitre à la fois, ça passe mieux.", "Une idée ! Euh… non, elle est partie.", "Réviser un peu chaque jour, c'est la vraie magie.", "Pas de notes ici : juste ta progression."] },
    finance: { hero: "coin", props: ["coinp", "coinp", "star", "coinp", "spark", "coinp"], scene: ["coinp", "coin", "coinp", "coinp", "star"], empty: "coin",
      lines: ["Chaque FCFA compte. Même les petits !", "Un transfert n'est pas une dépense. Je vérifie.", "Ça sonne bien, tout ça… cling !", "Épargner, c'est se faire un cadeau en avance."] },
    hygiene: { hero: "soap", props: ["bubble", "bubble", "drop", "bubble", "spark", "bubble"], scene: ["brush", "soap", "bubble", "drop", "bubble"], empty: "soap",
      lines: ["Plouf ! Une habitude propre, une journée nickel.", "Brosse, frotte, rince, recommence !", "Je sens bon la menthe et la réussite.", "Cocher une habitude, c'est déjà gagner un point."] },
    tasks: { hero: "clip", props: ["check", "star", "check", "spark", "pencil", "check"], scene: ["check", "clip", "pencil", "check", "note"], empty: "clip",
      lines: ["Une tâche cochée, un sourire gagné !", "Les petites tâches d'abord ? Les grosses ont peur.", "Je note, tu fais. On est une équipe.", "Terminé ? Direct dans l'historique !"] },
    stats: { hero: "chart", props: ["star", "spark", "check", "bolt", "star", "spark"], scene: ["chart", "star", "spark", "check"], empty: "chart",
      lines: ["Des vrais chiffres, rien d'inventé !", "Ça monte ! Enfin… ça dépend de toi.", "Moins de graphiques vides, plus d'habitudes.", "Je compte tout. Même ce que tu oublies."] },
    history: { hero: "hourglass", props: ["clockp", "spark", "star", "clockp", "spark", "star"], scene: ["hourglass", "clockp", "spark", "star"], empty: "hourglass",
      lines: ["Tout ce que tu as fait, bien rangé.", "Le passé ne s'efface pas : il s'additionne.", "Regarde derrière toi : tu avances !"] },
    settings: { hero: "gear", props: ["spark", "star", "spark", "star", "spark", "star"], scene: ["gear", "spark", "star", "gear"], empty: "gear",
      lines: ["Un petit réglage ? Je graisse les rouages.", "Pense à exporter ta sauvegarde, c'est ma ceinture de sécurité.", "Tu peux me mettre au repos : style cartoon désactivable !"] }
  };

  /* ---------- Couches de décor ---------- */
  const talk = {};
  let bg, hero;

  function ensureLayers() {
    if (!bg) { bg = document.createElement("div"); bg.id = "bgdecor"; bg.setAttribute("aria-hidden", "true"); document.body.insertBefore(bg, document.body.firstChild); }
    if (!document.getElementById("artdefs")) document.body.insertAdjacentHTML("afterbegin", '<svg id="artdefs" width="0" height="0" style="position:absolute" aria-hidden="true"><defs><radialGradient id="ag-shade" cx=".3" cy=".26" r=".9"><stop offset="0" stop-color="#fff" stop-opacity=".42"/><stop offset=".34" stop-color="#fff" stop-opacity="0"/><stop offset=".66" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".34"/></radialGradient></defs></svg>');
    const top = document.querySelector(".topbar");
    if (top && !hero) { hero = document.createElement("div"); hero.id = "hero"; top.appendChild(hero); }
  }

  const SPOTS = [[18, 30, 46, -12], [150, 12, 38, 14], [232, 120, 44, 10], [70, 150, 40, 18], [176, 218, 48, -16], [28, 246, 36, 8], [262, 262, 34, -8]];
  function pattern(props) {
    const items = SPOTS.map((s, i) => { const name = props[i % props.length]; return '<g transform="rotate(' + s[3] + " " + (s[0] + s[2] / 2) + " " + (s[1] + s[2] / 2) + ')"><svg x="' + s[0] + '" y="' + s[1] + '" width="' + s[2] + '" height="' + s[2] + '" viewBox="0 0 120 120">' + ART[name]() + "</svg></g>"; }).join("");
    return '<svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg"><defs><pattern id="bgpat" width="300" height="300" patternUnits="userSpaceOnUse">' + items + '</pattern></defs><rect width="100%" height="100%" fill="url(#bgpat)"/></svg>';
  }

  function heroHTML(id, th) {
    const lines = th.lines; if (talk[id] == null) talk[id] = Math.floor(Math.random() * lines.length);
    return '<button type="button" class="hero-btn" data-act="mascot-talk" aria-label="Faire parler la mascotte"><span class="hero-bubble">' + MP.esc(lines[talk[id] % lines.length]) + "</span>" + art(th.hero, 112, "ar-bob") + "</button>";
  }

  function scene(th) {
    return '<div class="scene" aria-hidden="true">' + th.scene.map((n, i) => art(n, 84, "ar-bob") .replace('class="art ', 'style="animation-delay:' + (i * 0.35).toFixed(2) + 's" class="art ')).join("") + "</div>";
  }

  MP.act("mascot-talk", () => {
    const id = MP.page, th = THEMES[id] || THEMES.home; talk[id] = ((talk[id] || 0) + 1) % th.lines.length;
    const b = document.querySelector(".hero-bubble"); if (b) b.textContent = th.lines[talk[id]];
  });

  const prevRender = MP.onRender;
  MP.onRender = function (p, main) {
    if (prevRender) { try { prevRender(p, main); } catch (err) { console.error(err); } }
    const on = MP.db.settings.cartoon !== false;
    document.body.classList.toggle("cartoon", on);
    ensureLayers();
    if (!on) { if (bg) bg.innerHTML = ""; if (hero) hero.innerHTML = ""; return; }
    const th = THEMES[p.id] || THEMES.home;
    bg.innerHTML = pattern(th.props);
    if (hero) hero.innerHTML = heroHTML(p.id, th);
    main.querySelectorAll(".empty").forEach((e) => e.insertAdjacentHTML("afterbegin", art(th.empty, 64, "ar-bob ar-empty")));
    main.insertAdjacentHTML("beforeend", scene(th));
  };

  MP.cartoon = { art, ART, THEMES, shade, kit: { limb, eyes, smile, cheeks, feet, O1, O2, OW, ON, GOLD, GOLD2, SKY, WATER, GREEN, RED, YEL } };
})();
