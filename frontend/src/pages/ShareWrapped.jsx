import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { apiRequest, getLocalDate, getTzOffset } from "../lib/api";
import WrappedViewer from "../components/WrappedViewer";

export default function ShareWrapped() {
    const { username, year, month } = useParams();
    const key = `${username || ""}-${year || ""}-${month || "year"}`;
    return <ShareWrappedInner key={key} username={username} year={year} month={month} />;
}

function ShareWrappedInner({ username, year, month }) {
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [errorState, setErrorState] = useState("");
    const [errorStatus, setErrorStatus] = useState(0);

    useEffect(() => {
        if (!username || !year) return;
        let cancelled = false;

        const load = async () => {
            try {
                const tz = getTzOffset();
                const localDate = getLocalDate();
                const endpoint = month
                    ? `/activity/public/wrapped/${encodeURIComponent(
                          username
                      )}/${year}/${month}?tzOffset=${tz}&localDate=${localDate}`
                    : `/activity/public/wrapped/${encodeURIComponent(
                          username
                      )}/year/${year}?tzOffset=${tz}&localDate=${localDate}`;

                const data = await apiRequest(endpoint, { auth: false });
                if (!cancelled) {
                    setStats(data);
                    if (!data?.hasData && !data?.locked) {
                        setErrorState(
                            month
                                ? `No activity found for @${username} in this month.`
                                : `No activity found for @${username} in ${year}.`
                        );
                    }
                }
            } catch (err) {
                if (!cancelled) {
                    setErrorStatus(err?.status || 0);
                    setErrorState(err.message || "Shared summary unavailable.");
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        load();
        return () => {
            cancelled = true;
        };
    }, [username, year, month]);

    return (
        <WrappedViewer
            stats={stats}
            loading={loading}
            errorState={errorState}
            errorStatus={errorStatus}
            isPublic
            username={username}
            initialUnsealed={false}
            backTo="/"
            backLabel="Home"
        />
    );
}
