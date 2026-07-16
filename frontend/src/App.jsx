import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { Toaster, toast } from 'react-hot-toast'; 
import Dashboard from './pages/Dashboard';
import LandingPage from './pages/LandingPage';
import FocusMode from './pages/FocusMode';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import PublicProfile from './pages/PublicProfile';
import Profile from './pages/Profile';
import Onboarding from './pages/Onboarding'; 
import MonthlyWrapped from './pages/MonthlyWrapped';
import ShareWrapped from './pages/ShareWrapped';
import CommandPalette from './components/CommandPalette';
import ShortcutHelper from './components/ShortcutHelper';
import AboutPage from './pages/AboutPage';
import { jwtDecode } from "jwt-decode"; 

function AppContent({ user, setUser, handleLogout }) {
  const navigate = useNavigate();

  // Keyboard Navigation Shortcuts
  useEffect(() => {
    if (!user) return;

    const handleKeyDown = (e) => {
      // Ignore if user is writing in an input/textarea
      const activeEl = document.activeElement;
      const isInput = activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA' || activeEl.isContentEditable;
      if (isInput) return;

      // Avoid interference with browser default hotkeys
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const key = e.key.toLowerCase();
      switch (key) {
        case 'd':
          e.preventDefault();
          navigate('/dashboard');
          break;
        case 'f':
          e.preventDefault();
          navigate('/focus');
          break;
        case 'p':
          e.preventDefault();
          navigate('/profile');
          break;
        case 'w':
          e.preventDefault();
          navigate('/wrapped');
          break;
        case 'n':
          e.preventDefault();
          navigate('/dashboard');
          // Give router moment to mount dashboard before opening modal
          setTimeout(() => {
            window.dispatchEvent(new CustomEvent('open-create-habit'));
          }, 100);
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [user, navigate]);

  return (
    <>
      <CommandPalette user={user} onLogout={handleLogout} />
      {user && <ShortcutHelper />}
      <Routes>
         <Route path="/about" element={<AboutPage />} />
         <Route path="/" element={<LandingPage />} />
         
         <Route path="/signup" element={user ? <Navigate to="/dashboard" /> : <SignupPage />} />

         <Route path="/login" element={
             !user ? (
                <LoginPage onLoginSuccess={(data) => {
                    localStorage.setItem('token', data.token);
                    localStorage.setItem('user', JSON.stringify(data.user));
                    setUser(data.user);
                    toast.success("Welcome back!");
                }} />
             ) : (
                <Navigate to={user.username ? "/dashboard" : "/onboarding"} />
             )
         } />

         <Route path="/onboarding" element={
             user && !user.username ? (
                <Onboarding onComplete={(updatedUser) => {
                    setUser(updatedUser);
                }} />
             ) : (
                <Navigate to={user ? "/dashboard" : "/login"} />
             )
         } />
         
         <Route path="/dashboard" element={
            user && user.username ? <Dashboard user={user} onLogout={handleLogout} /> : <Navigate to="/login" />
         } />

         <Route path="/focus" element={user ? <FocusMode /> : <Navigate to="/login" />} />
         <Route path="/wrapped" element={user ? <MonthlyWrapped user={user} /> : <Navigate to="/login" />} />
         <Route path="/wrapped/share/:username/:year/:month" element={<ShareWrapped />} />
         
         <Route path="/u/:username" element={<PublicProfile />} />
         <Route path="/profile" element={user ? <Profile user={user} /> : <Navigate to="/login" />} />
      </Routes>
    </>
  );
}

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkSession = () => {
      const storedUser = localStorage.getItem('user');
      const token = localStorage.getItem('token');

      if (storedUser && token) {
        try {
          const decoded = jwtDecode(token);
          const currentTime = Date.now() / 1000;

          if (decoded.exp < currentTime) {
            console.log("Token expired");
            handleLogout();
          } else {
            setUser(JSON.parse(storedUser));
          }
        } catch (error) {
          console.log("Invalid token found");
          handleLogout();
        }
      }
      setLoading(false);
    };

    checkSession();
  }, []);

  const handleLogout = () => {
    localStorage.clear();
    setUser(null);
    toast.success("Logged out");
  };

  if (loading) return <div className="bg-black min-h-screen text-white flex items-center justify-center">Loading...</div>;

  return (
    <div className="min-h-screen">
        <Toaster 
          position="bottom-right"
          toastOptions={{
            className: 'font-sans text-xs font-semibold select-none',
            style: {
              background: '#0c0c0e',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              color: '#ffffff',
              padding: '12px 18px',
              borderRadius: '16px',
              boxShadow: '0 10px 40px rgba(0,0,0,0.2)'
            },
            success: {
              iconTheme: {
                primary: '#10b981',
                secondary: '#000000',
              },
            },
            error: {
              iconTheme: {
                primary: '#ef4444',
                secondary: '#000000',
              },
            }
          }}
        />
       <BrowserRouter>
          <AppContent user={user} setUser={setUser} handleLogout={handleLogout} />
       </BrowserRouter>
    </div>
  );
}

export default App;