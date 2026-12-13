/* Style cartoon, partie 2 : personnages plus détaillés, nouveaux accessoires, bandeau illustré, curieux sur les bords et autocollants.
   Purement décoratif et désactivable (Paramètres > Préférences > Style cartoon). Ne lit et ne modifie aucune donnée. */
(function () {
  "use strict";
  const MP = window.MP, C = MP.cartoon; if (!C) return;
  const { art, ART, THEMES, kit } = C;
  const { limb, eyes, smile, cheeks, feet, O1, O2, OW, ON, GOLD, GOLD2, SKY, WATER, GREEN, RED, YEL } = kit;
  const OP = 'class="ar-o ar-fp"', OY = 'class="ar-o ar-fy"', INK = "#120c22";
  const ray = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");

  /* ---------- Nouveaux personnages (plus détaillés : relief, accessoires, expressions) ---------- */
  Object.assign(ART, {
    /* Sneaky, la basket du sport */
    sneaker: () => limb("M34 104 L32 114", 9) + limb("M84 104 L86 114", 9) + feet(30, 90, 115) +
      '<path ' + OW + ' d="M8 88 Q8 80 20 80 H104 Q114 80 114 92 V98 Q114 106 104 106 H18 Q8 106 8 98 Z"/><path ' + ON + ' d="M14 98 H108" stroke-width="2.4" stroke-dasharray="3 5"/>' +
      '<path ' + O1 + ' d="M14 84 L12 46 Q12 34 28 32 L50 30 Q58 52 78 58 Q108 62 112 84 Z"/>' +
      '<path ' + O2 + ' d="M30 36 Q36 16 56 20 L52 42 Z"/><path d="M60 46 L72 40 M66 53 L78 47 M74 58 L84 52" stroke="' + INK + '" stroke-width="3.4" stroke-linecap="round" fill="none"/>' +
      '<path d="M22 74 Q46 58 74 78" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path class="ar-o" fill="' + YEL + '" d="M90 66 L100 62 L98 74 Z" stroke-width="2.4"/>' +
      eyes(30, 48, 58, 7) + smile(39, 72, 8) + cheeks(22, 56, 70) +
      '<path ' + ON + ' d="M2 48 H-8 M2 58 H-12 M2 68 H-6" stroke-width="3.4"/><path class="ar-o" fill="' + SKY + '" d="M110 36 Q105 44 110 48 Q115 44 110 36 Z" stroke-width="2"/>',

    /* Kettle, la kettlebell costaud */
    kettle: () => limb("M42 48 Q38 12 60 12 Q82 12 78 48", 9) +
      limb("M28 76 Q6 76 10 50", 10) + '<circle ' + O2 + ' cx="10" cy="46" r="8"/>' + limb("M92 76 Q114 76 110 50", 10) + '<circle ' + O2 + ' cx="110" cy="46" r="8"/>' +
      '<path ' + O1 + ' d="M22 74 Q22 42 60 42 Q98 42 98 74 Q98 106 60 106 Q22 106 22 74 Z"/>' +
      '<path class="ar-o" fill="' + RED + '" d="M23 62 Q60 48 97 62 L97 72 Q60 58 23 72 Z"/><path d="M82 62 L100 54 L98 66 Z" class="ar-o" fill="' + RED + '" stroke-width="2.4"/>' +
      '<path ' + ON + ' d="M42 62 L54 66 M78 62 L66 66" stroke-width="3.2"/>' + eyes(48, 72, 76, 6.5, 1, 1) + smile(60, 89, 9) +
      feet(44, 76, 111) + '<path class="ar-o" fill="' + SKY + '" d="M98 28 Q92 36 98 40 Q104 36 98 28 Z" stroke-width="2"/>',

    /* Ver Bouquin, le rat de bibliothèque */
    worm: () => '<circle ' + O1 + ' cx="16" cy="100" r="11"/><circle ' + O2 + ' cx="36" cy="106" r="12"/><circle ' + O1 + ' cx="58" cy="102" r="13"/><circle ' + O2 + ' cx="80" cy="92" r="14"/>' +
      '<path ' + ON + ' d="M10 110 Q16 118 24 114" stroke-width="0"/>' +
      '<circle ' + O1 + ' cx="94" cy="56" r="25"/>' + '<path ' + ON + ' d="M84 34 Q80 20 70 18 M102 32 Q106 18 116 18" stroke-width="3.4"/><circle ' + O2 + ' cx="69" cy="18" r="4.5"/><circle ' + O2 + ' cx="116" cy="17" r="4.5"/>' +
      '<circle ' + OW + ' cx="84" cy="52" r="10"/><circle ' + OW + ' cx="106" cy="52" r="10"/><path ' + ON + ' d="M94 51 H96" stroke-width="3.4"/><path ' + ON + ' d="M74 50 L68 46 M116 50 L122 46" stroke-width="3"/>' +
      '<circle class="ar-fk" cx="86" cy="53" r="4.2"/><circle class="ar-fk" cx="108" cy="53" r="4.2"/><circle cx="87.4" cy="51.5" r="1.4" fill="#fff"/><circle cx="109.4" cy="51.5" r="1.4" fill="#fff"/>' +
      smile(95, 70, 8) + cheeks(76, 114, 68) +
      '<path class="ar-o" fill="#2a2a55" d="M70 36 L96 26 L122 36 L96 46 Z" stroke-width="2.6"/><path ' + ON + ' d="M118 37 V50" stroke-width="2.6"/><circle class="ar-o" fill="' + GOLD + '" cx="118" cy="52" r="3.4" stroke-width="2"/>' +
      '<g transform="rotate(-12 40 70)"><path class="ar-o" fill="' + WATER + '" d="M8 56 H34 V76 H8 Z" stroke-width="2.6"/><path class="ar-o" fill="#6bb0ff" d="M34 56 H60 V76 H34 Z" stroke-width="2.6"/><path ' + ON + ' d="M13 63 H29 M13 69 H26 M39 63 H55 M39 69 H52" stroke-width="2"/></g>',

    /* Cochon, la tirelire des finances */
    piggy: () => '<rect ' + OP + ' x="34" y="86" width="15" height="22" rx="7"/><rect ' + OP + ' x="72" y="86" width="15" height="22" rx="7"/>' +
      '<path ' + ON + ' d="M100 60 Q116 54 110 44 Q104 38 104 48" stroke-width="3.6"/>' +
      '<ellipse ' + OP + ' cx="60" cy="66" rx="44" ry="35"/><path ' + OP + ' d="M44 36 L50 14 L68 32 Z"/><path d="M50 32 L52 22 L60 30 Z" fill="#ff7b9c"/>' +
      '<rect class="ar-o ar-fk" x="46" y="32" width="24" height="6" rx="3"/><ellipse class="ar-o" fill="' + GOLD + '" cx="58" cy="17" rx="9.5" ry="11" transform="rotate(-18 58 17)"/><path d="M56 12 V22" stroke="' + GOLD2 + '" stroke-width="3" stroke-linecap="round"/>' +
      '<ellipse class="ar-o" fill="#ff86a6" cx="20" cy="70" rx="14" ry="12"/><circle class="ar-fk" cx="15" cy="70" r="2.8"/><circle class="ar-fk" cx="25" cy="70" r="2.8"/>' +
      eyes(40, 62, 56, 6.5, 1.5, 1) + '<path ' + ON + ' d="M34 47 L44 50 M68 47 L58 50" stroke-width="3"/>' + cheeks(46, 84, 76) + '<path ' + ON + ' d="M40 82 Q60 92 82 80" stroke-width="3.2"/>' +
      '<path d="M82 46 Q96 52 98 66" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".7"/>',

    /* Dentine, la dent étincelante */
    tooth: () => limb("M20 62 Q6 56 10 40", 8) + '<circle ' + O2 + ' cx="10" cy="36" r="7"/>' + limb("M100 62 Q112 70 106 86", 8) +
      '<path class="ar-o ar-fw" d="M28 32 Q28 14 46 16 Q60 20 74 16 Q92 14 92 32 Q94 58 84 70 Q82 96 72 108 Q62 112 60 92 Q58 112 48 108 Q38 96 36 70 Q26 58 28 32 Z"/>' +
      '<path d="M38 28 Q40 22 48 22" fill="none" stroke="' + SKY + '" stroke-width="4.5" stroke-linecap="round"/><path d="M36 40 Q35 48 38 54" fill="none" stroke="' + SKY + '" stroke-width="3.4" stroke-linecap="round" opacity=".7"/>' +
      eyes(48, 72, 44, 7) + smile(60, 58, 10) + cheeks(40, 80, 58) +
      '<path class="ar-o" fill="#fff" d="M98 16 L101 25 L110 28 L101 31 L98 40 L95 31 L86 28 L95 25 Z" stroke-width="2.2"/><path class="ar-o" fill="' + YEL + '" d="M16 14 L18 20 L24 22 L18 24 L16 30 L14 24 L8 22 L14 20 Z" stroke-width="2"/>' +
      '<g transform="rotate(24 100 92)"><rect ' + O1 + ' x="86" y="80" width="30" height="9" rx="4"/><rect ' + OW + ' x="74" y="82" width="14" height="5" rx="2" stroke-width="2"/></g>',

    /* Coin-coin, le canard de bain */
    duck: () => '<path class="ar-o ar-fy" d="M16 72 Q4 64 10 56 Q20 60 28 70 Z"/>' +
      '<ellipse ' + OY + ' cx="54" cy="82" rx="40" ry="26"/><path class="ar-o" fill="#ffc41f" d="M30 80 Q46 68 64 82 Q50 96 30 80 Z" stroke-width="2.6"/>' +
      '<circle ' + OY + ' cx="78" cy="46" r="23"/><path class="ar-o" fill="#ff9a2e" d="M96 44 Q116 42 114 54 Q106 60 96 54 Z" stroke-width="2.6"/><path ' + ON + ' d="M98 51 H110" stroke-width="2"/>' +
      '<circle class="ar-fk" cx="82" cy="38" r="4.6"/><circle cx="83.6" cy="36.4" r="1.6" fill="#fff"/><path ' + ON + ' d="M74 30 Q82 26 88 30" stroke-width="2.4"/><circle cx="90" cy="48" r="4.5" fill="#ff7b9c" opacity=".55"/>' +
      '<path class="ar-o" fill="rgba(79,155,255,.78)" d="M0 104 Q10 96 20 104 T40 104 T60 104 T80 104 T100 104 T120 104 V116 H0 Z" stroke-width="2.6"/>' +
      '<circle class="ar-o" fill="rgba(170,225,255,.5)" cx="104" cy="24" r="8" stroke-width="2.4"/><circle class="ar-o" fill="rgba(170,225,255,.5)" cx="14" cy="36" r="5" stroke-width="2.2"/>',

    /* Minou, le chat de l'agenda */
    cat: () => limb("M90 106 Q116 106 112 82", 8) + '<path ' + O1 + ' d="M32 94 Q60 82 88 94 L92 114 H28 Z"/>' +
      '<path ' + O1 + ' d="M28 46 L26 12 L52 30 Z"/><path ' + O1 + ' d="M92 46 L94 12 L68 30 Z"/><path d="M32 40 L32 22 L46 31 Z" fill="#ff9fb7"/><path d="M88 40 L88 22 L74 31 Z" fill="#ff9fb7"/>' +
      '<circle ' + O1 + ' cx="60" cy="62" r="35"/><path ' + ON + ' d="M52 30 V40 M60 28 V40 M68 30 V40" stroke-width="3.4"/>' +
      eyes(46, 74, 58, 7.5, 1.5, 1) + '<path class="ar-o" fill="#ff7b9c" d="M55 68 L65 68 L60 74 Z" stroke-width="2.2"/><path ' + ON + ' d="M60 74 Q54 82 47 77 M60 74 Q66 82 73 77" stroke-width="2.6"/>' +
      '<path ' + ON + ' d="M28 66 L10 62 M28 73 L10 76 M92 66 L110 62 M92 73 L110 76" stroke-width="2.2"/>' + cheeks(38, 82, 72) +
      limb("M34 98 Q22 106 30 112", 7) + '<rect ' + OW + ' x="70" y="88" width="30" height="26" rx="3.4"/><rect class="ar-o" fill="' + RED + '" x="70" y="88" width="30" height="9" rx="3"/><path ' + ON + ' d="M76 104 H94 M76 109 H88" stroke-width="2.4"/>',

    /* Fusée, la fusée des tâches */
    rocket: () => '<path class="ar-o" fill="#ff9a2e" d="M44 90 Q60 128 76 90 Z"/><path class="ar-o" fill="' + YEL + '" d="M52 90 Q60 114 68 90 Z" stroke-width="2.4"/>' +
      '<path ' + O1 + ' d="M30 70 L10 100 L34 94 Z"/><path ' + O1 + ' d="M90 70 L110 100 L86 94 Z"/>' +
      '<path ' + OW + ' d="M60 4 Q94 28 90 72 L90 92 H30 V72 Q26 28 60 4 Z"/><path class="ar-o" fill="' + RED + '" d="M60 4 Q78 16 84 36 H36 Q42 16 60 4 Z"/>' +
      '<path d="M40 54 Q38 66 40 78" fill="none" stroke="' + SKY + '" stroke-width="4" stroke-linecap="round" opacity=".7"/>' +
      '<circle ' + O1 + ' cx="60" cy="58" r="16"/><circle ' + OW + ' cx="60" cy="58" r="11"/><circle class="ar-fk" cx="56.5" cy="57" r="2.6"/><circle class="ar-fk" cx="64" cy="57" r="2.6"/><path ' + ON + ' d="M55 63 Q60 68 65 63" stroke-width="2.4"/>' +
      '<rect ' + O2 + ' x="30" y="86" width="60" height="10" rx="4"/><path class="ar-o" fill="' + GREEN + '" d="M96 26 L100 32 L110 20" stroke-width="3" style="fill:none;stroke:' + GREEN + ';stroke-width:6"/>',

    /* Pousse, la plante qui grandit */
    sprout: () => '<path d="M60 76 Q57 56 60 36" fill="none" stroke="' + INK + '" stroke-width="12" stroke-linecap="round"/><path d="M60 76 Q57 56 60 36" fill="none" stroke="#35c985" stroke-width="7" stroke-linecap="round"/>' +
      '<path class="ar-o" fill="' + GREEN + '" d="M59 56 Q28 58 20 30 Q50 22 59 56 Z"/><path class="ar-o" fill="#59e5a0" d="M61 44 Q92 46 100 16 Q70 8 61 44 Z"/><path d="M34 40 Q46 44 56 54 M88 28 Q76 34 64 42" fill="none" stroke="#0c6b44" stroke-width="2.4" stroke-linecap="round"/>' +
      '<circle class="ar-o" fill="' + YEL + '" cx="60" cy="28" r="8"/><circle cx="60" cy="28" r="3" fill="#ff9a2e"/>' +
      '<path class="ar-o" fill="#e5764a" d="M32 82 H88 L82 112 H38 Z"/><rect class="ar-o" fill="#f59168" x="28" y="72" width="64" height="14" rx="5"/><path d="M36 78 H80" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".5"/>' +
      eyes(49, 71, 96, 5.5, 1, 0.8) + smile(60, 102, 6) + cheeks(42, 78, 102),

    /* Boulon, le petit robot des réglages */
    robot: () => limb("M48 102 L46 113", 9) + limb("M72 102 L74 113", 9) + feet(44, 76, 114) +
      limb("M36 86 Q16 90 16 106", 8) + '<circle ' + O2 + ' cx="16" cy="108" r="6.5"/>' + limb("M84 86 Q104 84 108 64", 8) +
      '<g transform="rotate(24 108 52)"><rect class="ar-o" fill="#c9ced8" x="104" y="26" width="8" height="38" rx="3"/><path class="ar-o" fill="#c9ced8" d="M98 22 Q108 8 118 22 L114 28 H102 Z" stroke-width="2.6"/></g>' +
      '<rect ' + O1 + ' x="34" y="76" width="52" height="30" rx="9"/><circle ' + OW + ' cx="60" cy="91" r="8"/><path ' + ON + ' d="M60 85 V91 L65 94" stroke-width="2.6"/>' +
      '<path ' + ON + ' d="M60 32 V16" stroke-width="4"/><circle class="ar-o" fill="' + RED + '" cx="60" cy="13" r="6"/><circle cx="58" cy="11" r="1.8" fill="#fff"/>' +
      '<rect ' + O2 + ' x="18" y="42" width="12" height="20" rx="4"/><rect ' + O2 + ' x="90" y="42" width="12" height="20" rx="4"/><rect ' + O1 + ' x="28" y="30" width="64" height="48" rx="14"/>' +
      '<rect class="ar-o" fill="#1b1334" x="36" y="40" width="48" height="30" rx="9"/><circle cx="50" cy="52" r="6" fill="#6bf0ff"/><circle cx="70" cy="52" r="6" fill="#6bf0ff"/><circle cx="52" cy="50" r="1.8" fill="#fff"/><circle cx="72" cy="50" r="1.8" fill="#fff"/><path d="M50 62 Q60 69 70 62" fill="none" stroke="#6bf0ff" stroke-width="3" stroke-linecap="round"/>',

    /* Coupe, le trophée des statistiques */
    trophy: () => '<path d="M36 26 Q8 26 14 50 Q20 62 38 60" fill="none" stroke="' + INK + '" stroke-width="12" stroke-linecap="round"/><path d="M36 26 Q8 26 14 50 Q20 62 38 60" fill="none" stroke="' + GOLD2 + '" stroke-width="6.5" stroke-linecap="round"/>' +
      '<path d="M84 26 Q112 26 106 50 Q100 62 82 60" fill="none" stroke="' + INK + '" stroke-width="12" stroke-linecap="round"/><path d="M84 26 Q112 26 106 50 Q100 62 82 60" fill="none" stroke="' + GOLD2 + '" stroke-width="6.5" stroke-linecap="round"/>' +
      '<rect class="ar-o" fill="' + GOLD2 + '" x="52" y="80" width="16" height="16" rx="3"/><path class="ar-o" fill="' + GOLD + '" d="M30 14 H90 V48 Q90 82 60 84 Q30 82 30 48 Z"/>' +
      '<path d="M38 22 Q36 40 42 56" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/>' +
      '<rect class="ar-o" fill="#6a3f2a" x="32" y="96" width="56" height="16" rx="5"/><path class="ar-o" fill="' + YEL + '" d="M60 98 L62.5 104 L69 104.6 L64 108.6 L65.6 115 L60 111.6 L54.4 115 L56 108.6 L51 104.6 L57.5 104 Z" stroke-width="1.6"/>' +
      eyes(50, 70, 42, 6.5, 1.2, 1) + smile(60, 55, 9) + cheeks(42, 78, 54) +
      '<path class="ar-o" fill="#fff" d="M100 78 L102 84 L108 86 L102 88 L100 94 L98 88 L92 86 L98 84 Z" stroke-width="2"/>',

    /* Dia, la page de calendrier */
    calendar: () => limb("M48 102 L46 113", 9) + limb("M72 102 L74 113", 9) + feet(44, 76, 115) +
      limb("M24 70 Q8 66 10 50", 8) + limb("M96 70 Q112 74 110 90", 8) +
      '<rect ' + OW + ' x="24" y="24" width="72" height="80" rx="10"/><path ' + O1 + ' d="M24 36 Q24 24 36 24 H84 Q96 24 96 36 V50 H24 Z"/>' +
      '<rect class="ar-o" fill="#c9ced8" x="38" y="14" width="9" height="20" rx="4.5"/><rect class="ar-o" fill="#c9ced8" x="73" y="14" width="9" height="20" rx="4.5"/>' +
      '<path ' + ON + ' d="M34 41 H60" stroke-width="3.4" style="stroke:#fff"/>' + eyes(49, 71, 66, 6.5, 1, 1) + smile(60, 76, 8) + cheeks(40, 80, 76) +
      '<path d="M36 90 L40 94 L46 86" fill="none" stroke="' + GREEN + '" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M52 90 H64" stroke="' + INK + '" stroke-width="2.6" stroke-linecap="round"/><circle cx="78" cy="90" r="4" fill="' + RED + '" stroke="' + INK + '" stroke-width="2"/>'
  });

  /* ---------- Nouveaux accessoires ---------- */
  Object.assign(ART, {
    cloud: () => '<path class="ar-o ar-fw" d="M30 88 Q8 88 10 68 Q12 50 32 54 Q36 30 62 32 Q88 32 92 56 Q112 56 110 74 Q108 90 90 88 Z"/>',
    heart: () => '<path class="ar-o" fill="#ff5a7a" d="M60 106 Q6 66 22 38 Q38 16 60 40 Q82 16 98 38 Q114 66 60 106 Z"/><path d="M34 42 Q40 33 49 38" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".85"/>',
    flame: () => '<path class="ar-o" fill="#ff8a2a" d="M60 6 Q70 34 92 54 Q106 82 84 100 Q60 116 36 100 Q14 82 30 56 Q38 66 44 62 Q40 36 60 6 Z"/><path fill="' + YEL + '" d="M60 56 Q80 74 74 90 Q70 102 60 102 Q48 102 46 88 Q46 74 60 56 Z"/>',
    medal: () => '<path class="ar-o" fill="' + RED + '" d="M32 6 L60 46 L50 54 L22 14 Z"/><path class="ar-o" fill="' + WATER + '" d="M88 6 L60 46 L70 54 L98 14 Z"/><circle class="ar-o" fill="' + GOLD + '" cx="60" cy="78" r="30"/><circle cx="60" cy="78" r="22" fill="none" stroke="' + GOLD2 + '" stroke-width="3"/><path class="ar-o" fill="#fff" d="M60 62 L65 74 L78 75 L68 83 L71 96 L60 89 L49 96 L52 83 L42 75 L55 74 Z" stroke-width="2"/>',
    apple: () => '<path class="ar-o" fill="#ff5a5a" d="M60 36 Q40 24 24 40 Q8 64 26 92 Q40 110 60 100 Q80 110 94 92 Q112 64 96 40 Q80 24 60 36 Z"/><path d="M30 50 Q34 42 42 40" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".7"/><path ' + ON + ' d="M60 36 Q60 22 66 12" stroke-width="5"/><path class="ar-o" fill="' + GREEN + '" d="M66 24 Q82 8 98 16 Q88 34 66 24 Z"/>',
    glass: () => '<path class="ar-o" fill="rgba(180,225,255,.3)" d="M28 16 H92 L84 108 H36 Z"/><path fill="' + WATER + '" opacity=".9" d="M31 48 Q46 42 60 48 Q74 54 89 48 L84 108 H36 Z"/><path d="M40 24 L44 90" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".7"/><path ' + ON + ' d="M72 12 L84 -4" stroke-width="5"/>',
    tube: () => '<g transform="rotate(-28 60 60)"><rect class="ar-o ar-fw" x="8" y="42" width="72" height="34" rx="9"/><path class="ar-o" fill="' + WATER + '" d="M8 56 H80 V68 Q80 76 72 76 H16 Q8 76 8 68 Z" stroke="none"/><rect class="ar-o ar-f1" x="80" y="48" width="22" height="22" rx="5"/><path d="M14 52 H54" stroke="' + SKY + '" stroke-width="4" stroke-linecap="round"/><path class="ar-o" fill="#fff" d="M104 54 Q118 48 118 60 Q116 72 104 66 Z" stroke-width="2.4"/></g>',
    calc: () => '<rect ' + O1 + ' x="24" y="8" width="72" height="104" rx="11"/><rect class="ar-o" fill="#bff7d8" x="33" y="17" width="54" height="24" rx="5" stroke-width="2.6"/><path ' + ON + ' d="M40 33 H80" stroke-width="3.4"/>' + ray(9, (i) => '<rect class="ar-o ar-f2" x="' + (33 + (i % 3) * 19) + '" y="' + (51 + Math.floor(i / 3) * 18) + '" width="15" height="13" rx="4" stroke-width="2.2"/>'),
    bill: () => '<rect class="ar-o" fill="#6fe0a0" x="6" y="30" width="108" height="60" rx="9"/><rect x="14" y="38" width="92" height="44" rx="5" fill="none" stroke="#2a9a62" stroke-width="2.4" stroke-dasharray="4 4"/><circle class="ar-o ar-fw" cx="60" cy="60" r="17"/><path ' + ON + ' d="M60 51 V69 M54 55 Q60 49 66 55 M54 65 Q60 71 66 65" stroke-width="3"/>',
    cap: () => '<path class="ar-o" fill="#2a2a55" d="M60 22 L114 46 L60 70 L6 46 Z"/><path class="ar-o" fill="#3d3d78" d="M28 58 V82 Q60 102 92 82 V58 L60 72 Z"/><path ' + ON + ' d="M102 50 V80" stroke-width="3.4"/><circle class="ar-o" fill="' + GOLD + '" cx="102" cy="84" r="6"/>',
    lens: () => '<path d="M72 72 L108 108" stroke="' + INK + '" stroke-width="16" stroke-linecap="round"/><path d="M72 72 L108 108" stroke="#c98a4b" stroke-width="9" stroke-linecap="round"/><circle class="ar-o" fill="rgba(170,225,255,.28)" cx="50" cy="50" r="34" stroke-width="7"/><path d="M30 40 Q34 28 46 24" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".9"/>',
    leaf: () => '<path class="ar-o" fill="' + GREEN + '" d="M14 106 Q8 40 60 14 Q110 8 106 60 Q98 102 14 106 Z"/><path d="M20 100 Q54 66 96 26 M44 78 L40 54 M62 62 L66 38 M78 48 L98 54" fill="none" stroke="#0c6b44" stroke-width="3" stroke-linecap="round"/>',
    sun: () => ray(8, (i) => '<path d="M60 8 V24" stroke="' + GOLD + '" stroke-width="8" stroke-linecap="round" transform="rotate(' + i * 45 + ' 60 60)"/>') + '<circle class="ar-o" fill="' + YEL + '" cx="60" cy="60" r="28"/><path d="M42 50 Q46 42 54 40" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>',
    moon: () => '<path class="ar-o" fill="' + YEL + '" d="M88 12 A48 48 0 1 0 104 94 A40 40 0 1 1 88 12 Z"/><circle cx="52" cy="72" r="5" fill="#e6c25a"/><circle cx="66" cy="94" r="3.4" fill="#e6c25a"/>',
    flag: () => '<path ' + ON + ' d="M30 8 V114" stroke-width="7"/><path class="ar-o ar-f1" d="M33 14 Q56 4 76 16 Q96 28 114 14 V62 Q96 76 76 64 Q56 52 33 62 Z"/>',
    pin: () => '<path class="ar-o" fill="' + RED + '" d="M60 114 Q20 70 20 46 A40 40 0 0 1 100 46 Q100 70 60 114 Z"/><circle class="ar-o ar-fw" cx="60" cy="46" r="15"/><path d="M34 34 Q40 24 50 22" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".75"/>',
    ruler: () => '<g transform="rotate(-32 60 60)"><rect class="ar-o" fill="' + YEL + '" x="4" y="44" width="112" height="32" rx="5"/>' + ray(10, (i) => '<path ' + ON + ' d="M' + (14 + i * 10.4) + ' 44 v' + (i % 2 ? 9 : 14) + '" stroke-width="2.4"/>') + '</g>',
    headphones: () => '<path d="M24 78 Q24 24 60 24 Q96 24 96 78" fill="none" stroke="' + INK + '" stroke-width="15" stroke-linecap="round"/><path d="M24 78 Q24 24 60 24 Q96 24 96 78" fill="none" stroke="var(--page)" stroke-width="8" stroke-linecap="round"/><rect ' + O2 + ' x="12" y="68" width="24" height="36" rx="10"/><rect ' + O2 + ' x="84" y="68" width="24" height="36" rx="10"/>',
    sock: () => '<path class="ar-o ar-f2" d="M38 8 H78 V58 L104 84 Q114 98 100 108 Q86 116 72 102 L38 68 Z"/><path class="ar-o ar-f1" d="M38 8 H78 V24 H38 Z"/><path ' + ON + ' d="M42 40 H74" stroke-width="3" style="stroke:#fff"/>',
    pizza: () => '<path class="ar-o" fill="#ffc94d" d="M60 112 L10 30 Q60 4 110 30 Z"/><path class="ar-o" fill="#e2a52e" d="M10 30 Q60 4 110 30 L106 38 Q60 14 14 38 Z" stroke-width="2.6"/><circle class="ar-o" fill="' + RED + '" cx="48" cy="48" r="8" stroke-width="2.4"/><circle class="ar-o" fill="' + RED + '" cx="72" cy="58" r="8" stroke-width="2.4"/><circle class="ar-o" fill="' + RED + '" cx="58" cy="80" r="7" stroke-width="2.4"/>'
  });

  /* ---------- Thèmes enrichis : héros, compagnon (curieux sur le bord), autocollants ---------- */
  const T = (id, o) => Object.assign(THEMES[id], o);
  T("home", { hero: "mipi", companion: "sprout", props: ["spark", "sun", "coinp", "bubble", "dumbbell", "pencil", "cloud", "heart", "star", "flame"], stickers: ["star", "heart", "spark", "flame", "cloud"], scene: ["sprout", "cat", "lifter", "mipi", "worm", "piggy", "rocket", "tooth"], empty: "mipi" });
  T("agenda", { hero: "cat", companion: "calendar", props: ["clockp", "pin", "note", "flag", "spark", "moon", "sun", "star"], stickers: ["pin", "clockp", "note", "flag", "star"], scene: ["calendar", "clock", "cat", "pin", "note", "clockp"], empty: "cat" });
  T("sport", { hero: "sneaker", companion: "kettle", props: ["dumbbell", "bolt", "flame", "drop", "medal", "apple", "glass", "star"], stickers: ["flame", "medal", "bolt", "dumbbell", "apple"], scene: ["kettle", "lifter", "bottle", "sneaker", "bag", "dumbbell"], empty: "kettle" });
  T("study", { hero: "worm", companion: "scholar", props: ["pencil", "bulb", "book", "cap", "lens", "ruler", "headphones", "star"], stickers: ["cap", "bulb", "pencil", "book", "lens"], scene: ["book", "scholar", "worm", "bulb", "cap", "pencil"], empty: "worm" });
  T("finance", { hero: "piggy", companion: "coin", props: ["coinp", "bill", "calc", "coinp", "star", "heart", "coinp", "spark"], stickers: ["bill", "coinp", "calc", "star", "heart"], scene: ["coinp", "piggy", "bill", "coin", "calc", "coinp"], empty: "piggy" });
  T("hygiene", { hero: "tooth", companion: "duck", props: ["bubble", "drop", "tube", "bubble", "sock", "spark", "bubble", "glass"], stickers: ["tube", "drop", "bubble", "sock", "glass"], scene: ["brush", "duck", "tooth", "soap", "tube", "bubble"], empty: "duck" });
  T("tasks", { hero: "rocket", companion: "clip", props: ["check", "flag", "pencil", "star", "check", "pin", "flame", "spark"], stickers: ["check", "flag", "pin", "star", "pencil"], scene: ["rocket", "clip", "check", "pencil", "flag", "check"], empty: "rocket" });
  T("stats", { hero: "chart", companion: "trophy", props: ["star", "medal", "check", "bolt", "heart", "flame", "spark", "leaf"], stickers: ["medal", "star", "leaf", "bolt", "check"], scene: ["chart", "trophy", "medal", "star", "chart", "leaf"], empty: "trophy" });
  THEMES.rewards = { hero: "trophy", companion: "mipi", props: ["medal", "star", "flame", "heart", "spark", "bolt", "sun", "moon"], stickers: ["medal", "star", "flame", "heart", "bolt"], scene: ["trophy", "medal", "mipi", "star", "flame", "heart"], empty: "trophy", lines: ["Chaque effort compte, même petit.", "Ouvre tes coffres, ils sont à toi !", "Un jour de plus, une étoile de plus."] };
  T("history", { hero: "hourglass", companion: "moon", props: ["clockp", "moon", "star", "sun", "spark", "cloud", "heart", "leaf"], stickers: ["moon", "clockp", "cloud", "sun", "star"], scene: ["hourglass", "moon", "clockp", "cloud", "star", "sun"], empty: "hourglass" });
  T("settings", { hero: "robot", companion: "gear", props: ["spark", "ruler", "bolt", "star", "headphones", "pin", "spark", "heart"], stickers: ["spark", "ruler", "bolt", "star", "headphones"], scene: ["gear", "robot", "ruler", "spark", "gear", "bolt"], empty: "robot" });
  THEMES.home.lines.push("Pssst… regarde à droite, une plante t'encourage !");
  THEMES.sport.lines.push("Mes baskets sont prêtes. Et toi ?");
  THEMES.finance.lines.push("Mon ventre est plein de pièces, pas de dettes !");
  THEMES.hygiene.lines.push("Mes dents brillent plus que ton avenir !");
  THEMES.study.lines.push("Chaque page lue, un centimètre de plus vers le diplôme.");
  THEMES.agenda.lines.push("Miaou ! Un bloc de plus bien rangé.");
  THEMES.tasks.lines.push("Décollage dans 3, 2, 1… tâche terminée !");
  THEMES.stats.lines.push("Je décerne un trophée à ton effort régulier.");
  THEMES.settings.lines.push("Bip boup. Tout est sauvegardé en local.");

  /* ---------- Mise en scène : bandeau illustré, curieux du bord, autocollants ---------- */
  const rnd = (seed) => { let x = Math.sin(seed * 9301 + 49297) * 233280; return x - Math.floor(x); };
  const PLACES = [[4, 12, 40, -14], [14, 62, 30, 10], [30, 6, 34, 12], [46, 58, 28, -8], [60, 8, 36, -10], [74, 60, 32, 16], [86, 10, 30, 8]];
  function bannerProps(th, idx) {
    return PLACES.map((s, i) => { const n = th.props[(i + idx) % th.props.length]; return '<span class="tb-p" style="left:' + s[0] + "%;top:" + s[1] + "%;width:" + s[2] + "px;height:" + s[2] + "px;transform:rotate(" + s[3] + 'deg)">' + art(n, s[2]) + "</span>"; }).join("");
  }
  const PAGES = ["home", "agenda", "sport", "study", "finance", "hygiene", "tasks", "rewards", "stats", "history", "settings"];

  const prev = MP.onRender;
  MP.onRender = function (p, main) {
    if (prev) prev(p, main);
    const on = MP.db.settings.cartoon !== false;
    ["peeker", "sidepal"].forEach((id) => { const e = document.getElementById(id); if (e) e.remove(); });
    document.querySelectorAll(".tb-props").forEach((e) => e.remove());
    document.querySelectorAll(".stk").forEach((e) => e.remove());
    if (!on) return;
    const th = THEMES[p.id] || THEMES.home, idx = Math.max(0, PAGES.indexOf(p.id));
    const top = document.querySelector(".topbar");
    if (top) top.insertAdjacentHTML("afterbegin", '<div class="tb-props" aria-hidden="true">' + bannerProps(th, idx) + "</div>");
    const other = th.scene[(idx + 2) % th.scene.length];
    document.body.insertAdjacentHTML("beforeend", '<div id="peeker" aria-hidden="true">' + art(other, 132) + '</div><div id="sidepal" aria-hidden="true">' + art(th.companion || th.hero, 124, "ar-bob") + "</div>");
    const cards = Array.from(main.querySelectorAll(":scope .card, :scope .grid > .card, :scope section.card")).filter((c, i, a) => a.indexOf(c) === i && !c.closest(".modal"));
    cards.slice(0, 8).forEach((c, i) => {
      if (i % 2) return;
      const name = th.stickers[(i / 2) % th.stickers.length], size = 30 + Math.floor(rnd(i + idx) * 12), rot = Math.round(rnd(i + 3) * 40 - 20);
      c.insertAdjacentHTML("beforeend", '<span class="stk" aria-hidden="true" style="width:' + size + "px;height:" + size + "px;transform:rotate(" + rot + 'deg)">' + art(name, size) + "</span>");
    });
  };
  /* Si le style est actif au chargement, MP.render a déjà tourné avec l'ancien hook : on redessine une fois. */
  if (MP.page && MP.refresh) { try { MP.refresh(); } catch (e) { /* sans effet */ } }
})();
