import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowUpRight, ArrowDownLeft, TrendingUp, Flame, ExternalLink } from 'lucide-react';
import { fetchPumpfunTrending } from '../../lib/swap';
import { TokenDetailModal } from './TokenDetailModal';

interface MarketSectionProps {
  marketData: any[];
  isLoading?: boolean;
  onSelect: (coin: any) => void;
  currencyMode?: 'SOL' | 'USD';
  solPrice?: number;
}

const Skeleton = ({ className }: { className: string }) => (
  <div className={`animate-pulse bg-white/5 rounded-xl ${className}`} />
);

// MCASH "Coming Soon" card — always shown first in Hot list
const MCASHCard = () => (
  <motion.div
    initial={{ opacity: 0, x: 20 }}
    animate={{ opacity: 1, x: 0 }}
    whileHover={{ y: -5 }}
    className="bg-gradient-to-br from-yellow-950/60 to-[#1E293B] p-5 rounded-[2rem] border border-yellow-500/30 min-w-[200px] shadow-xl relative overflow-hidden group shrink-0"
  >
    <div className="absolute inset-0 bg-gradient-to-br from-yellow-400/5 to-transparent pointer-events-none" />
    <div className="absolute top-0 right-0 w-24 h-24 bg-yellow-500/10 rounded-full blur-2xl -mr-10 -mt-10" />
    <div className="flex justify-between items-start mb-4">
      <div className="w-12 h-12 bg-yellow-500/20 rounded-2xl flex items-center justify-center text-2xl shadow-inner border border-yellow-500/30">
        ✨
      </div>
      <div className="text-right">
        <span className="text-[9px] font-black text-yellow-400 bg-yellow-500/10 border border-yellow-500/20 px-2 py-0.5 rounded-full animate-pulse">
          LAUNCHING SOON
        </span>
      </div>
    </div>
    <div className="mb-5">
      <h4 className="font-black text-lg text-white leading-tight">Magic Cash</h4>
      <p className="text-xs font-bold text-yellow-400/70">$MCASH · Pump.fun</p>
    </div>
    <motion.button
      whileHover={{ scale: 1.05, backgroundColor: '#facc15' }}
      whileTap={{ scale: 0.95 }}
      onClick={() => window.open('https://pump.fun', '_blank')}
      className="w-full bg-yellow-500/20 text-yellow-300 font-black py-2.5 rounded-xl text-[10px] uppercase tracking-widest border border-yellow-500/30 flex items-center justify-center gap-2 hover:bg-yellow-400 hover:text-black transition-colors"
    >
      🚀 Follow Launch
    </motion.button>
  </motion.div>
);

