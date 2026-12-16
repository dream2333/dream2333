// Cross sections of a twisted loop. Draw distant sections first.
export function orbit(cx: number, cy: number, scale: number, dark: boolean) {
  const { sin, cos, PI } = Math;
  const sections = Array.from({ length: 132 }, (_, i) => {
    const a = (i * 2 * PI) / 132;
    const x = 113 * cos(a) + 21 * cos(2 * a + 0.4),
      y = 66 * sin(a) - 32 * sin(2 * a + 0.4);
    const r = 40 + 14 * cos(3 * a + 1);
    return {
      z: sin(a + 0.5),
      svg: `<ellipse cx="0" cy="0" rx="${r.toFixed(2)}" ry="${(r * 1.52).toFixed(2)}" transform="translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${(((a * 180) / PI) * 1.5 + 24).toFixed(1)})"/>`,
    };
  }).sort((a, b) => a.z - b.z);
  return `<defs>
    <radialGradient id="halo"><stop stop-color="#447dfa" stop-opacity=".23"/><stop offset="1" stop-color="#4e8eff" stop-opacity="0"/></radialGradient>
    <linearGradient id="ink" gradientUnits="userSpaceOnUse" x1="-170" x2="160" y1="-70" y2="65">
      <stop stop-color="${dark ? "#8cffce" : "#00a38c"}"/><stop offset=".42" stop-color="${dark ? "#55dcff" : "#007dc1"}"/>
      <stop offset=".72" stop-color="${dark ? "#8394ff" : "#4d54dc"}"/><stop offset="1" stop-color="${dark ? "#edb5ff" : "#9a3ac4"}"/>
    </linearGradient>
    <pattern id="dots" width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="8" cy="8" r=".85" fill="${dark ? "#8baad0" : "#6787aa"}" opacity=".33"/></pattern>
    </defs>
    <g transform="translate(${cx} ${cy}) scale(${scale})">
    <ellipse rx="262" ry="222" fill="url(#halo)"/><ellipse rx="242" ry="203" fill="url(#dots)"/>
    <mask id="wire" maskUnits="userSpaceOnUse" x="-230" y="-230" width="460" height="460"><g fill="none" stroke="white" stroke-width="1.18">
    ${sections.map((s) => s.svg).join("")}
    </g></mask><rect transform="rotate(-18)" x="-225" y="-225" width="450" height="450" fill="url(#ink)" mask="url(#wire)"/></g>`;
}
