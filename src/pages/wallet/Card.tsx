import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { getBalance, sendSol } from '../../lib/solana';
import { BottomNav } from '../../components/layout/BottomNav';
import { 
  Eye, EyeOff, Copy, Lock, X, Loader2, 
  ShieldCheck, Fingerprint, Plus, 
  ArrowRightLeft, Settings, Trash2, Edit2, ChevronRight, ChevronLeft, 
  CreditCard, Snowflake, CheckCircle2, AlertCircle, ShoppingBag, Delete,
 
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const TREASURY_WALLET = "F1vgc89FDM7qnZ7TYSpU4wQqxVBzpc9etuVuYTy88FGk";

interface PocketCard {
  id: string;
  type: 'main' | 'virtual';
  label: string;
  number: string;
  cvv: string;
  balance: number;
  expiry: string;
  holder: string;
  status: 'active' | 'frozen';
  color: string;
}

interface Transaction {
  id: string;
  title: string;
  date: string;
  amount: number;
  type: 'in' | 'out';
  status: 'Completed' | 'Pending';
}

const SUPPORTED_MERCHANTS = [
  { name: 'Apple Pay', logo: 'https://upload.wikimedia.org/wikipedia/commons/b/b0/Apple_Pay_logo.svg' },
  { name: 'Google Play', logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/55/Google_Play_2016_icon.svg/512px-Google_Play_2016_icon.svg.png' },
  { name: 'Amazon', logo: 'https://upload.wikimedia.org/wikipedia/commons/a/a9/Amazon_logo.svg' },
  { name: 'Netflix', logo: 'https://upload.wikimedia.org/wikipedia/commons/0/08/Netflix_2015_logo.svg' },
  { name: 'Spotify', logo: 'https://upload.wikimedia.org/wikipedia/commons/1/19/Spotify_logo_without_text.svg' },
  { name: 'Steam', logo: 'https://upload.wikimedia.org/wikipedia/commons/c/c1/Steam_Logo.png' }
];

export const Card = () => {
  const [showDetails, setShowDetails] = useState(false);
  const [profile, setProfile] = useState<any>(null);
  const [mainBalance, setMainBalance] = useState(0);
  
  const [cards, setCards] = useState<PocketCard[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isCopied, setIsCopied] = useState(false);
  const [isFlipped, setIsFlipped] = useState(false);

  const [activeModal, setActiveModal] = useState<'transfer' | 'manage' | 'pin_verify' | 'create' | 'voucher' | null>(null);
  const [createStep, setCreateStep] = useState(1);
  const [newPocketName, setNewPocketName] = useState('');
  const [createAmount, setCreateAmount] = useState(10);
  
  const [amount, setAmount] = useState('');
  const [transferType, setTransferType] = useState<'deposit' | 'withdraw'>('deposit');
  const [loading, setLoading] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  
  const [solPrice, setSolPrice] = useState(145);
  const [editName, setEditName] = useState('');
  const [isAppLocked, setIsAppLocked] = useState(true);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  
  const [toast, setToast] = useState<{msg: string, type: 'success'|'error'} | null>(null);

  useEffect(() => {
    fetchData();
    fetchMarketPrice();
    const interval = setInterval(fetchMarketPrice, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  
  const showToast = (msg: string, type: 'success'|'error' = 'success') => {
    setToast({ msg, type });
  };

  const fetchMarketPrice = async () => {
    try {
      const res = await fetch('/api/market').catch(() => null);
      if (res && res.ok) {
        const json = await res.json();
        const solData = json.data.find((c: any) => c.symbol === 'SOL');
        if (solData) setSolPrice(parseFloat(solData.quote.USD.price));
      } else {
        const fallback = await fetch('https://api.coincap.io/v2/assets/solana');
        const json = await fallback.json();
        if (json.data) setSolPrice(parseFloat(json.data.priceUsd));
      }
    } catch (e) {
      console.log("Using default price");
    }
  };

  const fetchData = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data } = await supabase.from('profiles').select('*').eq('id', user.id).single();
      setProfile(data);
      
      const mainCard: PocketCard = {
        id: 'main-1',
        type: 'main',
        label: 'Main Pocket',
        number: data.card_number || 'Waiting Issuance...',
        cvv: data.card_cvv || '•••',
        balance: data.card_balance || 0,
        expiry: '12/30',
        holder: data.username?.toUpperCase() || 'USER',
        status: 'active',
        color: 'from-[#1e293b] to-[#0f172a]'
      };

      const savedDummies = JSON.parse(localStorage.getItem(`dummyCards_${user.id}`) || '[]');
      setCards([mainCard, ...savedDummies]);

      const savedTx = JSON.parse(localStorage.getItem(`cardTx_${user.id}`) || '[]');
      setTransactions(savedTx);
      
      if (!data?.transaction_pin) setIsAppLocked(false);
      
      if (data.wallet_address) {
        const sol = await getBalance(data.wallet_address);
        setMainBalance(sol);
      }
    }
  };

  const addTransaction = (title: string, amount: number, type: 'in' | 'out') => {
    const newTx: Transaction = {
      id: Math.random().toString(36).substr(2, 9),
      title,
      amount,
      type,
      date: new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}),
      status: 'Completed'
    };
    const updated = [newTx, ...transactions];
    setTransactions(updated);
    if (profile?.id) localStorage.setItem(`cardTx_${profile.id}`, JSON.stringify(updated));
  };

  const generateLuhnCard = () => {
    const prefix = "4" + Math.floor(Math.random() * 100000000000000).toString().padStart(14, '0');
    let sum = 0;
    for (let i = 0; i < prefix.length; i++) {
        let intVal = parseInt(prefix.substr(i, 1));
        if (i % 2 === 0) { 
            intVal *= 2;
            if (intVal > 9) intVal = 1 + (intVal % 10);
        }
        sum += intVal;
    }
    const checkDigit = (10 - (sum % 10)) % 10;
    return (prefix + checkDigit).match(/.{1,4}/g)?.join(' ') || '';
  };

  const handleCreatePocket = async () => {
    if (!createAmount || createAmount <= 0) return;
    
    setIsGenerating(true);
    const solCost = createAmount / solPrice;

    try {
        const res = await sendSol(TREASURY_WALLET, solCost);
        
        if (!res.success) {
            showToast("Payment Cancelled", "error");
            setIsGenerating(false);
            return;
        }

        const realCardPrefix = "4865"; 
        const generatedNum = generateLuhnCard().replace(/^4\d{3}/, realCardPrefix);
        
        const newCard: PocketCard = {
            id: `vcc-${Date.now()}`,
            type: 'virtual',
            label: newPocketName || `Pocket #${cards.length}`,
            number: generatedNum, 
            cvv: Math.floor(100 + Math.random() * 900).toString(),
            balance: createAmount,
            expiry: '09/29',
            holder: profile?.username?.toUpperCase() || 'VALUED MEMBER',
            status: 'active',
            color: ['from-purple-600 to-indigo-600', 'from-emerald-500 to-teal-600', 'from-rose-500 to-pink-600'][Math.floor(Math.random()*3)]
        };
        
        const newCards = [...cards, newCard];
        setCards(newCards);
        
        const dummies = newCards.filter(c => c.type === 'virtual');
        localStorage.setItem(`dummyCards_${profile.id}`, JSON.stringify(dummies));

        addTransaction('Card Issuance', createAmount, 'in');
        showToast("Card Issued Successfully!");
        setActiveIndex(newCards.length - 1);
        setActiveModal(null);
        setCreateStep(1);
        setNewPocketName('');

    } catch (e) {
        showToast("Connection Error", "error");
    } finally {
        setIsGenerating(false);
    }
  };

  const handleCopyNumber = (text: string) => {
    navigator.clipboard.writeText(text);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
    showToast("Copied to clipboard");
  };

  const handleDeletePocket = () => {
      const activeCard = cards[activeIndex];
      if(activeCard.type === 'main') return showToast("Cannot delete Main Pocket", "error");
      
      if(confirm(`Delete ${activeCard.label}? Balance ($${activeCard.balance}) will be returned to main wallet.`)) {
          setMainBalance(prev => prev + (activeCard.balance / solPrice));
          addTransaction('Card Closure Refund', activeCard.balance, 'in');
          
          const newCards = cards.filter((_, i) => i !== activeIndex);
          setCards(newCards);
          setActiveIndex(0);
          
          const dummies = newCards.filter(c => c.type === 'virtual');
          localStorage.setItem(`dummyCards_${profile.id}`, JSON.stringify(dummies));
          setActiveModal(null);
          showToast("Pocket deleted & refunded");
      }
  };

  const handleRenamePocket = () => {
      if(!editName) return;
      const updatedCards = [...cards];
      updatedCards[activeIndex].label = editName;
      setCards(updatedCards);
      
      if(updatedCards[activeIndex].type === 'virtual') {
          const dummies = updatedCards.filter(c => c.type === 'virtual');
          localStorage.setItem(`dummyCards_${profile.id}`, JSON.stringify(dummies));
      }
      
      setActiveModal(null);
      setEditName('');
      showToast("Pocket renamed");
  };

  const toggleFreeze = () => {
      const updatedCards = [...cards];
      const newStatus = updatedCards[activeIndex].status === 'active' ? 'frozen' : 'active';
      updatedCards[activeIndex].status = newStatus;
      setCards(updatedCards);
      
      if(updatedCards[activeIndex].type === 'virtual') {
          const dummies = updatedCards.filter(c => c.type === 'virtual');
          localStorage.setItem(`dummyCards_${profile.id}`, JSON.stringify(dummies));
      }
      showToast(newStatus === 'frozen' ? "Card Frozen" : "Card Unfrozen");
  };

  const handlePinInput = (num: string) => {
    if (num === 'del') { setPinInput(p => p.slice(0, -1)); setPinError(''); }
    else if (pinInput.length < 6) {
        const n = pinInput + num;
        setPinInput(n);
        if (n.length === 6) {
            if (n === profile?.transaction_pin) { 
                setShowDetails(true); 
                setActiveModal(null); 
                setPinInput('');
                showToast("Identity Verified");
            }
            else { 
                setPinError('Incorrect PIN'); 
                setPinInput(''); 
                setTimeout(() => setPinInput(''), 500); 
            }
        }
    }
  };

  const handleViewDetails = () => {
      if (showDetails) {
          setShowDetails(false);
      } else {
          setActiveModal('pin_verify');
      }
  };

  const handleTransfer = async () => {
    if (!amount || parseFloat(amount) <= 0) return;
    setLoading(true);
    
    setTimeout(() => {
        const val = parseFloat(amount);
        const activeCard = cards[activeIndex];
        const newCards = [...cards];

        if(transferType === 'deposit') {
            if(val > mainBalance) { 
                showToast("Insufficient SOL Balance", "error"); 
                setLoading(false); 
                return; 
            }
            setMainBalance(prev => prev - val);
            newCards[activeIndex].balance += (val * solPrice);
            addTransaction('Topup Deposit', val * solPrice, 'in');
        } else {
            if(val > activeCard.balance) { 
                showToast("Insufficient USD Balance", "error"); 
                setLoading(false); 
                return; 
            }
            newCards[activeIndex].balance -= val;
            setMainBalance(prev => prev + (val / solPrice));
            addTransaction('Withdrawal', val, 'out');
        }
        
        setCards(newCards);
        if(activeCard.type === 'virtual') {
             localStorage.setItem(`dummyCards_${profile.id}`, JSON.stringify(newCards.filter(c => c.type === 'virtual')));
        } else {
             supabase.from('profiles').update({ card_balance: newCards[0].balance }).eq('id', profile.id).then();
        }

        setActiveModal(null);
        setAmount('');
        setLoading(false);
        showToast("Transfer Successful");
    }, 1000);
  };

  const defaultCard: PocketCard = {
    id: 'loading',
    type: 'main',
    label: 'Loading...',
    number: '0000 0000 0000 0000',
    cvv: '000',
    balance: 0,
    expiry: '00/00',
    holder: 'LOADING',
    status: 'active',
    color: 'from-gray-800 to-black'
  };

  const activeCard = cards[activeIndex] || defaultCard;

  return (
    <div className="h-screen w-full bg-black text-white flex justify-center font-sans selection:bg-primary/30">
      <div className="w-full max-w-md h-full bg-[#020617] overflow-hidden flex flex-col font-sans selection:bg-primary/30 relative shadow-[0_0_50px_rgba(0,0,0,0.5)] border-x border-white/5">
      
      <AnimatePresence>
        {toast && (
            <motion.div initial={{opacity:0, y:-50}} animate={{opacity:1, y:0}} exit={{opacity:0}} className="fixed top-6 left-0 right-0 z-[100] flex justify-center px-6">
                <div className={`px-4 py-3 rounded-2xl flex items-center gap-3 shadow-2xl border backdrop-blur-md ${toast.type === 'success' ? 'bg-green-500/10 border-green-500/20 text-green-400' : 'bg-red-500/10 border-red-500/20 text-red-400'}`}>
                    {toast.type === 'success' ? <CheckCircle2 size={18}/> : <AlertCircle size={18}/>}
                    <span className="text-xs font-black tracking-wide">{toast.msg}</span>
                </div>
            </motion.div>
        )}
      </AnimatePresence>

      <header className="px-6 pt-8 pb-4 bg-[#020617] shrink-0 flex justify-between items-center z-20">
        <div>
            <h1 className="text-2xl font-black tracking-tight italic">MAGIC CARD</h1>
            <p className="text-gray-400 text-[10px] font-bold uppercase tracking-widest flex items-center gap-1">
               <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span> 
               1 SOL ≈ ${solPrice.toFixed(2)}
            </p>
        </div>
        <button onClick={() => { setCreateStep(1); setActiveModal('create'); }} className="bg-primary text-black p-2.5 rounded-xl hover:scale-105 transition shadow-[0_0_20px_rgba(250,204,21,0.3)] border border-primary active:scale-95">
            <Plus size={22} strokeWidth={3}/>
        </button>
      </header>

      <div className="flex-1 overflow-y-auto px-6 pb-32 scrollbar-hide">
        
        <div className="relative mt-4 h-64 flex flex-col items-center justify-center perspective-1000 z-10">
          <div className="relative w-full h-52 group cursor-pointer" onClick={() => setIsFlipped(!isFlipped)} style={{ perspective: 1000 }}>
            <motion.div 
                initial={false}
                animate={{ rotateY: isFlipped ? 180 : 0 }}
                transition={{ duration: 0.6, type: "spring", stiffness: 260, damping: 20 }}
                className="w-full h-full relative"
                style={{ transformStyle: 'preserve-3d', WebkitTransformStyle: 'preserve-3d' }}
            >
                {/* Front of Card */}
                <div className={`absolute inset-0 w-full h-full rounded-[1.5rem] bg-gradient-to-br ${activeCard.type === 'main' ? 'from-[#1E293B] to-[#0F172A]' : activeCard.color} p-6 text-white shadow-2xl backface-hidden border border-white/10 flex flex-col justify-between overflow-hidden`} style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden', transform: 'translateZ(1px)' }}>
                    <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10"></div>
                    
                    <div className="relative z-10 flex justify-between items-start">
                        <div className="flex items-center gap-2">
                            <img src="/logo.png" className="w-8 h-8 object-contain drop-shadow-md" alt="Logo" onError={(e:any)=>e.target.style.display='none'}/>
                            <span className="font-bold text-[10px] tracking-widest text-white/90 bg-white/10 px-3 py-1 rounded-full backdrop-blur-sm uppercase">{activeCard.label}</span>
                        </div>
                        <span className="font-black italic text-2xl tracking-tighter text-white/90 drop-shadow-lg">VISA</span>
                    </div>

                    <div className="relative z-10 mt-4">
                        <p className="text-[9px] text-gray-300 uppercase tracking-widest mb-1 font-bold">Available Balance</p>
                        <h2 className="text-3xl font-black text-white tracking-tight drop-shadow-md">
                            ${(activeCard.balance || 0).toLocaleString('en-US', {minimumFractionDigits: 2})}
                        </h2>
                    </div>

                    <div className="relative z-10 mt-auto">
                        <div className="flex items-center justify-between mb-4">
                            <p className="font-mono text-lg tracking-[0.15em] font-bold text-white/90 drop-shadow-md">
                                {showDetails ? (activeCard.number || 'Generating...') : '••••  ••••  ••••  ' + (activeCard.number?.slice(-4) || '????')}
                            </p>
                            <button onClick={(e) => { e.stopPropagation(); handleCopyNumber(activeCard.number); }} className="p-2 bg-white/10 rounded-full hover:bg-white/20 transition active:scale-95 backdrop-blur-md">
                                {isCopied ? <CheckCircle2 size={14} className="text-green-400"/> : <Copy size={14} className="text-white"/>}
                            </button>
                        </div>
                        
                        <div className="flex justify-between items-end">
                            <div>
                                <p className="text-[8px] text-gray-400 uppercase tracking-widest font-bold mb-0.5">Card Holder</p>
                                <p className="font-bold text-xs truncate max-w-[140px] tracking-wide shadow-black drop-shadow-sm">{activeCard.holder}</p>
                            </div>
                            <div>
                                <p className="text-[8px] text-gray-400 uppercase tracking-widest text-right font-bold mb-0.5">Exp</p>
                                <p className="font-bold text-xs tracking-wider">{activeCard.expiry}</p>
                            </div>
                        </div>
                    </div>

                    {activeCard.status === 'frozen' && (
                        <div className="absolute inset-0 bg-[#0F172A]/80 backdrop-blur-[2px] flex flex-col items-center justify-center z-20 rounded-[1.5rem] border-2 border-red-500/20">
                            <Lock size={32} className="text-red-400 mb-2"/>
                            <span className="text-xs font-black uppercase tracking-widest text-red-400 border border-red-500/30 px-3 py-1 rounded-full bg-red-500/10">Card Frozen</span>
                        </div>
                    )}
                </div>

                {/* Back of Card */}
                <div 
                  className={`absolute inset-0 w-full h-full rounded-[1.5rem] bg-[#1E293B] p-6 text-white shadow-2xl border border-white/10 flex flex-col justify-between`} 
                  style={{ 
                    backfaceVisibility: 'hidden', 
                    WebkitBackfaceVisibility: 'hidden',
                    transform: 'rotateY(180deg) translateZ(1px)' 
                  }}
                >
                    <div className="w-full h-12 bg-black -mx-6 mt-4 relative">
                         <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/diagmonds-light.png')] opacity-20"></div>
                    </div>
                    <div className="flex justify-between items-center px-2">
                        <div className="flex-1 mr-4">
                            <div className="h-10 bg-white/10 mt-1 flex items-center px-3 font-mono text-[10px] text-gray-400 rounded">Authorized Signature</div>
                        </div>
                        <div className="text-center">
                            <p className="text-[8px] text-gray-400 font-bold uppercase mb-1">CVV / CVC</p>
                            <p className="font-mono text-xl font-black bg-white text-black px-3 py-1 rounded shadow-inner tracking-widest">{showDetails ? activeCard.cvv : '•••'}</p>
                        </div>
                    </div>
                    <div className="text-[8px] text-gray-500 text-center leading-tight font-medium opacity-60">
                        This virtual card is issued by Magic Cash Inc pursuant to license by Visa International. Use of this card is subject to the user agreement.
                    </div>
                </div>
            </motion.div>
          </div>
        </div>

        {cards.length > 1 && (
            <div className="flex justify-center items-center gap-6 mt-2 relative z-20">
                <button onClick={() => setActiveIndex(prev => prev > 0 ? prev - 1 : cards.length - 1)} className="p-2 bg-[#0F172A] rounded-full border border-white/5 text-gray-400 hover:text-white hover:bg-white/5 transition"><ChevronLeft size={16}/></button>
                <div className="flex gap-2">
                    {cards.map((_, idx) => (
                        <div key={idx} onClick={() => setActiveIndex(idx)} className={`h-1.5 rounded-full cursor-pointer transition-all ${idx === activeIndex ? 'bg-primary w-6' : 'bg-gray-700 w-1.5'}`}></div>
                    ))}
                </div>
                <button onClick={() => setActiveIndex(prev => prev < cards.length - 1 ? prev + 1 : 0)} className="p-2 bg-[#0F172A] rounded-full border border-white/5 text-gray-400 hover:text-white hover:bg-white/5 transition"><ChevronRight size={16}/></button>
            </div>
        )}

        <div className="mt-8 mb-4">
            <h3 className="font-black text-xs text-gray-500 uppercase tracking-widest mb-3 px-1 text-center">Global Acceptance</h3>
            <div className="flex justify-center items-center gap-4 opacity-70 grayscale hover:grayscale-0 transition-all duration-500">
                {SUPPORTED_MERCHANTS.map((m, i) => (
                    <div key={i} className="w-8 h-8 bg-white/10 rounded-lg p-1.5 flex items-center justify-center hover:bg-white/20 hover:scale-110 transition cursor-pointer" title={m.name}>
                        <img src={m.logo} alt={m.name} className="w-full h-full object-contain"/>
                    </div>
                ))}
            </div>
        </div>

        <div className="mt-8 grid grid-cols-4 gap-3 relative z-20">
          <button onClick={handleViewDetails} className="flex flex-col items-center gap-2 p-3 bg-[#0F172A] rounded-2xl border border-white/5 active:scale-95 transition hover:bg-white/5 hover:border-primary/30 group">
             <div className={`w-10 h-10 rounded-xl bg-[#020617] flex items-center justify-center transition shadow-inner ${showDetails ? 'text-white bg-blue-600' : 'text-blue-400'}`}>{showDetails ? <EyeOff size={18} /> : <Eye size={18} />}</div>
             <span className="text-[9px] font-bold text-gray-400 uppercase">{showDetails ? 'Hide' : 'Show'}</span>
          </button>
          
          <button onClick={toggleFreeze} className="flex flex-col items-center gap-2 p-3 bg-[#0F172A] rounded-2xl border border-white/5 active:scale-95 transition hover:bg-white/5 hover:border-primary/30 group">
             <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition shadow-inner ${activeCard.status === 'frozen' ? 'bg-red-500 text-white' : 'bg-[#020617] text-blue-400 group-hover:bg-blue-500 group-hover:text-white'}`}>
                 {activeCard.status === 'frozen' ? <Lock size={18}/> : <Snowflake size={18}/>}
             </div>
             <span className="text-[9px] font-bold text-gray-400 uppercase">{activeCard.status === 'frozen' ? 'Unlock' : 'Freeze'}</span>
          </button>
          
          <button onClick={() => setActiveModal('transfer')} className="flex flex-col items-center gap-2 p-3 bg-[#0F172A] rounded-2xl border border-white/5 active:scale-95 transition hover:bg-white/5 hover:border-primary/30 group">
             <div className="w-10 h-10 rounded-xl bg-[#020617] flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-black transition shadow-inner"><ArrowRightLeft size={18} /></div>
             <span className="text-[9px] font-bold text-gray-400 uppercase">Transfer</span>
          </button>
          
          <button onClick={() => { setEditName(activeCard.label); setActiveModal('manage'); }} className="flex flex-col items-center gap-2 p-3 bg-[#0F172A] rounded-2xl border border-white/5 active:scale-95 transition hover:bg-white/5 hover:border-primary/30 group">
             <div className="w-10 h-10 rounded-xl bg-[#020617] flex items-center justify-center text-gray-400 group-hover:text-white group-hover:bg-gray-700 transition shadow-inner"><Settings size={18} /></div>
             <span className="text-[9px] font-bold text-gray-400 uppercase">Manage</span>
          </button>
        </div>

        <div className="mt-8 mb-4">
          <div className="flex items-center justify-between mb-4 px-1">
             <h3 className="font-black text-xs text-gray-500 uppercase tracking-widest">Recent Activity</h3>
             <button className="text-[10px] font-bold text-primary hover:underline">View All</button>
          </div>
          
          {transactions.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 bg-[#0F172A] rounded-[1.5rem] border border-white/5 shadow-inner">
                 <div className="w-12 h-12 bg-[#020617] rounded-full flex items-center justify-center mb-3 border border-white/5"><CreditCard size={20} className="text-gray-600"/></div>
                 <p className="text-xs font-bold text-gray-400">No transactions yet</p>
                 <p className="text-[10px] text-gray-600 mt-1">Start spending with this pocket.</p>
              </div>
          ) : (
              <div className="space-y-3">
                  {transactions.slice(0,5).map((tx) => (
                      <div key={tx.id} className="flex items-center justify-between p-4 bg-[#0F172A] rounded-2xl border border-white/5 hover:bg-white/5 transition group cursor-pointer">
                          <div className="flex items-center gap-3">
                              <div className={`w-10 h-10 rounded-full flex items-center justify-center border border-white/5 ${tx.type === 'in' ? 'bg-green-500/10 text-green-500' : 'bg-[#020617] text-white'}`}>
                                  {tx.type === 'in' ? <ArrowRightLeft size={16} className="rotate-45"/> : <ShoppingBag size={16}/>}
                              </div>
                              <div>
                                  <p className="font-bold text-sm text-white group-hover:text-primary transition">{tx.title}</p>
                                  <p className="text-[10px] text-gray-500">{tx.date} • {tx.status}</p>
                              </div>
                          </div>
                          <span className={`font-black text-sm ${tx.type === 'in' ? 'text-green-400' : 'text-white'}`}>
                              {tx.type === 'in' ? '+' : '-'}${tx.amount.toFixed(2)}
                          </span>
                      </div>
                  ))}
              </div>
          )}
        </div>
      </div>

      <BottomNav />

      <AnimatePresence>
         
         {activeModal === 'pin_verify' && (
            <div className="fixed inset-0 z-[1000] flex items-end justify-center bg-black/90 backdrop-blur-md">
               <motion.div initial={{y:300}} animate={{y:0}} exit={{y:300}} className="bg-[#0F172A] w-full max-w-sm rounded-t-[2.5rem] sm:rounded-[2.5rem] p-8 border-t sm:border border-white/10 relative shadow-2xl mb-0 sm:mb-20">
                  <div className="flex flex-col items-center mb-8">
                      <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mb-4"><ShieldCheck className="text-primary" size={32}/></div>
                      <h3 className="text-xl font-black text-white">Security Check</h3>
                      <p className="text-xs text-gray-500 mt-1">Enter PIN to reveal details</p>
                      <div className="flex gap-3 mt-6">{[0,1,2,3,4,5].map(i => (<div key={i} className={`w-3 h-3 rounded-full transition-all duration-300 ${pinInput.length > i ? 'bg-primary' : 'bg-gray-700'}`}></div>))}</div>
                      {pinError && <p className="text-red-500 text-xs font-bold mt-4 animate-pulse">{pinError}</p>}
                  </div>
                  <div className="grid grid-cols-3 gap-6">
                     {[1,2,3,4,5,6,7,8,9].map(n => (<button key={n} onClick={() => handlePinInput(n.toString())} className="h-14 text-2xl font-bold hover:bg-white/5 rounded-xl text-white">{n}</button>))}
                     <button onClick={() => setActiveModal(null)} className="flex justify-center items-center text-xs font-bold text-gray-500 uppercase">Cancel</button>
                     <button onClick={() => handlePinInput('0')} className="text-2xl font-bold text-white">0</button>
                     <button onClick={() => handlePinInput('del')} className="flex justify-center items-center text-red-500"><Delete size={28}/></button>
                  </div>
               </motion.div>
            </div>
         )}

         {activeModal === 'create' && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/80 backdrop-blur-md">
                <motion.div initial={{scale:0.9}} animate={{scale:1}} exit={{scale:0.9}} className="bg-[#0F172A] w-full max-w-sm rounded-[2.5rem] p-8 border border-white/10 relative shadow-2xl">
                    <div className="flex justify-between items-center mb-6">
                        <h3 className="font-black text-xl text-white">New Pocket</h3>
                        <button onClick={() => setActiveModal(null)} className="p-2 bg-white/5 rounded-full"><X size={18}/></button>
                    </div>

                    {createStep === 1 ? (
                        <>
                            <div className="bg-[#020617] p-6 rounded-[1.5rem] border border-white/5 mb-6 flex flex-col items-center text-center">
                                <div className="w-16 h-16 bg-gradient-to-tr from-primary to-orange-400 rounded-full flex items-center justify-center mb-4 shadow-lg shadow-orange-500/20"><CreditCard className="text-black" size={32}/></div>
                                <h4 className="font-bold text-white text-lg">Name Your Pocket</h4>
                                <p className="text-xs text-gray-500 mt-1">Example: Shopping, Netflix, Travel</p>
                            </div>
                            <input 
                                value={newPocketName} 
                                onChange={(e)=>setNewPocketName(e.target.value)} 
                                placeholder="Pocket Name..." 
                                className="w-full bg-[#020617] border border-white/10 rounded-xl px-5 py-4 font-bold text-white outline-none focus:border-primary mb-4 text-center"
                                autoFocus
                            />
                            <button onClick={() => newPocketName && setCreateStep(2)} className="w-full bg-primary text-black font-black py-4 rounded-xl shadow-lg active:scale-95 transition uppercase tracking-widest text-xs">
                                Next Step
                            </button>
                        </>
                    ) : (
                        <>
                            <div className="text-center mb-6">
                                <p className="text-xs text-gray-500 font-bold uppercase tracking-widest">Initial Balance</p>
                                <h2 className="text-4xl font-black text-white mt-2">${createAmount}</h2>
                                <p className="text-xs text-primary font-bold mt-1">≈ {(createAmount / solPrice).toFixed(4)} SOL</p>
                            </div>
                            
                            <div className="grid grid-cols-3 gap-3 mb-6">
                                {[10, 25, 50, 100, 200, 500].map(amt => (
                                    <button key={amt} onClick={() => setCreateAmount(amt)} className={`py-3 rounded-xl font-black text-xs transition ${createAmount === amt ? 'bg-primary text-black shadow-lg' : 'bg-white/5 text-gray-400 border border-white/5'}`}>
                                        ${amt}
                                    </button>
                                ))}
                            </div>

                            <button onClick={handleCreatePocket} disabled={isGenerating} className="w-full bg-primary text-black font-black py-4 rounded-xl shadow-lg active:scale-95 transition flex justify-center items-center gap-2 uppercase tracking-widest text-xs">
                                {isGenerating ? <Loader2 className="animate-spin" size={18}/> : `Pay ${(createAmount / solPrice).toFixed(4)} SOL`}
                            </button>
                            <button onClick={() => setCreateStep(1)} className="w-full mt-3 text-xs font-bold text-gray-500 hover:text-white transition">Back</button>
                        </>
                    )}
                </motion.div>
            </div>
         )}

         {activeModal === 'transfer' && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
               <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="absolute inset-0 bg-black/80 backdrop-blur-md" onClick={() => setActiveModal(null)}></motion.div>
               <motion.div initial={{scale:0.9}} animate={{scale:1}} className="bg-[#0F172A] w-full max-w-sm rounded-[2.5rem] p-6 border border-white/10 relative z-10 shadow-2xl">
                  <div className="flex justify-between items-center mb-6">
                     <h3 className="font-black text-xl text-white">Transfer</h3>
                     <button onClick={() => setActiveModal(null)} className="p-2 bg-white/5 rounded-full"><X size={18}/></button>
                  </div>
                  <div className="flex bg-[#020617] p-1.5 rounded-xl mb-6 border border-white/5">
                      <button onClick={() => {setTransferType('deposit'); setAmount('');}} className={`flex-1 py-3 text-xs font-black uppercase rounded-lg transition ${transferType === 'deposit' ? 'bg-primary text-black shadow-lg' : 'text-gray-500'}`}>Deposit</button>
                      <button onClick={() => {setTransferType('withdraw'); setAmount('');}} className={`flex-1 py-3 text-xs font-black uppercase rounded-lg transition ${transferType === 'withdraw' ? 'bg-primary text-black shadow-lg' : 'text-gray-500'}`}>Withdraw</button>
                  </div>
                  <div className="bg-[#020617] p-5 rounded-2xl border border-white/5 mb-6 space-y-3">
                     <div className="flex justify-between"><span className="text-xs text-gray-500 font-bold uppercase">Main SOL</span><span className="text-xs font-black text-white">{mainBalance.toFixed(4)} SOL</span></div>
                     <div className="flex justify-between"><span className="text-xs text-gray-500 font-bold uppercase">Pocket Bal</span><span className="text-xs font-black text-primary">${activeCard.balance?.toFixed(2)}</span></div>
                  </div>
                  <div className="space-y-4">
                     <div>
                        <label className="text-[10px] font-black text-gray-500 uppercase mb-2 block ml-1">{transferType === 'deposit' ? 'Amount (SOL)' : 'Amount (USD)'}</label>
                        <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" className="w-full bg-[#020617] border border-white/10 rounded-2xl px-5 py-4 text-xl font-black text-white focus:border-primary outline-none"/>
                     </div>
                     <button onClick={handleTransfer} disabled={loading} className="w-full bg-primary text-black font-black py-4 rounded-xl text-xs uppercase tracking-widest shadow-lg active:scale-95 transition flex justify-center items-center gap-2">
                        {loading ? <Loader2 className="animate-spin" size={18}/> : 'Confirm Transfer'}
                     </button>
                  </div>
               </motion.div>
            </div>
         )}

         {activeModal === 'manage' && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
               <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="absolute inset-0 bg-black/80 backdrop-blur-md" onClick={() => setActiveModal(null)}></motion.div>
               <motion.div initial={{scale:0.9}} animate={{scale:1}} className="bg-[#0F172A] w-full max-w-sm rounded-[2.5rem] p-6 border border-white/10 relative z-10 shadow-2xl">
                  <div className="flex justify-between items-center mb-6">
                     <h3 className="font-black text-xl text-white">Manage Pocket</h3>
                     <button onClick={() => setActiveModal(null)} className="p-2 bg-white/5 rounded-full"><X size={18}/></button>
                  </div>
                  <div className="space-y-4">
                     <div>
                        <label className="text-[10px] font-black text-gray-500 uppercase mb-2 block ml-1">Pocket Name</label>
                        <input value={editName} onChange={(e) => setEditName(e.target.value)} className="w-full bg-[#020617] border border-white/10 rounded-xl px-4 py-3 font-bold text-white focus:border-primary outline-none"/>
                     </div>
                     <button onClick={handleRenamePocket} className="w-full bg-blue-600 text-white font-black py-3 rounded-xl text-xs uppercase tracking-widest shadow-lg active:scale-95 transition flex justify-center items-center gap-2">
                        <Edit2 size={16}/> Save Changes
                     </button>
                     {activeCard.type === 'virtual' && (
                         <button onClick={handleDeletePocket} className="w-full bg-red-500/10 text-red-500 font-black py-3 rounded-xl text-xs uppercase tracking-widest active:scale-95 transition flex justify-center items-center gap-2 border border-red-500/20 hover:bg-red-500/20">
                            <Trash2 size={16}/> Delete Pocket
                         </button>
                     )}
                  </div>
               </motion.div>
            </div>
         )}
      </AnimatePresence>
      </div>
    </div>
  );
};