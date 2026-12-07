export function getLocalParts(now = new Date()) {
    const year = now.getFullYear();
    const month = now.getMonth() + 1;
    const day = now.getDate();
    const daysInMonth = new Date(year, month, 0).getDate();
    const monthName = now.toLocaleString("en-US", { month: "long" });
    return { year, month, day, daysInMonth, monthName };
}

export function isMonthlyDropWindow(now = new Date()) {
    const { day, daysInMonth } = getLocalParts(now);
    return day >= daysInMonth - 6;
}

export function isYearlyDropWindow(now = new Date()) {
    const { month } = getLocalParts(now);
    return month === 12;
}

export function getMonthlySchedule(now = new Date()) {
    const { year, month, day, daysInMonth, monthName } = getLocalParts(now);
    const unlockDay = daysInMonth - 6;
    const isDropWindow = day >= unlockDay;
    const daysUntilUnlock = isDropWindow ? 0 : unlockDay - day;
    const daysLeftInMonth = Math.max(0, daysInMonth - day);
    const unlockDateObj = new Date(year, month - 1, unlockDay);
    const unlockDateLabel = unlockDateObj.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
    });
    const progressPct = Math.min(100, Math.round((day / daysInMonth) * 100));

    return {
        year,
        month,
        monthName,
        day,
        daysInMonth,
        unlockDay,
        isDropWindow,
        daysUntilUnlock,
        daysLeftInMonth,
        unlockDateLabel,
        progressPct,
    };
}

export function getYearlySchedule(now = new Date()) {
    const { year, month, day } = getLocalParts(now);
    const isLeap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
    const daysInYear = isLeap ? 366 : 365;
    const isDropWindow = month === 12;

    const todayUtc = Date.UTC(year, month - 1, day);
    const jan1Utc = Date.UTC(year, 0, 1);
    const dec1Utc = Date.UTC(year, 11, 1);

    const daysUntilUnlock = isDropWindow
        ? 0
        : Math.max(1, Math.ceil((dec1Utc - todayUtc) / 86400000));
    const dayOfYear = Math.max(1, Math.floor((todayUtc - jan1Utc) / 86400000) + 1);
    const progressPct = Math.min(100, Math.round((dayOfYear / daysInYear) * 100));

    return {
        year,
        isDropWindow,
        daysUntilUnlock,
        unlockDateLabel: `Dec 1, ${year}`,
        progressPct,
    };
}

export function getSeenKey(periodType, year, month) {
    if (periodType === "yearly") {
        return `wrapped_seen_y_${year}`;
    }
    return `wrapped_seen_m_${year}_${month}`;
}

export function isWrappedSeen(periodType, year, month) {
    try {
        if (localStorage.getItem(getSeenKey(periodType, year, month)) === "true") {
            return true;
        }
        // Backwards compatibility with legacy monthly key
        if (periodType === "monthly") {
            return localStorage.getItem(`wrapped_seen_${year}_${month}`) === "true";
        }
        return false;
    } catch {
        return false;
    }
}

export function markWrappedSeen(periodType, year, month) {
    try {
        localStorage.setItem(getSeenKey(periodType, year, month), "true");
        window.dispatchEvent(new CustomEvent("wrapped-seen-updated"));
    } catch {
        // ignore storage restrictions
    }
}

function getBannerDismissKey(type, year, month) {
    return type === "yearly"
        ? `wrapped_banner_dismissed_y_${year}`
        : `wrapped_banner_dismissed_m_${year}_${month}`;
}

export function isDropBannerDismissed(type, year, month) {
    try {
        return localStorage.getItem(getBannerDismissKey(type, year, month)) === "true";
    } catch {
        return false;
    }
}

export function dismissDropBanner(type, year, month) {
    try {
        localStorage.setItem(getBannerDismissKey(type, year, month), "true");
    } catch {
        // ignore storage restrictions
    }
}

export function getActiveDropWindow(now = new Date()) {
    const monthly = getMonthlySchedule(now);
    const yearly = getYearlySchedule(now);

    // Prioritize Yearly in December if unseen, otherwise if monthly is in drop window and unseen, else active drop
    if (yearly.isDropWindow && !isWrappedSeen("yearly", yearly.year)) {
        return {
            type: "yearly",
            year: yearly.year,
            title: `${yearly.year} Year in Review is unlocked`,
            subtitle: "Your annual consistency report, rank tier, and milestones are ready to unseal.",
        };
    }

    if (monthly.isDropWindow && !isWrappedSeen("monthly", monthly.year, monthly.month)) {
        return {
            type: "monthly",
            year: monthly.year,
            month: monthly.month,
            monthName: monthly.monthName,
            title: `${monthly.monthName} Wrapped is live`,
            subtitle: "Final week of the month — unseal your cadence report and collect your rank.",
        };
    }

    if (yearly.isDropWindow) {
        return {
            type: "yearly",
            year: yearly.year,
            title: `${yearly.year} Year in Review is unlocked`,
            subtitle: "Your annual consistency report is ready to replay or share.",
        };
    }

    if (monthly.isDropWindow) {
        return {
            type: "monthly",
            year: monthly.year,
            month: monthly.month,
            monthName: monthly.monthName,
            title: `${monthly.monthName} Wrapped is live`,
            subtitle: "Final week of the month — your monthly cadence report is unsealed.",
        };
    }

    return null;
}

export function getActiveUnseenDrop(now = new Date()) {
    const monthly = getMonthlySchedule(now);
    const yearly = getYearlySchedule(now);

    if (yearly.isDropWindow && !isWrappedSeen("yearly", yearly.year)) {
        return {
            type: "yearly",
            year: yearly.year,
            title: `${yearly.year} Year in Review is unlocked`,
            subtitle: "Your annual consistency report, rank tier, and milestones are ready to unseal.",
        };
    }

    if (monthly.isDropWindow && !isWrappedSeen("monthly", monthly.year, monthly.month)) {
        return {
            type: "monthly",
            year: monthly.year,
            month: monthly.month,
            monthName: monthly.monthName,
            title: `${monthly.monthName} Wrapped is live`,
            subtitle: "Final week of the month — unseal your cadence report and collect your rank.",
        };
    }

    return null;
}

export function getTotalWrappedSlides(stats) {
    return stats?.periodType === "yearly" ? 8 : 7;
}

