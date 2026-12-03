export function toUtcDateKey(date) {
    return date.toISOString().slice(0, 10);
}

/**
 * Generates a 53-column Sunday-to-Saturday calendar matrix ending at today (UTC),
 * returning week columns and month label markers aligned to column indices.
 */
export function buildContributionMatrix(rawData = [], weeks = 53) {
    const countsByDate = new Map();
    if (Array.isArray(rawData)) {
        for (const item of rawData) {
            if (item?._id) {
                countsByDate.set(item._id, item.count || 0);
            }
        }
    }

    const now = new Date();
    const todayUtc = new Date(
        Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
    );

    const todayDow = todayUtc.getUTCDay(); // 0 = Sun ... 6 = Sat
    const totalDays = (weeks - 1) * 7 + todayDow + 1;
    const startUtc = new Date(todayUtc.getTime() - (totalDays - 1) * 86400000);

    const columns = [];
    let currentCol = [];
    const days = [];

    for (let i = 0; i < totalDays; i++) {
        const d = new Date(startUtc.getTime() + i * 86400000);
        const dateKey = toUtcDateKey(d);
        const count = countsByDate.get(dateKey) || 0;
        const cell = {
            date: dateKey,
            count,
            level: getContributionLevel(count),
            month: d.getUTCMonth(),
            year: d.getUTCFullYear(),
        };
        days.push(cell);
        currentCol.push(cell);
        if (currentCol.length === 7) {
            columns.push(currentCol);
            currentCol = [];
        }
    }
    if (currentCol.length > 0) {
        columns.push(currentCol);
    }

    const months = [];
    let lastMonth = -1;
    let lastColIdx = -10;
    columns.forEach((col, colIndex) => {
        const anchor = col[0];
        if (!anchor) return;
        if (anchor.month !== lastMonth) {
            if (colIndex - lastColIdx >= 3) {
                const label = new Date(
                    Date.UTC(anchor.year, anchor.month, 1)
                ).toLocaleString("en-US", { month: "short", timeZone: "UTC" });
                months.push({ name: label, colIndex });
                lastColIdx = colIndex;
            }
            lastMonth = anchor.month;
        }
    });

    return { columns, days, months };
}

export function getContributionLevel(count) {
    if (count <= 0) return 0;
    if (count === 1) return 1;
    if (count <= 3) return 2;
    if (count <= 5) return 3;
    return 4;
}

export function generateDemoContributionStats() {
    const now = new Date();
    const todayUtc = new Date(
        Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
    );
    const stats = [];

    for (let i = 364; i >= 0; i--) {
        const d = new Date(todayUtc.getTime() - i * 86400000);
        const dow = d.getUTCDay();
        // Deterministic realistic developer cadence
        const wave = ((i * 17 + dow * 7) % 19);
        let count = 0;
        if (i < 16) {
            count = i % 5 === 0 ? 1 : i % 3 === 0 ? 4 : 3;
        } else if (wave >= 15) {
            count = 6;
        } else if (wave >= 11) {
            count = 4;
        } else if (wave >= 6) {
            count = 2;
        } else if (wave >= 4 && dow !== 0) {
            count = 1;
        }

        if (count > 0) {
            stats.push({ _id: toUtcDateKey(d), count });
        }
    }

    return {
        stats,
        streaks: { current: 16, max: 29 },
    };
}
