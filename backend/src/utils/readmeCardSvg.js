function escapeXml(value) {
    return String(value || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function getLevelFill(count) {
    if (count >= 5) return "#93c5fd";
    if (count >= 3) return "#3b82f6";
    if (count === 2) return "#1d4ed8";
    if (count === 1) return "#172554";
    return "rgba(255,255,255,0.055)";
}

export function renderPrivateReadmeCardSvg(username = "", notFound = false) {
    const safeUser = escapeXml(username ? `@${username}` : "commit-user");
    const headline = notFound ? "Profile not found" : "Private profile";
    const subline = notFound
        ? "No Commit user matches this handle."
        : "This user keeps their Commit telemetry private.";

    return `<?xml version="1.0" encoding="UTF-8"?>
<svg width="495" height="195" viewBox="0 0 495 195" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Commit ${escapeXml(headline)}">
  <defs>
    <radialGradient id="commitBg" cx="50%" cy="0%" r="120%">
      <stop offset="0%" stop-color="#04060b"/>
      <stop offset="55%" stop-color="#07122b"/>
      <stop offset="100%" stop-color="#13337c"/>
    </radialGradient>
  </defs>
  <rect x="0.5" y="0.5" width="494" height="194" rx="14" fill="url(#commitBg)" stroke="rgba(147,197,253,0.22)"/>
  <rect x="20" y="20" width="22" height="22" rx="6" fill="#1d4ed8" fill-opacity="0.35" stroke="#60a5fa" stroke-opacity="0.5"/>
  <path d="M27 31L30 34L36 28" stroke="#bfdbfe" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
  <text x="50" y="35" fill="#ffffff" font-family="Inter, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif" font-size="14" font-weight="700">Commit</text>
  <text x="475" y="35" text-anchor="end" fill="#93c5fd" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11">${safeUser}</text>
  <rect x="20" y="58" width="455" height="117" rx="11" fill="rgba(7,11,20,0.78)" stroke="rgba(255,255,255,0.09)"/>
  <text x="247.5" y="108" text-anchor="middle" fill="#ffffff" font-family="Inter, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif" font-size="16" font-weight="700">${escapeXml(headline)}</text>
  <text x="247.5" y="132" text-anchor="middle" fill="#94a3b8" font-family="Inter, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif" font-size="12">${escapeXml(subline)}</text>
</svg>`;
}

export function renderCommitReadmeCardSvg({
    username = "",
    currentStreak = 0,
    maxStreak = 0,
    totalCommits = 0,
    activeDays = 0,
    gridColumns = [],
}) {
    const safeHandle = escapeXml(username ? `@${username}` : "commit");

    const stats = [
        { label: "STREAK", value: `${currentStreak}d`, color: "#93c5fd", x: 20, y: 56 },
        { label: "BEST", value: `${maxStreak}d`, color: "#ffffff", x: 110, y: 56 },
        { label: "COMMITS", value: `${totalCommits}`, color: "#ffffff", x: 20, y: 118 },
        { label: "ACTIVE", value: `${activeDays}d`, color: "#60a5fa", x: 110, y: 118 },
    ];

    const statRects = stats
        .map(
            (s) => `
  <rect x="${s.x}" y="${s.y}" width="82" height="54" rx="10" fill="rgba(7,11,20,0.82)" stroke="rgba(255,255,255,0.09)"/>
  <text x="${s.x + 11}" y="${s.y + 19}" fill="#94a3b8" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="9" font-weight="600" letter-spacing="0.06em">${s.label}</text>
  <text x="${s.x + 11}" y="${s.y + 42}" fill="${s.color}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="18" font-weight="700">${escapeXml(s.value)}</text>`
        )
        .join("");

    // 20-week x 7-day matrix inside x=204..475, y=56..172
    const cellSize = 9.5;
    const cellGap = 2.6;
    const step = cellSize + cellGap;
    const matrixStartX = 216;
    const matrixStartY = 74;

    const cellsSvg = gridColumns
        .map((col, colIdx) =>
            col
                .map((cell, rowIdx) => {
                    const cx = (matrixStartX + colIdx * step).toFixed(1);
                    const cy = (matrixStartY + rowIdx * step).toFixed(1);
                    if (cell.count === 0 && cell.frozen) {
                        return `<rect x="${cx}" y="${cy}" width="${cellSize}" height="${cellSize}" rx="2" fill="rgba(56,189,248,0.16)" stroke="rgba(125,211,252,0.7)" stroke-width="0.9"/>`;
                    }
                    const fill = getLevelFill(cell.count);
                    return `<rect x="${cx}" y="${cy}" width="${cellSize}" height="${cellSize}" rx="2" fill="${fill}"/>`;
                })
                .join("")
        )
        .join("");

    return `<?xml version="1.0" encoding="UTF-8"?>
<svg width="495" height="195" viewBox="0 0 495 195" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Commit activity card for ${safeHandle}">
  <defs>
    <radialGradient id="commitBg" cx="50%" cy="0%" r="125%">
      <stop offset="0%" stop-color="#04060b"/>
      <stop offset="48%" stop-color="#07122b"/>
      <stop offset="82%" stop-color="#14388c"/>
      <stop offset="100%" stop-color="#2563eb"/>
    </radialGradient>
    <linearGradient id="topGlow" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#3b82f6" stop-opacity="0"/>
      <stop offset="50%" stop-color="#93c5fd" stop-opacity="0.65"/>
      <stop offset="100%" stop-color="#3b82f6" stop-opacity="0"/>
    </linearGradient>
  </defs>

  <rect x="0.5" y="0.5" width="494" height="194" rx="14" fill="url(#commitBg)" stroke="rgba(147,197,253,0.22)"/>
  <line x1="48" y1="1" x2="447" y2="1" stroke="url(#topGlow)" stroke-width="1.2"/>

  <!-- Brand & Handle -->
  <rect x="20" y="18" width="22" height="22" rx="6" fill="#1d4ed8" fill-opacity="0.35" stroke="#60a5fa" stroke-opacity="0.5"/>
  <path d="M26.5 29L29.5 32L35.5 26" stroke="#bfdbfe" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
  <text x="50" y="33.5" fill="#ffffff" font-family="Inter, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif" font-size="14" font-weight="700">Commit</text>
  <text x="108" y="33.5" fill="#93c5fd" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11.5">${safeHandle}</text>
  <text x="475" y="33.5" text-anchor="end" fill="#cbd5e1" fill-opacity="0.72" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="9.5" letter-spacing="0.06em">20-WEEK MATRIX</text>

  <!-- 2x2 Telemetry Cards -->
  ${statRects}

  <!-- 20-Week Contribution Matrix Frame -->
  <rect x="204" y="56" width="271" height="116" rx="10" fill="rgba(7,11,20,0.84)" stroke="rgba(255,255,255,0.09)"/>
  <text x="216" y="68" fill="#94a3b8" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="8.5" font-weight="600" letter-spacing="0.06em">CONSISTENCY CADENCE</text>
  ${cellsSvg}
  <text x="462" y="165" text-anchor="end" fill="#64748b" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="8">12m totals</text>
</svg>`;
}
