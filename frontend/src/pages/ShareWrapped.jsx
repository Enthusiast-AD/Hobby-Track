import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Trophy,
  Flame,
  Zap,
  Target,
  Sparkles,
  ArrowRight,
  Monitor,
  Sun,
  Moon,
  ChevronLeft
} from "lucide-react";
import { useNavigate, useParams, Link } from "react-router-dom";
import confetti from "canvas-confetti";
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

/* -------------------- Main Share Page -------------------- */

export default function ShareWrapped() {
  const { username, year, month } = useParams();
  const navigate = useNavigate();
  const [slide, setSlide] = useState(0);
  const [paused, setPaused] = useState(false);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorState, setErrorState] = useState(null);
  const timer = useRef(null);

  const { theme, toggleTheme, isDark } = useTheme();

  const SLIDE_TIME = 5000;

  // Arrow key navigation
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "ArrowRight") {
        setSlide(s => Math.min(s + 1, 6)); // 7 slides total (0 to 6)
      } else if (e.key === "ArrowLeft") {
        setSlide(s => Math.max(s - 1, 0));
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    const fetchPublicWrapped = async () => {
      setLoading(true);
      try {
        const response = await fetch(`${import.meta.env.VITE_API_URL}/api/v1/activity/public/wrapped/${username}/${year}/${month}`);
        const result = await response.json();

        if (response.ok && result.data && result.data.hasData) {
          setStats(result.data);
        } else {
          setErrorState(result.message || `No activity history found for @${username} in this month.`);
        }
      } catch (err) {
        console.error("Error fetching public wrapped:", err);
        setErrorState("Failed to load the shared consistency story. Please check the URL or try again later.");
      } finally {
        setLoading(false);
      }
    };

    if (username && year && month) {
      fetchPublicWrapped();
    }
  }, [username, year, month]);

  useEffect(() => {
    if (loading || !stats || paused) return;
    timer.current = setTimeout(() => {
      if (slide < (stats ? 7 : 0) - 1) setSlide(s => s + 1);
    }, SLIDE_TIME);

    return () => clearTimeout(timer.current);
  }, [slide, loading, stats, paused]);

  // Confetti celebrations on milestones slides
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

  if (loading) {
    return (
      <div className={`fixed inset-0 flex flex-col items-center justify-center space-y-4 select-none ${isDark ? 'bg-black text-white' : 'bg-[#fff8e1] text-[#002a20]'}`}>
        <div className={`w-10 h-10 border-2 rounded-full animate-spin ${isDark ? 'border-emerald-500/20 border-t-emerald-500' : 'border-[#002a20]/15 border-t-[#002a20]'}`} />
        <p className={`text-xs font-bold tracking-[0.2em] uppercase animate-pulse ${isDark ? 'text-gray-500' : 'text-[#002a20]/50'}`}>Assembling Shared Story...</p>
      </div>
    );
  }

  if (errorState || !stats) {
    return (
      <div className={`fixed inset-0 flex flex-col items-center justify-center p-6 text-center space-y-6 select-none ${isDark ? 'bg-black text-white' : 'bg-[#fff8e1] text-[#002a20]'}`}>
        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-md border ${
          isDark 
            ? 'bg-red-500/10 border-red-500/25 text-red-400' 
            : 'bg-red-50/5 border-red-500/15 text-red-650 shadow-[#002a20]/5'
        }`}>
          <X size={28} />
        </div>
        <div className="max-w-xs space-y-2">
          <h2 className="text-xl font-bold tracking-tight">Shared Story Unavailable</h2>
          <p className={`text-xs leading-relaxed ${isDark ? 'text-gray-400' : 'text-[#002a20]/65'}`}>{errorState}</p>
        </div>
        <Link 
          to="/signup"
          className={`px-6 py-2.5 rounded-xl text-xs font-bold transition-all shadow-sm ${
            isDark 
              ? 'bg-white text-black hover:bg-neutral-200' 
              : 'bg-[#002a20] text-white hover:bg-[#002a20]/90'
          }`}
        >
          Build Your Own Story
        </Link>
      </div>
    );
  }

  /* -------------------- Slides Data -------------------- */
  const slides = [
    /* Welcome Intro */
    {
      accent: isDark ? "from-emerald-500/20" : "from-emerald-500/15",
      content: (
        <>
          <span className={`px-3 py-1 rounded-full border text-[10px] font-bold uppercase tracking-wider mb-6 ${
            isDark 
              ? 'bg-emerald-950/20 border-emerald-500/20 text-emerald-450' 
              : 'bg-emerald-50 text-emerald-700 border-emerald-250/20'
          }`}>
             Monthly consistency story
          </span>
          <h1 className="text-4xl md:text-5xl font-black mb-4 tracking-tight leading-none">
             @{stats.username}
          </h1>
          <h2 className={`text-xl font-bold tracking-tight mb-8 ${isDark ? 'text-gray-400' : 'text-[#002a20]/75'}`}>
             Consistency Story: {stats.month} {stats.year}
          </h2>
          <div className={`p-4 rounded-2xl border text-xs leading-relaxed max-w-xs ${
            isDark 
              ? 'bg-white/[0.02] border-white/5 text-gray-400' 
              : 'bg-[#002a20]/5 border-[#002a20]/5 text-[#002a20]/75'
          }`}>
            Press arrow keys, space, or tap the margins to move between slides.
          </div>
        </>
      )
    },

    /* Total check-ins */
    {
      accent: isDark ? "from-teal-500/20" : "from-teal-500/15",
      content: (
        <>
          <div className={`w-14 h-14 border rounded-2xl flex items-center justify-center mb-6 shadow-md ${
            isDark 
              ? 'bg-teal-500/10 border-teal-500/25 text-teal-400 shadow-teal-900/10' 
              : 'bg-teal-50/5 border-teal-500/15 text-teal-600 shadow-teal-900/5'
          }`}>
             <Zap size={28} />
          </div>
          <h3 className={`text-[10px] font-bold uppercase tracking-[0.2em] mb-4 ${isDark ? 'text-teal-450' : 'text-teal-600'}`}>
            Total Completions
          </h3>
          <h2 className="text-7xl font-black mb-4 tracking-tight leading-none">
            {stats.total}
          </h2>
          <p className={`text-base font-semibold max-w-xs ${isDark ? 'text-gray-300' : 'text-[#002a20]/80'}`}>
            check-ins recorded in {stats.month}! Each log reinforces your consistency.
          </p>
        </>
      )
    },

    /* MVP Habit */
    {
      accent: isDark ? "from-amber-500/20" : "from-amber-500/15",
      content: (
        <>
          <div className={`w-14 h-14 border rounded-2xl flex items-center justify-center mb-6 shadow-md ${
            isDark 
              ? 'bg-amber-500/10 border-amber-500/25 text-amber-400 shadow-amber-900/10' 
              : 'bg-amber-50/5 border-amber-500/15 text-amber-600 shadow-[#002a20]/5'
          }`}>
             <Flame size={28} />
          </div>
          <h3 className={`text-[10px] font-bold uppercase tracking-[0.2em] mb-3 ${isDark ? 'text-amber-450' : 'text-amber-650'}`}>
            Most Consistent Habit
          </h3>
          <h2 className="text-3xl font-black mb-6 tracking-tight leading-tight">
            {stats.topHabit.title}
          </h2>
          <div className="grid grid-cols-2 gap-4 w-full">
            <div className={`p-4 border rounded-2xl ${
              isDark 
                ? 'bg-white/[0.01] border-white/5 text-white' 
                : 'bg-[#002a20]/5 border-[#002a20]/5 text-[#002a20]'
            }`}>
              <span className="block text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1">Checked In</span>
              <span className="text-2xl font-black">{stats.topHabit.count} days</span>
            </div>
            <div className={`p-4 border rounded-2xl ${
              isDark 
                ? 'bg-white/[0.01] border-white/5 text-white' 
                : 'bg-[#002a20]/5 border-[#002a20]/5 text-[#002a20]'
            }`}>
              <span className="block text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1">Max Streak</span>
              <span className="text-2xl font-black">{stats.topHabit.streak} days</span>
            </div>
          </div>
        </>
      )
    },

    /* Success Rate */
    {
      accent: isDark ? "from-emerald-500/20" : "from-emerald-500/15",
      content: (
        <>
          <h3 className={`text-[10px] font-bold uppercase tracking-[0.2em] mb-8 ${isDark ? 'text-emerald-450' : 'text-emerald-650'}`}>
            Overall Success Rate
          </h3>
          <GlowRing value={stats.completionRate} isDark={isDark} />
          <p className={`mt-8 text-sm leading-relaxed max-w-xs ${isDark ? 'text-gray-400' : 'text-[#002a20]/75'}`}>
            Across all habits, you hit an overall consistency score of <strong>{stats.completionRate}%</strong>. Keeping the chain alive!
          </p>
        </>
      )
    },

    /* Productive Time */
    {
      accent: isDark ? "from-indigo-500/20" : "from-indigo-500/15",
      content: (
        <>
          <div className={`w-14 h-14 border rounded-2xl flex items-center justify-center mb-6 shadow-md ${
            isDark 
              ? 'bg-indigo-500/10 border-indigo-500/25 text-indigo-400 shadow-indigo-900/10' 
              : 'bg-indigo-50/5 border-indigo-500/15 text-indigo-650 shadow-[#002a20]/5'
          }`}>
             <Zap size={28} />
          </div>
          <h3 className={`text-[10px] font-bold uppercase tracking-[0.2em] mb-4 ${isDark ? 'text-indigo-450' : 'text-indigo-600'}`}>
            Prime Focus Hours
          </h3>
          <div className={`text-2xl font-black py-4 px-6 rounded-2xl tracking-tight border inline-block mb-4 ${
            isDark 
              ? 'bg-indigo-500/5 border-indigo-500/10 text-white' 
              : 'bg-indigo-50 border-indigo-250/20 text-[#002a20]'
          }`}>
            {stats.productiveTime}
          </div>
          <p className={`mt-6 text-sm ${isDark ? 'text-gray-400' : 'text-[#002a20]/75'}`}>
            This is when @{stats.username} was most locked in.
          </p>
        </>
      )
    },

    /* Personality Card */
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

    /* Outro CTA */
    {
      accent: isDark ? "from-emerald-500/30" : "from-emerald-500/25",
      content: (
        <>
          <div className={`w-16 h-16 border rounded-2xl flex items-center justify-center mb-6 shadow-lg ${
            isDark 
              ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-450' 
              : 'bg-emerald-50/5 border-emerald-500/15 text-emerald-600 shadow-[#002a20]/5'
          }`}>
             <Trophy size={32} />
          </div>
          <h2 className="text-3xl font-black mb-3 tracking-tight leading-tight">
            Inspired by @{stats.username}'s journey?
          </h2>
          <p className={`text-sm mb-6 ${isDark ? 'text-gray-400' : 'text-[#002a20]/75'}`}>
             Consistency is contagious. Start tracking your own habits, build streaks, and get your monthly story.
          </p>
          <div className="flex flex-col gap-3.5 w-full">
            <Link 
              to="/signup"
              className={`py-3.5 rounded-2xl font-bold flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.98] ${
                isDark 
                  ? 'bg-white text-black hover:bg-neutral-200' 
                  : 'bg-[#002a20] text-white hover:bg-[#002a20]/90'
              }`}
            >
              <Sparkles size={16} /> Make Your Own Consistency Story
            </Link>
            
            <Link 
              to="/login"
              className={`py-3 text-xs font-semibold rounded-2xl flex items-center justify-center gap-1.5 cursor-pointer transition-all border ${
                isDark 
                  ? 'bg-transparent border-white/10 text-gray-300 hover:bg-white/5' 
                  : 'bg-white border-[#002a20]/10 text-[#002a20] hover:bg-[#002a20]/5'
              }`}
            >
              Sign In to Your Account
            </Link>
          </div>
        </>
      )
    }
  ];

  return (
    <div className={`fixed inset-0 overflow-hidden select-none transition-colors duration-1000 ${isDark ? 'text-white bg-black' : 'text-[#002a20] bg-[#fff8e1]'}`}>
      
      {/* Header Bar */}
      <header className="absolute top-0 inset-x-0 h-16 flex items-center justify-between px-6 z-30 pointer-events-auto">
        <button
          onClick={() => navigate('/login')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all ${
            isDark 
              ? 'border-white/10 text-gray-300 bg-white/[0.02] hover:bg-white/5' 
              : 'border-[#002a20]/10 text-[#002a20]/75 bg-[#002a20]/5 hover:bg-[#002a20]/10'
          }`}
          aria-label="Back to login"
        >
          <ChevronLeft size={16} /> Login
        </button>

        <button
          onClick={toggleTheme}
          className={`w-9 h-9 flex items-center justify-center rounded-xl border transition-all ${
            isDark 
              ? 'border-white/10 text-white bg-white/5' 
              : 'border-[#002a20]/10 text-[#002a20] bg-[#002a20]/5'
          }`}
          aria-label="Toggle theme"
        >
          {isDark ? <Sun size={15} /> : <Moon size={15} />}
        </button>
      </header>

      {/* Story Progress Indicators */}
      <div className="absolute top-20 inset-x-6 z-20 flex gap-1.5">
        {slides.map((_, idx) => (
          <div 
            key={idx} 
            className={`h-1 flex-1 rounded-full overflow-hidden ${
              isDark ? 'bg-white/10' : 'bg-[#002a20]/10'
            }`}
          >
            <motion.div 
              className={`h-full rounded-full ${
                isDark ? 'bg-emerald-500' : 'bg-[#059669]'
              }`}
              initial={false}
              animate={{ 
                width: idx < slide ? "100%" : idx === slide ? "100%" : "0%" 
              }}
              transition={{ 
                duration: idx === slide ? SLIDE_TIME / 1000 : 0,
                ease: "linear"
              }}
            />
          </div>
        ))}
      </div>

      {/* Interactive Navigation Zones (Left / Right overlays) */}
      {slide < slides.length - 1 && (
        <div className="absolute inset-0 flex z-10">
          <div 
            className="w-1/3 h-full cursor-w-resize" 
            onClick={() => setSlide(s => Math.max(s - 1, 0))} 
            title="Previous slide"
          />
          <div 
            className="w-2/3 h-full cursor-e-resize" 
            onClick={() => setSlide(s => Math.min(s + 1, slides.length - 1))} 
            title="Next slide"
          />
        </div>
      )}

      {/* Slide Content Renderer */}
      <div className="h-full w-full flex items-center justify-center relative">
        <BackgroundEffects accent={slides[slide].accent} isDark={isDark} />
        
        <AnimatePresence mode="wait">
          <SlideContainer key={slide}>
            {slides[slide].content}
          </SlideContainer>
        </AnimatePresence>
      </div>

      {/* Outro Replay Widget */}
      {slide === slides.length - 1 && (
        <div className="absolute bottom-10 inset-x-6 z-30 flex justify-center pointer-events-auto">
          <button
            onClick={() => setSlide(0)}
            className={`px-4 py-2 border rounded-full text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              isDark 
                ? 'bg-neutral-900 border-white/10 hover:bg-neutral-800' 
                : 'bg-white border-[#002a20]/10 hover:bg-[#002a20]/5 shadow-sm'
            }`}
          >
            Replay Story
          </button>
        </div>
      )}
    </div>
  );
}
