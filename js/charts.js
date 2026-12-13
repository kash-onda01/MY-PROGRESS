/* Graphiques SVG légers et interactifs (info-bulles au survol, au focus clavier et au toucher). Aucune dépendance. */
(function () {
  "use strict";
  const MP = window.MP, esc = MP.esc;
  const W = 640, ML = 52, MR = 12, MT = 14, MB = 30;

  function compact(n) {
    const a = Math.abs(n);
    if (a >= 1e6) return (n / 1e6).toLocaleString("fr-FR", { maximumFractionDigits: 1 }) + " M";
    if (a >= 1e3) return (n / 1e3).toLocaleString("fr-FR", { maximumFractionDigits: 1 }) + " k";
    return n.toLocaleString("fr-FR", { maximumFractionDigits: 1 });
  }
  function niceMax(v) {
    if (v <= 0) return 1;
    const p = Math.pow(10, Math.floor(Math.log10(v))), f = v / p;
    return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p;
  }
  function scale(min, max) {
    // axe avec valeurs négatives éventuelles
    let hi = max > 0 ? niceMax(max) : 0;
    if (hi > 0 && hi < 4 && Number.isInteger(max)) hi = 4; /* effectifs entiers : graduations 0,1,2,3,4 */
    const lo = min < 0 ? -niceMax(-min) : 0;
    return { lo, hi: hi === 0 && lo === 0 ? 1 : hi };
  }
  function axes(sc, H, fmt, labels, plotW) {
    const ph = H - MT - MB, y = (v) => MT + ph - ((v - sc.lo) / (sc.hi - sc.lo)) * ph;
    let out = "";
    for (let i = 0; i <= 4; i++) {
      const v = sc.lo + ((sc.hi - sc.lo) * i) / 4, yy = y(v);
      out += '<line class="grid" x1="' + ML + '" x2="' + (W - MR) + '" y1="' + yy + '" y2="' + yy + '"/><text class="ylab" x="' + (ML - 8) + '" y="' + (yy + 4) + '" text-anchor="end">' + esc(fmt(v)) + "</text>";
    }
    return { y, svg: out, ph };
  }
  function xLabels(labels, xAt) {
    const step = Math.ceil(labels.length / 9);
    return labels.map((l, i) => (i % step === 0 || i === labels.length - 1 ? '<text class="xlab" x="' + xAt(i) + '" y="' + "@Y@" + '" text-anchor="middle">' + esc(l) + "</text>" : "")).join("");
  }
  function legend(series) {
    if (series.length < 2) return "";
    return '<div class="legend">' + series.map((s) => '<span><i style="background:' + s.color + '"></i>' + esc(s.name) + "</span>").join("") + "</div>";
  }
  const wrap = (svg, series, H, label) => '<div class="chart" role="img" aria-label="' + esc(label || "Graphique") + '"><svg viewBox="0 0 ' + W + " " + H + '" preserveAspectRatio="xMidYMid meet">' + svg + "</svg>" + legend(series || []) + "</div>";

  /* Barres groupées (une ou plusieurs séries). series: [{name,color,values:[]}] */
  MP.charts = {
    compact,
    bars(o) {
      const H = o.height || 230, labels = o.labels, series = o.series, fmt = o.fmt || compact;
      const all = series.flatMap((s) => s.values), sc = scale(Math.min(0, ...all), Math.max(0, ...all));
      const a = axes(sc, H, fmt, labels), n = labels.length, pw = W - ML - MR, gw = pw / n, bw = Math.min(40, (gw * 0.7) / series.length);
      let svg = a.svg;
      labels.forEach((l, i) => {
        series.forEach((s, j) => {
          const v = s.values[i] || 0, x = ML + gw * i + (gw - bw * series.length) / 2 + bw * j, y0 = a.y(0), y1 = a.y(v), h = Math.max(Math.abs(y1 - y0), v === 0 ? 0 : 1.5);
          const tip = (o.tip ? o.tip(i, j, v) : l + (series.length > 1 ? " · " + s.name : "") + " : " + fmt(v) + (o.unit ? " " + o.unit : ""));
          svg += '<rect class="bar" tabindex="0" data-tip="' + esc(tip) + '" x="' + x.toFixed(1) + '" y="' + Math.min(y0, y1).toFixed(1) + '" width="' + (bw - 2).toFixed(1) + '" height="' + h.toFixed(1) + '" rx="3" fill="' + s.color + '"/>';
        });
      });
      svg += '<line class="axis" x1="' + ML + '" x2="' + (W - MR) + '" y1="' + a.y(0) + '" y2="' + a.y(0) + '"/>';
      svg += xLabels(labels, (i) => ML + gw * i + gw / 2).replace(/@Y@/g, H - 8);
      return wrap(svg, series, H, o.label);
    },
    line(o) {
      const H = o.height || 230, labels = o.labels, series = o.series, fmt = o.fmt || compact;
      const all = series.flatMap((s) => s.values.filter((v) => v != null));
      if (!all.length) return "";
      let lo = Math.min(...all), hi = Math.max(...all);
      const sc = scale(Math.min(0, lo), Math.max(0, hi));
      const a = axes(sc, H, fmt, labels), n = labels.length, pw = W - ML - MR, x = (i) => ML + (n === 1 ? pw / 2 : (pw * i) / (n - 1));
      let svg = a.svg;
      if (sc.lo < 0) svg += '<line class="axis" x1="' + ML + '" x2="' + (W - MR) + '" y1="' + a.y(0) + '" y2="' + a.y(0) + '"/>';
      series.forEach((s) => {
        const pts = s.values.map((v, i) => (v == null ? null : [x(i), a.y(v), v, i]));
        let d = "", open = false;
        pts.forEach((p) => { if (!p) { open = false; return; } d += (open ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1) + " "; open = true; });
        if (o.area && pts.filter(Boolean).length > 1) { const f = pts.filter(Boolean); svg += '<path d="M' + f[0][0] + " " + a.y(0) + " L" + f.map((p) => p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" L") + " L" + f[f.length - 1][0] + " " + a.y(0) + ' Z" fill="' + s.color + '" opacity="0.12"/>'; }
        svg += '<path d="' + d + '" fill="none" stroke="' + s.color + '" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>';
        pts.forEach((p) => { if (!p) return; const tip = (o.tip ? o.tip(p[3], s, p[2]) : labels[p[3]] + (series.length > 1 ? " · " + s.name : "") + " : " + fmt(p[2]) + (o.unit ? " " + o.unit : "")); svg += '<circle class="pt" tabindex="0" data-tip="' + esc(tip) + '" cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="4" fill="' + s.color + '" stroke="var(--card)" stroke-width="2"/>'; });
      });
      svg += xLabels(labels, x).replace(/@Y@/g, H - 8);
      return wrap(svg, series, H, o.label);
    },
    /* Anneau : data [{label,value,color}] */
    donut(o) {
      const data = o.data.filter((d) => d.value > 0), tot = MP.sum(data, (d) => d.value);
      if (!tot) return "";
      const R = 70, r = 46, cx = 90, cy = 90, fmt = o.fmt || compact;
      let ang = -Math.PI / 2, svg = "";
      data.forEach((d) => {
        const frac = d.value / tot, a2 = ang + frac * Math.PI * 2 - (data.length > 1 ? 0.012 : 0), large = a2 - ang > Math.PI ? 1 : 0;
        const p = (rr, an) => [(cx + rr * Math.cos(an)).toFixed(2), (cy + rr * Math.sin(an)).toFixed(2)];
        const s1 = p(R, ang), e1 = p(R, a2), s2 = p(r, a2), e2 = p(r, ang);
        const full = data.length === 1;
        const path = full ? "M" + cx + " " + (cy - R) + "A" + R + " " + R + " 0 1 1 " + (cx - 0.01) + " " + (cy - R) + "L" + (cx - 0.01) + " " + (cy - r) + "A" + r + " " + r + " 0 1 0 " + cx + " " + (cy - r) + "Z" : "M" + s1 + "A" + R + " " + R + " 0 " + large + " 1 " + e1 + "L" + s2 + "A" + r + " " + r + " 0 " + large + " 0 " + e2 + "Z";
        svg += '<path class="slice" tabindex="0" data-tip="' + esc(d.label + " : " + fmt(d.value) + (o.unit ? " " + o.unit : "") + " (" + Math.round(frac * 100) + " %)") + '" d="' + path + '" fill="' + d.color + '"/>';
        ang += frac * Math.PI * 2;
      });
      svg += '<text x="' + cx + '" y="' + (cy - 2) + '" text-anchor="middle" class="donut-v">' + esc(fmt(tot)) + '</text><text x="' + cx + '" y="' + (cy + 15) + '" text-anchor="middle" class="donut-l">' + esc(o.center || "Total") + "</text>";
      return '<div class="donut-wrap"><svg viewBox="0 0 180 180" class="donut" role="img" aria-label="' + esc(o.label || "Répartition") + '">' + svg + '</svg><ul class="donut-legend">' + data.map((d) => '<li><i style="background:' + d.color + '"></i><span>' + esc(d.label) + "</span><b>" + esc(fmt(d.value)) + "</b></li>").join("") + "</ul></div>";
    },
    /* Barres horizontales de pourcentage : rows [{label,value,max,color,text}] */
    hbars(rows) {
      return '<div class="hbars">' + rows.map((r) => '<div class="hbar" data-tip="' + esc(r.tip || r.label + " : " + r.text) + '" tabindex="0"><div class="hbar-top"><span>' + esc(r.label) + "</span><b>" + esc(r.text) + '</b></div><div class="progress"><span style="width:' + Math.max(0, Math.min(100, r.max ? (r.value / r.max) * 100 : 0)) + "%;background:" + (r.color || "var(--page)") + '"></span></div></div>').join("") + "</div>";
    }
  };

  /* Info-bulle partagée */
  let tip;
  const ensure = () => { if (!tip) { tip = document.createElement("div"); tip.className = "tip"; tip.setAttribute("role", "tooltip"); tip.hidden = true; document.body.appendChild(tip); } return tip; };
  const show = (el, x, y) => { const t = ensure(); t.textContent = el.getAttribute("data-tip"); t.hidden = false; const w = t.offsetWidth, h = t.offsetHeight; t.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, x - w / 2)) + "px"; t.style.top = Math.max(8, y - h - 12) + "px"; };
  const hide = () => { if (tip) tip.hidden = true; };
  document.addEventListener("mousemove", (e) => { const el = e.target.closest && e.target.closest("[data-tip]"); if (el) show(el, e.clientX, e.clientY); else hide(); });
  document.addEventListener("focusin", (e) => { const el = e.target.closest && e.target.closest("[data-tip]"); if (el) { const r = el.getBoundingClientRect(); show(el, r.left + r.width / 2, r.top); } });
  document.addEventListener("focusout", hide);
  document.addEventListener("click", (e) => { const el = e.target.closest && e.target.closest("[data-tip]"); if (el && e.pointerType === "touch") { const r = el.getBoundingClientRect(); show(el, r.left + r.width / 2, r.top); setTimeout(hide, 2500); } else if (!el) hide(); });
  window.addEventListener("scroll", hide, { passive: true });
})();
