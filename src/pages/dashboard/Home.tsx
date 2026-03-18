import React, { useEffect, useState, useRef } from 'react';
import { supabase } from '../../lib/supabase';
import { getBalance, sendSol } from '../../lib/solana';
import { BottomNav } from '../../components/layout/BottomNav';
import { MarketSection } from '../../components/dashboard/MarketSection';
import { WatchlistSection } from '../../components/dashboard/WatchlistSection';
import { TokenDetailModal } from '../../components/dashboard/TokenDetailModal';
import { 
  Bell, ArrowUpRight, ArrowDownLeft, Plus, Copy, X, 
  ChevronDown, Loader2, ShieldCheck, Fingerprint, 
  Delete, Wallet, Users, Gift, Target, Camera, 
  Zap, TrendingUp, TrendingDown, Info, Link as LinkIcon, 
  CreditCard, Smartphone, QrCode, Calculator, ExternalLink, 
  ShoppingBag, Globe, Trash2, Calendar, Eye, EyeOff, Lock, PiggyBank
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useNavigate, useSearchParams } from 'react-router-dom';
import QRCode from 'react-qr-code';
import jsQR from 'jsqr';

const Skeleton = ({ className }: { className: string }) => (
  <div className={`animate-pulse bg-white/5 rounded-xl ${className}`} />
);

const InteractiveChart = ({ color, trend }: { color: string, trend: number }) => {
  const [hoverX, setHoverX] = useState<number | null>(null);
  const points = Array.from({ length: 50 }, (_, i) => {
    const base = 50;
    const random = Math.random() * 20 - 10;
    const trendFactor = (i / 50) * (trend * 2);
    return base - random - trendFactor;
  });
  const width = 300;
  const height = 100;
  const pathD = `M 0 ${points[0]} ` + points.map((p, i) => `L ${(i / (points.length - 1)) * width} ${p}`).join(' ');
  const fillD = pathD + ` L ${width} ${height} L 0 ${height} Z`;

  return (
    <div className="relative h-32 w-full cursor-crosshair touch-none" 
         onMouseMove={(e) => { const rect = e.currentTarget.getBoundingClientRect(); setHoverX(e.clientX - rect.left); }}
         onMouseLeave={() => setHoverX(null)}
    >
      <svg width="100%" height="100%" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" className="overflow-visible">
        <defs><linearGradient id="chartFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={color} stopOpacity="0.2"/><stop offset="100%" stopColor={color} stopOpacity="0"/></linearGradient></defs>
        <path d={fillD} fill="url(#chartFill)" stroke="none" />
        <path d={pathD} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" vectorEffect="non-scaling-stroke"/>
        {hoverX !== null && (<line x1={(hoverX / window.innerWidth * (window.innerWidth < 500 ? 1.2 : 1)) * width} y1="0" x2={(hoverX / window.innerWidth * (window.innerWidth < 500 ? 1.2 : 1)) * width} y2={height} stroke="white" strokeWidth="1" strokeDasharray="4 4" opacity="0.5"/>)}
      </svg>
      {hoverX !== null && (<div className="absolute top-0 w-3 h-3 bg-white rounded-full shadow-[0_0_10px_white] pointer-events-none transform -translate-x-1/2" style={{ left: hoverX, top: points[Math.floor((hoverX / (window.innerWidth > 500 ? 500 : window.innerWidth)) * points.length)] || 0 }}></div>)}
    </div>
  );
};

const RunningTicker = () => {
  return (
    <div className="w-full overflow-hidden bg-black/30 py-2 mb-4 border-y border-white/5 rounded-xl">
      <motion.div 
        className="whitespace-nowrap flex gap-8"
        animate={{ x: [0, -1000] }}
        transition={{ repeat: Infinity, duration: 20, ease: "linear" }}
      >
        {[...Array(10)].map((_, i) => (
          <span key={i} className="text-[10px] text-purple-300 font-mono flex items-center gap-2">
            🎉 <b>user{Math.floor(Math.random()*9000)}...</b> received <span className="text-yellow-400 font-bold">100 $MCASH</span>
          </span>
        ))}
      </motion.div>
    </div>
  );
};

