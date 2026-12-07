function drawRoundedRect(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
}

function truncateText(ctx, text, maxWidth) {
    const safe = String(text || "");
    if (ctx.measureText(safe).width <= maxWidth) return safe;
    let out = safe;
    while (out.length > 1 && ctx.measureText(`${out}...`).width > maxWidth) {
        out = out.slice(0, -1);
    }
    return `${out}...`;
}

function formatExportHabitTitle(habit) {
    const category = typeof habit?.category === "string" ? habit.category.trim() : "";
    if (category && category.toLowerCase() !== "general") {
        return `${category} · #1`;
    }
    return "Private Habit #1";
}

export async function exportWrappedCardPng({ stats, username = "", hideHabitNames = false }) {
    if (!stats || typeof document === "undefined") return false;
    const isRedacted = Boolean(
        hideHabitNames || stats.habitNamesHidden || stats.topHabit?.isPrivate
    );

    const W = 1080;
    const H = 1350;
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");
    if (!ctx) return false;

    const isYearly = stats.periodType === "yearly";
    const periodLabel = isYearly ? `${stats.year}` : `${stats.month} ${stats.year}`;

    // 1. Commit Signature Top Black -> Mid Blue -> Bottom Luminous Mist Background
    ctx.fillStyle = "#04060b";
    ctx.fillRect(0, 0, W, H);

    const radial = ctx.createRadialGradient(W * 0.5, 0, 80, W * 0.5, H * 0.15, H * 1.15);
    radial.addColorStop(0, "#04060b");
    radial.addColorStop(0.28, "#050a16");
    radial.addColorStop(0.55, "#0a1d47");
    radial.addColorStop(0.78, "#1d4ed8");
    radial.addColorStop(0.94, "#60a5fa");
    radial.addColorStop(1, "#dbeafe");
    ctx.fillStyle = radial;
    ctx.fillRect(0, 0, W, H);

    // 2. Obsidian Elevated Card Frame
    const pad = 56;
    const cardW = W - pad * 2;
    const cardH = H - pad * 2;

    drawRoundedRect(ctx, pad, pad, cardW, cardH, 36);
    ctx.fillStyle = "rgba(8, 12, 23, 0.91)";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(147, 197, 253, 0.25)";
    ctx.stroke();

    // Inner subtle top highlight line
    const topGlow = ctx.createLinearGradient(pad, pad, pad + cardW, pad);
    topGlow.addColorStop(0, "rgba(59,130,246,0)");
    topGlow.addColorStop(0.5, "rgba(147,197,253,0.65)");
    topGlow.addColorStop(1, "rgba(59,130,246,0)");
    ctx.strokeStyle = topGlow;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pad + 60, pad + 1);
    ctx.lineTo(pad + cardW - 60, pad + 1);
    ctx.stroke();

    const innerX = pad + 56;
    const innerW = cardW - 112;

    // 3. Header Bar: Brand + Period
    ctx.fillStyle = "#93c5fd";
    ctx.font = '600 18px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(
        isYearly ? "COMMIT · YEAR IN REVIEW" : "COMMIT · MONTHLY WRAPPED",
        innerX,
        pad + 64
    );

    if (username) {
        const handle = `@${username}`;
        ctx.fillStyle = "#94a3b8";
        ctx.font = '500 20px "JetBrains Mono", ui-monospace, monospace';
        const hw = ctx.measureText(handle).width;
        ctx.fillText(handle, innerX + innerW - hw, pad + 64);
    }

    // Period & Persona Headline
    ctx.fillStyle = "#ffffff";
    ctx.font = '700 58px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
    ctx.fillText(periodLabel, innerX, pad + 144);

    // Tier Badge Pill
    const tierText = stats.tier
        ? `TIER ${stats.tier.roman} · ${stats.tier.name} · ${stats.tier.score}/100`
        : "CADENCE REPORT";
    ctx.font = '600 18px "JetBrains Mono", ui-monospace, monospace';
    const badgeTextW = ctx.measureText(tierText).width;
    drawRoundedRect(ctx, innerX, pad + 172, badgeTextW + 36, 40, 12);
    ctx.fillStyle = "rgba(59, 130, 246, 0.16)";
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "rgba(96, 165, 250, 0.45)";
    ctx.stroke();
    ctx.fillStyle = "#bfdbfe";
    ctx.fillText(tierText, innerX + 18, pad + 198);

    // Persona Title
    ctx.fillStyle = "#f8fafc";
    ctx.font = '700 40px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
    ctx.fillText(truncateText(ctx, stats.persona || "Consistent Finisher", innerW), innerX, pad + 274);

    ctx.fillStyle = "#94a3b8";
    ctx.font = '400 22px Inter, system-ui, sans-serif';
    ctx.fillText(
        truncateText(ctx, stats.personaDesc || "", innerW),
        innerX,
        pad + 312
    );

    // 4. 2x2 Telemetry Cards
    const gridTop = pad + 356;
    const gap = 20;
    const tileW = (innerW - gap) / 2;
    const tileH = 132;
    const bestStreakVal = isYearly
        ? stats.longestStreakInYear || 0
        : stats.longestStreakInMonth || 0;
    const totalDays = isYearly ? stats.daysInYear || 365 : stats.totalDaysInMonth || 30;

    const tiles = [
        { label: "TOTAL COMMITS", value: `${stats.total || 0}`, accent: "#ffffff" },
        {
            label: "ACTIVE DAYS",
            value: `${stats.activeDays || 0}/${totalDays}`,
            accent: "#ffffff",
        },
        {
            label: "DEEP FOCUS",
            value: `${stats.totalFocusHours || 0}h`,
            accent: "#93c5fd",
        },
        { label: "BEST STREAK", value: `${bestStreakVal}d`, accent: "#60a5fa" },
    ];

    tiles.forEach((tile, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const tx = innerX + col * (tileW + gap);
        const ty = gridTop + row * (tileH + gap);

        drawRoundedRect(ctx, tx, ty, tileW, tileH, 20);
        ctx.fillStyle = "rgba(255, 255, 255, 0.035)";
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = "rgba(255, 255, 255, 0.09)";
        ctx.stroke();

        ctx.fillStyle = "#94a3b8";
        ctx.font = '600 15px "JetBrains Mono", ui-monospace, monospace';
        ctx.fillText(tile.label, tx + 24, ty + 40);

        ctx.fillStyle = tile.accent;
        ctx.font = '700 46px "JetBrains Mono", ui-monospace, monospace';
        ctx.fillText(tile.value, tx + 24, ty + 100);
    });

    // 5. Visual Footprint Section (Monthly Heatmap or Yearly 12-Month Skyline)
    const chartTop = gridTop + tileH * 2 + gap + 36;
    const chartBoxH = 260;

    drawRoundedRect(ctx, innerX, chartTop, innerW, chartBoxH, 22);
    ctx.fillStyle = "rgba(255, 255, 255, 0.025)";
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
    ctx.stroke();

    ctx.fillStyle = "#94a3b8";
    ctx.font = '600 15px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(
        isYearly ? "12-MONTH ACTIVITY SKYLINE" : "DAILY COMMIT FOOTPRINT",
        innerX + 26,
        chartTop + 38
    );

    if (isYearly && Array.isArray(stats.monthlyBreakdown)) {
        const months = stats.monthlyBreakdown;
        const maxM = Math.max(1, ...months.map((m) => m.count));
        const barAreaX = innerX + 26;
        const barAreaW = innerW - 52;
        const barSlotW = barAreaW / 12;
        const barW = Math.min(38, barSlotW - 14);
        const baseLineY = chartTop + 210;
        const maxBarH = 132;

        months.forEach((m, i) => {
            const bx = barAreaX + i * barSlotW + (barSlotW - barW) / 2;
            const bh = m.count > 0 ? Math.max(8, Math.round((m.count / maxM) * maxBarH)) : 4;
            const isPeak = stats.peakMonth?.monthNumber === m.monthNumber && m.count > 0;

            drawRoundedRect(ctx, bx, baseLineY - bh, barW, bh, 6);
            ctx.fillStyle = isPeak
                ? "#93c5fd"
                : m.count > 0
                ? "#2563eb"
                : "rgba(255,255,255,0.08)";
            ctx.fill();

            ctx.fillStyle = isPeak ? "#ffffff" : "#64748b";
            ctx.font = '600 13px "JetBrains Mono", ui-monospace, monospace';
            const lbl = m.shortName.slice(0, 1);
            const lw = ctx.measureText(lbl).width;
            ctx.fillText(lbl, bx + (barW - lw) / 2, baseLineY + 24);
        });
    } else {
        const daysInMonth = stats.totalDaysInMonth || 30;
        const countMap = new Map(
            (stats.dailyCounts || []).map((d) => [parseInt(d.date.slice(8, 10), 10), d.count])
        );
        const cols = 11;
        const cellGap = 10;
        const areaW = innerW - 52;
        const cellW = Math.floor((areaW - cellGap * (cols - 1)) / cols);
        const cellH = Math.min(cellW, 44);
        const startX = innerX + 26;
        const startY = chartTop + 62;

        for (let d = 1; d <= daysInMonth; d++) {
            const idx = d - 1;
            const c = idx % cols;
            const r = Math.floor(idx / cols);
            const cx = startX + c * (cellW + cellGap);
            const cy = startY + r * (cellH + cellGap);
            const count = countMap.get(d) || 0;

            let fill = "rgba(255, 255, 255, 0.05)";
            if (count >= 5) fill = "#93c5fd";
            else if (count >= 3) fill = "#3b82f6";
            else if (count === 2) fill = "#1d4ed8";
            else if (count === 1) fill = "#172554";

            drawRoundedRect(ctx, cx, cy, cellW, cellH, 8);
            ctx.fillStyle = fill;
            ctx.fill();
        }
    }

    // 6. Top Habit & Milestones Row
    const footerTop = chartTop + chartBoxH + 34;
    ctx.fillStyle = "#64748b";
    ctx.font = '600 15px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(isRedacted ? "TOP CATEGORY · HABIT HIDDEN" : "SIGNATURE HABIT", innerX, footerTop + 20);

    const displayedHabitTitle = isRedacted
        ? formatExportHabitTitle(stats.topHabit)
        : stats.topHabit?.title || "Active Routine";

    ctx.fillStyle = "#ffffff";
    ctx.font = '600 28px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
    ctx.fillText(
        truncateText(
            ctx,
            `${displayedHabitTitle} (${stats.topHabit?.count || 0} commits)`,
            innerW
        ),
        innerX,
        footerTop + 58
    );

    const milestoneLine = (stats.milestones || [])
        .slice(0, 3)
        .map((m) => m.title)
        .join("  ·  ");
    if (milestoneLine) {
        ctx.fillStyle = "#93c5fd";
        ctx.font = '500 18px "JetBrains Mono", ui-monospace, monospace';
        ctx.fillText(truncateText(ctx, milestoneLine, innerW), innerX, footerTop + 98);
    }

    // Bottom Divider & Signature
    ctx.strokeStyle = "rgba(255, 255, 255, 0.09)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(innerX, pad + cardH - 86);
    ctx.lineTo(innerX + innerW, pad + cardH - 86);
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.font = '700 24px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
    ctx.fillText("Commit", innerX, pad + cardH - 42);

    const shareHint = isRedacted
        ? "HABIT NAMES HIDDEN · PRIVATE SHARE"
        : username
        ? isYearly
            ? `/wrapped/share/${username}/year/${stats.year}`
            : `/wrapped/share/${username}/${stats.year}/${stats.monthNumber}`
        : `${stats.completionRate || 0}% cadence`;
    ctx.fillStyle = "#64748b";
    ctx.font = '500 17px "JetBrains Mono", ui-monospace, monospace';
    const sw = ctx.measureText(shareHint).width;
    ctx.fillText(shareHint, innerX + innerW - sw, pad + cardH - 44);

    // Trigger Download
    const fileName = isYearly
        ? `commit-wrapped-${stats.year}.png`
        : `commit-wrapped-${stats.year}-${String(stats.monthNumber).padStart(2, "0")}.png`;

    return new Promise((resolve) => {
        const triggerDownload = (url, shouldRevoke) => {
            const a = document.createElement("a");
            a.href = url;
            a.download = fileName;
            document.body.appendChild(a);
            a.click();
            a.remove();
            if (shouldRevoke) {
                setTimeout(() => URL.revokeObjectURL(url), 1000);
            }
            resolve(true);
        };

        if (canvas.toBlob) {
            canvas.toBlob((blob) => {
                if (!blob) {
                    resolve(false);
                    return;
                }
                triggerDownload(URL.createObjectURL(blob), true);
            }, "image/png");
        } else {
            triggerDownload(canvas.toDataURL("image/png"), false);
        }
    });
}
