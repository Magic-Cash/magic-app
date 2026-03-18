import React from 'react';
import { NavLink } from 'react-router-dom';
import { Home, Repeat, CreditCard, Settings } from 'lucide-react';
import { motion } from 'framer-motion';

export const BottomNav = () => {
  return (
    <div className="fixed bottom-8 left-0 right-0 z-40 flex justify-center px-6 pointer-events-none">
      <nav className="pointer-events-auto bg-[#0F172A]/80 backdrop-blur-2xl border border-white/10 rounded-[2rem] px-2 py-2 shadow-[0_20px_40px_rgba(0,0,0,0.6)] flex items-center gap-1 relative overflow-hidden">
        <NavItem to="/dashboard" icon={<Home />} label="Home" />
        <NavItem to="/swap" icon={<Repeat />} label="Swap" />
        <NavItem to="/card" icon={<CreditCard />} label="Card" />
        <NavItem to="/settings" icon={<Settings />} label="Setup" />
      </nav>
    </div>
  );
};

const NavItem = ({ to, icon, label }: { to: string, icon: any, label: string }) => (
  <NavLink 
    to={to} 
    onClick={() => { if (navigator.vibrate) navigator.vibrate(10); }}
    className={({ isActive }) => 
      `relative flex items-center justify-center w-16 h-16 rounded-[1.5rem] transition-all duration-300 z-10 ${isActive ? 'text-black' : 'text-gray-500 hover:text-gray-300'}`
    }
  >
    {({ isActive }) => (
      <>
        {isActive && (
           <motion.div 
             layoutId="nav-active-pill"
             className="absolute inset-0 bg-primary rounded-[1.5rem] shadow-[0_0_20px_rgba(250,204,21,0.4)] -z-10"
             transition={{ type: "spring", stiffness: 300, damping: 30 }}
           />
        )}
        <div className="flex flex-col items-center gap-1">
           {React.cloneElement(icon, { size: 24, strokeWidth: isActive ? 3 : 2 })}
        </div>
      </>
    )}
  </NavLink>
);