export const DashboardHome = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  
  const [profile, setProfile] = useState<any>(null);
  const [solBalance, setSolBalance] = useState<number>(0);
  const [currencyMode, setCurrencyMode] = useState<'SOL' | 'USD'>('SOL');
  
  const [marketData, setMarketData] = useState<any[]>([]);
  const [customTokens, setCustomTokens] = useState<any[]>([]); 
  const [transactions, setTransactions] = useState<any[]>([]);
  const [solPrice, setSolPrice] = useState(145);
  const [solChange24h, setSolChange24h] = useState<number>(0);
  const [showLoyaltyModal, setShowLoyaltyModal] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [hideBalance, setHideBalance] = useState(false);
  
  const [activeModal, setActiveModal] = useState<string | null>(null); 
  const [isAppLocked, setIsAppLocked] = useState(false);
  const [showNotif, setShowNotif] = useState(false);
  const [selectedCoin, setSelectedCoin] = useState<any>(null);

  // Friend list state
  const [friends, setFriends] = useState<any[]>([]);
  const [showFriendsModal, setShowFriendsModal] = useState(false);
  const [friendSearchQuery, setFriendSearchQuery] = useState('');
  const [friendSearchResult, setFriendSearchResult] = useState<any>(null);
  const [friendSearchLoading, setFriendSearchLoading] = useState(false);
  const [friendSearchError, setFriendSearchError] = useState('');
  const [selectedFriend, setSelectedFriend] = useState<any>(null);
  const [friendTransferAmount, setFriendTransferAmount] = useState('');
  const [isFriendTransfering, setIsFriendTransfering] = useState(false);
  const [friendTab, setFriendTab] = useState<'friends' | 'add' | 'requests'>('friends');
  const [friendRequests, setFriendRequests] = useState<any[]>([]);

  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [newTokenAddress, setNewTokenAddress] = useState('');
  const [isAddingToken, setIsAddingToken] = useState(false);
  const [sendMethod, setSendMethod] = useState<'address' | 'username'>('address');
  const [sendTarget, setSendTarget] = useState('');
  const [sendAmount, setSendAmount] = useState('');
  const [requestAmount, setRequestAmount] = useState('');
  const [isSending, setIsSending] = useState(false);

  const [budgetData, setBudgetData] = useState(() => {
    const saved = localStorage.getItem('monthly_budget');
    return saved ? JSON.parse(saved) : { limit: 1000, spent: 124, category: 'Daily', savings: 50 };
  });
  const [isEditingBudget, setIsEditingBudget] = useState(false);
  const [budgetTab, setBudgetTab] = useState<'spend' | 'save'>('save');

  const [stakedSol, setStakedSol] = useState<number>(0);
  const [stakeTab, setStakeTab] = useState<'stake' | 'unstake'>('stake');
  const [stakeAmount, setStakeAmount] = useState('');

  const [showScanner, setShowScanner] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // New Wallet Setup State
  const [showWalletSetup, setShowWalletSetup] = useState(false);
  const [importKeyInput, setImportKeyInput] = useState('');
  const [walletSetupLoading, setWalletSetupLoading] = useState(false);
  const [walletSetupError, setWalletSetupError] = useState('');

  useEffect(() => {
    fetchUserData();
    fetchMarketData();
    fetchHistory();
    const storedStake = localStorage.getItem('stakedSol');
    if (storedStake) setStakedSol(parseFloat(storedStake));
    const inv = setInterval(fetchMarketData, 15000); 
    return () => clearInterval(inv);
  }, []);

  // Fetch friends and requests periodically
  useEffect(() => {
    let inv: NodeJS.Timeout;
    if (profile?.id) {
      fetchFriendsAndRequests();
      inv = setInterval(fetchFriendsAndRequests, 10000); // refresh every 10s
    }
    return () => clearInterval(inv);
  }, [profile?.id]);

  const fetchFriendsAndRequests = async () => {
    if (!profile?.id) return;
    try {
      // 1. Fetch pending requests received by current user
      const { data: reqData } = await supabase
        .from('friend_requests')
        .select(`id, sender_id, status, profiles!friend_requests_sender_id_fkey(id, username, wallet_address)`)
        .eq('receiver_id', profile.id)
        .eq('status', 'pending');
        
      if (reqData) setFriendRequests(reqData);

      // 2. Fetch friends (where status is accepted, and user is either sender or receiver)
      const { data: accepted1 } = await supabase
        .from('friend_requests')
        .select(`profiles!friend_requests_receiver_id_fkey(id, username, wallet_address)`)
        .eq('sender_id', profile.id)
        .eq('status', 'accepted');
        
      const { data: accepted2 } = await supabase
        .from('friend_requests')
        .select(`profiles!friend_requests_sender_id_fkey(id, username, wallet_address)`)
        .eq('receiver_id', profile.id)
        .eq('status', 'accepted');

      const allFriends = [
        ...(accepted1 || []).map((r: any) => r.profiles),
        ...(accepted2 || []).map((r: any) => r.profiles)
      ];
      setFriends(allFriends);
    } catch (e) { console.error("Error fetching friends:", e); }
  };

  useEffect(() => {
    localStorage.setItem('monthly_budget', JSON.stringify(budgetData));
  }, [budgetData]);

  useEffect(() => {
    const u = searchParams.get('u');
    const a = searchParams.get('a');
    if (u && a) {
      setSendMethod('username');
      setSendTarget(u);
      setSendAmount(a);
      setActiveModal('send');
    }
  }, [searchParams]);

  const toggleCurrency = () => {
    setCurrencyMode(prev => prev === 'SOL' ? 'USD' : 'SOL');
  };

  const displayBalance = currencyMode === 'SOL' 
    ? solBalance.toFixed(4) 
    : (solBalance * solPrice).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const getBudgetPeriod = () => {
      const date = new Date();
      const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      const currentMonth = monthNames[date.getMonth()];
      const year = date.getFullYear();
      const lastDay = new Date(year, date.getMonth() + 1, 0).getDate();
      return `1 ${currentMonth} - ${lastDay} ${currentMonth} ${year}`;
  };

  const getDailySafeSpend = () => {
    const today = new Date();
    const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
    const daysLeft = lastDay - today.getDate();
    const remaining = budgetData.limit - budgetData.spent;
    return daysLeft > 0 ? (remaining / daysLeft).toFixed(2) : remaining.toFixed(2);
  };

  const fetchUserData = async () => {
    setIsLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data } = await supabase.from('profiles').select('*').eq('id', user.id).single();
      setProfile(data);
      
      const sessionKey = `magic_session_${user.id}`;
      const isSessionActive = sessionStorage.getItem(sessionKey);

      if (data?.transaction_pin && !isSessionActive) {
         setIsAppLocked(true);
      }
      
      const localSk = localStorage.getItem('mc_sk');
      if (!localSk && data?.wallet_sk) {
        // User changed devices — restore private key from Supabase seamlessly
        localStorage.setItem('mc_sk', data.wallet_sk);
        setSolBalance(await getBalance(data.wallet_address));
      } else if (!localSk && !data?.wallet_address) {
        // Brand new user with no wallet
        setShowWalletSetup(true);
      } else if (data?.wallet_address) {
        // Normal load
        setSolBalance(await getBalance(data.wallet_address));
      }
      
      const userTokens = JSON.parse(localStorage.getItem(`customTokens_${user.id}`) || '[]');
      setCustomTokens(userTokens);

      // Load friends
      const storedFriends = localStorage.getItem(`friends_${user.id}`);
      if (storedFriends) setFriends(JSON.parse(storedFriends));
    } else {
      await supabase.auth.signOut();
      navigate('/login');
    }
    setIsLoading(false);
  };

  const handleGenerateWallet = async () => {
    if (!profile?.id) return;
    setWalletSetupLoading(true);
    setWalletSetupError('');
    try {
      const { Keypair } = await import('@solana/web3.js');
      const kp = Keypair.generate();
      const pubKey = kp.publicKey.toBase58();
      const secretRaw = Array.from(kp.secretKey);
      
      const { error } = await supabase.from('profiles').update({ 
        wallet_address: pubKey, 
        wallet_sk: JSON.stringify(secretRaw) 
      }).eq('id', profile.id);
      if (error) throw error;

      localStorage.setItem('mc_sk', JSON.stringify(secretRaw));
      setShowWalletSetup(false);
      fetchUserData();
      alert("New wallet generated successfully!");
    } catch (e: any) {
      setWalletSetupError(e.message || "Failed to generate wallet");
    }
    setWalletSetupLoading(false);
  };

  const handleImportWallet = async () => {
    if (!importKeyInput.trim() || !profile?.id) return;
    setWalletSetupLoading(true);
    setWalletSetupError('');
    try {
      const { Keypair } = await import('@solana/web3.js');
      let secretKey: Uint8Array;
      
      // Try to parse as JSON Array string first, then fallback to base58 raw string decode
      try {
        const parsed = JSON.parse(importKeyInput);
        if (Array.isArray(parsed)) {
          secretKey = Uint8Array.from(parsed);
        } else {
          throw new Error("Invalid JSON array");
        }
      } catch (e) {
        const bs58 = (await import('bs58')).default;
        secretKey = bs58.decode(importKeyInput.trim());
      }
      
      const kp = Keypair.fromSecretKey(secretKey);
      const pubKey = kp.publicKey.toBase58();
      
      const secretStr = JSON.stringify(Array.from(secretKey));
      const { error } = await supabase.from('profiles').update({ 
        wallet_address: pubKey, 
        wallet_sk: secretStr 
      }).eq('id', profile.id);
      
      if (error) throw error;

      localStorage.setItem('mc_sk', secretStr);
      setShowWalletSetup(false);
      setImportKeyInput('');
      fetchUserData();
      alert("Wallet imported successfully!");
    } catch (e: any) {
      setWalletSetupError("Invalid Private Key format. Use Base58 string or JSON Array.");
    }
    setWalletSetupLoading(false);
  };

  const handleSearchFriend = async () => {
    if (!friendSearchQuery.trim()) return;
    setFriendSearchLoading(true);
    setFriendSearchError('');
    setFriendSearchResult(null);
    try {
      const { data } = await supabase
        .from('profiles')
        .select('id, username, wallet_address')
        .ilike('username', friendSearchQuery.trim())
        .single();
      if (data) {
        if (data.id === profile?.id) {
          setFriendSearchError('That is you!');
        } else if (friends.some((f: any) => f.id === data.id)) {
          setFriendSearchError('Already in your friend list');
        } else {
          setFriendSearchResult(data);
        }
      } else {
        setFriendSearchError('User not found');
      }
    } catch {
      setFriendSearchError('User not found');
    }
    setFriendSearchLoading(false);
  };

  const handleSendFriendRequest = async () => {
    if (!friendSearchResult || !profile?.id) return;
    try {
      const { error } = await supabase
        .from('friend_requests')
        .insert([{ sender_id: profile.id, receiver_id: friendSearchResult.id, status: 'pending' }]);
      if (error) {
        if (error.code === '23505') setFriendSearchError('Request already sent!');
        else setFriendSearchError('Failed to send request');
      } else {
        alert(`Friend request sent to @${friendSearchResult.username}!`);
        setFriendSearchResult(null);
        setFriendSearchQuery('');
      }
    } catch (e) {
      setFriendSearchError('Error sending request');
    }
  };

  const handleAcceptRequest = async (requestId: string) => {
    try {
      await supabase.from('friend_requests').update({ status: 'accepted' }).eq('id', requestId);
      fetchFriendsAndRequests();
    } catch (e) { console.error(e); }
  };

  const handleIgnoreRequest = async (requestId: string) => {
    try {
      await supabase.from('friend_requests').update({ status: 'ignored' }).eq('id', requestId);
      fetchFriendsAndRequests();
    } catch (e) { console.error(e); }
  };

  const handleRemoveFriend = async (friendId: string) => {
    if(!profile?.id) return;
    try {
      // Delete the relation representing the friendship
      await supabase.from('friend_requests')
        .delete()
        .or(`and(sender_id.eq.${profile.id},receiver_id.eq.${friendId}),and(sender_id.eq.${friendId},receiver_id.eq.${profile.id})`);
      fetchFriendsAndRequests();
    } catch (e) { console.error(e); }
  };

  const handleFriendTransfer = async () => {
    if (!selectedFriend?.wallet_address || !friendTransferAmount) return;
    setIsFriendTransfering(true);
    const res = await sendSol(selectedFriend.wallet_address, parseFloat(friendTransferAmount));
    if (res.success) {
      await supabase.from('transactions').insert([{ 
        user_id: profile.id, type: 'Send', amount: parseFloat(friendTransferAmount), 
        recipient: selectedFriend.wallet_address, signature: res.signature || 'tx', status: 'Confirmed' 
      }]);
      playSuccessSound();
      alert(`Sent ${friendTransferAmount} SOL to @${selectedFriend.username}!`);
      setSelectedFriend(null);
      setFriendTransferAmount('');
      fetchUserData(); fetchHistory();
    } else {
      alert(res.error);
    }
    setIsFriendTransfering(false);
  };

  const fetchMarketData = async () => {
    try {
      let data = [];
      // To prevent Vite from serving index.html on 404s and crashing the JSON parser, we skip the local API check entirely if it's not implemented, or we handle the content-type carefully.
      const fallbackRes = await fetch('https://api.coincap.io/v2/assets?limit=5');
      
      if (!fallbackRes.ok) throw new Error("CoinCap API failed");
      
      const fallbackJson = await fallbackRes.json();
      data = fallbackJson.data || [];
      
      if (Array.isArray(data)) {
        const mapped = data.map((coin: any) => ({
          id: coin.id,
          name: coin.name,
          symbol: coin.symbol,
          priceUsd: coin.quote?.USD?.price || coin.priceUsd,
          changePercent24Hr: coin.quote?.USD?.percent_change_24h || coin.changePercent24Hr,
          marketCapUsd: coin.quote?.USD?.market_cap || coin.marketCapUsd,
          volumeUsd24Hr: coin.quote?.USD?.volume_24h || coin.volumeUsd24Hr,
          icon: `https://assets.coincap.io/assets/icons/${coin.symbol.toLowerCase()}@2x.png`
        }));
        setMarketData(mapped);
        const sol = mapped.find((c: any) => c.symbol === 'SOL');
        if (sol) {
          setSolPrice(parseFloat(sol.priceUsd));
          setSolChange24h(parseFloat(sol.changePercent24Hr || '0'));
        }
      }
    } catch (e) { console.error("Market Error", e); }
  };

  const fetchHistory = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if(user) {
        const { data } = await supabase.from('transactions').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(5);
        if (data) setTransactions(data);
    }
  };

  const handleAddToken = (token: any) => {
    if (!profile?.id) return;
    const newArr = [...customTokens, token];
    setCustomTokens(newArr);
    localStorage.setItem(`customTokens_${profile.id}`, JSON.stringify(newArr));
  };

  const handleDeleteToken = (tokenId: string) => {
    const newArr = customTokens.filter(t => t.id !== tokenId);
    setCustomTokens(newArr);
    if (profile?.id) localStorage.setItem(`customTokens_${profile.id}`, JSON.stringify(newArr));
    setSelectedCoin(null);
  };

  const handleStake = async () => {
      const amount = parseFloat(stakeAmount);
      if (!amount || amount <= 0) return;
      if (stakeTab === 'stake') {
          if (amount > solBalance) return alert("Insufficient Balance");
          setSolBalance(prev => prev - amount);
          setStakedSol(prev => { const newVal = prev + amount; localStorage.setItem('stakedSol', newVal.toString()); return newVal; });
          playSuccessSound();
          alert(`Staked ${amount} SOL!`);
      } else {
          if (amount > stakedSol) return alert("Insufficient Staked Balance");
          setStakedSol(prev => { const newVal = prev - amount; localStorage.setItem('stakedSol', newVal.toString()); return newVal; });
          setSolBalance(prev => prev + amount);
          playSuccessSound();
          alert(`Unstaked ${amount} SOL!`);
      }
      setActiveModal(null); setStakeAmount('');
  };

  const handleSend = async () => {
    if (!sendTarget || !sendAmount) return;
    setIsSending(true);
    let targetAddr = sendTarget;
    if (sendMethod === 'username') {
      const { data } = await supabase.from('profiles').select('wallet_address').ilike('username', sendTarget).single();
      if (!data) { setIsSending(false); return alert("Username not found"); }
      targetAddr = data.wallet_address;
    }
    const res = await sendSol(targetAddr, parseFloat(sendAmount));
    if (res.success) { 
        await supabase.from('transactions').insert([{ user_id: profile.id, type: 'Send', amount: parseFloat(sendAmount), recipient: targetAddr, signature: res.signature || 'tx', status: 'Confirmed' }]);
        playSuccessSound();
        alert("Sent!"); setActiveModal(null); fetchUserData(); fetchHistory();
    } else { alert(res.error); }
    setIsSending(false);
  };

  const handlePinInput = (num: string) => {
    if (num === 'del') { setPinInput(p => p.slice(0, -1)); setPinError(''); }
    else if (pinInput.length < 6) {
        const n = pinInput + num;
        setPinInput(n);
        if (n.length === 6) {
            if (n === profile?.transaction_pin) { 
               setIsAppLocked(false); 
               if(profile?.id) sessionStorage.setItem(`magic_session_${profile.id}`, 'active');
               setPinInput(''); 
            }
            else { setPinError('Incorrect PIN'); setPinInput(''); setTimeout(() => setPinInput(''), 500); }
        }
    }
  };

  const copyText = (t: string) => { if(t) { navigator.clipboard.writeText(t); alert("Copied!"); }};
  
  const startCamera = async () => {
    setShowScanner(true);
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        if (videoRef.current) { videoRef.current.srcObject = stream; videoRef.current.play(); requestAnimationFrame(scanQRCode); }
    } catch (e) { alert("Camera Error"); setShowScanner(false); }
  };
  const scanQRCode = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    if (ctx && videoRef.current.readyState === videoRef.current.HAVE_ENOUGH_DATA) {
        canvasRef.current.height = videoRef.current.videoHeight;
        canvasRef.current.width = videoRef.current.videoWidth;
        ctx.drawImage(videoRef.current, 0, 0, canvasRef.current.width, canvasRef.current.height);
        const code = jsQR(ctx.getImageData(0, 0, canvasRef.current.width, canvasRef.current.height).data, canvasRef.current.width, canvasRef.current.height);
        if (code) { setSendTarget(code.data.replace('solana:', '')); stopCamera(); } else if (showScanner) requestAnimationFrame(scanQRCode);
    }
  };
  const stopCamera = () => { if (videoRef.current?.srcObject) (videoRef.current.srcObject as MediaStream).getTracks().forEach(t => t.stop()); setShowScanner(false); };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.1 } }
  };
  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: { y: 0, opacity: 1, transition: { type: "spring", stiffness: 100 } }
  };

  const playSuccessSound = () => {
    const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2013/2013-preview.mp3');
    audio.volume = 0.5;
    audio.play().catch(() => {});
  };

  const TIERS = [
    { name: 'Bronze', minBal: 0, maxBal: 1, color: 'text-orange-400', bg: 'bg-orange-500/20', border: 'border-orange-500/30', icon: '🥉', perks: ['Basic swap access', 'Market watchlist', 'Send & Receive SOL'], fee: '0.3%' },
    { name: 'Silver', minBal: 1, maxBal: 10, color: 'text-gray-300', bg: 'bg-gray-500/20', border: 'border-gray-500/30', icon: '🥈', perks: ['Priority swap routing', 'Magic Connect contacts', 'QR code payments', 'Lower swap fee'], fee: '0.25%' },
    { name: 'Gold', minBal: 10, maxBal: 100, color: 'text-yellow-400', bg: 'bg-yellow-500/20', border: 'border-yellow-500/30', icon: '🥇', perks: ['All Silver perks', 'Staking rewards boost', 'Pump.fun early access', 'Lower swap fee'], fee: '0.2%' },
    { name: 'Whale', minBal: 100, maxBal: Infinity, color: 'text-purple-400', bg: 'bg-purple-500/20', border: 'border-purple-500/30', icon: '🐋', perks: ['All Gold perks', 'VIP support', 'Exclusive airdrops', 'Lowest fee'], fee: '0.1%' },
  ];

  const getTier = (bal: number) => {
    return TIERS.find(t => bal >= t.minBal && bal < t.maxBal) || TIERS[0];
  };

  const tier = getTier(solBalance);
  const nextTier = TIERS[TIERS.indexOf(tier) + 1] || null;

  // Real computed values (no dummy data)
  const gasSavedSol = transactions.filter((tx: any) => tx.type === 'Swap').length * 0.00025;
  const topPerformer = marketData.length > 0
    ? marketData.reduce((best: any, c: any) => parseFloat(c.changePercent24Hr) > parseFloat(best.changePercent24Hr) ? c : best, marketData[0])
    : null;

  return (
    <div className="h-screen w-full bg-black text-white flex justify-center font-sans selection:bg-primary/30">
      <div className="w-full max-w-md h-full bg-[#020617] overflow-hidden flex flex-col relative shadow-[0_0_50px_rgba(0,0,0,0.5)] border-x border-white/5">
        <header className="px-6 pt-6 pb-2 flex justify-between items-center z-20 shrink-0 backdrop-blur-md bg-[#020617]/80 sticky top-0">
        <div className="flex items-center gap-3">
            <motion.div 
               whileHover={{ scale: 1.1, rotate: 5 }}
               className="relative w-10 h-10 bg-white/5 rounded-full flex items-center justify-center border border-white/10 overflow-hidden shadow-lg cursor-pointer"
            >
                 <img 
                    src="/logo.png" 
                    alt="Logo" 
                    className="w-full h-full object-cover"
                    onError={(e: any) => {
                        e.target.style.display = 'none';
                        const initial = profile?.username ? profile.username.charAt(0).toUpperCase() : 'M';
                        e.target.parentNode.innerHTML = `<div class="w-full h-full flex items-center justify-center text-primary font-black italic text-lg">${initial}</div>`;
                    }}
                 />
            </motion.div>
            <div>
                <div className="flex items-center gap-2">
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Welcome Back</p>
                    <motion.span 
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      onClick={() => setShowLoyaltyModal(true)}
                      className={`text-[8px] font-black px-1.5 py-0.5 rounded ${tier.bg} ${tier.color} border ${tier.border} uppercase tracking-tighter cursor-pointer hover:opacity-80 transition`}
                      title="View Loyalty Levels"
                    >
                      {tier.icon} {tier.name}
                    </motion.span>
                </div>
                <h2 className="text-sm font-black text-white">{profile?.username || 'Loading...'}</h2>
            </div>
        </div>
        <div className="relative flex items-center gap-3">
             <button onClick={() => setHideBalance(!hideBalance)} className="p-2 rounded-full hover:bg-white/5 text-gray-400 transition">
                {hideBalance ? <EyeOff size={20}/> : <Eye size={20}/>}
             </button>
            <button onClick={() => setShowNotif(!showNotif)} className="p-2.5 bg-white/5 rounded-xl border border-white/10 relative hover:bg-white/10 transition">
                <Bell size={20} className="text-gray-300"/>
                <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border border-[#050B14]"></span>
            </button>
            <AnimatePresence>
                {showNotif && (
                    <motion.div initial={{opacity:0, y:-10, scale:0.95}} animate={{opacity:1, y:0, scale:1}} exit={{opacity:0, scale:0.95}} className="absolute top-14 right-0 w-80 bg-[#1E293B] border border-white/10 rounded-2xl p-5 shadow-2xl z-50 origin-top-right">
                        <div className="flex justify-between items-center mb-4 border-b border-white/5 pb-2">
                            <h4 className="text-xs font-bold text-white uppercase tracking-wider">Updates</h4>
                            <button className="text-[10px] text-primary hover:underline" onClick={() => setShowNotif(false)}>Close</button>
                        </div>
                        <div className="flex gap-4 items-start p-3 bg-black/20 rounded-xl hover:bg-black/30 transition cursor-pointer">
                            <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary mt-1 shrink-0"><Info size={16}/></div>
                            <div>
                                <p className="text-sm font-bold text-white">System Upgrade v2.0</p>
                                <p className="text-xs text-gray-400 mt-1 leading-relaxed">
                                    We've upgraded our core engine. Enjoy faster swaps, cleaner UI, and enhanced security.
                                </p>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
      </header>

      <motion.div variants={containerVariants} initial="hidden" animate="visible" className="flex-1 overflow-y-auto pb-32 px-6 pt-4 scrollbar-hide space-y-6">
        
        {isLoading ? (
            <Skeleton className="h-64 w-full rounded-[2.5rem]" />
        ) : (
        <motion.section variants={itemVariants} className="relative group text-center mt-4 mb-2 w-full flex flex-col items-center">
            <p className="text-[10px] font-bold text-gray-500 uppercase tracking-[0.2em] mb-2">Total Balance</p>
            
            <div 
                onClick={toggleCurrency} 
                className="flex items-center justify-center cursor-pointer group relative active:scale-95 transition-transform w-full"
            >
                <h1 className={`text-5xl font-black tracking-tight text-white drop-shadow-2xl ${hideBalance ? 'blur-md opacity-50 select-none' : ''} flex items-center justify-center gap-1 transition-all duration-300`}>
                    {hideBalance ? '****' : (
                        <>
                            {currencyMode === 'USD' && <span className="text-green-400 text-3xl font-sans">$</span>}
                            {displayBalance}
                            {currencyMode === 'SOL' && <span className="text-primary text-xl font-bold mt-1">SOL</span>}
                        </>
                    )}
                </h1>
                <p className="text-[10px] font-bold text-gray-500 mt-2 opacity-0 group-hover:opacity-100 transition-opacity absolute -bottom-6 left-0 right-0 text-center">
                    Click to switch unit
                </p>
            </div>

            <div className="flex justify-center items-center gap-2 mt-4">
                <div className="text-[10px] font-bold text-gray-400 flex items-center gap-1 bg-[#0F172A] px-3 py-1 rounded-full border border-white/5">
                    1 SOL = ${solPrice.toFixed(2)}
                </div>
                <div className={`px-3 py-1 rounded-full text-[10px] font-bold flex items-center gap-1 ${
                  solChange24h >= 0 ? 'bg-green-500/10 text-green-400 border border-green-500/20' 
                  : 'bg-red-500/10 text-red-400 border border-red-500/20'
                }`}>
                    {solChange24h >= 0 ? <TrendingUp size={12}/> : <TrendingDown size={12}/>} 
                    {solChange24h >= 0 ? '+' : ''}{solChange24h.toFixed(2)}%
                </div>
            </div>
        </motion.section>
        )}

        {/* Your Daily Summary Section */}
        <motion.section variants={itemVariants} className="overflow-x-auto scrollbar-hide -mx-6 px-6">
          <div className="flex gap-3 min-w-max pb-2">
            <div className="bg-[#0F172A] p-4 rounded-[1.5rem] border border-white/5 min-w-[130px]">
              <p className="text-[8px] font-black text-gray-500 uppercase tracking-widest mb-1">Safe to Spend</p>
              <h4 className="text-base font-black text-white">${getDailySafeSpend()}</h4>
            </div>
            <div className="bg-[#0F172A] p-4 rounded-[1.5rem] border border-white/5 min-w-[130px]">
              <p className="text-[8px] font-black text-gray-500 uppercase tracking-widest mb-1">Gas Saved</p>
              <h4 className="text-base font-black text-emerald-400">{gasSavedSol > 0 ? `${gasSavedSol.toFixed(5)} SOL` : '–'}</h4>
            </div>
            <div className="bg-[#0F172A] p-4 rounded-[1.5rem] border border-white/5 min-w-[130px]">
              <p className="text-[8px] font-black text-gray-500 uppercase tracking-widest mb-1">Top 24H</p>
              <h4 className="text-base font-black text-primary">{topPerformer ? `$${topPerformer.symbol}` : '–'}</h4>
            </div>
          </div>
        </motion.section>

        <motion.section variants={itemVariants} className="grid grid-cols-4 gap-4">
            {[
                {id:'send', icon:<ArrowUpRight size={20}/>, label:'Send', color:'bg-blue-500'},
                {id:'receive', icon:<ArrowDownLeft size={20}/>, label:'Receive', color:'bg-green-500'},
                {id:'request', icon:<QrCode size={20}/>, label:'Scan', color:'bg-purple-500'},
                {id:'buy', icon:<CreditCard size={20}/>, label:'Buy', color:'bg-orange-500'}
            ].map((act) => (
                <motion.button 
                    key={act.id} 
                    onClick={() => setActiveModal(act.id)} 
                    whileHover={{ scale: 1.05, y: -2 }}
                    whileTap={{ scale: 0.95 }}
                    className="flex flex-col items-center gap-2 group focus:outline-none"
                >
                    <div className={`w-14 h-14 ${act.color} rounded-[1.2rem] flex items-center justify-center text-white shadow-lg shadow-black/50 group-hover:shadow-primary/20 transition-all border border-white/10`}>
                        {act.icon}
                    </div>
                    <span className="text-[10px] font-bold text-gray-400 group-hover:text-white transition">{act.label}</span>
                </motion.button>
            ))}
        </motion.section>

        {/* Magic Connect - Friend List */}
        <motion.section variants={itemVariants} className="space-y-3">
          <div className="flex justify-between items-center px-1">
            <h3 className="text-[10px] font-black text-gray-500 uppercase tracking-widest flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 bg-primary rounded-full animate-pulse inline-block" />
              Magic Connect
            </h3>
            <button onClick={() => setShowFriendsModal(true)} className="text-[10px] text-primary font-bold hover:underline">
              Manage Friends
            </button>
          </div>
          <div className="flex gap-4 overflow-x-auto scrollbar-hide pb-2">
            {friends.length > 0 ? friends.map((friend: any, i: number) => (
              <motion.div
                key={friend.id || i}
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => { setSelectedFriend(friend); setShowFriendsModal(true); }}
                className="flex flex-col items-center gap-1 cursor-pointer shrink-0"
              >
                <div className="w-12 h-12 rounded-full border-2 border-primary/40 bg-primary/10 flex items-center justify-center text-primary font-black text-lg shadow-[0_0_10px_rgba(250,204,21,0.15)]">
                  {friend.username?.charAt(0)?.toUpperCase() || '?'}
                </div>
                <span className="text-[8px] font-bold text-gray-400 truncate w-12 text-center">@{friend.username?.slice(0, 6)}</span>
              </motion.div>
            )) : (
              <div className="text-xs text-gray-600 font-bold py-2">No friends yet — tap Manage Friends to add</div>
            )}
            <motion.div
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={() => setShowFriendsModal(true)}
              className="flex flex-col items-center gap-1 cursor-pointer shrink-0"
            >
              <div className="w-12 h-12 rounded-full border border-dashed border-white/20 bg-white/5 flex items-center justify-center text-gray-500 hover:border-primary/50 hover:text-primary transition">
                <Plus size={20} />
              </div>
              <span className="text-[8px] font-bold text-gray-500">Add</span>
            </motion.div>
          </div>
        </motion.section>



        <motion.section variants={itemVariants} className="grid grid-cols-2 gap-4">
            <motion.div 
                onClick={() => setActiveModal('budget')} 
                whileHover={{ scale: 1.02, backgroundColor: '#1E293B' }}
                whileTap={{ scale: 0.98 }}
                className="bg-[#0F172A] p-5 rounded-[1.5rem] border border-white/5 relative overflow-hidden cursor-pointer transition group"
            >
                <div className="flex justify-between items-start mb-4">
                    <div className="w-10 h-10 bg-pink-500/10 rounded-full flex items-center justify-center text-pink-500 border border-pink-500/20 shadow-[0_0_15px_rgba(236,72,153,0.1)]">
                        <Target size={20} />
                    </div>
                    <div className="text-right">
                        <h3 className="font-bold text-xs text-white">Budget & Safe</h3>
                        <p className="text-[10px] text-gray-400">Manage limits</p>
                    </div>
                </div>
                <div className="space-y-1">
                    <p className="text-[10px] text-gray-500 font-bold uppercase">Spending Limit</p>
                    <h3 className="text-xl font-black text-white">${budgetData.limit}</h3>
                </div>
                <div className="absolute bottom-0 left-0 w-full h-1 bg-gray-800">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min((budgetData.spent/budgetData.limit)*100, 100)}%` }}
                      className="h-full bg-pink-500 transition-all duration-1000"
                    />
                </div>
            </motion.div>

            <motion.div 
                onClick={() => setActiveModal('staking')} 
                whileHover={{ scale: 1.02, backgroundColor: '#1E293B' }}
                whileTap={{ scale: 0.98 }}
                className="bg-[#0F172A] p-5 rounded-[1.5rem] border border-white/5 relative overflow-hidden cursor-pointer transition group"
            >
                <div className="flex justify-between items-start mb-4">
                    <div className="w-10 h-10 bg-emerald-500/10 rounded-full flex items-center justify-center text-emerald-500 border border-emerald-500/20 shadow-[0_0_15px_rgba(16,185,129,0.1)]">
                        <Zap size={20} />
                    </div>
                    <div className="text-right">
                        <h3 className="font-bold text-xs text-white">Native Staking</h3>
                        <p className="text-[10px] text-gray-400">Earn passive</p>
                    </div>
                </div>
                <div className="space-y-1">
                    <p className="text-[10px] text-gray-500 font-bold uppercase">Current APY</p>
                    <h3 className="text-xl font-black text-white">7.8% <span className="text-xs text-emerald-500">+Rewards</span></h3>
                </div>
            </motion.div>
        </motion.section>

        <motion.section 
            variants={itemVariants} 
            onClick={() => setActiveModal('referral')} 
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="relative overflow-hidden rounded-[1.5rem] bg-gradient-to-r from-yellow-400 to-orange-500 p-5 shadow-lg cursor-pointer transition border border-white/10 group"
        >
            <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-20 mix-blend-overlay"></div>
            
            <div className="relative z-10 flex justify-between items-center mb-3">
                <div>
                    <h3 className="font-black text-lg text-[#020617] leading-tight">INVITE & EARN <br/> $MCASH</h3>
                    <div className="inline-flex items-center gap-1 mt-1 bg-[#020617]/10 px-2 py-0.5 rounded-full border border-[#020617]/5">
                        <Users size={12} className="text-[#020617]"/>
                        <span className="text-[10px] font-bold text-[#020617]">Community Program</span>
                    </div>
                </div>
                <div className="w-12 h-12 bg-[#020617]/10 rounded-full flex items-center justify-center backdrop-blur-sm border border-[#020617]/10 group-hover:scale-110 transition-transform">
                    <Gift size={24} className="text-[#020617]"/>
                </div>
            </div>

            <div className="bg-[#020617]/10 rounded-xl overflow-hidden py-2 px-3 relative border border-[#020617]/5">
                <motion.div 
                    className="whitespace-nowrap flex gap-8 text-[#020617] text-[10px] font-black uppercase tracking-widest"
                    animate={{ x: [0, -200] }}
                    transition={{ repeat: Infinity, duration: 8, ease: "linear" }}
                >
                    <span>Get 50 $MCASH per invite</span>
                    <span>•</span>
                    <span>Limited Time Offer</span>
                    <span>•</span>
                    <span>Join the Revolution</span>
                    <span>•</span>
                    <span>Get 50 $MCASH per invite</span>
                </motion.div>
            </div>
        </motion.section>

        {/* Improved Transaction History with Categorization */}
        <motion.section variants={itemVariants} className="space-y-4">
          <div className="flex justify-between items-center px-1">
            <h3 className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Recent Activity</h3>
            <span className="text-[10px] text-primary font-bold cursor-pointer hover:underline">Full History</span>
          </div>
          <div className="space-y-3">
            {transactions.length > 0 ? transactions.map((tx, idx) => (
              <motion.div 
                key={idx} 
                whileHover={{ x: 5, backgroundColor: 'rgba(255,255,255,0.03)' }}
                className="flex items-center justify-between p-4 bg-white/5 rounded-2xl border border-white/5 transition-colors"
              >
                <div className="flex items-center gap-4">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                    tx.type === 'Send' ? 'bg-blue-500/20 text-blue-400' : 
                    tx.type === 'Swap' ? 'bg-purple-500/20 text-purple-400' : 
                    'bg-green-500/20 text-green-400'
                  }`}>
                    {tx.type === 'Send' ? <ArrowUpRight size={18}/> : 
                     tx.type === 'Swap' ? <Smartphone size={18}/> : 
                     <ArrowDownLeft size={18}/>}
                  </div>
                  <div>
                    <h4 className="text-xs font-black text-white">{tx.type}</h4>
                    <p className="text-[10px] text-gray-500 font-medium">To: {tx.recipient?.slice(0, 4)}...{tx.recipient?.slice(-4)}</p>
                  </div>
                </div>
                <div className="text-right">
                  <h4 className={`text-xs font-black ${tx.type === 'Send' ? 'text-red-400' : 'text-green-400'}`}>
                    {tx.type === 'Send' ? '-' : '+'}{tx.amount} SOL
                  </h4>
                  <p className="text-[10px] text-gray-600">Success</p>
                </div>
              </motion.div>
            )) : (
              <div className="p-8 text-center bg-white/5 rounded-2xl border border-dashed border-white/10">
                <Calendar size={24} className="mx-auto text-gray-700 mb-2" />
                <p className="text-xs text-gray-500 font-bold">No transactions yet</p>
              </div>
            )}
          </div>
        </motion.section>

        <motion.div variants={itemVariants}>
            <MarketSection 
              marketData={marketData} 
              isLoading={isLoading} 
              onSelect={(c) => setSelectedCoin({...c, priceUsd: c.priceUsd || '0', change24h: parseFloat(c.changePercent24Hr || '0')})} 
              solPrice={solPrice} 
            />
        </motion.div>
        
        <motion.div variants={itemVariants}>
            <WatchlistSection 
              tokens={customTokens} 
              onAdd={handleAddToken} 
              onRemove={handleDeleteToken} 
              onSelect={(c) => setSelectedCoin(c)}
              solPrice={solPrice} 
            />
        </motion.div>

        <div className="h-8"></div>
      </motion.div>

      <BottomNav />

      <AnimatePresence>
        {isAppLocked && (
           <div className="fixed inset-0 z-[1000] flex items-end justify-center bg-black/80 backdrop-blur-xl">
              <motion.div initial={{y:300}} animate={{y:0}} exit={{y:300}} className="bg-[#020617] w-full max-w-sm rounded-t-[2.5rem] sm:rounded-[2.5rem] p-8 border-t border-white/10 relative shadow-2xl mb-0 sm:mb-20">
                 <div className="flex flex-col items-center mb-8">
                     <div className="w-16 h-16 bg-white/5 rounded-3xl flex items-center justify-center mb-4 border border-white/5 shadow-inner"><Lock className="text-white" size={28}/></div>
                     <h3 className="text-xl font-black text-white">Welcome Back</h3>
                     <p className="text-xs text-gray-500 mt-1 font-medium">Enter PIN to unlock session</p>
                     <div className="flex gap-4 mt-8">
                         {[0,1,2,3,4,5].map(i => (
                             <div key={i} className={`w-3 h-3 rounded-full transition-all duration-300 ${pinInput.length > i ? 'bg-primary scale-110 shadow-[0_0_10px_#facc15]' : 'bg-gray-800'}`}></div>
                         ))}
                     </div>
                     {pinError && <p className="text-red-500 text-xs font-bold mt-4 animate-bounce">{pinError}</p>}
                 </div>
                 <div className="grid grid-cols-3 gap-y-4 gap-x-8 px-4">
                    {[1,2,3,4,5,6,7,8,9].map(n => (<button key={n} onClick={() => handlePinInput(n.toString())} className="h-16 text-2xl font-bold hover:bg-white/5 rounded-2xl text-white transition">{n}</button>))}
                    <div className="h-16"></div>
                    <button onClick={() => handlePinInput('0')} className="h-16 text-2xl font-bold hover:bg-white/5 rounded-2xl text-white transition">0</button>
                    <button onClick={() => handlePinInput('del')} className="flex justify-center items-center text-red-500 hover:bg-red-500/10 rounded-2xl transition"><Delete size={24}/></button>
                 </div>
              </motion.div>
           </div>
        )}

        {activeModal === 'buy' && (
           <div className="fixed inset-0 z-[100] bg-[#020617] flex flex-col">
              <header className="p-6 flex justify-between items-center border-b border-white/10"><div className="flex items-center gap-3"><CreditCard className="text-amber-500"/><h3 className="text-xl font-black">MoonPay Buy</h3></div><button onClick={() => setActiveModal(null)} className="p-2 bg-white/5 rounded-full"><X/></button></header>
              <iframe src={`https://buy.moonpay.com?apiKey=pk_test_123&currencyCode=sol&walletAddress=${profile?.wallet_address}&colorCode=%237C3AED`} className="flex-1 w-full border-none bg-white" allow="camera;payment"/>
           </div>
        )}

        {activeModal === 'referral' && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/80 backdrop-blur-md">
            <motion.div initial={{scale:0.9}} animate={{scale:1}} className="bg-[#0F172A] w-full max-w-sm rounded-[2.5rem] p-8 border border-white/10 relative shadow-2xl text-center overflow-hidden">
               <button onClick={() => setActiveModal(null)} className="absolute top-6 right-6 p-2 bg-white/5 rounded-full z-10"><X size={18}/></button>
               <div className="w-20 h-20 mx-auto bg-purple-500/20 rounded-full flex items-center justify-center mb-6 shadow-[0_0_30px_rgba(168,85,247,0.3)]"><Gift size={36} className="text-purple-400"/></div>
               <h2 className="text-2xl font-black text-white mb-4">Invite & Earn</h2>
               
               <RunningTicker />

               <p className="text-xs text-gray-400 mb-8 leading-relaxed px-4">When friend deposits <span className="text-white font-bold">$100</span>, you both get <span className="text-purple-400 font-bold">100 $MCASH</span> airdrop!</p>
               <div className="bg-black/30 border border-white/10 rounded-xl p-3 flex items-center justify-between mb-4">
                  <span className="text-xs font-mono text-yellow-400 truncate">https://app.magiccash.io/register?ref={profile?.username}</span>
                  <button onClick={() => copyText(`https://app.magiccash.io/register?ref=${profile?.username}`)}><Copy size={16} className="text-purple-400"/></button>
               </div>
               <button onClick={() => copyText(`https://app.magiccash.io/register?ref=${profile?.username}`)} className="w-full bg-purple-600 text-white font-black py-4 rounded-xl text-xs uppercase tracking-widest shadow-lg active:scale-95 transition">Copy Link</button>
            </motion.div>
          </div>
        )}

        {activeModal === 'budget' && (
           <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/80 backdrop-blur-md">
              <motion.div initial={{scale:0.9}} animate={{scale:1}} className="bg-[#0f172a] w-full max-w-sm rounded-[2.5rem] border border-white/10 shadow-2xl overflow-hidden">
                 <div className="bg-pink-900/20 p-6 border-b border-white/5">
                    <div className="flex justify-between items-center mb-4">
                        <h3 className="text-xl font-black text-white flex items-center gap-2"><Target size={20} className="text-pink-500"/> Finance Hub</h3>
                        <button onClick={() => setActiveModal(null)} className="p-2 bg-white/5 rounded-full hover:bg-white/10"><X size={18}/></button>
                    </div>
                    <div className="flex bg-black/30 p-1 rounded-xl">
                        <button onClick={()=>setBudgetTab('spend')} className={`flex-1 py-3 rounded-lg text-xs font-black uppercase transition ${budgetTab==='spend' ? 'bg-pink-500 text-white' : 'text-gray-500'}`}>Spending Limit</button>
                        <button onClick={()=>setBudgetTab('save')} className={`flex-1 py-3 rounded-lg text-xs font-black uppercase transition ${budgetTab==='save' ? 'bg-emerald-500 text-white' : 'text-gray-500'}`}>Savings Goal</button>
                    </div>
                 </div>
                 
                 <div className="p-6 space-y-6">
                    {budgetTab === 'spend' ? (
                        <>
                            <div className="text-center">
                                <p className="text-xs text-gray-500 font-bold uppercase mb-1">Monthly Limit</p>
                                <div className="relative inline-block">
                                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-xl font-black text-white">$</span>
                                    <input type="number" value={budgetData.limit} onChange={(e)=>setBudgetData({...budgetData, limit: parseInt(e.target.value)||0})} className="w-full bg-black/40 border border-white/10 rounded-2xl pl-8 pr-4 py-4 text-3xl font-black text-center outline-none focus:border-pink-500"/>
                                </div>
                            </div>
                            <div className="bg-black/30 p-4 rounded-xl border border-white/5">
                                <div className="flex justify-between text-xs mb-2 font-bold"><span className="text-gray-400">Spent</span><span className="text-white">${budgetData.spent}</span></div>
                                <div className="h-2 bg-gray-800 rounded-full overflow-hidden"><div className="h-full bg-pink-500" style={{width:`${Math.min((budgetData.spent/budgetData.limit)*100, 100)}%`}}></div></div>
                                <p className="text-[10px] text-gray-500 mt-2 text-right">Resets on {getBudgetPeriod().split(' - ')[1]}</p>
                            </div>
                        </>
                    ) : (
                        <>
                            <div className="text-center">
                                <p className="text-xs text-gray-500 font-bold uppercase mb-1">Savings Goal</p>
                                <div className="relative inline-block">
                                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-xl font-black text-white">$</span>
                                    <input type="number" value={budgetData.savings || 0} onChange={(e)=>setBudgetData({...budgetData, savings: parseInt(e.target.value)||0})} className="w-full bg-black/40 border border-white/10 rounded-2xl pl-8 pr-4 py-4 text-3xl font-black text-center outline-none focus:border-emerald-500"/>
                                </div>
                            </div>
                            <div className="flex gap-3 justify-center">
                                <div className="bg-emerald-500/10 p-3 rounded-xl border border-emerald-500/20 text-center flex-1">
                                    <PiggyBank size={20} className="mx-auto text-emerald-400 mb-1"/>
                                    <p className="text-[10px] text-emerald-300 font-bold">Auto-Save 10%</p>
                                </div>
                                <div className="bg-blue-500/10 p-3 rounded-xl border border-blue-500/20 text-center flex-1">
                                    <TrendingUp size={20} className="mx-auto text-blue-400 mb-1"/>
                                    <p className="text-[10px] text-blue-300 font-bold">Round-Up</p>
                                </div>
                            </div>
                        </>
                    )}
                    <button onClick={() => setActiveModal(null)} className={`w-full py-4 rounded-xl font-black uppercase tracking-widest text-xs shadow-lg active:scale-95 transition ${budgetTab==='spend'?'bg-pink-600':'bg-emerald-600'}`}>Save Changes</button>
                 </div>
              </motion.div>
           </div>
        )}

        {activeModal === 'staking' && (
           <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/80 backdrop-blur-md">
              <motion.div initial={{scale:0.9}} animate={{scale:1}} className="bg-[#0f172a] w-full max-w-sm rounded-[2.5rem] border border-white/10 shadow-2xl overflow-hidden">
                 <div className="bg-emerald-900/20 p-6 border-b border-white/5">
                    <div className="flex justify-between items-center mb-4">
                        <h3 className="text-xl font-black text-white">Native Staking</h3>
                        <button onClick={() => setActiveModal(null)} className="p-2 bg-white/5 rounded-full hover:bg-white/10"><X size={18}/></button>
                    </div>
                    <div className="flex bg-black/30 p-1 rounded-xl">
                        <button onClick={()=>setStakeTab('stake')} className={`flex-1 py-3 rounded-lg text-xs font-black uppercase transition ${stakeTab==='stake' ? 'bg-emerald-500 text-white' : 'text-gray-500'}`}>Stake</button>
                        <button onClick={()=>setStakeTab('unstake')} className={`flex-1 py-3 rounded-lg text-xs font-black uppercase transition ${stakeTab==='unstake' ? 'bg-red-500 text-white' : 'text-gray-500'}`}>Unstake</button>
                    </div>
                 </div>
                 <div className="p-6 space-y-6">
                    <div className="text-center">
                        <p className="text-xs text-gray-500 font-bold uppercase mb-1">{stakeTab==='stake'?'Available to Stake':'Staked Balance'}</p>
                        <h2 className="text-3xl font-black text-white">{stakeTab==='stake' ? solBalance.toFixed(4) : stakedSol.toFixed(4)} SOL</h2>
                    </div>
                    <div className="relative">
                        <input type="number" value={stakeAmount} onChange={(e)=>setStakeAmount(e.target.value)} placeholder="0.00" className="w-full bg-black/40 border border-white/10 rounded-2xl px-5 py-4 text-xl font-black outline-none focus:border-emerald-500"/>
                        <span className="absolute right-5 top-1/2 -translate-y-1/2 text-xs font-bold text-gray-500">SOL</span>
                    </div>
                    <div className="bg-emerald-500/10 border border-emerald-500/20 p-4 rounded-xl flex justify-between items-center">
                        <span className="text-xs font-bold text-emerald-300">Est. Returns (1 Mo):</span>
                        <span className="text-lg font-black text-white">+{((parseFloat(stakeAmount)||0) * 0.078 / 12).toFixed(4)} SOL</span>
                    </div>
                    <button onClick={handleStake} className={`w-full py-4 rounded-xl font-black uppercase tracking-widest text-xs shadow-lg active:scale-95 transition ${stakeTab==='stake'?'bg-emerald-600':'bg-red-600'}`}>{stakeTab==='stake' ? 'Confirm Stake' : 'Confirm Unstake'}</button>
                 </div>
              </motion.div>
           </div>
        )}


        {activeModal === 'receive' && (
           <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/80 backdrop-blur-md">
              <motion.div initial={{scale:0.9}} animate={{scale:1}} className="bg-white text-dark w-full max-w-sm rounded-[2.5rem] p-8 shadow-2xl flex flex-col items-center relative">
                 <button onClick={() => setActiveModal(null)} className="absolute top-4 right-4 p-1 bg-gray-100 rounded-full"><X size={20} className="text-black"/></button>
                 <h3 className="font-black text-2xl text-black mb-1">Receive Assets</h3>
                 <p className="text-xs text-gray-500 font-bold mb-6 uppercase">Solana Network</p>
                 <div className="p-4 bg-white rounded-3xl shadow-xl border border-gray-100 mb-6"><QRCode value={profile?.wallet_address || ''} size={180}/></div>
                 <div className="w-full bg-gray-100 p-4 rounded-2xl flex items-center justify-between gap-2"><span className="text-[10px] font-mono text-gray-600 truncate">{profile?.wallet_address}</span><button onClick={() => copyText(profile?.wallet_address)}><Copy size={16} className="text-black"/></button></div>
              </motion.div>
           </div>
        )}
        {activeModal === 'request' && (
           <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/80 backdrop-blur-md">
              <motion.div initial={{scale:0.9}} animate={{scale:1}} className="bg-[#0f172a] w-full max-w-sm rounded-[2.5rem] p-8 border border-white/10 shadow-2xl text-center relative">
                 <button onClick={() => setActiveModal(null)} className="absolute top-6 right-6 p-1 bg-white/5 rounded-full"><X size={20} className="text-white"/></button>
                 <h3 className="font-black text-2xl text-white mb-6">Create Request</h3>
                 <div className="p-4 bg-white rounded-3xl shadow-xl border border-gray-100 mb-6 inline-block"><QRCode value={`https://app.magiccash.io/pay?u=${profile?.username}&a=${requestAmount}`} size={160}/></div>
                 <div className="w-full bg-black/40 border border-white/10 p-3 rounded-2xl flex items-center gap-2 mb-4"><span className="text-xs font-bold text-gray-500 pl-2">Amount:</span><input type="number" value={requestAmount} onChange={(e)=>setRequestAmount(e.target.value)} placeholder="0.00" className="bg-transparent font-black text-white w-full outline-none text-lg"/><span className="text-xs font-bold text-white pr-2">SOL</span></div>
                 <button onClick={() => copyText(`https://app.magiccash.io?u=${profile?.username}&a=${requestAmount}`)} className="w-full bg-primary text-black py-4 rounded-2xl font-black uppercase tracking-widest text-xs shadow-lg flex items-center justify-center gap-2"><LinkIcon size={16}/> Copy Request Link</button>
              </motion.div>
           </div>
        )}
        {activeModal === 'send' && (
           <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/80 backdrop-blur-md">
              <motion.div initial={{y:50}} animate={{y:0}} className="bg-[#0f172a] w-full max-w-sm rounded-[2.5rem] p-8 border border-white/10 shadow-2xl relative">
                 <div className="flex justify-between items-center mb-6"><h3 className="text-xl font-black">Send Assets</h3><button onClick={() => setActiveModal(null)} className="p-2 bg-white/5 rounded-full"><X size={18}/></button></div>
                 <div className="flex bg-black/30 p-1 rounded-xl mb-6">
                    <button onClick={() => setSendMethod('address')} className={`flex-1 py-3 text-[10px] font-black uppercase rounded-lg transition ${sendMethod === 'address' ? 'bg-[#1E293B] text-primary shadow' : 'text-gray-500'}`}>Address</button>
                    <button onClick={() => setSendMethod('username')} className={`flex-1 py-3 text-[10px] font-black uppercase rounded-lg transition ${sendMethod === 'username' ? 'bg-[#1E293B] text-primary shadow' : 'text-gray-500'}`}>Username</button>
                 </div>
                 {showScanner ? (
                    <div className="h-64 bg-black rounded-2xl relative overflow-hidden mb-4"><video ref={videoRef} autoPlay className="w-full h-full object-cover"/><button onClick={stopCamera} className="absolute top-4 right-4 p-2 bg-black/50 rounded-full"><X/></button></div>
                 ) : (
                    <div className="space-y-4">
                        <div className="relative"><input value={sendTarget} onChange={(e)=>setSendTarget(e.target.value)} placeholder={sendMethod === 'address' ? "Solana Address..." : "Enter username..."} className="w-full bg-black/40 border border-white/10 rounded-2xl px-5 py-4 font-bold text-sm outline-none focus:border-primary pr-10"/>{sendMethod === 'address' && <button onClick={startCamera} className="absolute right-4 top-1/2 -translate-y-1/2 text-primary"><Camera size={20}/></button>}</div>
                        <input type="number" value={sendAmount} onChange={(e)=>setSendAmount(e.target.value)} placeholder="0.00 SOL" className="w-full bg-black/40 border border-white/10 rounded-2xl px-5 py-4 font-black text-xl outline-none focus:border-primary"/>
                        <button onClick={handleSend} disabled={isSending} className="w-full bg-primary text-black py-4 rounded-xl font-black uppercase tracking-widest text-xs shadow-lg active:scale-95 transition">{isSending ? <Loader2 className="animate-spin mx-auto"/> : 'Confirm Send'}</button>
                    </div>
                 )}
              </motion.div>
           </div>
        )}

        {/* Loyalty Tier Modal */}
        {showLoyaltyModal && (
          <div className="fixed inset-0 z-[300] flex items-end justify-center bg-black/80 backdrop-blur-sm" onClick={() => setShowLoyaltyModal(false)}>
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              onClick={(e) => e.stopPropagation()}
              className="bg-[#050D1A] w-full max-w-md rounded-t-[2.5rem] border-t border-white/10 shadow-2xl pb-10 overflow-hidden"
            >
              <div className="w-12 h-1.5 bg-white/10 rounded-full mx-auto mt-4 mb-2" />
              <div className="px-6 pt-2 pb-4 border-b border-white/5">
                <div className="flex justify-between items-center">
                  <h3 className="text-xl font-black text-white">Loyalty Levels</h3>
                  <button onClick={() => setShowLoyaltyModal(false)} className="p-2 bg-white/5 rounded-xl text-gray-400 hover:text-white transition"><X size={18}/></button>
                </div>
                <p className="text-xs text-gray-500 mt-1">Your rank is based on your SOL wallet balance. Higher tiers unlock lower fees & exclusive perks.</p>
              </div>

              {/* Current status bar */}
              <div className="mx-6 mt-4 mb-2 p-4 bg-white/5 rounded-2xl border border-white/5">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-xs text-gray-400 font-bold">Current: <span className={tier.color}>{tier.icon} {tier.name}</span></span>
                  {nextTier ? (
                    <span className="text-xs text-gray-500">Next: <span className={nextTier.color}>{nextTier.icon} {nextTier.name}</span> @ {nextTier.minBal} SOL</span>
                  ) : (
                    <span className="text-xs text-purple-400 font-bold">Max Tier! 🎉</span>
                  )}
                </div>
                <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: nextTier ? `${Math.min((solBalance / nextTier.minBal) * 100, 100)}%` : '100%' }}
                    transition={{ duration: 1, ease: 'easeOut' }}
                    className={`h-full rounded-full ${tier.name === 'Bronze' ? 'bg-orange-500' : tier.name === 'Silver' ? 'bg-gray-400' : tier.name === 'Gold' ? 'bg-yellow-400' : 'bg-purple-500'}`}
                  />
                </div>
                <p className="text-[10px] text-gray-600 mt-1">{solBalance.toFixed(4)} SOL / {nextTier ? nextTier.minBal : '∞'} SOL</p>
              </div>

              {/* Tier list */}
              <div className="px-6 space-y-3 mt-2 max-h-[55vh] overflow-y-auto scrollbar-hide pb-4">
                {TIERS.map((t) => {
                  const isCurrentTier = t.name === tier.name;
                  const isUnlocked = solBalance >= t.minBal;
                  return (
                    <motion.div
                      key={t.name}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      className={`p-4 rounded-2xl border transition-all ${
                        isCurrentTier
                          ? `${t.bg} ${t.border} shadow-lg`
                          : isUnlocked
                          ? 'bg-white/5 border-white/10 opacity-60'
                          : 'bg-white/3 border-white/5 opacity-40'
                      }`}
                    >
                      <div className="flex justify-between items-center mb-2">
                        <div className="flex items-center gap-2">
                          <span className="text-2xl">{t.icon}</span>
                          <div>
                            <h4 className={`font-black text-sm ${t.color}`}>{t.name}</h4>
                            <p className="text-[10px] text-gray-500">{t.minBal === 0 ? '0' : t.minBal}+ SOL{isCurrentTier && <span className="text-primary font-bold ml-2">● Active</span>}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-[10px] text-gray-500 font-bold uppercase">Swap Fee</p>
                          <p className={`text-sm font-black ${t.color}`}>{t.fee}</p>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-1 mt-2">
                        {t.perks.map((perk, pi) => (
                          <span key={pi} className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${isUnlocked ? `${t.bg} ${t.color}` : 'bg-white/5 text-gray-600'}`}>{perk}</span>
                        ))}
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </motion.div>
          </div>
        )}

      {/* Shared Token Detail Modal */}
      {selectedCoin && (
        <TokenDetailModal
          token={selectedCoin}
          solPrice={solPrice}
          onClose={() => setSelectedCoin(null)}
        />
      )}

      {/* Magic Connect Friends Modal */}
      {showFriendsModal && (
        <div className="fixed inset-0 z-[300] flex items-end justify-center bg-black/80 backdrop-blur-sm" onClick={() => { setShowFriendsModal(false); setSelectedFriend(null); setFriendSearchQuery(''); setFriendSearchResult(null); setFriendSearchError(''); }}>
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            onClick={(e) => e.stopPropagation()}
            className="bg-[#050D1A] w-full max-w-md rounded-t-[2.5rem] border-t border-white/10 shadow-2xl overflow-hidden"
          >
            <div className="w-12 h-1.5 bg-white/10 rounded-full mx-auto mt-4 mb-2" />

            {selectedFriend ? (
              /* --- Instant Transfer View --- */
              <div className="px-6 pb-10 pt-2">
                <div className="flex items-center gap-3 mb-6">
                  <button onClick={() => setSelectedFriend(null)} className="p-2 bg-white/5 rounded-xl text-gray-400">
                    <X size={16} />
                  </button>
                  <h3 className="text-lg font-black text-white">Send to @{selectedFriend.username}</h3>
                </div>
                <div className="flex flex-col items-center mb-6">
                  <div className="w-20 h-20 rounded-full bg-primary/10 border-4 border-primary/30 flex items-center justify-center text-primary font-black text-3xl shadow-[0_0_20px_rgba(250,204,21,0.2)] mb-2">
                    {selectedFriend.username?.charAt(0)?.toUpperCase()}
                  </div>
                  <p className="text-sm font-bold text-gray-400">@{selectedFriend.username}</p>
                  <p className="text-[10px] text-gray-600 font-mono mt-1">{selectedFriend.wallet_address?.slice(0,12)}...{selectedFriend.wallet_address?.slice(-6)}</p>
                </div>
                <div className="relative mb-2">
                  <input
                    type="number"
                    value={friendTransferAmount}
                    onChange={(e) => setFriendTransferAmount(e.target.value)}
                    placeholder="0.00"
                    className="w-full bg-black/40 border border-white/10 rounded-2xl px-5 py-5 text-3xl font-black text-center outline-none focus:border-primary text-white"
                  />
                  <span className="absolute right-5 top-1/2 -translate-y-1/2 text-sm font-bold text-primary">SOL</span>
                </div>
                <p className="text-[10px] text-gray-600 text-center mb-6">
                  ≈ ${((parseFloat(friendTransferAmount) || 0) * solPrice).toFixed(2)} · Balance: {solBalance.toFixed(4)} SOL
                </p>
                <div className="flex gap-3">
                  <button
                    onClick={() => handleRemoveFriend(selectedFriend.id)}
                    className="flex-1 py-4 rounded-xl text-xs font-black uppercase tracking-widest bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500/20 transition active:scale-95"
                  >
                    Remove Friend
                  </button>
                  <motion.button
                    whileTap={{ scale: 0.95 }}
                    onClick={handleFriendTransfer}
                    disabled={isFriendTransfering || !friendTransferAmount || parseFloat(friendTransferAmount) <= 0}
                    className="flex-1 py-4 rounded-xl text-xs font-black uppercase tracking-widest bg-primary text-black shadow-lg shadow-primary/20 disabled:opacity-40 active:scale-95 flex items-center justify-center gap-2"
                  >
                    {isFriendTransfering ? <Loader2 size={16} className="animate-spin" /> : <><ArrowUpRight size={16} /> Send Now</>}
                  </motion.button>
                </div>
              </div>
            ) : (
              /* --- Tabbed Friend Manager --- */
              <div className="px-6 pb-10 pt-2 h-[75vh] flex flex-col">
                <div className="flex justify-between items-center mb-4 shrink-0">
                  <h3 className="text-xl font-black text-white">Magic Connect</h3>
                  <button onClick={() => { setShowFriendsModal(false); }} className="p-2 bg-white/5 rounded-xl text-gray-400 hover:text-white transition"><X size={18}/></button>
                </div>

                {/* Tabs */}
                <div className="flex bg-black/30 p-1 rounded-xl mb-6 shrink-0">
                    <button onClick={() => setFriendTab('friends')} className={`flex-1 py-2 text-xs font-black uppercase rounded-lg transition ${friendTab === 'friends' ? 'bg-primary text-black' : 'text-gray-500 hover:text-white'}`}>Friends</button>
                    <button onClick={() => setFriendTab('add')} className={`flex-1 py-2 text-xs font-black uppercase rounded-lg transition ${friendTab === 'add' ? 'bg-primary text-black' : 'text-gray-500 hover:text-white'}`}>Add</button>
                    <button onClick={() => setFriendTab('requests')} className={`relative flex-1 py-2 text-xs font-black uppercase rounded-lg transition ${friendTab === 'requests' ? 'bg-primary text-black' : 'text-gray-500 hover:text-white'}`}>
                      Requests
                      {friendRequests.length > 0 && <span className="absolute top-1 right-2 bg-red-500 text-white text-[9px] w-4 h-4 rounded-full flex items-center justify-center">{friendRequests.length}</span>}
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto scrollbar-hide pb-4">
                  {/* FRIENDS TAB */}
                  {friendTab === 'friends' && (
                    <div className="space-y-3">
                      {friends.length === 0 ? (
                        <div className="py-10 text-center text-xs text-gray-600 font-bold border border-dashed border-white/10 rounded-2xl">
                          <Users size={24} className="mx-auto mb-2 text-gray-700" />
                          No friends added yet.<br />Go to the Add tab to find users.
                        </div>
                      ) : (
                        friends.map((friend: any) => (
                          <motion.div
                            key={friend.id}
                            whileHover={{ x: 4, backgroundColor: '#1E293B' }}
                            whileTap={{ scale: 0.98 }}
                            onClick={() => setSelectedFriend(friend)}
                            className="flex items-center justify-between bg-white/5 rounded-2xl p-4 cursor-pointer border border-white/5 transition-colors"
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-11 h-11 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-primary font-black text-lg shadow-[0_0_10px_rgba(250,204,21,0.1)]">
                                {friend.username?.charAt(0)?.toUpperCase()}
                              </div>
                              <div>
                                <p className="font-black text-white text-sm">@{friend.username}</p>
                                <p className="text-[10px] text-gray-500 font-mono">{friend.wallet_address?.slice(0, 8)}...{friend.wallet_address?.slice(-4)}</p>
                              </div>
                            </div>
                            <span className="text-[10px] text-primary font-bold">Send SOL →</span>
                          </motion.div>
                        ))
                      )}
                    </div>
                  )}

                  {/* ADD TAB */}
                  {friendTab === 'add' && (
                    <div>
                      <div className="flex gap-2 mb-6">
                        <input
                          value={friendSearchQuery}
                          onChange={(e) => { setFriendSearchQuery(e.target.value); setFriendSearchError(''); setFriendSearchResult(null); }}
                          onKeyDown={(e) => e.key === 'Enter' && handleSearchFriend()}
                          placeholder="Search username"
                          className="flex-1 bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm outline-none focus:border-primary text-white"
                        />
                        <button onClick={handleSearchFriend} disabled={friendSearchLoading} className="px-5 bg-primary text-black font-black rounded-xl text-xs uppercase disabled:opacity-50">
                          {friendSearchLoading ? <Loader2 size={16} className="animate-spin" /> : 'Find'}
                        </button>
                      </div>

                      {friendSearchError && <p className="text-xs text-red-400 font-bold mb-4">{friendSearchError}</p>}
                      {friendSearchResult && (
                        <div className="flex items-center justify-between bg-white/5 border border-white/10 rounded-2xl p-4 mb-6">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center text-primary font-black">
                              {friendSearchResult.username?.charAt(0)?.toUpperCase()}
                            </div>
                            <div>
                              <p className="font-black text-white text-sm">@{friendSearchResult.username}</p>
                            </div>
                          </div>
                          <button onClick={handleSendFriendRequest} className="px-4 py-2 bg-primary text-black font-black rounded-xl text-[10px] uppercase">
                            Send Request
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* REQUESTS TAB */}
                  {friendTab === 'requests' && (
                    <div className="space-y-3">
                      {friendRequests.length === 0 ? (
                        <div className="py-10 text-center text-xs text-gray-600 font-bold border border-dashed border-white/10 rounded-2xl">
                          No pending requests
                        </div>
                      ) : (
                        friendRequests.map((req: any) => (
                          <div key={req.id} className="bg-white/5 rounded-2xl p-4 flex flex-col gap-3 border border-white/5">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full bg-purple-500/20 text-purple-400 font-black flex items-center justify-center">
                                {req.profiles.username?.charAt(0)?.toUpperCase()}
                              </div>
                              <div>
                                <p className="font-black text-white text-sm">@{req.profiles.username}</p>
                                <p className="text-[10px] text-gray-400">wants to be friends</p>
                              </div>
                            </div>
                            <div className="flex gap-2">
                              <button onClick={() => handleAcceptRequest(req.id)} className="flex-1 py-2 bg-green-500/20 text-green-400 border border-green-500/30 rounded-lg text-xs font-black uppercase tracking-wider hover:bg-green-500/30">Accept</button>
                              <button onClick={() => handleIgnoreRequest(req.id)} className="flex-1 py-2 bg-red-500/10 text-red-500 border border-red-500/20 rounded-lg text-xs font-black uppercase tracking-wider hover:bg-red-500/20">Ignore</button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  )}

                </div>
              </div>
            )}
          </motion.div>
        </div>
      )}

      </AnimatePresence>

      <AnimatePresence>
        {/* Wallet Setup Modal forced over everything if no wallet */}
        {showWalletSetup && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div initial={{opacity:0}} animate={{opacity:1}} className="absolute inset-0 bg-black/95 backdrop-blur-3xl"></motion.div>
            <motion.div initial={{scale:0.95, y:20, opacity:0}} animate={{scale:1, y:0, opacity:1}} className="bg-[#0F172A] w-full max-w-sm rounded-[2.5rem] p-8 border border-white/10 relative z-10 shadow-2xl relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary to-orange-500"></div>
                <div className="w-16 h-16 bg-primary/20 rounded-full flex items-center justify-center text-primary mb-6 shadow-[0_0_30px_rgba(250,204,21,0.2)] mx-auto border border-primary/30">
                   <Wallet size={32}/>
                </div>
                <h3 className="font-black text-2xl text-white text-center mb-2 tracking-tight">Wallet Setup</h3>
                <p className="text-gray-400 text-xs text-center mb-8 px-2 leading-relaxed">You need a Solana wallet to use Magic Cash. Generate a new one instantly or import an existing Private Key.</p>
                
                <div className="space-y-4">
                   <button onClick={handleGenerateWallet} disabled={walletSetupLoading} className="w-full bg-primary text-black font-black py-4 rounded-xl hover:bg-yellow-400 transition active:scale-95 shadow-lg flex items-center justify-center gap-2 tracking-wider text-sm disabled:opacity-50">
                      {walletSetupLoading ? <Loader2 size={18} className="animate-spin"/> : <><Plus size={18}/> Generate New Wallet</>}
                   </button>
                   
                   <div className="relative flex items-center py-2">
                       <div className="flex-grow border-t border-white/10"></div>
                       <span className="flex-shrink-0 mx-4 text-[10px] text-gray-500 font-bold uppercase tracking-widest">OR</span>
                       <div className="flex-grow border-t border-white/10"></div>
                   </div>

                   <div className="bg-black/30 p-4 rounded-2xl border border-white/5 space-y-3">
                       <label className="text-[10px] text-gray-400 font-bold uppercase tracking-widest ml-1">Import Private Key</label>
                       <input 
                           type="password" 
                           placeholder="Paste Base58 or JSON Array" 
                           value={importKeyInput}
                           onChange={(e) => { setImportKeyInput(e.target.value); setWalletSetupError(''); }}
                           className="w-full bg-[#020617] border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-primary outline-none font-mono"
                       />
                       {walletSetupError && <p className="text-red-400 text-[10px] font-bold animate-pulse">{walletSetupError}</p>}
                       <button onClick={handleImportWallet} disabled={walletSetupLoading || !importKeyInput.trim()} className="w-full bg-white/10 text-white font-bold py-3 rounded-xl hover:bg-white/20 transition active:scale-95 text-xs tracking-wider disabled:opacity-50">
                          {walletSetupLoading ? <Loader2 size={16} className="animate-spin mx-auto"/> : 'Import Wallet'}
                       </button>
                   </div>
                </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      </div>
    </div>
  );
};