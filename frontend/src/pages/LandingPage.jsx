import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
    ArrowRight,
    CheckCircle2,
    Target,
    BarChart2,
    Users,
    Zap,
    Shield,
    Globe,
    ChevronDown,
    ChevronUp,
    Menu,
    X,
    GitCommit,
    GitBranch,
    GitMerge,
    Terminal,
    Cpu,
    Sun,
    Moon,
    Monitor
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

const LandingPage = () => {
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [activeFaq, setActiveFaq] = useState(null);
    const [activeTab, setActiveTab] = useState('features');
    const [scrolled, setScrolled] = useState(false);
    const { theme, setTheme, isDark } = useTheme();

    const toggleFaq = (index) => {
        setActiveFaq(activeFaq === index ? null : index);
    };

    // Navbar scroll effect
    useEffect(() => {
        const handleScroll = () => setScrolled(window.scrollY > 20);
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    // Scroll reveal observer
    useEffect(() => {
        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('opacity-100', 'translate-y-0');
                        entry.target.classList.remove('opacity-0', 'translate-y-6');
                    }
                });
            },
            { threshold: 0.1, rootMargin: '0px 0px -50px 0px' }
        );
        document.querySelectorAll('.reveal-on-scroll').forEach(el => observer.observe(el));
        return () => observer.disconnect();
    }, []);

    return (
        <div className={`font-sans overflow-x-hidden transition-colors duration-500 ${isDark ? 'bg-[#060e0b] text-[#d4f5dd]' : 'bg-[#d4f5dd] text-[#002a20]'}`}>

            {/* Navigation */}
            <nav className={`fixed top-0 w-full z-50 backdrop-blur-xl border-b transition-all duration-500 ${scrolled ? (isDark ? 'bg-[#060e0b]/80 border-white/5 shadow-lg shadow-black/20' : 'bg-[#d4f5dd]/80 border-[#002a20]/5 shadow-sm shadow-green-900/5') : (isDark ? 'bg-transparent border-transparent' : 'bg-transparent border-transparent')}`}>
                <div className="max-w-7xl mx-auto px-6 h-20 flex justify-between items-center">
                    <Link to="/" className="flex items-center gap-3 group">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-300 ${isDark ? 'bg-[#d4f5dd]' : 'bg-[#002a20]'}`}>
                            <img src="favicon.svg" alt="" className="w-6 h-6" />
                        </div>
                        <span className="text-2xl font-bold tracking-tight">Commit</span>
                    </Link>

                    <div className="hidden md:flex items-center gap-8 font-medium text-sm tracking-wide">
                        <a href="#features" className="relative group">
                            <span className="opacity-70 group-hover:opacity-100 transition-opacity">Features</span>
                            <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-current group-hover:w-full transition-all duration-300" />
                        </a>
                        <a href="#solutions" className="relative group">
                            <span className="opacity-70 group-hover:opacity-100 transition-opacity">Solutions</span>
                            <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-current group-hover:w-full transition-all duration-300" />
                        </a>
                        <a href="#faq" className="relative group">
                            <span className="opacity-70 group-hover:opacity-100 transition-opacity">FAQ</span>
                            <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-current group-hover:w-full transition-all duration-300" />
                        </a>
                    </div>

                    <div className="hidden md:flex items-center gap-4">
                        <Link
                            to="/login"
                            className={`px-5 py-2.5 text-sm font-semibold border rounded-xl transition-all duration-300 ${isDark ? 'border-white/20 hover:bg-white/5' : 'border-[#002a20]/30 hover:bg-[#002a20]/5'}`}
                        >
                            Log in
                        </Link>
                        <Link
                            to="/signup"
                            className={`px-5 py-2.5 text-sm font-semibold rounded-xl transition-all duration-300 hover:-translate-y-0.5 ${isDark ? 'bg-[#d4f5dd] text-[#002a20] shadow-lg shadow-green-900/20 hover:shadow-green-900/30' : 'bg-[#002a20] text-white shadow-lg shadow-green-900/10 hover:shadow-green-900/20'}`}
                        >
                            Get Started
                        </Link>
                    </div>

                    <button className="md:hidden p-2 rounded-lg hover:bg-white/10 transition-colors" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
                        {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
                    </button>
                </div>

                {/* Mobile Menu */}
                {mobileMenuOpen && (
                    <div className={`md:hidden absolute top-20 left-0 w-full border-b p-6 flex flex-col gap-4 ${isDark ? 'bg-[#060e0b]/95 border-white/10' : 'bg-[#d4f5dd]/95 border-[#002a20]/10'}`}>
                        <a href="#features" className="text-lg font-medium p-2 rounded-lg opacity-80 hover:opacity-100 hover:bg-white/5 transition-all">Features</a>
                        <a href="#solutions" className="text-lg font-medium p-2 rounded-lg opacity-80 hover:opacity-100 hover:bg-white/5 transition-all">Solutions</a>
                        <a href="#faq" className="text-lg font-medium p-2 rounded-lg opacity-80 hover:opacity-100 hover:bg-white/5 transition-all">FAQ</a>
                        <div className={`border-t my-2 pt-4 flex flex-col gap-3 ${isDark ? 'border-white/10' : 'border-[#002a20]/10'}`}>
                            <Link to="/login" className={`text-center py-3 border rounded-xl font-medium ${isDark ? 'border-white/20' : 'border-[#002a20]'}`}>Log in</Link>
                            <Link to="/signup" className={`text-center py-3 rounded-xl font-medium ${isDark ? 'bg-[#d4f5dd] text-[#002a20]' : 'bg-[#002a20] text-white'}`}>Get Started</Link>
                        </div>
                    </div>
                )}
            </nav>

            {/* Hero Section */}
            <section className={`pt-32 pb-12 md:pb-24 px-6 min-h-[90vh] flex items-center relative overflow-hidden ${isDark ? 'bg-[#060e0b]' : 'bg-[#d4f5dd]'}`}>
                {/* Subtle background grain */}
                <div className="absolute inset-0 opacity-[0.015] pointer-events-none" style={{backgroundImage: 'url("data:image/svg+xml,%3Csvg viewBox=\'0 0 256 256\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cfilter id=\'noise\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'0.9\' numOctaves=\'4\' stitchTiles=\'stitch\'/%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23noise)\'/%3E%3C/svg%3E")', backgroundRepeat: 'repeat'}} />
                
                {/* Floating blur orbs */}
                <div className={`absolute top-1/4 right-1/4 w-96 h-96 rounded-full filter blur-3xl opacity-30 pointer-events-none transition-colors duration-1000 ${isDark ? 'bg-green-900' : 'bg-green-400'}`} />
                <div className={`absolute bottom-1/4 left-1/4 w-64 h-64 rounded-full filter blur-3xl opacity-20 pointer-events-none transition-colors duration-1000 ${isDark ? 'bg-emerald-800' : 'bg-teal-300'}`} />

                <div className="max-w-7xl mx-auto grid md:grid-cols-2 gap-12 lg:gap-20 items-center w-full relative z-10">
                    <div className="space-y-8 z-10">
                        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border text-xs font-bold uppercase tracking-wider reveal-on-scroll opacity-0 translate-y-6 transition-all duration-700 delay-100">
                            <span className={`w-1.5 h-1.5 rounded-full ${isDark ? 'bg-green-400' : 'bg-green-600'}`} />
                            Developer-first Habit Tracker
                        </div>
                        <h1 className="text-5xl md:text-7xl font-bold leading-[1.05] tracking-tight reveal-on-scroll opacity-0 translate-y-6 transition-all duration-700 delay-200">
                            The Infrastructure of <br />
                            <span className={isDark ? 'text-[#d4f5dd]/80' : 'text-[#002a20]/80'}>Personal Growth</span>
                        </h1>
                        <p className={`text-xl max-w-lg leading-relaxed font-light reveal-on-scroll opacity-0 translate-y-6 transition-all duration-700 delay-300 ${isDark ? 'text-[#d4f5dd]/60' : 'text-[#002a20]/70'}`}>
                            Engineering new ways of connecting your daily actions with your long-term goals. Push changes to your real life.
                        </p>
                        <div className="flex flex-col sm:flex-row gap-4 pt-4 reveal-on-scroll opacity-0 translate-y-6 transition-all duration-700 delay-400">
                            <Link to="/signup" className={`group px-8 py-4 rounded-xl font-semibold text-lg transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl flex items-center justify-center gap-2 active:scale-95 ${isDark ? 'bg-[#d4f5dd] text-[#002a20] shadow-green-900/20 hover:shadow-green-900/30' : 'bg-[#002a20] text-white shadow-green-900/10 hover:shadow-green-900/20'}`}>
                                Start Tracking <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform duration-300" />
                            </Link>
                            <Link to="/login" className={`group px-8 py-4 bg-transparent border rounded-xl font-semibold text-lg transition-all duration-300 hover:-translate-y-1 flex items-center justify-center active:scale-95 ${isDark ? 'border-white/20 hover:bg-white/5' : 'border-[#002a20]/30 hover:bg-[#002a20]/5'}`}>
                                View Dashboard
                            </Link>
                        </div>
                    </div>

                    <div className="relative h-[600px] hidden md:flex items-center justify-center">
                        {/* Professional Contribution Graph Visualization */}
                        <div className="relative w-full max-w-lg">
                            {/* Main Contribution Graph Card */}
                            <div className="bg-white rounded-3xl shadow-2xl shadow-green-900/15 border border-[#002a20]/10 p-8 transform rotate-[-3deg] hover:rotate-0 transition-all duration-500">
                                {/* Card Header */}
                                <div className="flex items-center justify-between mb-6">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 bg-[#d4f5dd] rounded-xl flex items-center justify-center">
                                            <GitCommit size={20} className="text-[#002a20]" />
                                        </div>
                                        <div>
                                            <h4 className="font-bold text-[#002a20]">Your Consistency</h4>
                                            <p className="text-xs text-gray-400 font-medium">Last 12 months</p>
                                        </div>
                                    </div>
                                    <div className="px-3 py-1 bg-green-100 rounded-full">
                                        <span className="text-xs font-bold text-green-700">+24% vs last year</span>
                                    </div>
                                </div>
                                
                                {/* Contribution Grid - 52 weeks x 7 days */}
                                <div className="flex gap-[3px] overflow-hidden">
                                    {Array.from({ length: 52 }).map((_, weekIndex) => (
                                        <div key={weekIndex} className="flex flex-col gap-[3px]">
                                            {Array.from({ length: 7 }).map((_, dayIndex) => {
                                                // Generate pseudo-random but consistent intensity based on position
                                                const intensity = Math.sin(weekIndex * 0.5 + dayIndex * 0.3) * 0.5 + 0.5;
                                                let bgColor = 'bg-gray-100';
                                                if (intensity > 0.75) bgColor = 'bg-[#002a20]';
                                                else if (intensity > 0.5) bgColor = 'bg-[#047857]';
                                                else if (intensity > 0.25) bgColor = 'bg-[#10b981]';
                                                else if (intensity > 0.1) bgColor = 'bg-[#6ee7b7]';
                                                
                                                return (
                                                    <div 
                                                        key={dayIndex} 
                                                        className={`w-3 h-3 rounded-sm ${bgColor} transition-all duration-300 hover:scale-125 hover:rounded-md`}
                                                    />
                                                );
                                            })}
                                        </div>
                                    ))}
                                </div>
                                
                                {/* Stats Row */}
                                <div className="flex items-center justify-between mt-6 pt-6 border-t border-gray-100">
                                    <div>
                                        <p className="text-2xl font-bold text-[#002a20]">3,240</p>
                                        <p className="text-xs text-gray-400 font-medium uppercase tracking-wider">Contributions</p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <span className="text-xs text-gray-400">Less</span>
                                        <div className="flex gap-1">
                                            <div className="w-3 h-3 bg-gray-100 rounded-sm"></div>
                                            <div className="w-3 h-3 bg-[#6ee7b7] rounded-sm"></div>
                                            <div className="w-3 h-3 bg-[#10b981] rounded-sm"></div>
                                            <div className="w-3 h-3 bg-[#047857] rounded-sm"></div>
                                            <div className="w-3 h-3 bg-[#002a20] rounded-sm"></div>
                                        </div>
                                        <span className="text-xs text-gray-400">More</span>
                                    </div>
                                </div>
                            </div>
                            
                            {/* Floating Streak Card - Positioned top right */}
                            <div className="absolute -top-4 -right-8 bg-white rounded-2xl shadow-xl shadow-green-900/10 border border-[#002a20]/5 p-5 transform rotate-[6deg] hover:rotate-0 hover:scale-105 transition-all duration-500 cursor-default w-56">
                                <div className="flex items-center gap-3 mb-4">
                                    <div className="w-8 h-8 bg-orange-100 rounded-lg flex items-center justify-center">
                                        <span className="text-lg">🔥</span>
                                    </div>
                                    <div>
                                        <p className="text-xs text-gray-400 font-medium uppercase tracking-wider">Current Streak</p>
                                        <p className="text-xl font-bold text-[#002a20]">47 Days</p>
                                    </div>
                                </div>
                                <div className="flex gap-1">
                                    {[1, 1, 1, 1, 1, 1, 0].map((active, i) => (
                                        <div key={i} className={`flex-1 h-10 rounded-md flex items-center justify-center ${active ? 'bg-[#002a20]' : 'bg-gray-100'}`}>
                                            {active && <CheckCircle2 size={16} className="text-white" />}
                                        </div>
                                    ))}
                                </div>
                                <p className="text-xs text-gray-400 mt-2 text-center">Keep it up! One more day to beat your record.</p>
                            </div>
                            
                            {/* Daily Progress Card - Positioned bottom left */}
                            <div className="absolute -bottom-6 -left-6 bg-[#002a20] rounded-2xl shadow-xl shadow-green-900/20 p-5 transform rotate-[-4deg] hover:rotate-0 hover:scale-105 transition-all duration-500 cursor-default w-48">
                                <p className="text-xs text-green-400 font-medium uppercase tracking-wider mb-1">Today's Progress</p>
                                <div className="flex items-end gap-2 mb-3">
                                    <p className="text-3xl font-bold text-white">5</p>
                                    <p className="text-sm text-green-400 mb-1">/ 6 habits</p>
                                </div>
                                <div className="w-full bg-green-900 rounded-full h-2">
                                    <div className="bg-green-400 h-2 rounded-full transition-all duration-500" style={{ width: '83%' }}></div>
                                </div>
                            </div>
                            
                            {/* Decorative Elements */}
                            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[120%] h-[120%] -z-10">
                                <div className="absolute top-0 left-1/4 w-32 h-32 bg-[#d4f5dd] rounded-full filter blur-3xl opacity-60"></div>
                                <div className="absolute bottom-0 right-1/4 w-40 h-40 bg-green-300 rounded-full filter blur-3xl opacity-40"></div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Logos Strip */}
            {/* <div className="py-12 bg-white border-y border-gray-100">
        <div className="max-w-7xl mx-auto px-6">
            <p className="text-center text-xs font-bold text-[#002a20]/40 uppercase tracking-[0.2em] mb-8">Trusted by productivity enthusiasts</p>
            <div className="flex flex-wrap justify-center items-center gap-12 md:gap-20 opacity-40 grayscale hover:grayscale-0 transition-all duration-500">
                <div className="flex items-center gap-2 text-xl font-bold font-serif"><Terminal size={24} /> Termi.nal</div>
                <div className="flex items-center gap-2 text-xl font-bold font-serif"><Cpu size={24} /> ChipSet</div>
                <div className="flex items-center gap-2 text-xl font-bold font-serif"><GitMerge size={24} /> Merge</div>
                <div className="flex items-center gap-2 text-xl font-bold font-serif"><Globe size={24} /> Globals</div>
            </div>
        </div>
      </div> */}

            {/* Intro Section */}
            <section className={`py-24 overflow-hidden relative ${isDark ? 'bg-[#0a1511]' : 'bg-white'}`}>
                <div className="max-w-7xl mx-auto px-6 grid md:grid-cols-2 gap-20 items-center">
                    <div className="order-2 md:order-1 relative reveal-on-scroll opacity-0 translate-y-6 transition-all duration-700">
                        <div className={`absolute inset-0 rounded-full filter blur-3xl opacity-30 scale-150 ${isDark ? 'bg-green-900' : 'bg-[#d4f5dd]'}`} />
                        <div className={`relative border rounded-[2rem] p-10 max-w-md mx-auto transform rotate-[-2deg] hover:rotate-0 transition-all duration-500 shadow-2xl ${isDark ? 'bg-[#0d1f18] border-white/5 shadow-green-900/30' : 'bg-white border-gray-100 shadow-green-900/5'}`}>
                            <div className="flex items-center gap-4 mb-8">
                                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${isDark ? 'bg-green-900/40' : 'bg-[#d4f5dd]'}`}>
                                    <GitCommit size={28} className={isDark ? 'text-green-400' : 'text-[#002a20]'} />
                                </div>
                                <div>
                                    <h3 className={`font-bold text-xl ${isDark ? 'text-[#d4f5dd]' : 'text-[#002a20]'}`}>Daily Commits</h3>
                                    <p className={`text-sm font-medium ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>3,240 contributions in the last year</p>
                                </div>
                            </div>
                            <div className="grid grid-cols-7 gap-2">
                                {Array.from({ length: 49 }).map((_, i) => {
                                    const intensity = Math.sin(i * 0.7) * 0.5 + 0.5;
                                    let color = isDark ? 'bg-gray-800' : 'bg-gray-100';
                                    if (intensity > 0.8) color = isDark ? 'bg-green-300' : 'bg-[#002a20]';
                                    else if (intensity > 0.6) color = isDark ? 'bg-green-500' : 'bg-[#047857]';
                                    else if (intensity > 0.4) color = isDark ? 'bg-green-600' : 'bg-[#10b981]';
                                    else if (intensity > 0.2) color = isDark ? 'bg-green-800' : 'bg-[#6ee7b7]';
                                    return <div key={i} className={`aspect-square rounded-sm ${color} transition-colors duration-500`} />;
                                })}
                            </div>
                            <div className={`mt-6 flex items-center justify-between text-xs font-medium ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                                <span>Less</span>
                                <div className="flex gap-1">
                                    <div className={`w-3 h-3 rounded-sm ${isDark ? 'bg-gray-800' : 'bg-gray-100'}`} />
                                    <div className={`w-3 h-3 rounded-sm ${isDark ? 'bg-green-800' : 'bg-[#6ee7b7]'}`} />
                                    <div className={`w-3 h-3 rounded-sm ${isDark ? 'bg-green-600' : 'bg-[#10b981]'}`} />
                                    <div className={`w-3 h-3 rounded-sm ${isDark ? 'bg-green-500' : 'bg-[#047857]'}`} />
                                    <div className={`w-3 h-3 rounded-sm ${isDark ? 'bg-green-300' : 'bg-[#002a20]'}`} />
                                </div>
                                <span>More</span>
                            </div>
                        </div>
                    </div>

                    <div className="order-1 md:order-2 space-y-8">
                        <h2 className={`text-4xl md:text-5xl font-bold leading-tight reveal-on-scroll opacity-0 translate-y-6 transition-all duration-700 ${isDark ? 'text-[#d4f5dd]' : 'text-[#002a20]'}`}>
                            A new connection protocol for{' '}
                            <span className="relative inline-block">
                                <span className={`${isDark ? 'text-green-400' : 'text-green-600'}`}>habits</span>
                                <svg className={`absolute w-full h-3 -bottom-1 left-0 -z-10 ${isDark ? 'text-green-900' : 'text-[#d4f5dd]'}`} viewBox="0 0 100 10" preserveAspectRatio="none">
                                    <path d="M0 5 Q 50 10 100 5 L 100 10 L 0 10 Z" fill="currentColor" />
                                </svg>
                            </span>
                        </h2>
                        <p className={`text-lg leading-relaxed reveal-on-scroll opacity-0 translate-y-6 transition-all duration-700 delay-100 ${isDark ? 'text-[#d4f5dd]/60' : 'text-[#002a20]/70'}`}>
                            Say goodbye to scattered notes and forgotten resolutions. Modern self-improvement demands a reliable system. Commit pioneers this revolutionary transformation of your daily routine.
                        </p>

                        <div className="space-y-6 pt-4">
                            {[
                                { icon: Shield, title: 'Streamlined Logic', desc: 'Stick to your rules with rigid tracking protocols.' },
                                { icon: Zap, title: 'Instant Feedback', desc: 'See your streaks build up in real-time.' },
                                { icon: Globe, title: 'Universal Access', desc: 'Track from anywhere, on any device.' }
                            ].map((item, idx) => (
                                <div key={idx} className="flex gap-5 group reveal-on-scroll opacity-0 translate-y-6 transition-all duration-700" style={{ transitionDelay: `${150 + idx * 100}ms` }}>
                                    <div className={`mt-1 w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0 group-hover:scale-110 transition-all duration-300 ${isDark ? 'bg-[#0d1f18] border-white/10 group-hover:bg-green-900/30' : 'bg-[#f8fafc] border-gray-100 group-hover:bg-[#d4f5dd]'}`}>
                                        <item.icon size={20} className={isDark ? 'text-green-400' : 'text-[#002a20]'} />
                                    </div>
                                    <div>
                                        <h4 className={`font-bold text-lg ${isDark ? 'text-[#d4f5dd]' : 'text-[#002a20]'}`}>{item.title}</h4>
                                        <p className={`leading-relaxed ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{item.desc}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </section>

            {/* Solutions Section */}
            <section className={`py-24 overflow-hidden relative ${isDark ? 'bg-[#060e0b]' : 'bg-[#002a20]'}`} id="solutions">
                {/* Subtle grid pattern */}
                <div className="absolute inset-0 opacity-[0.03]" style={{backgroundImage: 'linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)', backgroundSize: '60px 60px'}} />
                
                <div className="max-w-7xl mx-auto px-6 relative z-10">
                    <div className="max-w-3xl mb-16 relative reveal-on-scroll opacity-0 translate-y-6 transition-all duration-700">
                        <div className={`absolute -left-10 -top-10 w-20 h-20 rounded-full blur-xl ${isDark ? 'bg-green-800/40' : 'bg-green-500/20'}`} />
                        <p className="text-green-400 font-bold tracking-wide uppercase text-xs mb-4 pl-1">The New Way of Living</p>
                        <h2 className="text-4xl md:text-6xl font-bold mb-6 leading-tight text-white">Tailored for the new <br />economy of self.</h2>
                        <p className="text-white/60 text-lg max-w-2xl">
                            Commit caters to the unique needs of modern individuals, providing the agility, autonomy, and compliance needed for staying ahead.
                        </p>
                    </div>

                    <div className="grid md:grid-cols-2 gap-8">
                        {/* Card 1 */}
                        <div className={`rounded-[2.5rem] p-10 md:p-14 hover:-translate-y-2 transition-all duration-500 group cursor-default reveal-on-scroll opacity-0 translate-y-6 transition-all duration-700 ${isDark ? 'bg-[#d4f5dd]/95 text-[#002a20] shadow-2xl shadow-green-900/30' : 'bg-[#d4f5dd] text-[#002a20] shadow-xl shadow-green-900/5'}`}>
                            <div className="w-20 h-20 bg-white rounded-2xl shadow-lg flex items-center justify-center mb-10 group-hover:scale-110 group-hover:rotate-3 transition-all duration-500">
                                <Users size={32} className="text-[#002a20]" />
                            </div>
                            <h3 className="text-3xl font-bold mb-2">For Individuals</h3>
                            <p className="text-xs font-bold opacity-40 uppercase tracking-widest mb-8">FREE FOREVER</p>

                            <p className="text-xl text-[#002a20]/70 mb-10 leading-relaxed font-light">
                                Empower your independent journey with data autonomy. Visualize changes with GitHub-style graphs daily.
                            </p>

                            <div className="grid grid-cols-2 gap-y-4 gap-x-4 text-sm font-semibold mb-12">
                                {['Global Tracking', 'Detailed Analytics', 'Focus Mode', 'Private Notes'].map(f => (
                                    <div key={f} className="flex items-center gap-3">
                                        <div className="w-1.5 h-1.5 rounded-full bg-[#002a20]" /> {f}
                                    </div>
                                ))}
                            </div>

                            <Link to="/signup" className="w-full text-center py-4 bg-[#002a20] text-white rounded-xl font-bold hover:bg-[#064e3b] transition-all duration-300 flex items-center justify-center gap-2 group-hover:gap-4 group-hover:shadow-lg">
                                Start Your Journey <ArrowRight size={18} />
                            </Link>
                        </div>

                        {/* Card 2 */}
                        <div className={`rounded-[2.5rem] p-10 md:p-14 hover:-translate-y-2 transition-all duration-500 group cursor-default reveal-on-scroll opacity-0 translate-y-6 transition-all duration-700 delay-150 ${isDark ? 'bg-orange-100/95 text-[#002a20] shadow-2xl shadow-orange-900/20' : 'bg-[#ffedd5] text-[#002a20] shadow-xl shadow-orange-900/5'}`}>
                            <div className="w-20 h-20 bg-white rounded-2xl shadow-lg flex items-center justify-center mb-10 group-hover:scale-110 group-hover:rotate-3 transition-all duration-500">
                                <Globe size={32} className="text-[#ea580c]" />
                            </div>
                            <h3 className="text-3xl font-bold mb-2">Public Profiles</h3>
                            <p className="text-xs font-bold opacity-40 uppercase tracking-widest mb-8">SOCIAL PROOF</p>

                            <p className="text-xl text-[#002a20]/70 mb-10 leading-relaxed font-light">
                                Showcase your consistency to the world. Share your graph as a testament to your discipline.
                            </p>

                            <div className="grid grid-cols-2 gap-y-4 gap-x-4 text-sm font-semibold mb-12">
                                {['Shareable Link', 'Embedded graph', 'Social Badges', 'Export Data'].map(f => (
                                    <div key={f} className="flex items-center gap-3">
                                        <div className="w-1.5 h-1.5 rounded-full bg-[#ea580c]" /> {f}
                                    </div>
                                ))}
                            </div>

                            <Link to="/signup" className="w-full text-center py-4 border-2 border-[#002a20] text-[#002a20] rounded-xl font-bold hover:bg-[#002a20] hover:text-white transition-all duration-300 flex items-center justify-center gap-2 group-hover:gap-4">
                                Create Public Profile <ArrowRight size={18} />
                            </Link>
                        </div>
                    </div>
                </div>
            </section>

            {/* Features Section */}
            <section className={`py-24 relative ${isDark ? 'bg-[#060e0b]' : 'bg-[#fff8e1]'}`} id="features">
                <div className="max-w-7xl mx-auto px-6">
                    <div className="flex flex-col md:flex-row justify-between items-end mb-16 gap-8">
                        <div className="max-w-2xl reveal-on-scroll opacity-0 translate-y-6 transition-all duration-700">
                            <p className={`text-xs font-bold uppercase tracking-widest mb-4 opacity-40 ${isDark ? 'text-[#d4f5dd]' : 'text-[#002a20]'}`}>Work Solutions for Today</p>
                            <h2 className={`text-4xl md:text-6xl font-bold leading-[1.1] ${isDark ? 'text-[#d4f5dd]' : 'text-[#002a20]'}`}>Remedies for the <br />new life landscape</h2>
                        </div>
                        <div className={`p-1.5 rounded-full flex gap-1 reveal-on-scroll opacity-0 translate-y-6 transition-all duration-700 delay-100 ${isDark ? 'bg-[#0d1f18]' : 'bg-[#002a20]'}`}>
                            <button
                                onClick={() => setActiveTab('features')}
                                className={`px-8 py-3 rounded-full font-bold text-sm transition-all duration-300 ${activeTab === 'features' ? (isDark ? 'bg-green-900 text-green-100 shadow-lg' : 'bg-[#d4f5dd] text-[#002a20] shadow-lg') : (isDark ? 'text-green-500 hover:text-green-300' : 'text-white hover:text-[#d4f5dd]')}`}
                            >
                                Features
                            </button>
                            <button
                                onClick={() => setActiveTab('benefits')}
                                className={`px-8 py-3 rounded-full font-bold text-sm transition-all duration-300 ${activeTab === 'benefits' ? (isDark ? 'bg-green-900 text-green-100 shadow-lg' : 'bg-[#d4f5dd] text-[#002a20] shadow-lg') : (isDark ? 'text-green-500 hover:text-green-300' : 'text-white hover:text-[#d4f5dd]')}`}
                            >
                                Benefits
                            </button>
                        </div>
                    </div>

                    {activeTab === 'features' ? (
                        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-8 duration-500">
                            {/* Feature 1 */}
                            <div className={`rounded-[2.5rem] p-8 md:p-14 flex flex-col lg:flex-row gap-16 items-center border shadow-sm hover:shadow-2xl transition-all duration-500 group reveal-on-scroll opacity-0 translate-y-6 transition-all duration-700 ${isDark ? 'bg-[#0d1f18] border-white/5 hover:shadow-green-900/20' : 'bg-white border-[#002a20]/5 hover:shadow-green-900/10'}`}>
                                <div className="flex-1 space-y-8">
                                    <div className={`w-20 h-20 rounded-3xl flex items-center justify-center transition-transform duration-500 group-hover:scale-110 ${isDark ? 'bg-green-900/40' : 'bg-[#d4f5dd]'}`}>
                                        <GitBranch size={40} className={isDark ? 'text-green-400' : 'text-[#002a20]'} />
                                    </div>
                                    <h3 className={`text-4xl font-bold ${isDark ? 'text-[#d4f5dd]' : 'text-[#002a20]'}`}>Contribution Graphs</h3>
                                    <p className={`text-lg leading-relaxed ${isDark ? 'text-[#d4f5dd]/60' : 'text-[#002a20]/70'}`}>
                                        Visualize your habits across 365 days instantly and get motivated without having to set up a complex spreadsheet.
                                    </p>
                                    <div className={`grid grid-cols-2 gap-4 text-sm font-bold ${isDark ? 'text-[#d4f5dd]/60' : 'text-[#002a20]/60'}`}>
                                        <div className="flex items-center gap-3"><CheckCircle2 size={20} className="text-green-500" /> Auto-generated</div>
                                        <div className="flex items-center gap-3"><CheckCircle2 size={20} className="text-green-500" /> Color coded</div>
                                        <div className="flex items-center gap-3"><CheckCircle2 size={20} className="text-green-500" /> Shareable</div>
                                        <div className="flex items-center gap-3"><CheckCircle2 size={20} className="text-green-500" /> Historical data</div>
                                    </div>
                                    <Link to="/signup" className={`inline-block px-8 py-4 rounded-xl font-bold transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg ${isDark ? 'bg-green-500 text-[#002a20] hover:bg-green-400' : 'bg-[#002a20] text-white hover:bg-[#064e3b]'}`}>Explore Graphs</Link>
                                </div>
                                <div className={`flex-1 rounded-2xl p-8 w-full min-h-[300px] flex items-center justify-center relative overflow-hidden group/inner ${isDark ? 'bg-[#060e0b]' : 'bg-[#f8fafc]'}`}>
                                    <div className={`absolute inset-0 opacity-[0.03] ${isDark ? 'bg-white' : ''}`} style={{backgroundImage: 'linear-gradient(45deg,#002a20 25%,transparent 25%,transparent 75%,#002a20 75%,#002a20),linear-gradient(45deg,#002a20 25%,transparent 25%,transparent 75%,#002a20 75%,#002a20)', backgroundSize: '20px 20px', backgroundPosition: '0 0,10px 10px'}} />
                                    <div className="relative z-10 grid gap-2 transform rotate-[-2deg] group-hover/inner:rotate-0 transition-transform duration-500">
                                        <div className="flex gap-2">
                                            {Array.from({ length: 12 }).map((_, i) => <div key={`r1-${i}`} className={`w-6 h-6 rounded-sm transition-colors duration-300 ${Math.random() > 0.5 ? (isDark ? 'bg-green-500' : 'bg-[#002a20]') : (isDark ? 'bg-gray-800' : 'bg-gray-200')}`} />)}
                                        </div>
                                        <div className="flex gap-2">
                                            {Array.from({ length: 12 }).map((_, i) => <div key={`r2-${i}`} className={`w-6 h-6 rounded-sm transition-colors duration-300 ${Math.random() > 0.3 ? (isDark ? 'bg-green-600' : 'bg-[#047857]') : (isDark ? 'bg-gray-800' : 'bg-gray-200')}`} />)}
                                        </div>
                                        <div className="flex gap-2">
                                            {Array.from({ length: 12 }).map((_, i) => <div key={`r3-${i}`} className={`w-6 h-6 rounded-sm transition-colors duration-300 ${Math.random() > 0.7 ? (isDark ? 'bg-green-700' : 'bg-[#10b981]') : (isDark ? 'bg-gray-800' : 'bg-gray-200')}`} />)}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Feature 2 (Grid) */}
                            <div className="grid md:grid-cols-2 gap-8">
                                <div className={`relative overflow-hidden rounded-[2.5rem] p-10 md:p-14 shadow-sm hover:shadow-2xl transition-all duration-500 group reveal-on-scroll opacity-0 translate-y-6 transition-all duration-700 ${isDark ? 'bg-[#0d1f18] border border-white/5 hover:shadow-blue-900/10' : 'bg-[#e0f2fe] border border-blue-100 hover:shadow-blue-900/5'}`}>
                                    <div className="relative z-10">
                                        <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-8 transition-transform duration-500 group-hover:scale-110 group-hover:rotate-3 ${isDark ? 'bg-[#060e0b]' : 'bg-white'}`}>
                                            <Target size={32} className={isDark ? 'text-blue-400' : 'text-blue-600'} />
                                        </div>
                                        <h3 className={`text-3xl font-bold mb-4 ${isDark ? 'text-[#d4f5dd]' : 'text-[#002a20]'}`}>Focus Mode</h3>
                                        <p className={`mb-8 text-lg ${isDark ? 'text-[#d4f5dd]/60' : 'text-[#002a20]/60'}`}>
                                            Enter a distraction-free zone designed to help you execute your habits. Timer, ambient sounds, and zero clutter.
                                        </p>
                                        <Link to="/signup" className={`inline-block px-8 py-3 border-2 rounded-xl font-bold transition-all duration-300 hover:-translate-y-0.5 ${isDark ? 'border-blue-500 text-blue-400 hover:bg-blue-500 hover:text-[#002a20]' : 'border-[#002a20] text-[#002a20] hover:bg-[#002a20] hover:text-white'}`}>Start Focusing</Link>
                                    </div>
                                    <div className="absolute top-1/2 -right-12 -translate-y-1/2 opacity-5 pointer-events-none">
                                        <svg width="300" height="300" viewBox="0 0 100 100" className="animate-pulse-slow text-current">
                                            <circle cx="50" cy="50" r="45" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="10 5" />
                                            <circle cx="50" cy="50" r="35" fill="none" stroke="currentColor" strokeWidth="2" />
                                            <circle cx="50" cy="50" r="25" fill="currentColor" opacity="0.2" />
                                            <circle cx="50" cy="50" r="15" fill="currentColor" />
                                        </svg>
                                    </div>
                                </div>

                                <div className={`relative overflow-hidden rounded-[2.5rem] p-10 md:p-14 shadow-sm hover:shadow-2xl transition-all duration-500 group reveal-on-scroll opacity-0 translate-y-6 transition-all duration-700 delay-150 ${isDark ? 'bg-[#0d1f18] border border-white/5 hover:shadow-purple-900/10' : 'bg-[#f3e8ff] border border-purple-100 hover:shadow-purple-900/5'}`}>
                                    <div className="relative z-10">
                                        <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-8 transition-transform duration-500 group-hover:scale-110 group-hover:rotate-3 ${isDark ? 'bg-[#060e0b]' : 'bg-white'}`}>
                                            <Zap size={32} className={isDark ? 'text-purple-400' : 'text-purple-600'} />
                                        </div>
                                        <h3 className={`text-3xl font-bold mb-4 ${isDark ? 'text-[#d4f5dd]' : 'text-[#002a20]'}`}>Streaks & Gamification</h3>
                                        <p className={`mb-8 text-lg ${isDark ? 'text-[#d4f5dd]/60' : 'text-[#002a20]/60'}`}>
                                            Keep the chain alive. Earn badges and watch your consistency score rise as you stick to your plan.
                                        </p>
                                        <Link to="/signup" className={`inline-block px-8 py-3 border-2 rounded-xl font-bold transition-all duration-300 hover:-translate-y-0.5 ${isDark ? 'border-purple-500 text-purple-400 hover:bg-purple-500 hover:text-white' : 'border-[#002a20] text-[#002a20] hover:bg-[#002a20] hover:text-white'}`}>View Rewards</Link>
                                    </div>
                                    <div className="absolute bottom-0 right-0 opacity-5 pointer-events-none">
                                        <svg width="200" height="200" viewBox="0 0 100 100" className="text-current">
                                            <path d="M10 90 L30 70 L50 80 L80 30 L90 40" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
                                            <circle cx="10" cy="90" r="3" fill="currentColor" />
                                            <circle cx="30" cy="70" r="3" fill="currentColor" />
                                            <circle cx="50" cy="80" r="3" fill="currentColor" />
                                            <circle cx="80" cy="30" r="3" fill="currentColor" />
                                            <path d="M75 10 L80 30 L100 25" fill="none" stroke="currentColor" strokeWidth="3" />
                                        </svg>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className={`rounded-[2.5rem] p-8 md:p-14 shadow-sm border animate-in fade-in slide-in-from-bottom-8 duration-500 reveal-on-scroll opacity-0 translate-y-6 transition-all duration-700 ${isDark ? 'bg-[#0d1f18] border-white/5' : 'bg-white border-[#002a20]/5'}`}>
                            <div className="grid md:grid-cols-3 gap-12">
                                <div className="space-y-6">
                                    <div className={`w-14 h-14 rounded-xl flex items-center justify-center ${isDark ? 'bg-orange-900/40 text-orange-400' : 'bg-orange-100 text-orange-700'}`}>
                                        <Shield size={28} />
                                    </div>
                                    <h3 className={`text-2xl font-bold ${isDark ? 'text-[#d4f5dd]' : 'text-[#002a20]'}`}>Unbreakable Discipline</h3>
                                    <p className={`text-lg leading-relaxed ${isDark ? 'text-[#d4f5dd]/60' : 'text-[#002a20]/60'}`}>
                                        By visualizing your progress, you create a psychological need to not break the chain, scientifically proving to increase adherence.
                                    </p>
                                </div>
                                <div className="space-y-6">
                                    <div className={`w-14 h-14 rounded-xl flex items-center justify-center ${isDark ? 'bg-blue-900/40 text-blue-400' : 'bg-blue-100 text-blue-700'}`}>
                                        <Cpu size={28} />
                                    </div>
                                    <h3 className={`text-2xl font-bold ${isDark ? 'text-[#d4f5dd]' : 'text-[#002a20]'}`}>Mental Clarity</h3>
                                    <p className={`text-lg leading-relaxed ${isDark ? 'text-[#d4f5dd]/60' : 'text-[#002a20]/60'}`}>
                                        Offload the mental burden of remembering "what do I need to do today?" to our system. Focus on execution, not recall.
                                    </p>
                                </div>
                                <div className="space-y-6">
                                    <div className={`w-14 h-14 rounded-xl flex items-center justify-center ${isDark ? 'bg-green-900/40 text-green-400' : 'bg-green-100 text-green-700'}`}>
                                        <Users size={28} />
                                    </div>
                                    <h3 className={`text-2xl font-bold ${isDark ? 'text-[#d4f5dd]' : 'text-[#002a20]'}`}>Social Accountability</h3>
                                    <p className={`text-lg leading-relaxed ${isDark ? 'text-[#d4f5dd]/60' : 'text-[#002a20]/60'}`}>
                                        Sharing your profile creates positive social pressure. Let your friends and colleagues witness your growth journey.
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </section>

            {/* FAQ Section */}
            <section className={`py-24 relative ${isDark ? 'bg-[#0a1511]' : 'bg-white'}`} id="faq">
                <div className="max-w-7xl mx-auto px-6 grid md:grid-cols-12 gap-16">
                    <div className="md:col-span-4 space-y-8 reveal-on-scroll opacity-0 translate-y-6 transition-all duration-700">
                        <p className={`text-xs font-bold uppercase tracking-widest opacity-40 ${isDark ? 'text-[#d4f5dd]' : 'text-[#002a20]'}`}>Here to Help</p>
                        <h2 className={`text-5xl font-bold leading-tight ${isDark ? 'text-[#d4f5dd]' : 'text-[#002a20]'}`}>Common <br />questions</h2>
                        <p className={`text-lg ${isDark ? 'text-[#d4f5dd]/60' : 'text-[#002a20]/60'}`}>
                            Find the answers to frequently asked questions about tracking your habits.
                        </p>
                        <div className="flex items-center gap-4 pt-4">
                            <span className={`text-sm font-bold ${isDark ? 'text-[#d4f5dd]' : 'text-[#002a20]'}`}>Need further support?</span>
                            <Link to="/contact" className={`px-6 py-3 rounded-xl text-sm font-bold transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg ${isDark ? 'bg-green-500 text-[#002a20] hover:bg-green-400' : 'bg-[#002a20] text-white hover:bg-[#064e3b]'}`}>Get Support</Link>
                        </div>
                    </div>

                    <div className="md:col-span-8 space-y-4">
                        {[
                            { q: "What does Commit do?", a: "Commit helps you track daily habits and visualize your consistency using contribution graphs, similar to GitHub activity charts. It turns self-improvement into a data-driven journey." },
                            { q: "Is it free to use?", a: "Yes! The core tracking features and dashboard are completely free for individuals. We believe self-improvement shouldn't have a paywall." },
                            { q: "Can I use it on mobile?", a: "Absolutely. Commit is fully responsive and works beautifully on any mobile browser, so you can track habits on the go." },
                            { q: "Do I need to be a developer?", a: "Not at all. While our design is inspired by developer tools, the interface is intuitive and simple for everyone." },
                            { q: "Is my data private?", a: "Your data is private by default. You can choose to make your profile public if you want to share your progress, but that's entirely up to you." }
                        ].map((item, i) => (
                            <div
                                key={i}
                                className={`rounded-2xl overflow-hidden transition-all duration-500 reveal-on-scroll opacity-0 translate-y-6 ${activeFaq === i ? (isDark ? 'bg-[#0d1f18] shadow-lg shadow-green-900/20' : 'bg-[#f8fafc] shadow-md') : (isDark ? 'bg-[#0d1f18] border border-white/5 hover:border-white/10' : 'bg-white border border-gray-100 hover:border-gray-300')}`}
                                style={{ transitionDelay: `${i * 75}ms` }}
                            >
                                <button
                                    onClick={() => toggleFaq(i)}
                                    className="w-full text-left p-6 md:p-8 flex justify-between items-center group"
                                >
                                    <span className={`font-bold text-xl transition-colors duration-300 ${isDark ? 'text-[#d4f5dd] group-hover:text-green-400' : 'text-[#002a20] group-hover:text-green-700'}`}>{item.q}</span>
                                    <span className={`transition-all duration-300 ${activeFaq === i ? (isDark ? 'text-green-400 rotate-0' : 'text-[#002a20]') : 'text-gray-400'}`}>
                                        {activeFaq === i ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                                    </span>
                                </button>
                                {activeFaq === i && (
                                    <div className={`px-6 md:px-8 pb-8 leading-relaxed animate-in fade-in slide-in-from-top-2 ${isDark ? 'text-[#d4f5dd]/60' : 'text-[#002a20]/70'}`}>
                                        {item.a}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Footer CTA */}
            <section className={`py-32 text-center relative overflow-hidden ${isDark ? 'bg-[#060e0b] text-[#d4f5dd]' : 'bg-[#d4f5dd] text-[#002a20]'}`}>
                <div className={`absolute top-0 left-0 w-64 h-64 rounded-full filter blur-3xl opacity-20 -translate-x-1/2 -translate-y-1/2 ${isDark ? 'bg-green-800' : 'bg-green-300'}`} />
                <div className={`absolute bottom-0 right-0 w-96 h-96 rounded-full filter blur-3xl opacity-20 translate-x-1/2 translate-y-1/2 ${isDark ? 'bg-emerald-900' : 'bg-yellow-200'}`} />

                <div className="max-w-4xl mx-auto px-6 space-y-10 relative z-10">
                    <p className={`text-xs font-bold uppercase tracking-widest opacity-40 reveal-on-scroll opacity-0 translate-y-6 transition-all duration-700 ${isDark ? 'text-[#d4f5dd]' : 'text-[#002a20]'}`}>Get Started Now</p>
                    <h2 className={`text-5xl md:text-8xl font-bold tracking-tight reveal-on-scroll opacity-0 translate-y-6 transition-all duration-700 delay-100 ${isDark ? 'text-[#d4f5dd]' : 'text-[#002a20]'}`}>Grow and thrive <br />without limits</h2>
                    <p className={`text-xl md:text-2xl font-light max-w-2xl mx-auto reveal-on-scroll opacity-0 translate-y-6 transition-all duration-700 delay-200 ${isDark ? 'opacity-60' : 'opacity-60'}`}>
                        Join thousands of habit builders discovering how effortless consistency can be with the right tools.
                    </p>
                    <div className="flex flex-col sm:flex-row justify-center gap-4 pt-8 reveal-on-scroll opacity-0 translate-y-6 transition-all duration-700 delay-300">
                        <Link to="/signup" className={`px-10 py-5 rounded-xl font-bold text-lg transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl active:scale-95 ${isDark ? 'bg-[#d4f5dd] text-[#002a20] shadow-green-900/20 hover:shadow-green-900/30' : 'bg-[#002a20] text-white shadow-green-900/10 hover:shadow-green-900/20'}`}>
                            I'm Ready to Commit
                        </Link>
                        <Link to="/about" className={`group px-10 py-5 border rounded-xl font-bold text-lg transition-all duration-300 hover:-translate-y-1 active:scale-95 flex items-center justify-center gap-2 ${isDark ? 'border-white/20 hover:bg-white/5' : 'bg-white border-[#002a20]/10 hover:bg-[#f0fdf4]'}`}>
                            Tell Me More <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                        </Link>
                    </div>
                </div>
            </section>

            {/* Main Footer */}
            <footer className={`relative py-20 border-t font-light ${isDark ? 'bg-[#060e0b] border-white/10' : 'bg-[#002a20] border-white/10'}`}>
                {/* Theme Switcher - positioned at the end */}
                <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2">
                    <div className={`flex items-center gap-1 p-1.5 rounded-full shadow-2xl ${isDark ? 'bg-[#0d1f18] border border-white/10' : 'bg-white border border-gray-200'}`}>
                        <button
                            onClick={() => setTheme('light')}
                            className={`p-2.5 rounded-full transition-all duration-300 ${theme === 'light' ? (isDark ? 'bg-green-900 text-green-400' : 'bg-[#d4f5dd] text-[#002a20] shadow-sm') : (isDark ? 'text-gray-500 hover:text-gray-300' : 'text-gray-400 hover:text-gray-600')}`}
                            title="Light mode"
                        >
                            <Sun size={16} strokeWidth={2.5} />
                        </button>
                        <button
                            onClick={() => setTheme('dark')}
                            className={`p-2.5 rounded-full transition-all duration-300 ${theme === 'dark' ? (isDark ? 'bg-green-900 text-green-400' : 'bg-[#002a20] text-[#d4f5dd] shadow-sm') : (isDark ? 'text-gray-500 hover:text-gray-300' : 'text-gray-400 hover:text-gray-600')}`}
                            title="Dark mode"
                        >
                            <Moon size={16} strokeWidth={2.5} />
                        </button>
                        <button
                            onClick={() => setTheme('system')}
                            className={`p-2.5 rounded-full transition-all duration-300 ${theme === 'system' ? (isDark ? 'bg-green-900 text-green-400' : 'bg-[#002a20] text-[#d4f5dd] shadow-sm') : (isDark ? 'text-gray-500 hover:text-gray-300' : 'text-gray-400 hover:text-gray-600')}`}
                            title="System preference"
                        >
                            <Monitor size={16} strokeWidth={2.5} />
                        </button>
                    </div>
                </div>

                <div className="max-w-7xl mx-auto px-6 grid md:grid-cols-5 gap-16">
                    <div className="col-span-2 space-y-8">
                        <Link to="/" className="flex items-center gap-3 group">
                            <div className="w-10 h-10 bg-[#d4f5dd] rounded-xl flex items-center justify-center shadow-lg shadow-green-900/20 group-hover:scale-105 transition-transform">
                                <img src="favicon.svg" alt="Commit Logo" className="w-6 h-6" />
                            </div>
                            <span className="text-2xl font-bold tracking-tight text-white">Commit</span>
                        </Link>
                        <p className="text-[#d4f5dd]/60 max-w-sm leading-relaxed text-sm">
                            Infrastructure for personal development. Engineering new ways to visualize progress and simplify consistency for everyone.
                        </p>
                        <div className="flex gap-4 pt-4">
                            {[Globe, Users, Terminal].map((Icon, i) => (
                                <div key={i} className="w-10 h-10 bg-white/5 rounded-full flex items-center justify-center hover:bg-white/10 cursor-pointer transition-all duration-300 hover:scale-110 hover:rotate-3">
                                    <Icon size={18} className="text-[#d4f5dd]" />
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="space-y-6">
                        <h4 className="font-bold text-white text-lg">Product</h4>
                        <ul className="space-y-4 text-sm text-[#d4f5dd]/60">
                            {['Features', 'Integrations', 'Pricing', 'Changelog'].map(item => (
                                <li key={item}><Link to="#" className="hover:text-[#d4f5dd] transition-colors hover:translate-x-1 inline-block">{item}</Link></li>
                            ))}
                        </ul>
                    </div>

                    <div className="space-y-6">
                        <h4 className="font-bold text-white text-lg">Resources</h4>
                        <ul className="space-y-4 text-sm text-[#d4f5dd]/60">
                            {['Community', 'Documentation', 'API Reference', 'Blog'].map(item => (
                                <li key={item}><Link to="#" className="hover:text-[#d4f5dd] transition-colors hover:translate-x-1 inline-block">{item}</Link></li>
                            ))}
                        </ul>
                    </div>

                    <div className="space-y-6">
                        <h4 className="font-bold text-white text-lg">Company</h4>
                        <ul className="space-y-4 text-sm text-[#d4f5dd]/60">
                            {['About Us', 'Careers', 'Legal', 'Contact'].map(item => (
                                <li key={item}><Link to="#" className="hover:text-[#d4f5dd] transition-colors hover:translate-x-1 inline-block">{item}</Link></li>
                            ))}
                        </ul>
                    </div>
                </div>
                <div className="max-w-7xl mx-auto px-6 mt-20 pt-8 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-6 text-xs text-[#d4f5dd]/40">
                    <p>&copy; 2026 Commit. All rights reserved.</p>
                    <div className="flex gap-8">
                        <Link to="#" className="hover:text-white transition-colors">Privacy</Link>
                        <Link to="#" className="hover:text-white transition-colors">Terms</Link>
                        <Link to="#" className="hover:text-white transition-colors">Cookies</Link>
                    </div>
                </div>
            </footer>

        </div>
    );
};

export default LandingPage;
