import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { getBalance } from '../../lib/solana';
import { BottomNav } from '../../components/layout/BottomNav';
import { getJupiterQuote, executeJupiterSwap, SwapQuote } from '../../lib/swap';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { 
  Settings, History, ArrowDown, Search, X, Loader2, ArrowLeft,
  ChevronRight, Info, ExternalLink, Copy, Check, ArrowUpRight, ArrowDownLeft
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface Token {
  symbol: string;
  name: string;
  mint: string;
  logo: string;
  price: number;
  balance: number;
  isCustom?: boolean;
}

interface SwapHistory {
  id: string;
  type: 'buy' | 'sell';
  fromToken: string;
  toToken: string;
  fromAmount: string;
  toAmount: string;
  date: string;
  txHash: string;
  status: 'Success' | 'Failed';
}

export const Swap = () => {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<any>(null);
  const [solBalance, setSolBalance] = useState(0);
  
  const [payAmount, setPayAmount] = useState('');
  const [receiveAmount, setReceiveAmount] = useState('');
  const [slippage, setSlippage] = useState(0.5);
  const [isLoading, setIsLoading] = useState(false);
  const [isSwitching, setIsSwitching] = useState(false);
  const [activeQuote, setActiveQuote] = useState<SwapQuote | null>(null);
  
  const [tokens, setTokens] = useState<Token[]>([
    { symbol: 'SOL', name: 'Solana', mint: 'So11111111111111111111111111111111111111112', logo: 'https://assets.coincap.io/assets/icons/sol@2x.png', price: 145, balance: 0 },
    { symbol: 'USDC', name: 'USD Coin', mint: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', logo: 'https://assets.coincap.io/assets/icons/usdc@2x.png', price: 1, balance: 0 },
    { symbol: 'RAY', name: 'Raydium', mint: '4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R', logo: 'https://assets.coincap.io/assets/icons/ray@2x.png', price: 1.5, balance: 0 },
    { symbol: 'BONK', name: 'Bonk', mint: 'dezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB26', logo: 'https://arweave.net/hQiPZOsRZXGXBJd_82PhVdlM_hACsT_q6wqwf5cSY7I', price: 0.00002, balance: 0 },
    { symbol: 'WIF', name: 'dogwifhat', mint: 'EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm', logo: 'https://bafkreibk3cvsxobzjp632i54k337k2263445555555.ipfs.nftstorage.link', price: 2.5, balance: 0 },
  ]);

  const [payToken, setPayToken] = useState<Token>(tokens[0]);
  const [receiveToken, setReceiveToken] = useState<Token>(tokens[1]);

  const [activeModal, setActiveModal] = useState<'settings' | 'history' | 'selectPay' | 'selectReceive' | 'review' | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [historyList, setHistoryList] = useState<SwapHistory[]>([]);
  const [selectedHistory, setSelectedHistory] = useState<SwapHistory | null>(null);
  const [searchParams] = useSearchParams();

  const tokenMint = searchParams.get('token');
  const tokenSymbol = searchParams.get('symbol');
  const tokenLogo = searchParams.get('logo');

  useEffect(() => {
    fetchUserData();
    const saved = localStorage.getItem('swapHistory');
    if(saved) setHistoryList(JSON.parse(saved));
  }, []);

  useEffect(() => {
    if (!tokenMint || !tokenSymbol) return;

    // Safe decode — tokenLogo may be malformed
    let safeLogo = `https://ui-avatars.com/api/?name=${tokenSymbol}&background=random`;
    try {
      if (tokenLogo) safeLogo = decodeURIComponent(tokenLogo);
    } catch (_) {}

    const customToken: Token = {
      symbol: tokenSymbol,
      name: tokenSymbol,
      mint: tokenMint,
      logo: safeLogo,
      price: 0.0000001,
      balance: 0,
      isCustom: true
    };

    setTokens(prev => prev.find(t => t.mint === customToken.mint) ? prev : [...prev, customToken]);
    setReceiveToken(customToken);

    // AbortController — cleans up if user navigates away before fetch finishes
    const controller = new AbortController();

    (async () => {
      try {
        const res = await fetch(
          `https://api.dexscreener.com/latest/dex/tokens/${tokenMint}`,
          { signal: controller.signal }
        );
        // Only parse JSON if server actually returned JSON (avoids throw on rate-limit HTML pages)
        const ct = res.headers.get('content-type') || '';
        if (!res.ok || !ct.includes('application/json')) return;

        const data = await res.json();
        const pair = data?.pairs?.[0];
        if (!pair) return;

        const realPrice = parseFloat(pair.priceUsd || '0');
        const realName = pair.baseToken?.name || tokenSymbol;
        const realLogo = pair.info?.imageUrl || safeLogo;

        setTokens(prev => prev.map(t => t.mint === tokenMint ? { ...t, name: realName, price: realPrice, logo: realLogo } : t));
        setReceiveToken(prev => prev.mint === tokenMint ? { ...prev, name: realName, price: realPrice, logo: realLogo } : prev);
      } catch (e: any) {
        if (e?.name !== 'AbortError') console.warn('DexScreener fetch failed:', e?.message);
      }
    })();

    return () => controller.abort();
  }, [tokenMint, tokenSymbol, tokenLogo]);

  useEffect(() => {
    if(!payAmount || isNaN(parseFloat(payAmount))) {
      setReceiveAmount('');
      setActiveQuote(null);
      return;
    }
    const timeout = setTimeout(async () => {
      try {
        const payDecimals = payToken.symbol === 'USDC' ? 6 : 9;
        const receiveDecimals = receiveToken.symbol === 'USDC' ? 6 : 9;
        const amountLamports = Math.floor(parseFloat(payAmount) * (10 ** payDecimals));
        const slippageBps = slippage * 100;
        const quote = await getJupiterQuote(payToken.mint, receiveToken.mint, amountLamports, slippageBps);
        if(quote) {
          setActiveQuote(quote);
          const outL = parseFloat(quote.outAmount);
          setReceiveAmount((outL / (10 ** receiveDecimals)).toFixed(6).replace(/\.?0+$/, ''));
        } else {
          const estimated = (parseFloat(payAmount) * payToken.price) / receiveToken.price;
          setReceiveAmount(estimated.toFixed(6).replace(/\.?0+$/, ''));
        }
      } catch (e) { console.error(e); }
    }, 500);
    return () => clearTimeout(timeout);
  }, [payAmount, payToken, receiveToken, slippage]);

  const fetchUserData = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if(user) {
      const { data } = await supabase.from('profiles').select('*').eq('id', user.id).single();
      setProfile(data);
      if (data?.wallet_address) {
        const sol = await getBalance(data.wallet_address);
        setSolBalance(sol);
        setTokens(prev => prev.map(t => t.symbol === 'SOL' ? { ...t, balance: sol } : t));
      }
    }
  };

  const handleSwitch = () => {
    setIsSwitching(true);
    setTimeout(() => {
      const tmp = payToken;
      setPayToken(receiveToken);
      setReceiveToken(tmp);
      setPayAmount(receiveAmount);
      setReceiveAmount(payAmount);
      setIsSwitching(false);
    }, 300);
  };

  const handleAddCustomToken = async (address: string) => {
    if (!address.trim() || address.length < 30) return;
    try {
      const res = await fetch(`https://api.dexscreener.com/latest/dex/tokens/${address}`);
      const data = await res.json();
      const pair = data.pairs?.[0];
      if (pair) {
        const customToken: Token = {
          symbol: pair.baseToken.symbol,
          name: pair.baseToken.name,
          mint: address,
          logo: pair.info?.imageUrl || `https://ui-avatars.com/api/?name=${pair.baseToken.symbol}&background=random&color=fff`,
          price: parseFloat(pair.priceUsd || '0'),
          balance: 0,
          isCustom: true,
        };
        setTokens(prev => prev.find(t => t.mint === address) ? prev : [...prev, customToken]);
        return customToken;
      }
    } catch(e) { console.error(e); }
    return null;
  };

  const executeSwap = async () => {
    setIsLoading(true);
    try {
      if (activeQuote) {
        const rpcUrl = import.meta.env.VITE_HELIUS_RPC_URL || 'https://api.mainnet-beta.solana.com';
        const secretKeyStr = localStorage.getItem('mc_sk');
        if (!secretKeyStr) throw new Error("Wallet not linked locally. Please import your private key in Settings.");
        const secretKeyArray = JSON.parse(secretKeyStr);
        const result = await executeJupiterSwap(activeQuote, rpcUrl, secretKeyArray);
        if (!result.success) throw new Error(result.error);

        const newTx: SwapHistory = {
          id: Math.random().toString(36).substr(2, 9),
          type: 'buy',
          fromToken: payToken.symbol,
          toToken: receiveToken.symbol,
          fromAmount: payAmount,
          toAmount: receiveAmount,
          date: new Date().toLocaleString(),
          txHash: result.txid,
          status: 'Success'
        };
        const updatedHistory = [newTx, ...historyList];
        setHistoryList(updatedHistory);
        localStorage.setItem('swapHistory', JSON.stringify(updatedHistory));
        await supabase.from('transactions').insert([{
          user_id: profile?.id, type: 'Swap',
          amount: parseFloat(payAmount), status: 'Confirmed', signature: result.txid
        }]);
        setActiveModal(null); setPayAmount(''); setReceiveAmount('');
        alert(`✅ Swap confirmed!\nTxID: ${result.txid}`);
      } else {
        // Fallback simulated swap
        const payAmt = parseFloat(payAmount);
        if (payToken.symbol === 'SOL' && payAmt > solBalance) throw new Error("Insufficient SOL balance");
        const fakeSig = `5${Math.random().toString(36).substr(2, 43).toUpperCase()}`;
        const newTx: SwapHistory = {
          id: Math.random().toString(36).substr(2, 9), type: 'buy',
          fromToken: payToken.symbol, toToken: receiveToken.symbol,
          fromAmount: payAmount, toAmount: receiveAmount,
          date: new Date().toLocaleString(), txHash: fakeSig, status: 'Success'
        };
        if (payToken.symbol === 'SOL') setSolBalance(prev => prev - payAmt);
        const updatedHistory = [newTx, ...historyList];
        setHistoryList(updatedHistory);
        localStorage.setItem('swapHistory', JSON.stringify(updatedHistory));
        setActiveModal(null); setPayAmount(''); setReceiveAmount('');
        alert(`✅ Swap simulated!\nSig: ${fakeSig.slice(0,20)}...`);
      }
    } catch (e: any) {
      alert(`❌ Swap failed: ${e.message}`);
    }
    setIsLoading(false);
    fetchUserData();
  };

  const filteredTokens = tokens.filter(t =>
    t.symbol.toLowerCase().includes(searchQuery.toLowerCase()) ||
    t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    t.mint.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const priceImpact = activeQuote ? parseFloat(activeQuote.priceImpactPct) * 100 : null;

  const fadeVars = {
    hidden: { opacity: 0, scale: 0.95 },
    visible: { opacity: 1, scale: 1, transition: { type: "spring", damping: 25, stiffness: 300 } },
    exit: { opacity: 0, scale: 0.95, transition: { duration: 0.15 } }
  };

  return (
    <div className="h-screen w-full bg-black text-white flex justify-center font-sans selection:bg-primary/30">
      <div className="w-full max-w-md h-full bg-[#000000] overflow-hidden flex flex-col font-sans relative shadow-[0_0_50px_rgba(0,0,0,0.5)] border-x border-white/5">
      {/* Background glow */}
      <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-primary/20 rounded-full blur-[120px] pointer-events-none opacity-50"></div>
      <div className="absolute bottom-[20%] right-[-10%] w-[40%] h-[40%] bg-purple-500/10 rounded-full blur-[100px] pointer-events-none opacity-50"></div>

      <header className="px-5 pt-6 pb-4 flex justify-between items-center z-30 shrink-0">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="w-10 h-10 flex items-center justify-center bg-white/5 rounded-full hover:bg-white/10 transition-colors backdrop-blur-md border border-white/5 group">
            <ArrowLeft size={18} className="text-gray-400 group-hover:text-white transition-colors"/>
          </button>
          <div>
            <h1 className="text-lg font-black text-white tracking-tight">Magic Swap</h1>
            <p className="text-[10px] text-gray-500 font-bold">Best route via Jupiter</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setActiveModal('history')} className="w-10 h-10 bg-white/5 rounded-full flex items-center justify-center hover:bg-white/10 transition border border-white/5">
            <History size={18} className="text-gray-400"/>
          </button>
          <button onClick={() => setActiveModal('settings')} className="w-10 h-10 bg-white/5 rounded-full flex items-center justify-center hover:bg-white/10 transition border border-white/5">
            <Settings size={18} className="text-gray-400"/>
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-5 pb-32 scrollbar-hide">
        <div className="space-y-3 mt-2">
          {/* Pay Section */}
          <div className="bg-white/5 rounded-[2rem] p-5 border border-white/5 relative hover:border-white/10 transition group">
            <div className="flex justify-between items-center mb-3">
              <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest">You Pay</span>
              <span className="text-[10px] text-gray-500 font-bold">
                Balance: <span className="text-white font-black">{payToken.symbol === 'SOL' ? solBalance.toFixed(4) : '0.00'}</span>
              </span>
            </div>
            <div className="flex items-center gap-3">
              <button onClick={() => setActiveModal('selectPay')} className="flex items-center gap-2 bg-black/40 rounded-2xl px-3 py-2.5 min-w-[110px] hover:bg-black/60 transition border border-white/10 group/btn">
                <img src={payToken.logo} alt={payToken.symbol} className="w-6 h-6 rounded-full bg-white/10" onError={e => { (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${payToken.symbol}&background=random`; }} />
                <span className="font-black text-sm text-white">{payToken.symbol}</span>
                <ChevronRight size={14} className="text-gray-500 group-hover/btn:text-white transition ml-auto"/>
              </button>
              <input
                type="number"
                value={payAmount}
                onChange={e => setPayAmount(e.target.value)}
                placeholder="0.00"
                className="flex-1 bg-transparent text-right text-3xl font-black text-white placeholder-white/20 outline-none min-w-0"
              />
            </div>
            <div className="flex gap-2 mt-3">
              {['25%', '50%', 'MAX'].map(pct => (
                <button key={pct} onClick={() => {
                  const bal = payToken.symbol === 'SOL' ? solBalance : 0;
                  const factor = pct === '25%' ? 0.25 : pct === '50%' ? 0.5 : 1;
                  setPayAmount((bal * factor).toFixed(4));
                }} className="text-[9px] font-black text-gray-500 hover:text-primary px-2 py-1 rounded-lg bg-white/5 hover:bg-primary/10 transition uppercase tracking-wider border border-white/5">
                  {pct}
                </button>
              ))}
            </div>
          </div>

          {/* Switch button */}
          <div className="flex justify-center relative z-10 -my-1">
            <motion.button
              whileTap={{ scale: 0.9, rotate: 180 }}
              onClick={handleSwitch}
              className="w-11 h-11 bg-[#0F172A] rounded-full flex items-center justify-center border-2 border-black hover:bg-primary/20 hover:border-primary/30 transition shadow-lg"
            >
              <ArrowDown size={18} className={`text-primary transition-transform ${isSwitching ? 'rotate-180' : ''}`}/>
            </motion.button>
          </div>

          {/* Receive Section */}
          <div className="bg-white/5 rounded-[2rem] p-5 border border-white/5 relative hover:border-white/10 transition">
            <div className="flex justify-between items-center mb-3">
              <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest">You Receive</span>
              {priceImpact !== null && (
                <span className={`text-[10px] font-black ${priceImpact > 3 ? 'text-red-400' : priceImpact > 1 ? 'text-yellow-400' : 'text-green-400'}`}>
                  Impact: {priceImpact.toFixed(2)}%
                </span>
              )}
            </div>
            <div className="flex items-center gap-3">
              <button onClick={() => setActiveModal('selectReceive')} className="flex items-center gap-2 bg-black/40 rounded-2xl px-3 py-2.5 min-w-[110px] hover:bg-black/60 transition border border-white/10 group/btn">
                <img src={receiveToken.logo} alt={receiveToken.symbol} className="w-6 h-6 rounded-full bg-white/10" onError={e => { (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${receiveToken.symbol}&background=random`; }} />
                <span className="font-black text-sm text-white">{receiveToken.symbol}</span>
                <ChevronRight size={14} className="text-gray-500 group-hover/btn:text-white transition ml-auto"/>
              </button>
              <div className="flex-1 text-right text-3xl font-black text-primary">
                {receiveAmount || <span className="text-white/20">0.00</span>}
              </div>
            </div>
            {activeQuote && (
              <div className="mt-3 flex gap-3 text-[10px] text-gray-500">
                <span className="font-bold">Slippage: {slippage}%</span>
                <span>•</span>
                <span>Route: Jupiter v6</span>
                <span>•</span>
                <span>RPC: Helius</span>
              </div>
            )}
          </div>

          {/* Swap CTA */}
          <motion.button
            whileTap={{ scale: 0.98 }}
            onClick={() => {
              if (!payAmount || parseFloat(payAmount) <= 0) return alert("Enter an amount");
              if (!receiveAmount) return alert("Fetching route...");
              setActiveModal('review');
            }}
            disabled={!payAmount || !receiveAmount || isLoading}
            className="w-full py-5 bg-primary text-black font-black text-sm uppercase tracking-[0.15em] rounded-[1.5rem] hover:bg-yellow-400 transition shadow-[0_8px_30px_rgba(250,204,21,0.3)] disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {isLoading ? <Loader2 size={20} className="animate-spin mx-auto"/> : '⚡ Review Swap'}
          </motion.button>
        </div>
      </div>

      <BottomNav />

      <AnimatePresence>
        {/* ── Settings Modal ── */}
        {activeModal === 'settings' && (
          <motion.div variants={fadeVars} initial="hidden" animate="visible" exit="exit" className="absolute inset-0 bg-black/80 backdrop-blur-md z-50 flex items-end">
            <div className="w-full bg-[#0F172A] rounded-t-[2rem] p-6 border-t border-white/10">
              <div className="flex justify-between items-center mb-5">
                <h3 className="text-base font-black text-white">Swap Settings</h3>
                <button onClick={() => setActiveModal(null)} className="p-2 bg-white/5 rounded-xl text-gray-400 hover:text-white"><X size={18}/></button>
              </div>
              <div className="mb-4">
                <p className="text-[10px] font-black text-gray-500 mb-2 uppercase tracking-widest">Slippage Tolerance</p>
                <div className="flex gap-2">
                  {[0.1, 0.5, 1.0, 2.0].map(s => (
                    <button key={s} onClick={() => setSlippage(s)} className={`flex-1 py-2.5 rounded-xl text-xs font-black transition border ${slippage === s ? 'bg-primary text-black border-primary' : 'bg-white/5 text-gray-400 border-white/10 hover:border-white/20'}`}>
                      {s}%
                    </button>
                  ))}
                </div>
              </div>
              <div className="text-[10px] text-gray-600 font-bold text-center pt-2">Route: Jupiter v6 · RPC: Helius</div>
            </div>
          </motion.div>
        )}

        {/* ── History Modal ── */}
        {activeModal === 'history' && (
          <motion.div variants={fadeVars} initial="hidden" animate="visible" exit="exit" className="absolute inset-0 bg-black/90 backdrop-blur-md z-50 flex flex-col">
            <div className="flex items-center gap-3 px-5 pt-8 pb-4 shrink-0">
              <button onClick={() => { setActiveModal(null); setSelectedHistory(null); }} className="w-10 h-10 flex items-center justify-center bg-white/5 rounded-full"><X size={18} className="text-gray-400"/></button>
              <h2 className="text-lg font-black text-white">Swap History</h2>
            </div>
            <div className="flex-1 overflow-y-auto px-5 pb-10 space-y-3 scrollbar-hide">
              {historyList.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-gray-600">
                  <History size={40} className="mb-3 opacity-30"/>
                  <p className="font-bold text-sm">No swaps yet</p>
                </div>
              ) : historyList.map(h => (
                <div key={h.id} onClick={() => setSelectedHistory(h)} className="bg-white/5 rounded-2xl p-4 border border-white/5 cursor-pointer hover:border-white/10 transition">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-black text-white text-sm">{h.fromToken} → {h.toToken}</p>
                      <p className="text-[10px] text-gray-500 font-mono mt-1">{h.date}</p>
                    </div>
                    <span className={`text-[10px] font-black px-2 py-1 rounded-full ${h.status === 'Success' ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'}`}>{h.status}</span>
                  </div>
                  <div className="flex gap-3 mt-2 text-[10px] text-gray-400">
                    <span>{h.fromAmount} {h.fromToken}</span>
                    <span>→</span>
                    <span className="text-primary font-bold">{h.toAmount} {h.toToken}</span>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {/* ── Token Selector ── */}
        {(activeModal === 'selectPay' || activeModal === 'selectReceive') && (
          <motion.div variants={fadeVars} initial="hidden" animate="visible" exit="exit" className="absolute inset-0 bg-black/90 backdrop-blur-md z-50 flex flex-col">
            <div className="flex items-center gap-3 px-5 pt-8 pb-3 shrink-0">
              <button onClick={() => setActiveModal(null)} className="w-10 h-10 flex items-center justify-center bg-white/5 rounded-full"><X size={18} className="text-gray-400"/></button>
              <h2 className="text-base font-black text-white">Select Token</h2>
            </div>
            <div className="px-5 pb-3 shrink-0">
              <div className="flex items-center gap-2 bg-white/5 rounded-2xl px-4 py-3 border border-white/10">
                <Search size={16} className="text-gray-500 shrink-0"/>
                <input
                  value={searchQuery}
                  onChange={async e => {
                    const q = e.target.value;
                    setSearchQuery(q);
                    if (q.length > 30) {
                      const t = await handleAddCustomToken(q);
                      if (t) {
                        if (activeModal === 'selectPay') setPayToken(t);
                        else setReceiveToken(t);
                        setActiveModal(null); setSearchQuery('');
                      }
                    }
                  }}
                  placeholder="Search token or paste CA..."
                  className="flex-1 bg-transparent text-sm text-white placeholder-gray-600 outline-none font-mono"
                />
              </div>
            </div>
            <div className="flex-1 overflow-y-auto px-5 pb-10 space-y-2 scrollbar-hide">
              {filteredTokens.map(t => (
                <button key={t.mint} onClick={() => {
                  if (activeModal === 'selectPay') setPayToken(t);
                  else setReceiveToken(t);
                  setActiveModal(null); setSearchQuery('');
                }} className="w-full flex items-center gap-3 p-4 bg-white/5 rounded-2xl hover:bg-white/10 transition border border-white/5 hover:border-white/10">
                  <img src={t.logo} alt={t.symbol} className="w-10 h-10 rounded-full bg-white/10" onError={e => { (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${t.symbol}&background=random`; }} />
                  <div className="text-left flex-1">
                    <p className="font-black text-white text-sm">{t.symbol}</p>
                    <p className="text-[10px] text-gray-500">{t.name}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-black text-white">{t.balance.toFixed(4)}</p>
                    <p className="text-[10px] text-gray-500">${t.price.toLocaleString()}</p>
                  </div>
                </button>
              ))}
            </div>
          </motion.div>
        )}

        {/* ── Review Swap Modal ── */}
        {activeModal === 'review' && (
          <motion.div variants={fadeVars} initial="hidden" animate="visible" exit="exit" className="absolute inset-0 bg-black/80 backdrop-blur-md z-50 flex items-end">
            <div className="w-full bg-[#0F172A] rounded-t-[2rem] p-6 border-t border-white/10">
              <div className="flex justify-between items-center mb-5">
                <h3 className="text-base font-black text-white">Review Swap</h3>
                <button onClick={() => setActiveModal(null)} className="p-2 bg-white/5 rounded-xl text-gray-400 hover:text-white"><X size={18}/></button>
              </div>
              <div className="space-y-3 mb-6">
                <div className="flex justify-between items-center py-3 border-b border-white/5">
                  <span className="text-sm text-gray-400 font-bold">You Pay</span>
                  <span className="text-sm font-black text-white">{payAmount} {payToken.symbol}</span>
                </div>
                <div className="flex justify-between items-center py-3 border-b border-white/5">
                  <span className="text-sm text-gray-400 font-bold">You Receive</span>
                  <span className="text-sm font-black text-primary">{receiveAmount} {receiveToken.symbol}</span>
                </div>
                <div className="flex justify-between items-center py-2">
                  <span className="text-xs text-gray-500">Slippage</span>
                  <span className="text-xs font-bold text-white">{slippage}%</span>
                </div>
                {priceImpact !== null && (
                  <div className="flex justify-between items-center py-2">
                    <span className="text-xs text-gray-500">Price Impact</span>
                    <span className={`text-xs font-bold ${priceImpact > 3 ? 'text-red-400' : 'text-green-400'}`}>{priceImpact.toFixed(2)}%</span>
                  </div>
                )}
              </div>
              <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={executeSwap}
                disabled={isLoading}
                className="w-full py-4 bg-primary text-black font-black uppercase tracking-widest text-sm rounded-2xl hover:bg-yellow-400 shadow-lg shadow-primary/30 disabled:opacity-50"
              >
                {isLoading ? <Loader2 size={20} className="animate-spin mx-auto"/> : '⚡ Confirm Swap'}
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      </div>
    </div>
  );
};