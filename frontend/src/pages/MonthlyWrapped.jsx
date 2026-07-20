import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  Trophy,
  Flame,
  Zap,
  Target,
  Sparkles,
  Share2,
  ArrowRight,
  Clock
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import confetti from "canvas-confetti";
import { toast } from "react-hot-toast";
import { useTheme } from "../context/ThemeContext";

/* -------------------- Background -------------------- */

const BackgroundEffects = ({ accent = "from-green-500/25", isDark }) => (
  <div className={`absolute inset-0 -z-10 overflow-hidden transition-all duration-1000 ${isDark ? 'bg-black' : 'bg-[#fff8e1]'}`}>
    <div
      className={`absolute -top-48 -left-48 w-[600px] h-[600px] bg-gradient-to-br ${accent} to-transparent rounded-full blur-[140px] opacity-70 transition-all duration-1000`}
    />
    <div
      className={`absolute -bottom-48 -right-48 w-[600px] h-[600px] bg-gradient-to-tl ${accent} to-transparent rounded-full blur-[140px] opacity-35 transition-all duration-1000`}
    />
    <div className={`absolute inset-0 bg-[size:32px_32px] opacity-40 transition-all duration-1000 ${
      isDark 
        ? 'bg-[linear-gradient(to_right,#ffffff03_1px,transparent_1px),linear-gradient(to_bottom,#ffffff03_1px,transparent_1px)]' 
        : 'bg-[linear-gradient(to_right,#002a2004_1px,transparent_1px),linear-gradient(to_bottom,#002a2004_1px,transparent_1px)]'
    }`} />
  </div>
);

/* -------------------- Containers -------------------- */

const SlideContainer = ({ children }) => (
  <motion.div
    className="relative z-10 flex flex-col items-center justify-center h-full w-full max-w-md mx-auto px-6 text-center"
    initial={{ opacity: 0, scale: 0.95, y: 15 }}
    animate={{ opacity: 1, scale: 1, y: 0 }}
    exit={{ opacity: 0, scale: 1.05, y: -15, filter: "blur(6px)" }}
    transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
  >
    {children}
  </motion.div>
);

/* -------------------- Glow Ring -------------------- */

const GlowRing = ({ value, isDark }) => {
  const radius = 80;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (value / 100) * circumference;

  return (
    <div className="relative w-48 h-48 mx-auto flex items-center justify-center shrink-0">
      <svg className="-rotate-90 w-full h-full" viewBox="0 0 200 200">
        <circle
          cx="100"
          cy="100"
          r={radius}
          stroke={isDark ? "rgba(255,255,255,0.03)" : "rgba(0,42,32,0.03)"}
          strokeWidth="12"
          fill="none"
        />
        <motion.circle
          cx="100"
          cy="100"
          r={radius}
          stroke={isDark ? "#10b981" : "#059669"}
          strokeWidth="12"
          fill="none"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1.8, ease: [0.16, 1, 0.3, 1] }}
          style={{
            filter: isDark 
              ? "drop-shadow(0 0 10px rgba(16,185,129,0.5))" 
              : "drop-shadow(0 0 6px rgba(5,150,105,0.25))"
          }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.3, duration: 0.5 }}
          className={`text-4xl font-extrabold tracking-tight ${isDark ? 'text-white' : 'text-[#002a20]'}`}
        >
          {value}%
        </motion.div>
        <span className={`text-[10px] font-bold uppercase tracking-wider mt-1 ${isDark ? 'text-gray-500' : 'text-[#002a20]/50'}`}>Consistency</span>
      </div>
    </div>
  );
};

/* -------------------- Personality Card -------------------- */

