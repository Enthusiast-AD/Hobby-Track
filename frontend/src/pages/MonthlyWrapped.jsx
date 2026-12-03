import { useEffect, useState } from "react";
import { apiRequest, getTzOffset } from "../lib/api";
import AppShell from "../components/AppShell";
import WrappedViewer from "../components/WrappedViewer";

export default function MonthlyWrapped({ user, onLogout }) {
    const now = new Date();
    const [target, setTarget] = useState({
        year: now.getFullYear(),
        month: now.getMonth() + 1,
    });
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [errorState, setErrorState] = useState("");
    const [autoFallbackDone, setAutoFallbackDone] = useState(false);

    useEffect(() => {
        let cancelled = false;
        const load = async () => {
            setLoading(true);
            setErrorState("");
            try {
                const tz = getTzOffset();
                let data = await apiRequest(
                    `/activity/wrapped/${target.year}/${target.month}?tzOffset=${tz}`
                );

                if (!autoFallbackDone && !data?.hasData) {
                    setAutoFallbackDone(true);
                    const prevMonth = target.month === 1 ? 12 : target.month - 1;
                    const prevYear = target.month === 1 ? target.year - 1 : target.year;
                    const prevData = await apiRequest(
                        `/activity/wrapped/${prevYear}/${prevMonth}?tzOffset=${tz}`
                    );
                    if (!cancelled && prevData?.hasData) {
                        setTarget({ year: prevYear, month: prevMonth });
                        setStats(prevData);
                        setLoading(false);
                        return;
                    }
                }

                if (!cancelled) {
                    setStats(data);
                    if (data?.hasData) {
                        localStorage.setItem(
                            `wrapped_seen_${data.year}_${data.monthNumber}`,
                            "true"
                        );
                    }
                }
            } catch (err) {
                if (!cancelled) {
                    setErrorState(err.message || "Failed to load Monthly Wrapped");
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        };
        load();
        return () => {
            cancelled = true;
        };
    }, [target.year, target.month, autoFallbackDone]);

    const handlePrev = () => {
        setAutoFallbackDone(true);
        setTarget((prev) =>
            prev.month === 1
                ? { year: prev.year - 1, month: 12 }
                : { year: prev.year, month: prev.month - 1 }
        );
    };

    const handleNext = () => {
        setAutoFallbackDone(true);
        setTarget((prev) =>
            prev.month === 12
                ? { year: prev.year + 1, month: 1 }
                : { year: prev.year, month: prev.month + 1 }
        );
    };

    return (
        <AppShell user={user} onLogout={onLogout}>
            <WrappedViewer
                stats={stats}
                loading={loading}
                errorState={errorState}
                embedded
                username={user?.username}
                onPrevMonth={handlePrev}
                onNextMonth={handleNext}
                backTo="/dashboard"
                backLabel="Dashboard"
            />
        </AppShell>
    );
}
