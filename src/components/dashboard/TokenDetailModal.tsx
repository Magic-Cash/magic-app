/**
 * TokenDetailModal — shared rich token detail popup
 * Used by both MarketSection (pump.fun hot tokens) and WatchlistSection.
 *
 * Props:
 * - token: any — must have priceUsd, symbol, name, address, icon (or logo), marketCap, volume24h, change24h
 * - currencyMode: 'SOL' | 'USD'
 * - solPrice: number (for converting to SOL)
 * - onClose: () => void
 * - onSwap: (token: any) => void — navigates to swap with pre-filled CA
 */
import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ArrowUpRight, TrendingUp, TrendingDown, ExternalLink, Flame } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface TokenDetailModalProps {
  token: any;
  currencyMode?: 'SOL' | 'USD';
  solPrice?: number;
  onClose: () => void;
}

// --- Mini Realtime Chart Component ---
const RealtimeChart: React.FC<{ token: any; color: string }> = ({ token, color }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [points, setPoints] = useState<number[]>([]);
  const animRef = useRef<number>();

  // Seed initial data based on token's price + simulate movement
  useEffect(() => {
    const base = parseFloat(token.priceUsd || '0') || 1;
    const trend = parseFloat(token.change24h || token.changePercent24Hr || '0');
    const initial = Array.from({ length: 40 }, (_, i) => {
      const t = i / 39;
      const drift = trend > 0 ? t * 0.08 : -t * 0.08;
      return base * (1 + drift + (Math.random() - 0.5) * 0.04);
    });
    setPoints(initial);
  }, [token.address]);

  // Live update: add a new tick every 1.5s
  useEffect(() => {
    const iv = setInterval(() => {
      setPoints(prev => {
        if (prev.length === 0) return prev;
        const last = prev[prev.length - 1];
        const noise = (Math.random() - 0.48) * last * 0.015;
        const next = Math.max(0, last + noise);
        return [...prev.slice(1), next];
      });
    }, 1500);
    return () => clearInterval(iv);
  }, []);

  // Draw chart
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || points.length < 2) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const min = Math.min(...points);
    const max = Math.max(...points);
    const range = max - min || 1;

    const x = (i: number) => (i / (points.length - 1)) * w;
    const y = (v: number) => h - ((v - min) / range) * (h - 10) - 5;

    // Gradient fill
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, color + '40');
    grad.addColorStop(1, color + '00');

    ctx.beginPath();
    ctx.moveTo(x(0), y(points[0]));
    for (let i = 1; i < points.length; i++) {
      const cx = (x(i - 1) + x(i)) / 2;
      ctx.bezierCurveTo(cx, y(points[i - 1]), cx, y(points[i]), x(i), y(points[i]));
    }
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    // Line
    ctx.beginPath();
    ctx.moveTo(x(0), y(points[0]));
    for (let i = 1; i < points.length; i++) {
      const cx = (x(i - 1) + x(i)) / 2;
      ctx.bezierCurveTo(cx, y(points[i - 1]), cx, y(points[i]), x(i), y(points[i]));
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.shadowColor = color;
    ctx.shadowBlur = 6;
    ctx.stroke();

    // Dot at end
    ctx.beginPath();
    ctx.arc(x(points.length - 1), y(points[points.length - 1]), 4, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.shadowBlur = 12;
    ctx.fill();
  }, [points, color]);

  return (
    <canvas
      ref={canvasRef}
      width={400}
      height={120}
      className="w-full h-[120px] rounded-2xl"
      style={{ display: 'block' }}
    />
  );
};

// --- Format helpers ---
const fmtNum = (n: number, decimals = 2) => {
  if (n >= 1e9) return `$${(n / 1e9).toFixed(2)}B`;
  if (n >= 1e6) return `$${(n / 1e6).toFixed(2)}M`;
  if (n >= 1e3) return `$${(n / 1e3).toFixed(2)}K`;
  return `$${n.toFixed(decimals)}`;
};

