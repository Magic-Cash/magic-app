import React from 'react';
import { motion } from 'framer-motion';

export const SplashScreen = () => {
  return (
    <div className="fixed inset-0 z-[100] bg-[#020617] flex flex-col items-center justify-center overflow-hidden font-sans">
      
      <div className="absolute inset-0 pointer-events-none opacity-40">
         <motion.div 
            animate={{ scale: [1, 1.2, 1], rotate: [0, 90, 0] }}
            transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
            className="absolute top-[-20%] left-[-20%] w-[80%] h-[80%] bg-blue-600/20 rounded-full blur-[150px]"
         />
         <motion.div 
            animate={{ scale: [1, 1.5, 1], rotate: [0, -90, 0] }}
            transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
            className="absolute bottom-[-20%] right-[-20%] w-[80%] h-[80%] bg-purple-600/20 rounded-full blur-[150px]"
         />
      </div>

      <motion.div
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1, type: "spring" }}
        className="relative flex flex-col items-center justify-center z-10"
      >
        <div className="absolute w-64 h-64 bg-primary/10 rounded-full blur-[80px] animate-pulse"></div>
        
        <div className="relative">
            <motion.img 
              src="/logo.png" 
              alt="Magic Cash" 
              animate={{ y: [-10, 10, -10] }}
              transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
              className="relative w-32 h-32 object-contain drop-shadow-[0_20px_40px_rgba(0,0,0,0.6)] z-20"
            />
            <motion.div 
               animate={{ opacity: [0, 1, 0], scale: [0.8, 1.2, 0.8] }}
               transition={{ duration: 2, repeat: Infinity }}
               className="absolute inset-0 bg-primary/20 blur-xl rounded-full -z-10"
            />
        </div>

        <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="mt-8 text-center"
        >
            <h1 className="text-3xl font-black text-white tracking-tighter italic">MAGIC CASH</h1>
            <p className="text-xs text-primary font-bold tracking-[0.3em] uppercase mt-2">Web3 NeoBank</p>
        </motion.div>
      </motion.div>

      <div className="absolute bottom-10 flex flex-col items-center gap-4 z-10">
        <div className="flex gap-2">
          {[0, 1, 2].map((i) => (
             <motion.div 
               key={i}
               animate={{ opacity: [0.3, 1, 0.3], height: [8, 16, 8] }} 
               transition={{ duration: 1, repeat: Infinity, delay: i * 0.2 }}
               className="w-1.5 bg-primary rounded-full"
             />
          ))}
        </div>
        <p className="text-[10px] text-gray-600 font-mono">v2.4.1 </p>
      </div>
    </div>
  );
};