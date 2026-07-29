import { useState, useEffect, useRef, useCallback } from 'react';
import { toast } from 'react-hot-toast';
import { Link } from 'react-router-dom';
import { LogOut, User, Plus, X, Archive, Sun, Moon, Monitor, Sparkles, Flame, Trophy, CheckCircle2, Calendar, Target } from 'lucide-react';
import HabitForm from '../components/HabitForm';
import ConfirmModal from '../components/ConfirmModal';
import ReflectionModal from '../components/ReflectionModal';
import HabitCard, { HabitCardSkeleton } from '../components/HabitCard';
import { useTheme } from '../context/ThemeContext';
import ContributionGraph from '../components/ContributionGraph';

// Centralized API handler to strip out cross-component header boilerplate
const apiRequest = async (endpoint, method = 'GET', body = null) => {
    const token = localStorage.getItem('token');
    const config = {
        method,
        headers: {
            'Authorization': `Bearer ${token}`,
            ...(body && { 'Content-Type': 'application/json' })
        },
        ...(body && { body: JSON.stringify(body) })
    };
    const response = await fetch(`${import.meta.env.VITE_API_URL}/api/v1${endpoint}`, config);
    if (response.status === 401) throw new Error('UNAUTHORIZED');
    return response;
};

const Dashboard = ({ user, onLogout }) => {
    const { theme, setTheme } = useTheme();
    const [habits, setHabits] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('active'); 
    const [exitingHabits, setExitingHabits] = useState(new Set());
    const [refreshKey, setRefreshKey] = useState(0);
    const [selectedCategory, setSelectedCategory] = useState('All');
    const [isWrappedSeen, setIsWrappedSeen] = useState(true);
    const [hasWrappedData, setHasWrappedData] = useState(false);
    const [statsData, setStatsData] = useState(null);

    useEffect(() => {
        const today = new Date();
        let prevYear = today.getFullYear();
        let prevMonth = today.getMonth(); // 0-indexed: e.g., July (6) -> June (5)
        if (prevMonth === 0) {
            prevMonth = 12;
            prevYear -= 1;
        }
        const seen = localStorage.getItem(`wrapped_seen_${prevYear}_${prevMonth}`) === "true";
        setIsWrappedSeen(seen);
    }, []);

    useEffect(() => {
        const checkWrappedAvailability = async () => {
            const token = localStorage.getItem('token');
            if (!token) return;
            try {
                const today = new Date();
                let prevYear = today.getFullYear();
                let prevMonth = today.getMonth();
                if (prevMonth === 0) {
                    prevMonth = 12;
                    prevYear -= 1;
                }
                
                let response = await fetch(`${import.meta.env.VITE_API_URL}/api/v1/activity/wrapped/${prevYear}/${prevMonth}`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                let result = await response.json();
                if (response.ok && result.data && result.data.hasData) {
                    setHasWrappedData(true);
                } else {
                    // Fallback to check current month
                    const curYear = today.getFullYear();
                    const curMonth = today.getMonth() + 1; // 1-indexed
                    response = await fetch(`${import.meta.env.VITE_API_URL}/api/v1/activity/wrapped/${curYear}/${curMonth}`, {
                        headers: { 'Authorization': `Bearer ${token}` }
                    });
                    result = await response.json();
                    if (response.ok && result.data && result.data.hasData) {
                        setHasWrappedData(true);
                    }
                }
            } catch (err) {
                console.error("Error checking wrapped availability:", err);
            }
        };
        checkWrappedAvailability();
    }, [refreshKey]);

    // Sync with global CommandPalette events
    useEffect(() => {
        const handleGlobalCheckIn = (e) => {
            const checkedHabitId = e.detail;
            setHabits(prev => prev.map(h => {
                if (h._id === checkedHabitId) {
                    const nextStreak = (h.currentStreak || 0) + 1;
                    return {
                        ...h,
                        completedToday: true,
                        currentStreak: nextStreak,
                        maxStreak: Math.max((h.maxStreak || 0), nextStreak),
                        completionsCount: (h.completionsCount || 0) + 1
                    };
                }
                return h;
            }));
            setRefreshKey(prev => prev + 1);
        };

        const handleGlobalOpenCreate = () => {
            setIsCreateModalOpen(true);
        };

        window.addEventListener('habit-checked-in', handleGlobalCheckIn);
        window.addEventListener('open-create-habit', handleGlobalOpenCreate);

        return () => {
            window.removeEventListener('habit-checked-in', handleGlobalCheckIn);
            window.removeEventListener('open-create-habit', handleGlobalOpenCreate);
        };
    }, []);
    
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [isArchiveModalOpen, setIsArchiveModalOpen] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [selectedHabitId, setSelectedHabitId] = useState(null);

    const [isReflectionModalOpen, setIsReflectionModalOpen] = useState(false);
    const [pendingHabitId, setPendingHabitId] = useState(null);
    const [pendingHabitTitle, setPendingHabitTitle] = useState('');
    
    const [showProfile, setShowProfile] = useState(false);
    const profileRef = useRef(null);
    const timeoutRef = useRef(null); // Keeps track of animation timeouts

    // Encapsulated within useCallback to prevent loop cycles and ensure fresh state closure
    const fetchHabits = useCallback(async () => {
        setIsLoading(true);
        try {
            const isArchived = activeTab === 'archived';
            const response = await apiRequest(`/habits?archived=${isArchived}`);
            const result = await response.json();
            setHabits(result.data);
        } catch (error) {
            if (error.message === 'UNAUTHORIZED') {
                onLogout();
            } else {
                console.error("Error fetching habits:", error);
                toast.error("Failed to load habits");
            }
        } finally {
            setIsLoading(false);
        }
    }, [activeTab, onLogout]);

    useEffect(() => {
        fetchHabits();
        
        const handleClickOutside = (event) => {
            if (profileRef.current && !profileRef.current.contains(event.target)) {
                setShowProfile(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
            if (timeoutRef.current) clearTimeout(timeoutRef.current); // Prevent memory leaks on unmount
        };
    }, [fetchHabits]); 

    const openArchiveModal = (habitId) => {
        setSelectedHabitId(habitId);
        setIsArchiveModalOpen(true);
    };

    const openDeleteModal = (habitId) => {
        setSelectedHabitId(habitId);
        setIsDeleteModalOpen(true);
    };

    const handleArchiveToggle = async () => {
        if (!selectedHabitId) return;
        try {
            const response = await apiRequest(`/habits/${selectedHabitId}/archive`, 'PATCH');
            if (response.ok) {
                toast.success(activeTab === 'active' ? "Habit archived" : "Habit unarchived");
                animateCardExit(selectedHabitId);
            } else {
                toast.error("Failed to update habit");
            }
        } catch (error) {
            console.error(error);
        }
    };

    const handleDelete = async () => {
        if (!selectedHabitId) return;
        try {
            const response = await apiRequest(`/habits/${selectedHabitId}`, 'DELETE');
            if (response.ok) {
                toast.success("Habit deleted permanently");
                animateCardExit(selectedHabitId);
                setRefreshKey(prev => prev + 1);
            } else {
                toast.error("Failed to delete habit");
            }
        } catch (error) {
            console.error(error);
        }
    };

    // Isolated structural animation handler
    const animateCardExit = (id) => {
        setExitingHabits(prev => new Set(prev).add(id));
        timeoutRef.current = setTimeout(() => {
            setHabits(prev => prev.filter(h => h._id !== id));
            setExitingHabits(prev => {
                const next = new Set(prev);
                next.delete(id);
                return next;
            });
        }, 300);
    };

    const handleMarkDone = (habitId) => {
        const habit = habits.find(h => h._id === habitId);
        if (habit && habit.completedToday) {
            toast.success("Already done today! Great job! 🎉");
            return;
        }
        setPendingHabitId(habitId);
        setPendingHabitTitle(habit ? habit.title : 'this habit');
        setIsReflectionModalOpen(true);
    };

    const handleReflectionSubmit = async ({ mood, note }) => {
        try {
            const response = await apiRequest('/activity/log', 'POST', {
                userId: user._id,
                habitId: pendingHabitId,
                mood,
                note,
                localDate: new Date().toLocaleDateString('en-CA')
            });

            if (response.ok) {
                toast.success(`Done! Logged with ${mood}`);
                setRefreshKey(prev => prev + 1);
                
                // Pure declarative local updates inside component state boundaries
                setHabits(prev => prev.map(h => {
                    if (h._id === pendingHabitId) {
                        const nextStreak = (h.currentStreak || 0) + 1;
                        return {
                            ...h,
                            completedToday: true,
                            currentStreak: nextStreak,
                            maxStreak: Math.max((h.maxStreak || 0), nextStreak),
                            completionsCount: (h.completionsCount || 0) + 1
                        };
                    }
                    return h;
                }));
                setIsReflectionModalOpen(false);
            } else {
                const data = await response.json();
                toast.error(data.message || "Could not log activity");
            }
        } catch (error) {
            console.error("Log error:", error);
            toast.error("Network connection failed");
        }
    };

    const dailyHabits = habits.filter(h => h.type === 'daily');
    const dailyCount = dailyHabits.length;
    const completedCount = dailyHabits.filter(h => h.completedToday).length;
    const completionRate = dailyCount > 0 ? Math.round((completedCount / dailyCount) * 100) : 0;

    const categories = ['All', ...Array.from(new Set(habits.map(h => h.category || 'General')))];
    const filteredHabits = habits.filter(h => {
        if (selectedCategory === 'All') return true;
        return (h.category || 'General') === selectedCategory;
    });

    return (
        <div className="min-h-screen bg-[#fff8e1] dark:bg-black text-[#002a20] dark:text-white font-sans selection:bg-[#d4f5dd] dark:selection:bg-green-500/30 transition-colors duration-300">
            {/* Navbar */}
            <nav className="sticky top-0 z-40 border-b border-[#002a20]/10 dark:border-white/10 bg-[#fff8e1]/80 dark:bg-black/80 backdrop-blur-md transition-colors duration-300">
                <div className="max-w-6xl mx-auto px-6 h-16 flex justify-between items-center">
                    <h1 className="text-xl font-bold text-[#002a20] dark:text-white dark:bg-gradient-to-r dark:from-green-400 dark:to-emerald-600 dark:bg-clip-text dark:text-transparent transition-all">
                        Commit
                    </h1>

                    <Link to="/focus" className="ml-4 sm:ml-8 text-sm font-medium text-[#002a20]/60 dark:text-gray-400 hover:text-[#002a20] dark:hover:text-white transition flex items-center gap-2">
                         <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></span>
                         <span className="hidden sm:inline">Focus Mode</span>
                         <span className="inline sm:hidden">Focus</span>
                    </Link>
                    
                    <div className="flex-1"></div>
                    
                    <div className="relative" ref={profileRef}>
                        <button 
                            onClick={() => setShowProfile(!showProfile)}
                            className="flex items-center gap-2 hover:bg-[#002a20]/5 dark:hover:bg-white/10 p-1.5 rounded-full transition-colors border border-transparent hover:border-[#002a20]/10 dark:hover:border-white/10"
                        >
                            <img src={user.avatar} alt="Profile" className="w-8 h-8 rounded-full border border-[#002a20]/20 dark:border-white/20" />
                        </button>

                        {/* Profile Dropdown */}
                        {showProfile && (
                            <div className="absolute right-0 top-12 w-64 bg-white dark:bg-[#111] border border-[#002a20]/10 dark:border-white/10 rounded-xl shadow-xl p-2 flex flex-col gap-1 animate-in fade-in slide-in-from-top-2 duration-200 z-50">
                                <div className="px-3 py-3 border-b border-[#002a20]/10 dark:border-white/10 mb-1">
                                    <p className="font-bold text-[#002a20] dark:text-white text-sm">{user.fullName}</p>
                                    <p className="text-[#002a20]/60 dark:text-gray-400 text-xs">@{user.username || "user"}</p>
                                </div>

                                <div className="px-3 py-2">
                                     <p className="text-xs font-semibold text-[#002a20]/40 dark:text-gray-500 uppercase tracking-wider mb-2">Appearance</p>
                                     <div className="flex bg-[#002a20]/5 dark:bg-white/5 p-1 rounded-lg">
                                         {['light', 'dark', 'system'].map((t) => (
                                             <button
                                                 key={t}
                                                 onClick={(e) => {
                                                     e.stopPropagation(); 
                                                     setTheme(t);
                                                 }}
                                                 className={`flex-1 flex items-center justify-center py-1.5 rounded-md text-xs font-medium transition-all ${theme === t ? 'bg-white dark:bg-[#222] text-[#002a20] dark:text-white shadow-sm ring-1 ring-black/5 dark:ring-white/10' : 'text-[#002a20]/60 dark:text-gray-400 hover:text-[#002a20] dark:hover:text-white hover:bg-white/50 dark:hover:bg-white/5'}`}
                                                 title={t.charAt(0).toUpperCase() + t.slice(1)}
                                             >
                                                 {t === 'light' && <Sun size={14} />}
                                                 {t === 'dark' && <Moon size={14} />}
                                                 {t === 'system' && <Monitor size={14} />}
                                             </button>
                                         ))}
                                     </div>
                                </div>
                                <div className="h-px bg-[#002a20]/10 dark:bg-white/10 my-1"></div>
                                
                                <Link
                                    to="/profile"
                                    className="w-full text-left px-3 py-2 rounded-lg hover:bg-[#002a20]/5 dark:hover:bg-white/5 text-sm text-[#002a20]/80 dark:text-gray-300 transition-colors flex items-center gap-2"
                                >
                                    <User size={16} /> My Profile
                                </Link>
                                <Link
                                    to="/wrapped"
                                    className="w-full text-left px-3 py-2 rounded-lg hover:bg-purple-500/10 dark:hover:bg-purple-500/10 text-sm text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300 font-medium transition-colors flex items-center gap-2"
                                >
                                    <Sparkles size={16} /> Rewatch Wrapped
                                </Link>
                                <button 
                                    onClick={onLogout} 
                                    className="w-full text-left px-3 py-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 text-sm text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 transition-colors flex items-center gap-2"
                                >
                                    <LogOut size={16} /> Logout
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </nav>

            <main className="max-w-6xl mx-auto px-6 py-10 space-y-10">
                {/* Header & Add Button */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div>
                        <h2 className="text-3xl font-bold text-[#002a20] dark:text-white transition-colors">Your Dashboard</h2>
                        <p className="text-[#002a20]/60 dark:text-gray-400 mt-1 transition-colors">Consistency is the key to success.</p>
                    </div>
                    
                    <div className="flex items-center gap-4">
                        {/* Tab Switcher */}
                        <div className="bg-[#002a20]/5 dark:bg-white/5 p-1 rounded-full flex items-center border border-[#002a20]/10 dark:border-white/10 transition-colors">
                            <button
                                onClick={() => setActiveTab('active')}
                                className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all ${activeTab === 'active' ? 'bg-[#002a20] dark:bg-white text-white dark:text-black shadow-lg' : 'text-[#002a20]/60 dark:text-gray-400 hover:text-[#002a20] dark:hover:text-white cursor-pointer'}`}
                            >
                                Active
                            </button>
                            <button
                                onClick={() => setActiveTab('archived')}
                                className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all ${activeTab === 'archived' ? 'bg-[#002a20] dark:bg-white text-white dark:text-black shadow-lg' : 'text-[#002a20]/60 dark:text-gray-400 hover:text-[#002a20] dark:hover:text-white cursor-pointer'}`}
                            >
                                Archived
                            </button>
                        </div>

                        <button
                            onClick={() => setIsCreateModalOpen(true)}
                            className="flex items-center gap-2 bg-[#002a20] dark:bg-white text-white dark:text-black p-3 sm:px-5 sm:py-2.5 rounded-full font-bold hover:bg-[#002a20]/90 dark:hover:bg-gray-200 hover:scale-105 transition-all shadow-lg shadow-[#002a20]/20 dark:shadow-none cursor-pointer"
                        >
                            <Plus size={20} /> <span className="hidden sm:inline">New Habit</span>
                        </button>
                    </div>
                </div>
                {/* Stats Bento Grid Row */}
                {activeTab === 'active' && (
                    !statsData ? (
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4 mb-6">
                            {[...Array(6)].map((_, i) => (
                                <div key={i} className="animate-pulse bg-[#fffcf7] dark:bg-[#08080a] border border-[#002a20]/5 dark:border-white/[0.04] rounded-[24px] p-4 sm:p-5 min-h-[148px] flex flex-col justify-between">
                                    <div className="flex justify-between items-start">
                                        <div className="h-3 bg-neutral-250/20 dark:bg-white/5 rounded-full w-2/3" />
                                        <div className="h-8 w-8 bg-neutral-250/20 dark:bg-white/5 rounded-xl" />
                                    </div>
                                    <div className="h-8 bg-neutral-250/20 dark:bg-white/5 rounded w-1/3 mt-6" />
                                    <div className="h-3.5 bg-neutral-250/20 dark:bg-white/5 rounded-full w-4/5 mt-2" />
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4 mb-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                            {[
                                {
                                    label: "Today's Progress",
                                    value: `${completionRate}%`,
                                    customRender: (
                                        <div className="flex items-center justify-between w-full mt-2">
                                            <div className="relative w-14 h-14 shrink-0 flex items-center justify-center">
                                                <svg className="-rotate-90 w-full h-full" viewBox="0 0 70 70">
                                                    <circle cx="35" cy="35" r={28} stroke="rgba(16, 185, 129, 0.05)" strokeWidth="6" fill="none" className="dark:stroke-white/[0.05]" />
                                                    {dailyCount > 0 && (
                                                        <circle 
                                                            cx="35" 
                                                            cy="35" 
                                                            r={28} 
                                                            stroke="#10b981" 
                                                            strokeWidth="6" 
                                                            fill="none" 
                                                            strokeLinecap="round" 
                                                            strokeDasharray={2 * Math.PI * 28} 
                                                            strokeDashoffset={2 * Math.PI * 28 - (completionRate / 100) * (2 * Math.PI * 28)}
                                                            className="transition-all duration-700 ease-out"
                                                        />
                                                    )}
                                                </svg>
                                                <div className="absolute inset-0 flex flex-col items-center justify-center">
                                                    <span className="text-sm font-bold text-[#002a20] dark:text-white leading-none">
                                                        {dailyCount > 0 ? completedCount : 0}
                                                    </span>
                                                    <span className="text-[8px] text-gray-400 dark:text-gray-500 mt-0.5 font-semibold">/ {dailyCount}</span>
                                                </div>
                                            </div>
                                            <div className="text-right pl-2 min-w-0">
                                                <h4 className="font-bold text-xs text-[#002a20] dark:text-white truncate max-w-[85px] leading-tight">
                                                    {dailyCount === 0 ? 'Set Habit' : completionRate === 100 ? 'All Done! 🎉' : 'Keep it up!'}
                                                </h4>
                                                <p className="text-[10px] text-gray-405 dark:text-gray-500 mt-1 leading-tight truncate">
                                                    {dailyCount === 0 ? 'Add a habit' : 'Daily habits'}
                                                </p>
                                            </div>
                                        </div>
                                    )
                                },
                                {
                                    label: "Current Streak",
                                    value: statsData.streaks?.current || 0,
                                    icon: Flame,
                                    color: "text-orange-500 bg-orange-500/10",
                                    note: (statsData.streaks?.current || 0) > 0 ? "You're locked in!" : "Complete habit to start!"
                                },
                                {
                                    label: "Best Streak",
                                    value: statsData.streaks?.max || 0,
                                    icon: Trophy,
                                    color: "text-yellow-500 bg-yellow-500/10",
                                    note: (statsData.streaks?.max || 0) > 0 ? "Personal record streak" : "Build your first record!"
                                },
                                {
                                    label: "Total Logs",
                                    value: statsData.totalContributions || 0,
                                    icon: CheckCircle2,
                                    color: "text-emerald-500 bg-emerald-500/10",
                                    note: (statsData.totalContributions || 0) > 0 ? "Habit check-ins" : "No completions logged"
                                },
                                {
                                    label: "Active Days",
                                    value: statsData.activeDays || 0,
                                    icon: Calendar,
                                    color: "text-blue-500 bg-blue-500/10",
                                    note: (statsData.activeDays || 0) > 0 ? "Days with activity" : "No active days logged"
                                },
                                {
                                    label: "Consistency",
                                    value: `${statsData.completionRate || 0}%`,
                                    icon: Target,
                                    color: "text-purple-500 bg-purple-500/10",
                                    note: (statsData.completionRate || 0) > 0 ? "Overall success rate" : "Consistency rate score"
                                }
                            ].map((item) => {
                                const Icon = item.icon;
                                return (
                                    <div
                                        key={item.label}
                                        className="bg-[#fffcf7] dark:bg-[#08080a] border border-[#002a20]/8 dark:border-white/[0.06] hover:border-emerald-500/30 dark:hover:border-emerald-500/30 hover:shadow-md hover:shadow-emerald-500/[0.01] rounded-[24px] p-4 sm:p-5 relative overflow-hidden flex flex-col justify-between min-h-[148px] transition-all duration-300 animate-in fade-in"
                                    >
                                        <div className="absolute top-0 right-0 w-24 h-24 bg-white/[0.01] dark:bg-white/[0.01] blur-md rounded-full pointer-events-none" />
                                        <div className="flex justify-between items-start">
                                            <span className="text-[9px] font-bold uppercase tracking-wider text-neutral-400 dark:text-gray-500 select-none">
                                                {item.label}
                                            </span>
                                            {Icon && (
                                                <div className={`h-8 w-8 rounded-xl flex items-center justify-center shrink-0 shadow-sm ${item.color}`}>
                                                    <Icon size={15} />
                                                </div>
                                            )}
                                        </div>
                                        {item.customRender ? item.customRender : (
                                            <div className="mt-auto">
                                                <h3 className="text-3xl font-extrabold tracking-tight text-[#002a20] dark:text-white leading-none">
                                                    {item.value}
                                                </h3>
                                                <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-1.5 truncate">
                                                    {item.note}
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )
                )}

                {/* Heatmap Row */}
                {activeTab === 'active' && (
                    <div className="bg-white dark:bg-[#0B0B0B] border border-black/[0.06] dark:border-white/[0.08] rounded-[32px] p-6 md:p-8 shadow-sm relative overflow-hidden mb-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
                        <div className="absolute top-0 right-0 w-80 h-80 bg-emerald-500/[0.02] blur-[100px] rounded-full pointer-events-none" />
                        <div className="flex items-center justify-between mb-4">
                            <div>
                                <h3 className="font-bold text-[#002a20] dark:text-white text-base">Activity Heatmap</h3>
                                <p className="text-xs text-[#002a20]/50 dark:text-gray-400">Your daily consistency grid over the last 12 months</p>
                            </div>
                        </div>
                        <div className="w-full mt-4">
                            <ContributionGraph userId={user._id} refreshKey={refreshKey} isPublic={false} joinedAt={user.createdAt} onStatsLoaded={setStatsData} showStats={false} />
                        </div>
                    </div>
                )}

                {/* Categories Filter Bar */}
                {!isLoading && habits.length > 0 && (
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-1 hide-scrollbar select-none">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#002a20]/45 dark:text-gray-500 mr-2 shrink-0">Tags:</span>
                        {categories.map(cat => (
                            <button
                                key={cat}
                                onClick={() => setSelectedCategory(cat)}
                                className={`px-3 py-1 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                                    selectedCategory === cat
                                        ? 'bg-[#002a20] border-[#002a20] text-white dark:bg-white dark:border-white dark:text-black shadow-sm'
                                        : 'bg-transparent border-[#002a20]/10 text-[#002a20]/60 hover:bg-[#002a20]/5 dark:border-white/10 dark:text-gray-400 dark:hover:bg-white/5'
                                }`}
                            >
                                {cat}
                            </button>
                        ))}
                    </div>
                )}

                {/* Habits Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                    {isLoading ? (
                        [...Array(6)].map((_, i) => (
                            <HabitCardSkeleton key={i} />
                        ))
                    ) : filteredHabits.map((habit) => (
                        <HabitCard
                            key={habit._id}
                            habit={habit}
                            activeTab={activeTab}
                            isExiting={exitingHabits.has(habit._id)}
                            onArchive={openArchiveModal}
                            onDelete={openDeleteModal}
                            onMarkDone={handleMarkDone}
                            theme={theme}
                        />
                    ))}
                </div>
                
                {!isLoading && habits.length === 0 && (
                    <div className="text-center py-24 border border-dashed border-[#002a20]/20 dark:border-white/20 rounded-3xl bg-[#002a20]/5 dark:bg-white/5 transition-colors">
                        <div className="w-16 h-16 bg-[#002a20]/10 dark:bg-white/10 rounded-full flex items-center justify-center mx-auto mb-4 text-[#002a20]/60 dark:text-gray-400">
                            {activeTab === 'active' ? <Plus size={32} /> : <Archive size={32} />}
                        </div>
                        <p className="text-[#002a20] dark:text-white text-lg font-medium transition-colors">
                            {activeTab === 'active' ? "No active habits found." : "No archived habits found."}
                        </p>
                        {activeTab === 'active' && (
                            <p className="text-[#002a20]/60 dark:text-gray-400 text-sm mt-2 transition-colors">Create one to start your journey!</p>
                        )}
                    </div>
                )}
            </main>

            {/* CREATE HABIT MODAL */}
            {isCreateModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div 
                        className="absolute inset-0 bg-[#002a20]/20 dark:bg-black/80 backdrop-blur-sm transition-opacity duration-300"
                        onClick={() => setIsCreateModalOpen(false)}
                    ></div>

                    <div className="relative w-full max-w-lg bg-[#fff8e1] dark:bg-[#111] border border-[#002a20]/10 dark:border-white/10 rounded-3xl shadow-2xl p-8 animate-in fade-in zoom-in-95 duration-200 transition-colors">
                        <div className="flex justify-between items-center mb-6">
                            <h2 className="text-2xl font-bold text-[#002a20] dark:text-white">Create New Habit</h2>
                            <button 
                                onClick={() => setIsCreateModalOpen(false)}
                                className="p-2 bg-[#002a20]/5 dark:bg-white/5 rounded-full text-[#002a20]/60 dark:text-gray-400 hover:text-[#002a20] dark:hover:text-white hover:bg-[#002a20]/10 dark:hover:bg-white/10 transition-colors cursor-pointer"
                            >
                                <X size={20} />
                            </button>
                        </div>
                        
                        <div className="max-h-[70vh] overflow-y-auto custom-scrollbar dark:text-white">
                            <HabitForm onHabitCreated={(newHabit) => { 
                                if (newHabit) {
                                    setHabits(prev => [newHabit, ...prev]);
                                } else {
                                    fetchHabits();
                                }
                                setIsCreateModalOpen(false); 
                            }} />
                        </div>
                    </div>
                </div>
            )}

            <ConfirmModal
                isOpen={isArchiveModalOpen}
                onClose={() => setIsArchiveModalOpen(false)}
                onConfirm={handleArchiveToggle}
                title={activeTab === 'active' ? "Archive Habit?" : "Unarchive Habit?"}
                message={activeTab === 'active' 
                    ? "This will hide the habit from your active list. Your history will remain saved." 
                    : "This will move the habit back to your active list."}
                confirmText={activeTab === 'active' ? "Archive" : "Unarchive"}
                confirmColor={activeTab === 'active' ? "bg-yellow-600 hover:bg-yellow-500" : "bg-green-600 hover:bg-green-500"}
            />

            <ConfirmModal
                isOpen={isDeleteModalOpen}
                onClose={() => setIsDeleteModalOpen(false)}
                onConfirm={handleDelete}
                title="Delete Habit Permanently?"
                message="This action cannot be undone. All history and streaks for this habit will be lost."
                confirmText="Delete"
                confirmColor="bg-red-600 hover:bg-red-500"
            />

            <ReflectionModal
                isOpen={isReflectionModalOpen}
                onClose={() => setIsReflectionModalOpen(false)}
                onSave={handleReflectionSubmit}
                habitTitle={pendingHabitTitle}
            />
        </div>
    );
};

export default Dashboard;