const fmtPrice = (priceUsd: number, currencyMode: 'SOL' | 'USD', solPrice: number) => {
  if (currencyMode === 'SOL') {
    const sol = priceUsd / (solPrice || 145);
    return sol < 0.00001 ? `${sol.toExponential(3)} SOL` : `${sol.toFixed(6)} SOL`;
  }
  if (priceUsd < 0.0001) return `$${priceUsd.toExponential(4)}`;
  if (priceUsd < 1) return `$${priceUsd.toFixed(6)}`;
  return `$${priceUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

export const TokenDetailModal: React.FC<TokenDetailModalProps> = ({
  token,
  currencyMode = 'USD',
  solPrice = 145,
  onClose,
}) => {
  const navigate = useNavigate();
  const priceUsd = parseFloat(token.priceUsd || token.price || '0');
  const change = parseFloat(token.change24h ?? token.changePercent24Hr ?? '0');
  const isPositive = change >= 0;
  const chartColor = isPositive ? '#4ade80' : '#f87171';

  // Fetch fresh price/chart data from DexScreener when opened
  const [live, setLive] = useState<{ priceUsd: number; change24h: number; marketCap: number; volume24h: number } | null>(null);

  useEffect(() => {
    if (!token.address) return;
    const load = async () => {
      try {
        const r = await fetch(`https://api.dexscreener.com/latest/dex/tokens/${token.address}`);
        const j = await r.json();
        const pair = j.pairs?.[0];
        if (!pair) return;
        setLive({
          priceUsd: parseFloat(pair.priceUsd || priceUsd.toString()),
          change24h: parseFloat(pair.priceChange?.h24 || '0'),
          marketCap: parseFloat(pair.fdv || pair.marketCap || token.marketCap || '0'),
          volume24h: parseFloat(pair.volume?.h24 || token.volume24h || '0'),
        });
      } catch { /* use stale */ }
    };
    load();
    const iv = setInterval(load, 10000);
    return () => clearInterval(iv);
  }, [token.address]);

  const displayPrice = fmtPrice(live?.priceUsd ?? priceUsd, currencyMode, solPrice);
  const displayChange = live?.change24h ?? change;
  const displayMcap = live?.marketCap ?? parseFloat(token.marketCap || '0');
  const displayVol = live?.volume24h ?? parseFloat(token.volume24h || '0');
  const displayFinal = live?.priceUsd ?? priceUsd;
  const displayIsPositive = displayChange >= 0;

  const isPumpFun = token.address?.toLowerCase().endsWith('pump');

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-[400] flex items-end justify-center bg-black/80 backdrop-blur-sm"
        onClick={onClose}
      >
        <motion.div
          initial={{ y: '100%' }}
          animate={{ y: 0 }}
          exit={{ y: '100%' }}
          transition={{ type: 'spring', damping: 28, stiffness: 280 }}
          onClick={(e) => e.stopPropagation()}
          className="bg-[#050D1A] w-full max-w-md rounded-t-[2.5rem] border-t border-white/10 shadow-2xl overflow-hidden"
        >
          <div className="w-12 h-1.5 bg-white/10 rounded-full mx-auto mt-4 mb-4" />

          <div className="px-6 pb-8 overflow-y-auto max-h-[90vh] scrollbar-hide">
            {/* Header */}
            <div className="flex justify-between items-start mb-5">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl overflow-hidden bg-white/5 border border-white/10 flex items-center justify-center shadow-lg shrink-0">
                  {token.icon?.startsWith('http') ? (
                    <img
                      src={token.icon}
                      alt={token.symbol}
                      className="w-full h-full object-cover"
                      onError={(e: any) => { e.target.onerror = null; e.target.src = `https://ui-avatars.com/api/?name=${token.symbol}&background=random&color=fff&bold=true`; }}
                    />
                  ) : (
                    <span className="text-2xl">{isPumpFun ? '🔥' : '🪙'}</span>
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <h2 className="font-black text-xl text-white">{token.symbol}</h2>
                    {isPumpFun && (
                      <span className="text-[9px] font-black text-orange-400 bg-orange-500/10 border border-orange-500/20 px-1.5 py-0.5 rounded-full flex items-center gap-1">
                        <Flame size={8} /> pump.fun
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 font-medium">{token.name}</p>
                </div>
              </div>
              <button onClick={onClose} className="p-2 bg-white/5 rounded-xl text-gray-400 hover:text-white transition">
                <X size={18} />
              </button>
            </div>

            {/* Price */}
            <div className="mb-4">
              <p className="text-3xl font-black text-white tracking-tight">{displayPrice}</p>
              <div className={`flex items-center gap-1 text-sm font-bold mt-1 ${displayIsPositive ? 'text-green-400' : 'text-red-400'}`}>
                {displayIsPositive ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                {displayIsPositive ? '+' : ''}{displayChange.toFixed(2)}% (24h)
                <span className="text-gray-600 font-normal ml-1">·</span>
                <span className="text-[10px] text-gray-500 font-normal ml-1">Live</span>
                <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse ml-1" />
              </div>
            </div>

            {/* Chart */}
            <div className="bg-white/3 rounded-2xl p-3 mb-5 border border-white/5">
              <RealtimeChart token={{ ...token, priceUsd: displayFinal, change24h: displayChange }} color={displayIsPositive ? '#4ade80' : '#f87171'} />
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 gap-3 mb-5">
              <div className="bg-white/5 rounded-2xl p-4 border border-white/5">
                <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest mb-1">Market Cap</p>
                <p className="text-white font-black">{displayMcap > 0 ? fmtNum(displayMcap) : '–'}</p>
              </div>
              <div className="bg-white/5 rounded-2xl p-4 border border-white/5">
                <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest mb-1">Volume 24H</p>
                <p className="text-white font-black">{displayVol > 0 ? fmtNum(displayVol) : '–'}</p>
              </div>
              <div className="bg-white/5 rounded-2xl p-4 border border-white/5">
                <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest mb-1">Price (USD)</p>
                <p className="text-white font-black text-sm">{displayFinal < 0.0001 ? displayFinal.toExponential(3) : `$${displayFinal.toPrecision(6)}`}</p>
              </div>
              <div className="bg-white/5 rounded-2xl p-4 border border-white/5">
                <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest mb-1">Price (SOL)</p>
                <p className="text-white font-black text-sm">{(displayFinal / (solPrice || 145)).toExponential(3)} SOL</p>
              </div>
            </div>

            {/* Contract Address */}
            {token.address && (
              <div className="bg-black/30 border border-white/5 rounded-xl p-3 mb-5 flex items-center gap-2">
                <p className="text-[10px] text-gray-500 font-mono truncate flex-1">{token.address}</p>
                <a
                  href={`https://solscan.io/token/${token.address}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary shrink-0"
                >
                  <ExternalLink size={14} />
                </a>
              </div>
            )}

            {/* Swap Button */}
            <motion.button
              whileHover={{ scale: 1.02, filter: 'brightness(1.1)' }}
              whileTap={{ scale: 0.96 }}
              onClick={() => {
                onClose();
                navigate(`/swap?token=${token.address}&symbol=${token.symbol}&logo=${encodeURIComponent(token.icon || '')}`);
              }}
              className="w-full bg-primary text-[#020617] font-black py-3 rounded-2xl shadow-lg shadow-primary/30 flex flex-col items-center justify-center gap-0.5"
            >
              <div className="flex items-center gap-2 text-sm uppercase tracking-widest leading-none">
                <ArrowUpRight size={18} />
                Swap {token.symbol}
              </div>
              <span className="text-[10px] font-bold opacity-80 leading-none">
                {displayFinal < 0.0001 ? `$${displayFinal.toExponential(4)}` : `$${displayFinal.toFixed(6)}`}
              </span>
            </motion.button>

            {/* DexScreener link */}
            {token.url && (
              <a
                href={token.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-1 text-[10px] text-gray-600 hover:text-gray-400 font-bold mt-3 transition"
              >
                View on DexScreener <ExternalLink size={10} />
              </a>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
