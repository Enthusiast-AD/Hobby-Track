import { useState } from 'react';
import { toast } from 'react-hot-toast';
import { Rocket, Check, ArrowRight, ArrowLeft } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const PRESETS = [
    { id: 'code', title: 'Code Daily', description: 'Write or review code for at least 1 hour', category: 'Coding', color: '#3b82f6', emoji: '💻' },
    { id: 'water', title: 'Drink 3L Water', description: 'Stay hydrated throughout the day', category: 'Health', color: '#14b8a6', emoji: '💧' },
    { id: 'read', title: 'Read 15 Pages', description: 'Read a book to expand your mind', category: 'Mindfulness', color: '#a855f7', emoji: '📚' },
    { id: 'workout', title: 'Workout 45m', description: 'Exercise for physical health and strength', category: 'Fitness', color: '#f97316', emoji: '🏋️' }
];

const Onboarding = ({ onComplete }) => {
    const [step, setStep] = useState(1);
    const [username, setUsername] = useState("");
    const [selectedPresetIds, setSelectedPresetIds] = useState(['code', 'water']);
    const [loading, setLoading] = useState(false);

    const togglePreset = (id) => {
        setSelectedPresetIds(prev => 
            prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
        );
    };

    const handleNextStep = (e) => {
        e.preventDefault();
        if (username.trim().length < 3) {
            toast.error("Username must be at least 3 characters");
            return;
        }
        setStep(2);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        const token = localStorage.getItem('token');

        try {
            // 1. Submit username
            const response = await fetch(`${import.meta.env.VITE_API_URL}/api/v1/users/onboarding`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ username })
            });

            const data = await response.json();

            if (response.ok) {
                // 2. Seed selected preset habits
                const presetsToCreate = PRESETS.filter(p => selectedPresetIds.includes(p.id));
                for (const preset of presetsToCreate) {
                    try {
                        await fetch(`${import.meta.env.VITE_API_URL}/api/v1/habits`, {
                            method: 'POST',
                            headers: {
                                'Content-Type': 'application/json',
                                'Authorization': `Bearer ${token}`
                            },
                            body: JSON.stringify({
                                title: preset.title,
                                description: preset.description,
                                type: 'daily',
                                category: preset.category,
                                color: preset.color
                            })
                        });
                    } catch (err) {
                        console.error("Error seeding preset:", err);
                    }
                }

                toast.success("Welcome to the club! 🎉");
                localStorage.setItem('user', JSON.stringify(data.data));
                onComplete(data.data); 
            } else {
                toast.error(data.message || "Username already taken or invalid");
            }
        } catch (error) {
            toast.error("Something went wrong");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-black text-white px-4 py-12 relative overflow-hidden font-sans">
            {/* Background Orbs */}
            <div className="absolute top-1/4 left-1/4 w-80 h-80 bg-green-500/10 blur-[100px] rounded-full pointer-events-none" />
            <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-emerald-500/5 blur-[120px] rounded-full pointer-events-none" />

            <div className="max-w-md w-full space-y-8 relative z-10">
                {/* Progress Indicators */}
                <div className="flex items-center justify-between max-w-[120px] mx-auto mb-8">
                    <div className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${step >= 1 ? 'bg-green-500' : 'bg-neutral-800'}`} />
                    <div className="w-4" />
                    <div className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${step >= 2 ? 'bg-green-500' : 'bg-neutral-800'}`} />
                </div>

                <AnimatePresence mode="wait">
                    {step === 1 ? (
                        <motion.div
                            key="step1"
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: 20 }}
                            transition={{ duration: 0.2 }}
                            className="space-y-6"
                        >
                            <div className="text-center space-y-2">
                                <h2 className="text-4xl font-black text-white tracking-tight">Choose your handle</h2>
                                <p className="text-gray-400 text-sm">Pick a unique username for your public consistency profile.</p>
                            </div>

                            <form onSubmit={handleNextStep} className="space-y-6 mt-8">
                                <div className="space-y-1">
                                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wider ml-1">Username</label>
                                    <div className="relative">
                                        <span className="absolute left-4 top-3.5 text-gray-500 font-semibold">@</span>
                                        <input
                                            type="text"
                                            required
                                            value={username}
                                            onChange={(e) => setUsername(e.target.value.replace(/\s/g, '').toLowerCase())} // No spaces, lowercase
                                            placeholder="username"
                                            className="w-full bg-neutral-900 border border-neutral-800 rounded-xl py-3.5 pl-10 pr-4 text-white focus:ring-2 focus:ring-green-500 focus:border-green-500 focus:outline-none transition-all font-medium placeholder:text-gray-600"
                                        />
                                    </div>
                                </div>

                                <button
                                    type="submit"
                                    className="w-full bg-white text-black font-bold py-3.5 rounded-xl transition-all hover:bg-gray-100 flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-white/5 active:scale-[0.98]"
                                >
                                    Continue <ArrowRight size={16} />
                                </button>
                            </form>
                        </motion.div>
                    ) : (
                        <motion.div
                            key="step2"
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                            transition={{ duration: 0.2 }}
                            className="space-y-6"
                        >
                            <div className="text-center space-y-2">
                                <h2 className="text-4xl font-black text-white tracking-tight">Seed first habits</h2>
                                <p className="text-gray-400 text-sm">Select preset daily routines to populate your dashboard.</p>
                            </div>

                            <form onSubmit={handleSubmit} className="space-y-6 mt-8">
                                <div className="space-y-3">
                                    {PRESETS.map((preset) => {
                                        const isSelected = selectedPresetIds.includes(preset.id);
                                        return (
                                            <button
                                                key={preset.id}
                                                type="button"
                                                onClick={() => togglePreset(preset.id)}
                                                className={`w-full flex items-center justify-between p-4 rounded-xl border text-left transition-all duration-200 ${
                                                    isSelected 
                                                        ? 'bg-neutral-900 border-green-500/50 shadow-md shadow-green-500/5' 
                                                        : 'bg-neutral-950 border-neutral-900 hover:border-neutral-800'
                                                }`}
                                            >
                                                <div className="flex items-center gap-3">
                                                    <span className="text-2xl">{preset.emoji}</span>
                                                    <div>
                                                        <h4 className="font-bold text-sm text-white leading-none">{preset.title}</h4>
                                                        <p className="text-[11px] text-gray-500 mt-1 leading-snug">{preset.description}</p>
                                                    </div>
                                                </div>
                                                <div className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                                                    isSelected ? 'bg-green-500 border-green-500 text-black' : 'border-gray-700'
                                                }`}>
                                                    {isSelected && <Check size={11} strokeWidth={3} />}
                                                </div>
                                            </button>
                                        );
                                    })}
                                </div>

                                <div className="flex items-center gap-3">
                                    <button
                                        type="button"
                                        onClick={() => setStep(1)}
                                        className="px-4 py-3.5 bg-neutral-900 border border-neutral-800 rounded-xl hover:bg-neutral-850 hover:border-neutral-700 transition-colors flex items-center justify-center gap-2 cursor-pointer text-gray-400 hover:text-white"
                                    >
                                        <ArrowLeft size={16} /> Back
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={loading}
                                        className="flex-1 bg-green-600 hover:bg-green-500 text-white font-bold py-3.5 rounded-xl transition-all disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-green-900/20 active:scale-[0.98]"
                                    >
                                        {loading ? "Creating Dashboard..." : <>Let's Go <Rocket size={18} /></>}
                                    </button>
                                </div>
                            </form>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
};

export default Onboarding;