export const MarketSection: React.FC<MarketSectionProps> = ({
  marketData,
  isLoading,
  onSelect,
  currencyMode = 'USD',
  solPrice = 145,
}) => {
  const navigate = useNavigate();
  const [hotTokens, setHotTokens] = useState<any[]>([]);
  const [isFetchingHot, setIsFetchingHot] = useState(true);

  useEffect(() => {
    const loadTrending = async () => {
      setIsFetchingHot(true);
      try {
        const data = await fetchPumpfunTrending();
        setHotTokens(data && data.length > 0 ? data : []);
      } catch {
        setHotTokens([]);
      }
      setIsFetchingHot(false);
    };
    loadTrending();
  }, []);

  if (isLoading) {
    return (
      <section className="mt-8 space-y-4">
        <Skeleton className="h-6 w-32 rounded-lg" />
        <div className="space-y-3">
          <Skeleton className="h-20 w-full rounded-[1.5rem]" />
          <Skeleton className="h-20 w-full rounded-[1.5rem]" />
        </div>
      </section>
    );
  }

  return (
    <>
      <section className="mt-6 space-y-8">
        {/* Hot on Pump.fun Section */}
        <div className="space-y-4">
          <div className="flex justify-between items-center px-1">
            <h2 className="font-black text-sm text-gray-400 uppercase tracking-widest flex items-center gap-2">
              <Flame size={14} className="text-orange-400 animate-pulse" />
              Hot on Pump.fun
            </h2>
            <a
              href="https://pump.fun"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[10px] text-primary font-bold flex items-center gap-1 hover:underline"
            >
              View All <ExternalLink size={10} />
            </a>
          </div>

          <div className="flex gap-4 overflow-x-auto scrollbar-hide pb-2 -mx-1 px-1">
            {/* MCASH Coming Soon — always first */}
            <MCASHCard />

            {isFetchingHot ? (
              <>
                <Skeleton className="h-44 w-[200px] shrink-0 rounded-[2rem]" />
                <Skeleton className="h-44 w-[200px] shrink-0 rounded-[2rem]" />
              </>
            ) : hotTokens.length === 0 ? (
              <div className="flex items-center justify-center min-w-[200px] h-44 rounded-[2rem] border border-dashed border-white/10 text-xs text-gray-600 font-bold px-6 text-center">
                No pump.fun tokens<br />found right now
              </div>
            ) : (
              hotTokens.map((token, i) => (
                <motion.div
                  key={token.address || i}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.08 }}
                  whileHover={{ y: -5 }}
                  onClick={() => onSelect(token)}
                  className="bg-gradient-to-br from-[#0F172A] to-[#1E293B] p-5 rounded-[2rem] border border-white/5 min-w-[200px] shadow-xl relative overflow-hidden group shrink-0 cursor-pointer"
                >
                  <div className="absolute top-0 right-0 w-24 h-24 bg-orange-500/5 rounded-full blur-2xl -mr-10 -mt-10 group-hover:bg-orange-500/10 transition-colors" />

                  <div className="flex justify-between items-start mb-4">
                    <div className="w-12 h-12 bg-white/5 rounded-2xl flex items-center justify-center shadow-inner border border-white/5 overflow-hidden shrink-0">
                      {token.icon?.startsWith('http') ? (
                        <img
                          src={token.icon}
                          className="w-full h-full object-cover"
                          alt={token.symbol}
                          onError={(e: any) => { e.target.onerror = null; e.target.src = `https://ui-avatars.com/api/?name=${token.symbol}&background=random&color=fff&bold=true`; }}
                        />
                      ) : (
                        <span className="text-xl">🔥</span>
                      )}
                    </div>
                    <div className="text-right">
                      <p className={`text-[10px] font-black drop-shadow ${token.change24h >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                        {token.change24h >= 0 ? '+' : ''}{token.change24h?.toFixed(1) ?? '0'}%
                      </p>
                      <p className="text-[8px] text-gray-500 font-bold uppercase tracking-tighter">
                        Vol ${token.volume24h ? (token.volume24h / 1000).toFixed(1) : '0'}K
                      </p>
                    </div>
                  </div>

                  <div className="mb-5">
                    <h4 className="font-black text-base text-white leading-tight truncate">{token.symbol}</h4>
                    <p className="text-[10px] font-bold text-gray-500 truncate">{token.name}</p>
                    <p className="text-xs font-bold text-gray-300 mt-1">${token.priceUsd ? parseFloat(token.priceUsd).toExponential(2) : '–'}</p>
                  </div>

                  <motion.button
                    whileHover={{ scale: 1.05, backgroundColor: '#facc15' }}
                    whileTap={{ scale: 0.95 }}
                    onClick={(e) => { e.stopPropagation(); navigate(`/swap?token=${token.address}&symbol=${token.symbol}&logo=${encodeURIComponent(token.icon || '')}`); }}
                    className="w-full bg-primary/90 text-[#020617] font-black py-2.5 rounded-xl text-[10px] uppercase tracking-widest shadow-lg shadow-primary/20 flex items-center justify-center gap-2"
                  >
                    Swap Now <ArrowUpRight size={14} />
                  </motion.button>
                </motion.div>
              ))
            )}
          </div>
        </div>

        {/* Market Movers Section */}
        <div className="space-y-4">
          <div className="flex justify-between items-center px-1">
            <h2 className="font-black text-sm text-gray-400 uppercase tracking-widest flex items-center gap-2">
              <TrendingUp size={14} className="text-green-400" />
              Market Movers
            </h2>
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500" />
            </span>
          </div>

          <div className="space-y-3">
            {marketData.length === 0 ? (
              <div className="p-8 text-center text-xs text-gray-600 border border-white/5 rounded-2xl bg-white/5">
                No market data available
              </div>
            ) : (
              marketData.map((coin: any) => (
                <motion.div
                  key={coin.id}
                  onClick={() => onSelect(coin)}
                  whileHover={{ x: 5, backgroundColor: '#1E293B' }}
                  whileTap={{ scale: 0.98 }}
                  className="flex justify-between items-center bg-[#0F172A] p-4 rounded-[1.5rem] border border-white/5 transition-all cursor-pointer group shadow-sm hover:shadow-black/50"
                >
                  <div className="flex items-center gap-4">
                    <motion.img
                      whileHover={{ rotate: 15 }}
                      src={`https://assets.coincap.io/assets/icons/${coin.symbol?.toLowerCase()}@2x.png`}
                      className="w-10 h-10 rounded-full shadow-lg bg-white/5"
                      onError={(e: any) => e.target.src = 'https://via.placeholder.com/32'}
                      alt={coin.name}
                    />
                    <div>
                      <h4 className="font-black text-sm text-white leading-tight">{coin.name}</h4>
                      <span className="text-[10px] font-bold text-gray-500">{coin.symbol}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-black text-sm text-white">
                      ${parseFloat(coin.priceUsd || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                    <div className={`text-[10px] font-bold flex items-center justify-end gap-1 ${parseFloat(coin.changePercent24Hr || 0) >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                      {parseFloat(coin.changePercent24Hr || 0) >= 0 ? <TrendingUp size={10} /> : <ArrowDownLeft size={10} />}
                      {Math.abs(parseFloat(coin.changePercent24Hr || 0)).toFixed(2)}%
                    </div>
                  </div>
                </motion.div>
              ))
            )}
          </div>
        </div>
      </section>
    </>
  );
};