const PersonalityCard = ({ title, desc, isDark }) => (
  <motion.div
    whileHover={{ scale: 1.02, rotateY: 3 }}
    className={`relative w-full border rounded-3xl p-8 shadow-2xl overflow-hidden backdrop-blur-md ${
      isDark 
        ? 'bg-neutral-900/90 border-white/10 text-white shadow-black/50' 
        : 'bg-white/95 border-[#002a20]/10 text-[#002a20] shadow-[#002a20]/5'
    }`}
  >
    <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/10 blur-[40px] rounded-full pointer-events-none" />
    <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-6 shadow-md ${
      isDark 
        ? 'bg-purple-500/10 border border-purple-500/25 shadow-purple-900/10' 
        : 'bg-purple-500/5 border border-purple-500/15 shadow-purple-900/5'
    }`}>
      <Target size={28} className="text-purple-500" />
    </div>
    <h3 className={`text-[10px] font-bold uppercase tracking-[0.2em] mb-2 ${isDark ? 'text-purple-400' : 'text-purple-600'}`}>
      Persona Milestone
    </h3>
    <h2 className="text-3xl font-black mb-3 leading-tight tracking-tight bg-gradient-to-r from-purple-500 to-pink-500 bg-clip-text text-transparent">
      {title}
    </h2>
    <p className={`text-sm leading-relaxed ${isDark ? 'text-gray-400' : 'text-[#002a20]/75'}`}>{desc}</p>
  </motion.div>
);

/* -------------------- Main Component -------------------- */

export default function MonthlyWrapped({ user }) {
  const navigate = useNavigate();
  const [slide, setSlide] = useState(0);
  const [paused, setPaused] = useState(false);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorState, setErrorState] = useState(null);
  const timer = useRef(null);

  const { isDark } = useTheme();

  const SLIDE_TIME = 5000;

  useEffect(() => {
    const fetchWrappedData = async () => {
      setLoading(true);
      const token = localStorage.getItem('token');
      if (!token) {
        navigate('/login');
        return;
      }

      try {
        const today = new Date();
        let targetYear = today.getFullYear();
        let targetMonth = today.getMonth(); // 0-indexed

        if (targetMonth === 0) {
          targetMonth = 12;
          targetYear -= 1;
        }

        let response = await fetch(`${import.meta.env.VITE_API_URL}/api/v1/activity/wrapped/${targetYear}/${targetMonth}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        let result = await response.json();

        if (!response.ok || !result.data || !result.data.hasData) {
          const currentYear = today.getFullYear();
          const currentMonth = today.getMonth() + 1; // 1-indexed

          response = await fetch(`${import.meta.env.VITE_API_URL}/api/v1/activity/wrapped/${currentYear}/${currentMonth}`, {
            headers: { 'Authorization': `Bearer ${token}` }
          });
          result = await response.json();
        }

        if (response.ok && result.data && result.data.hasData) {
          setStats(result.data);
          const monthMap = {
            January: 1, February: 2, March: 3, April: 4, May: 5, June: 6,
            July: 7, August: 8, September: 9, October: 10, November: 11, December: 12
          };
          const monthNum = monthMap[result.data.month] || 1;
          localStorage.setItem(`wrapped_seen_${result.data.year}_${monthNum}`, "true");
        } else {
          setErrorState("No check-in history found for this month yet. Start checking in to your habits on the dashboard to build your story!");
        }
      } catch (err) {
        console.error("Error fetching Monthly Wrapped:", err);
        setErrorState("Failed to load your Monthly Wrapped. Please try again later.");
      } finally {
        setLoading(false);
      }
    };

    fetchWrappedData();
  }, [navigate]);

  const slides = stats ? [
    /* Intro */
    {
      accent: isDark ? "from-emerald-500/25" : "from-emerald-500/20",
      content: (
        <>
          <div className={`w-14 h-14 border rounded-2xl flex items-center justify-center mb-6 shadow-sm ${
            isDark 
              ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
              : 'bg-emerald-500/5 border-emerald-500/15 text-emerald-600'
          }`}>
             <Sparkles size={28} />
          </div>
          <h1 className="text-5xl font-black leading-[1.1] tracking-tight">
            {stats.month}
            <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-500 to-green-600">
              Wrapped
            </span>
          </h1>
          <p className={`mt-4 text-sm leading-relaxed ${isDark ? 'text-gray-400' : 'text-[#002a20]/75'}`}>
            Your metrics. Your consistency. Your story.
          </p>
        </>
      )
    },

    /* Total */
    {
      accent: isDark ? "from-blue-500/20" : "from-blue-500/15",
      content: (
        <>
          <h2 className={`text-xs font-bold uppercase tracking-[0.2em] mb-6 ${isDark ? 'text-gray-500' : 'text-[#002a20]/65'}`}>Total Completions</h2>
          <div className={`border rounded-3xl p-8 w-full backdrop-blur-md relative overflow-hidden ${
            isDark 
              ? 'bg-gradient-to-br from-blue-600/10 to-indigo-900/5 border-blue-500/25 shadow-2xl' 
              : 'bg-gradient-to-br from-blue-50 to-indigo-50 border-[#002a20]/10 shadow-lg'
          }`}>
            <div className="absolute -top-12 -right-12 w-32 h-32 bg-blue-500/10 blur-3xl rounded-full" />
            <div className="flex items-center justify-between mb-4">
              <span className={`text-[10px] font-extrabold uppercase tracking-widest ${isDark ? 'text-blue-400' : 'text-blue-600'}`}>Completed logs</span>
              <Sparkles size={16} className="text-blue-450 animate-pulse" />
            </div>
            
            <div className="flex items-baseline gap-2">
              <span className={`text-8xl font-black tracking-tight ${isDark ? 'text-white' : 'text-[#002a20]'}`}>{stats.total}</span>
              <span className={`text-xs font-semibold ${isDark ? 'text-gray-400' : 'text-[#002a20]/60'}`}>times</span>
            </div>

            <div className="mt-6 pt-6 border-t border-blue-500/10">
              <div className="flex justify-between items-center text-xs">
                <span className={isDark ? 'text-gray-400' : 'text-[#002a20]/60'}>Avg. Per Week</span>
                <span className="font-extrabold text-blue-500">{(stats.total / 4).toFixed(1)} logs</span>
              </div>
              <div className="w-full bg-blue-500/10 h-1.5 rounded-full mt-2 overflow-hidden">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: "70%" }}
                  transition={{ duration: 1, delay: 0.5 }}
                  className="h-full bg-gradient-to-r from-blue-500 to-indigo-500 rounded-full" 
                />
              </div>
            </div>
          </div>
          <p className={`mt-6 text-sm ${isDark ? 'text-gray-400' : 'text-[#002a20]/75'}`}>
            Consistency is built check-in by check-in.
          </p>
        </>
      )
    },

    /* Top Habit */
    {
      accent: isDark ? "from-yellow-500/20" : "from-yellow-500/15",
      content: (
        <>
          <div className={`w-14 h-14 border rounded-2xl flex items-center justify-center mb-5 shadow-sm ${
            isDark 
              ? 'bg-yellow-500/10 border-yellow-500/20 text-yellow-400' 
              : 'bg-yellow-500/5 border-yellow-500/15 text-yellow-600'
          }`}>
             <Trophy size={28} />
          </div>
          <h3 className={`text-[10px] font-bold tracking-[0.2em] uppercase ${isDark ? 'text-yellow-500' : 'text-yellow-600'}`}>
            MVP Habit
          </h3>
          <h1 className={`text-4xl font-extrabold tracking-tight mt-2 leading-tight ${isDark ? 'text-white' : 'text-[#002a20]'}`}>
            {stats.topHabit.title}
          </h1>
          <div className="grid grid-cols-2 gap-4 mt-6 w-full">
            <div className={`border rounded-2xl p-4 backdrop-blur-sm ${
              isDark ? 'bg-neutral-900/40 border-white/5' : 'bg-white/75 border-[#002a20]/10 shadow-sm'
            }`}>
              <div className={`text-2xl font-black ${isDark ? 'text-white' : 'text-[#002a20]'}`}>{stats.topHabit.count}</div>
              <div className={`text-[10px] font-bold uppercase mt-1 ${isDark ? 'text-gray-500' : 'text-[#002a20]/50'}`}>Completions</div>
            </div>
            <div className={`border rounded-2xl p-4 backdrop-blur-sm ${
              isDark ? 'bg-neutral-900/40 border-white/5' : 'bg-white/75 border-[#002a20]/10 shadow-sm'
            }`}>
              <div className={`text-2xl font-black flex items-center justify-center gap-1 ${isDark ? 'text-white' : 'text-[#002a20]'}`}>
                <Flame size={20} className="text-orange-500 animate-pulse" /> {stats.topHabit.streak}
              </div>
              <div className={`text-[10px] font-bold uppercase mt-1 ${isDark ? 'text-gray-500' : 'text-[#002a20]/50'}`}>Day Streak</div>
            </div>
          </div>
        </>
      )
    },

    /* Top Focus Habits */
    {
      accent: isDark ? "from-emerald-500/20" : "from-emerald-500/15",
      content: (
        <>
          <div className={`w-14 h-14 border rounded-2xl flex items-center justify-center mb-5 shadow-sm ${
            isDark 
              ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
              : 'bg-emerald-500/5 border-emerald-500/15 text-emerald-600'
          }`}>
             <Clock size={28} />
          </div>
          <h3 className={`text-[10px] font-bold tracking-[0.2em] uppercase ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`}>
            Deep Focus Mode
          </h3>
          <h1 className={`text-3xl font-extrabold tracking-tight mt-1 leading-tight ${isDark ? 'text-white' : 'text-[#002a20]'}`}>
            {stats.totalFocusHours ? `${stats.totalFocusHours} Hours` : '0 Hours'}
          </h1>
          <p className={`text-xs mt-1 mb-4 ${isDark ? 'text-gray-400' : 'text-[#002a20]/60'}`}>
            Total focus mode time logged this month
          </p>

          <div className="space-y-2.5 w-full">
            {stats.topFocusHabits && stats.topFocusHabits.length > 0 ? (
              stats.topFocusHabits.map((h, idx) => (
                <div key={h.habitId || idx} className={`p-3.5 rounded-2xl border flex items-center justify-between backdrop-blur-sm ${
                  isDark ? 'bg-neutral-900/50 border-white/5' : 'bg-white/80 border-[#002a20]/10 shadow-sm'
                }`}>
                  <div className="flex items-center gap-3 truncate">
                    <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                      idx === 0 ? 'bg-amber-400 text-black' : idx === 1 ? 'bg-slate-300 text-black' : 'bg-amber-700 text-white'
                    }`}>
                      #{idx + 1}
                    </span>
                    <span className={`text-sm font-bold truncate ${isDark ? 'text-white' : 'text-[#002a20]'}`}>
                      {h.title}
                    </span>
                  </div>
                  <span className="text-xs font-extrabold text-emerald-500 shrink-0 ml-2">
                    {h.totalHours}h ({h.totalMinutes}m)
                  </span>
                </div>
              ))
            ) : (
              <div className={`p-4 rounded-2xl border text-xs ${isDark ? 'bg-neutral-900/40 border-white/5 text-gray-500' : 'bg-white/70 border-[#002a20]/10 text-[#002a20]/60'}`}>
                No focus mode sessions recorded this month yet!
              </div>
            )}
          </div>
        </>
      )
    },

    /* Completion Rate */
    {
      accent: isDark ? "from-emerald-500/20" : "from-emerald-500/15",
      content: (
        <>
          <GlowRing value={stats.completionRate} isDark={isDark} />
          <p className={`mt-6 text-sm ${isDark ? 'text-gray-400' : 'text-[#002a20]/75'}`}>
            You showed up and checked in consistently.
          </p>
        </>
      )
    },

    /* Productive Time */
    {
      accent: isDark ? "from-purple-500/20" : "from-purple-500/15",
      content: (
        <>
          <div className={`w-14 h-14 border rounded-2xl flex items-center justify-center mb-6 shadow-sm ${
            isDark 
              ? 'bg-purple-500/10 border-purple-500/20 text-purple-400' 
              : 'bg-purple-500/5 border-purple-500/15 text-purple-600'
          }`}>
             <Zap size={28} />
          </div>
          <h2 className={`text-xs font-bold uppercase tracking-[0.2em] mb-4 ${isDark ? 'text-gray-500' : 'text-[#002a20]/65'}`}>Peak Activity Time</h2>
          <div className={`border rounded-3xl p-6 w-full backdrop-blur-sm ${
            isDark ? 'bg-neutral-900/40 border-white/5' : 'bg-white/75 border-[#002a20]/10 shadow-sm'
          }`}>
              <h3 className={`text-3xl font-extrabold tracking-tight ${isDark ? 'text-purple-400' : 'text-purple-650'}`}>{stats.productiveTime}</h3>
              <p className={`text-[10px] font-bold uppercase tracking-wider mt-1 ${isDark ? 'text-gray-500' : 'text-[#002a20]/50'}`}>Your productive hour</p>
          </div>
          <p className={`mt-6 text-sm ${isDark ? 'text-gray-400' : 'text-[#002a20]/75'}`}>
            This is when you were most locked in.
          </p>
        </>
      )
    },

    /* Personality */
    {
      accent: isDark ? "from-pink-500/20" : "from-pink-500/15",
      content: (
        <PersonalityCard
          title={stats.persona}
          desc={stats.personaDesc}
          isDark={isDark}
        />
      )
    },

    /* Outro */
    {
      accent: isDark ? "from-emerald-500/30" : "from-emerald-500/25",
      content: (
        <>
          <div className={`w-16 h-16 border rounded-2xl flex items-center justify-center mb-6 shadow-lg ${
            isDark 
              ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
              : 'bg-emerald-50/5 border-emerald-500/15 text-emerald-600 shadow-[#002a20]/5'
          }`}>
             <Trophy size={32} />
          </div>
          <h2 className="text-3xl font-black mb-6 tracking-tight leading-tight">
            Ready for your next milestone?
          </h2>
          <div className="flex flex-col gap-3.5 w-full">
            <button 
              onClick={() => {
                const monthMap = {
                  January: 1, February: 2, March: 3, April: 4, May: 5, June: 6,
                  July: 7, August: 8, September: 9, October: 10, November: 11, December: 12
                };
                const monthNum = monthMap[stats.month] || 1;
                const shareUrl = `${window.location.origin}/wrapped/share/${user?.username || 'user'}/${stats.year}/${monthNum}`;

                if (navigator.share) {
                  navigator.share({
                    title: `My ${stats.month} Wrapped`,
                    text: `Check out my ${stats.month} consistency story on Commit! Total completions: ${stats.total}, consistency rate: ${stats.completionRate}%.`,
                    url: shareUrl
                  }).catch(console.error);
                } else {
                  navigator.clipboard.writeText(shareUrl);
                  toast.success("Public share link copied!");
                }
              }}
              className={`py-3.5 rounded-2xl font-bold flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.98] ${
                isDark 
                  ? 'bg-white text-black hover:bg-neutral-100 shadow-lg' 
                  : 'bg-[#002a20] text-white hover:bg-[#003d2e] shadow-md shadow-[#002a20]/15'
              }`}
            >
              <Share2 size={16} /> Share Statistics
            </button>
            <button
              onClick={() => setSlide(0)}
              className={`py-3.5 rounded-2xl font-bold border transition-all active:scale-[0.98] cursor-pointer ${
                isDark 
                  ? 'bg-neutral-900 border-white/10 text-white hover:bg-neutral-850 hover:border-white/20' 
                  : 'bg-white border-[#002a20]/10 text-[#002a20] hover:bg-gray-50 hover:border-[#002a20]/25'
              }`}
            >
              Replay Story
            </button>
            <button
              onClick={() => navigate("/dashboard")}
              className="bg-emerald-600 hover:bg-emerald-500 text-white py-3.5 rounded-2xl font-bold flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-emerald-950/20 transition-all active:scale-[0.98]"
            >
              Back to Dashboard <ArrowRight size={16} />
            </button>
          </div>
        </>
      )
    }
  ] : [];

  useEffect(() => {
    if (loading || !stats || paused || slides.length === 0) return;
    timer.current = setTimeout(() => {
      if (slide < slides.length - 1) setSlide(s => s + 1);
    }, SLIDE_TIME);
    return () => clearTimeout(timer.current);
  }, [slide, paused, loading, stats, slides.length]);

  useEffect(() => {
    if (loading || !stats) return;
    if (slide === 2 || slide === 5) {
      confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.65 },
        colors: isDark ? ["#10b981", "#8b5cf6", "#fbbf24"] : ["#059669", "#7c3aed", "#d97706"]
      });
    }
  }, [slide, loading, stats, isDark]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (slides.length === 0) return;
      if (e.key === "ArrowRight") {
        setSlide(s => Math.min(s + 1, slides.length - 1));
      } else if (e.key === "ArrowLeft") {
        setSlide(s => Math.max(s - 1, 0));
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [slides.length]);

  if (loading) {
    return (
      <div className={`fixed inset-0 flex flex-col items-center justify-center space-y-4 select-none ${isDark ? 'bg-black text-white' : 'bg-[#fff8e1] text-[#002a20]'}`}>
        <div className={`w-10 h-10 border-2 rounded-full animate-spin ${isDark ? 'border-emerald-500/20 border-t-emerald-500' : 'border-[#002a20]/15 border-t-[#002a20]'}`} />
        <p className={`text-xs font-bold tracking-[0.2em] uppercase animate-pulse ${isDark ? 'text-gray-500' : 'text-[#002a20]/50'}`}>Assembling Wrapped Story...</p>
      </div>
    );
  }

  if (errorState || !stats) {
    return (
      <div className={`fixed inset-0 flex flex-col items-center justify-center p-6 text-center space-y-6 select-none ${isDark ? 'bg-black text-white' : 'bg-[#fff8e1] text-[#002a20]'}`}>
        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-md border ${
          isDark 
            ? 'bg-neutral-900 border-neutral-800 text-emerald-400' 
            : 'bg-white border-[#002a20]/10 text-emerald-600 shadow-sm'
        }`}>
            <Sparkles size={28} className="animate-pulse" />
        </div>
        <div className="space-y-2">
            <h2 className="text-3xl font-extrabold tracking-tight">Consistency Story</h2>
            <p className={`text-sm max-w-xs mx-auto leading-relaxed ${isDark ? 'text-gray-500' : 'text-[#002a20]/60'}`}>{errorState || "Log check-ins on the dashboard first to unlock your wrapped stats!"}</p>
        </div>
        <button onClick={() => navigate('/dashboard')} className="px-6 py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-full font-bold shadow-lg transition-all active:scale-95 cursor-pointer">
          Go to Dashboard
        </button>
      </div>
    );
  }

  return (
    <div className={`fixed inset-0 overflow-hidden select-none transition-colors duration-1000 ${isDark ? 'text-white bg-black' : 'text-[#002a20] bg-[#fff8e1]'}`}>
      <BackgroundEffects accent={slides[slide]?.accent || "from-emerald-500/25"} isDark={isDark} />

      {/* Progress Bars */}
      <div className={`absolute top-0 left-0 right-0 z-50 flex gap-1.5 p-4 bg-gradient-to-b ${isDark ? 'from-black/80' : 'from-[#fff8e1]/80'} to-transparent`}>
        {slides.map((_, i) => (
          <div key={i} className={`h-[3px] flex-1 rounded-full overflow-hidden ${isDark ? 'bg-white/15' : 'bg-[#002a20]/10'}`}>
            <motion.div
              className={`h-full ${isDark ? 'bg-white' : 'bg-[#002a20]'}`}
              initial={false}
              animate={{
                width: i < slide ? "100%" : i === slide ? "100%" : "0%"
              }}
              transition={{ 
                duration: i === slide ? SLIDE_TIME / 1000 : 0.2,
                ease: "linear"
              }}
            />
          </div>
        ))}
      </div>

      {/* Close button */}
      <button
        onClick={() => navigate("/dashboard")}
        className={`absolute top-6 right-6 z-50 p-2.5 border rounded-xl transition-all cursor-pointer backdrop-blur-sm ${
          isDark 
            ? 'text-white/40 hover:text-white bg-neutral-900/60 border-white/5 hover:border-white/10' 
            : 'text-[#002a20]/50 hover:text-[#002a20] bg-white/80 border-[#002a20]/10 hover:border-[#002a20]/20'
        }`}
      >
        <X size={18} />
      </button>

      {/* Slide Content wrapper */}
      <div className="h-full flex items-center justify-center">
        <AnimatePresence mode="wait">
          {slides[slide] && (
            <SlideContainer key={slide}>
              {slides[slide].content}
            </SlideContainer>
          )}
        </AnimatePresence>
      </div>

      {/* Invisible Touch zones for navigation (disabled on final slide to allow button interactions) */}
      {slide < slides.length - 1 && (
        <div className="absolute inset-0 flex z-40">
          {/* Previous slide zone */}
          <div
            className="w-1/3 h-full cursor-w-resize"
            onClick={() => slide > 0 && setSlide(s => s - 1)}
            onMouseDown={() => setPaused(true)}
            onMouseUp={() => setPaused(false)}
            onTouchStart={() => setPaused(true)}
            onTouchEnd={() => setPaused(false)}
          />
          {/* Pause/Hold zone */}
          <div
            className="w-1/3 h-full"
            onMouseDown={() => setPaused(true)}
            onMouseUp={() => setPaused(false)}
            onTouchStart={() => setPaused(true)}
            onTouchEnd={() => setPaused(false)}
          />
          {/* Next slide zone */}
          <div
            className="w-1/3 h-full cursor-e-resize"
            onClick={() => slide < slides.length - 1 && setSlide(s => s + 1)}
            onMouseDown={() => setPaused(true)}
            onMouseUp={() => setPaused(false)}
            onTouchStart={() => setPaused(true)}
            onTouchEnd={() => setPaused(false)}
          />
        </div>
      )}
    </div>
  );
}
