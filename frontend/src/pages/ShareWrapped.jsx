import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { apiRequest, getTzOffset } from "../lib/api";
import WrappedViewer from "../components/WrappedViewer";

export default function ShareWrapped() {
    const { username, year, month } = useParams();
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [errorState, setErrorState] = useState("");

    useEffect(() => {
        if (!username || !year || !month) return;
        let cancelled = false;

        const load = async () => {
            setLoading(true);
            setErrorState("");
            try {
                const data = await apiRequest(
                    `/activity/public/wrapped/${encodeURIComponent(username)}/${year}/${month}?tzOffset=${getTzOffset()}`,
                    { auth: false }
                );
                if (!cancelled) {
                    setStats(data);
                    if (!data?.hasData) {
                        setErrorState(`No activity found for @${username} in this month.`);
                    }
                }
            } catch (err) {
                if (!cancelled) {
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
            isPublic
            username={username}
            backTo="/"
            backLabel="Home"
        />
    );
}
