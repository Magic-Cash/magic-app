import React, { useEffect, useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { supabase } from './lib/supabase';

// Auth Pages
import { Login } from './pages/auth/Login';
import { Register } from './pages/auth/Register';

// Dashboard Pages
import { DashboardHome } from './pages/dashboard/Home';

// Wallet Pages
import { Swap } from './pages/wallet/Swap';
import { Card } from './pages/wallet/Card';

// Settings Page
import { Settings } from './pages/settings/Settings';

// Components
import { SplashScreen } from './components/ui/SplashScreen';

function App() {
  const [session, setSession] = useState <any> (null);
  const [loading, setLoading] = useState(true);
  const [showSplash, setShowSplash] = useState(true);
  
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
    });
    
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });
    
    const timer = setTimeout(() => setShowSplash(false), 2500);
    
    return () => {
      subscription.unsubscribe();
      clearTimeout(timer);
    };
  }, []);
  
  if (showSplash) {
    return <SplashScreen />;
  }
  
  const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
    if (!loading && !session) {
      return <Navigate to="/login" replace />;
    }
    return <>{children}</>;
  };
  
  return (
    <Routes>
      <Route path="/" element={<Navigate to={session ? "/dashboard" : "/login"} replace />} />
      
      <Route path="/login" element={!session ? <Login /> : <Navigate to="/dashboard" replace />} />
      <Route path="/register" element={!session ? <Register /> : <Navigate to="/dashboard" replace />} />
      
      <Route path="/dashboard" element={<ProtectedRoute><DashboardHome /></ProtectedRoute>} />
      <Route path="/swap" element={<ProtectedRoute><Swap /></ProtectedRoute>} />
      <Route path="/card" element={<ProtectedRoute><Card /></ProtectedRoute>} />
      <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
      
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;