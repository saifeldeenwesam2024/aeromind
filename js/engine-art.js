/* Side cutaway of a two-spool turbofan, drawn as SVG. Each .mod is one module. */
window.engineSVG = function (opts = {}) {
  const fan = [...Array(9)].map((_, i) => `<path d="M176 ${222 - i * 21}l26 -8v12l-26 6z M176 ${258 + i * 21}l26 8v-12l-26 -6z" fill="#0b1b33" opacity=".28"/>`).join("");
  const blades = (x0, x1, n, a, b) => [...Array(n)].map((_, i) => { const t = i / (n - 1), x = x0 + (x1 - x0) * t, h = a + (b - a) * t; return `<path d="M${x} ${240 - 26}V${240 - h}M${x} ${240 + 26}V${240 + h}" stroke="#0b1b33" stroke-width="5" opacity=".38"/>`; }).join("");
  const lab = (x, y, t) => (opts.labels === false ? "" : `<text x="${x}" y="${y}" text-anchor="middle" fill="${opts.text || "#c1d2e7"}" font-size="17" direction="rtl">${t}</text>`);
  return `<svg class="engine" viewBox="0 0 1000 488" role="img" aria-label="مقطع جانبي في محرك طائرة">
  <path d="M120 40C230 4 420 8 590 58l70 34-70 12C430 66 260 60 150 78z M120 440c110 36 300 32 470-18l70-34-70-12c-160 38-330 44-440 26z" fill="#c9d5e3"/>
  <path d="M120 40c-22 60-22 340 0 400" fill="none" stroke="#8fa5c0" stroke-width="8"/>
  <path d="M92 240c18-30 50-44 84-46v92c-34-2-66-16-84-46z" fill="#9fb3cb"/>
  <rect x="170" y="231" width="640" height="18" rx="9" fill="#7089a8"/>
  <g class="mods" stroke="#0b1b33" stroke-width="1.5">
    <path class="mod" data-m="fan" tabindex="0" role="button" aria-label="المروحة" d="M170 66q18-6 36-4v356q-18 2-36-4z" fill="#2d7fd0"/>
    <path class="mod" data-m="lpc" tabindex="0" role="button" aria-label="الضاغط المنخفض" d="M250 138l90 22v160l-90 22z" fill="#2d7fd0"/>
    <path class="mod" data-m="hpc" tabindex="0" role="button" aria-label="الضاغط العالي" d="M350 158l140 34v96l-140 34z" fill="#2d7fd0"/>
    <path class="mod" data-m="comb" tabindex="0" role="button" aria-label="غرفة الاحتراق" d="M500 186q50-26 92 0v108q-42 26-92 0z" fill="#2d7fd0"/>
    <path class="mod" data-m="hpt" tabindex="0" role="button" aria-label="التوربين العالي" d="M602 188l50-10v124l-50-10z" fill="#2d7fd0"/>
    <path class="mod" data-m="lpt" tabindex="0" role="button" aria-label="التوربين المنخفض" d="M662 174l110-30v192l-110-30z" fill="#2d7fd0"/>
    <path class="mod" data-m="core" tabindex="0" role="button" aria-label="عمود القلب" d="M350 226h302v28H350z" fill="#2d7fd0"/>
  </g>
  <g pointer-events="none">${fan}${blades(266, 328, 4, 92, 74)}${blades(366, 478, 7, 72, 46)}${blades(616, 640, 2, 50, 56)}${blades(680, 756, 4, 62, 88)}
  <path d="M784 160l110 56q18 24 0 48l-110 56z" fill="#9fb3cb"/><path d="M520 214q30-14 52 0M520 266q30 14 52 0" stroke="#fff" stroke-width="5" opacity=".55" fill="none"/></g>
  <g pointer-events="none"><text x="188" y="478" text-anchor="middle" fill="${opts.text || "#c1d2e7"}" font-size="17" direction="rtl">${opts.labels === false ? "" : "المروحة"}</text>${lab(294, 122, "ضاغط منخفض")}${lab(420, 142, "ضاغط عالٍ")}${lab(546, 160, "احتراق")}${lab(627, 330, "توربين عالٍ")}${lab(724, 128, "توربين منخفض")}</g></svg>`;
};
