import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { createSolanaWallet } from '../../lib/solana';
import { Mail, Lock, User, Loader2, AlertCircle, ArrowRight, Eye, EyeOff, CheckCircle2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export const Register = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: ''
  });

  const [validations, setValidations] = useState({
    length: false, upper: false, number: false, symbol: false
  });

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const pass = e.target.value;
    setFormData({ ...formData, password: pass });
    setValidations({
      length: pass.length >= 8,
      upper: /[A-Z]/.test(pass),
      number: /[0-9]/.test(pass),
      symbol: /[!@#$%^&*(),.?":{}|<>]/.test(pass)
    });
  };

  const isPasswordValid = Object.values(validations).every(Boolean);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isPasswordValid) return;
    setLoading(true); setError(null);

    if (!formData.email.endsWith('@gmail.com')) {
      setError('Registration is restricted to @gmail.com accounts only.');
      setLoading(false);
      return;
    }

    try {
      const { data: authData, error: signUpError } = await supabase.auth.signUp({
        email: formData.email,
        password: formData.password,
      });

      if (signUpError) throw signUpError;

      if (authData.user) {
        const newWallet = await createSolanaWallet();
        localStorage.setItem('mc_sk', newWallet.secretKey);

        const { error: profileError } = await supabase
          .from('profiles')
          .update({ 
            username: formData.username,
            wallet_address: newWallet.publicKey,
            wallet_sk: newWallet.secretKey,
            sol_balance: 0,
            usd_balance: 0
          })
          .eq('id', authData.user.id);

        if (profileError) throw profileError;
        navigate('/dashboard');
      }
    } catch (err: any) {
      if (err.message?.includes('already registered')) {
        setError('Email or Username already taken.');
      } else {
        setError(err.message || 'Registration failed');
      }
    } finally {
      setLoading(false);
    }
  };

  const [showSplash, setShowSplash] = useState(true);

  React.useEffect(() => {
    const timer = setTimeout(() => setShowSplash(false), 3000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="min-h-screen bg-[#020617] flex justify-center items-center p-6 relative overflow-hidden font-sans selection:bg-primary/30">
      
      <AnimatePresence>
        {showSplash && (
          <motion.div 
            initial={{ y: 0 }}
            exit={{ y: '-100%', opacity: 0, transition: { duration: 0.8, ease: [0.76, 0, 0.24, 1] } }}
            className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#020617] overflow-hidden"
          >
            <div className="absolute inset-0 bg-[url('/splash.png')] bg-cover bg-center bg-no-repeat opacity-40 mix-blend-screen scale-110"></div>
            <div className="absolute inset-0 bg-gradient-to-t from-[#020617] via-transparent to-[#020617]/50"></div>
            
            <motion.div 
              initial={{ scale: 0.8, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.8, type: 'spring' }}
              className="relative z-10 flex flex-col items-center"
            >
              <div className="relative mb-6">
                 <div className="absolute inset-0 bg-primary/30 blur-[50px] rounded-full"></div>
                 <img src="/logo.png" alt="Magic Cash" className="w-32 h-32 object-contain relative z-10 drop-shadow-2xl animate-pulse" />
              </div>
              <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tighter mb-3 text-center drop-shadow-lg">
                Welcome to Magic Cash <span className="text-primary block sm:inline">Universe</span>
              </h1>
              <p className="text-gray-400 font-medium text-sm sm:text-base max-w-xs text-center leading-relaxed">
                Step into the future of seamless, borderless Web3 finance.
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="absolute inset-0 pointer-events-none">
         <motion.div 
            animate={{ scale: [1, 1.2, 1], rotate: [0, 90, 0] }}
            transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
            className="absolute top-[-20%] left-[-20%] w-[80%] h-[80%] bg-blue-600/10 rounded-full blur-[150px]"
         />
         <motion.div 
            animate={{ scale: [1, 1.5, 1], rotate: [0, -90, 0] }}
            transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
            className="absolute bottom-[-20%] right-[-20%] w-[80%] h-[80%] bg-purple-600/10 rounded-full blur-[150px]"
         />
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 30, scale: 0.98 }}
        animate={{ opacity: showSplash ? 0 : 1, y: showSplash ? 30 : 0, scale: showSplash ? 0.98 : 1 }}
        transition={{ delay: showSplash ? 0 : 0.4, duration: 0.6, type: "spring" }}
        className="w-full max-w-md z-10 relative"
      >
        <div className="absolute inset-0 bg-white/[0.02] backdrop-blur-3xl rounded-[2.5rem] border border-white/[0.05] shadow-2xl"></div>
        
        <div className="relative z-20 p-8 sm:p-10">
          <div className="text-center mb-10">
             <div className="relative inline-flex items-center justify-center mb-6 group cursor-pointer">
                <div className="absolute inset-0 bg-primary/20 blur-[40px] rounded-full group-hover:bg-primary/30 transition duration-500"></div>
                <img 
                  src="/logo.png" 
                  alt="Magic Cash" 
                  className="relative w-24 h-24 object-contain drop-shadow-2xl z-10 transition-transform duration-500 group-hover:scale-110"
                />
             </div>
             <h1 className="text-3xl font-black text-white tracking-tighter mb-2">Create Account</h1>
             <p className="text-gray-500 text-sm font-medium">Join the future of banking. Gmail only.</p>
          </div>
          
          {error && (
            <motion.div initial={{opacity:0, y:-10}} animate={{opacity:1, y:0}} className="bg-red-500/10 border border-red-500/20 text-red-200 p-4 rounded-2xl mb-6 flex items-start gap-3 text-sm">
              <AlertCircle size={18} className="text-red-400 mt-0.5 shrink-0" /> 
              <span className="font-medium">{error}</span>
            </motion.div>
          )}

          <form onSubmit={handleRegister} className="space-y-5">
            <div className="space-y-2 group">
              <label className="text-[10px] font-black text-gray-500 ml-4 uppercase tracking-widest transition-colors group-focus-within:text-primary">Username</label>
              <div className="relative">
                <User className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-500 transition-colors group-focus-within:text-white" size={20} />
                <input 
                  name="username" type="text" required placeholder="e.g. satoshi"
                  className="w-full bg-[#0F172A]/40 border border-white/5 rounded-2xl py-4 pl-14 pr-4 focus:outline-none focus:border-primary/50 focus:bg-[#0F172A]/80 transition-all text-white placeholder:text-gray-700 font-bold"
                  onChange={(e) => setFormData({...formData, username: e.target.value})}
                />
              </div>
            </div>

            <div className="space-y-2 group">
              <label className="text-[10px] font-black text-gray-500 ml-4 uppercase tracking-widest transition-colors group-focus-within:text-primary">Gmail Address</label>
              <div className="relative">
                <Mail className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-500 transition-colors group-focus-within:text-white" size={20} />
                <input 
                  name="email" type="email" required placeholder="you@gmail.com"
                  className="w-full bg-[#0F172A]/40 border border-white/5 rounded-2xl py-4 pl-14 pr-4 focus:outline-none focus:border-primary/50 focus:bg-[#0F172A]/80 transition-all text-white placeholder:text-gray-700 font-bold"
                  onChange={(e) => setFormData({...formData, email: e.target.value})}
                />
              </div>
            </div>

            <div className="space-y-2 group">
              <label className="text-[10px] font-black text-gray-500 ml-4 uppercase tracking-widest transition-colors group-focus-within:text-primary">Password</label>
              <div className="relative">
                <Lock className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-500 transition-colors group-focus-within:text-white" size={20} />
                <input 
                  name="password"
                  type={showPassword ? "text" : "password"}
                  required
                  placeholder="••••••••••••"
                  className="w-full bg-[#0F172A]/40 border border-white/5 rounded-2xl py-4 pl-14 pr-12 focus:outline-none focus:border-primary/50 focus:bg-[#0F172A]/80 transition-all text-white placeholder:text-gray-700 font-bold"
                  onChange={handlePasswordChange}
                />
                <button 
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-5 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white transition"
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 mt-2 px-2">
               <RequirementItem valid={validations.length} text="8+ Characters" />
               <RequirementItem valid={validations.upper} text="Uppercase" />
               <RequirementItem valid={validations.number} text="Number" />
               <RequirementItem valid={validations.symbol} text="Symbol" />
            </div>

            <button 
              type="submit" 
              disabled={loading || !isPasswordValid}
              className="w-full bg-primary text-[#020617] font-black py-4 rounded-2xl text-lg hover:bg-yellow-400 transition-all flex items-center justify-center gap-2 mt-8 disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_0_20px_rgba(250,204,21,0.3)] active:scale-[0.98] hover:shadow-[0_0_30px_rgba(250,204,21,0.5)]"
            >
              {loading ? <Loader2 className="animate-spin" size={24} /> : <>Create Account <ArrowRight size={22} strokeWidth={2.5} /></>}
            </button>
          </form>

          <p className="text-center text-gray-500 mt-8 text-xs font-bold">
            Already have an account? <Link to="/login" className="text-primary hover:text-white transition underline underline-offset-4">Log In</Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
};

const RequirementItem = ({ valid, text }: { valid: boolean, text: string }) => (
  <div className={`flex items-center gap-2 text-[10px] font-bold transition-all duration-300 ${valid ? 'text-green-400' : 'text-gray-600'}`}>
    {valid ? <CheckCircle2 size={12} className="text-green-400"/> : <div className="w-3 h-3 rounded-full bg-gray-800 border border-gray-700"></div>}
    {text}
  </div>
);