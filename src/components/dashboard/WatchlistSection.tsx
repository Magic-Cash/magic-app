/**
 * WatchlistSection — Improved with pump.fun support
 * - Now utilizes the shared TokenDetailModal from Home.tsx via onSelect prop
 */
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Flame, TrendingUp, TrendingDown, Search, X, Loader2 } from 'lucide-react';

interface WatchlistSectionProps {
  tokens: any[];
  onAdd: (token: any) => void;
  onRemove?: (tokenId: string) => void;
  onSelect?: (token: any) => void;
  currencyMode?: 'SOL' | 'USD';
  solPrice?: number;
}

const fetchTokenByCA = async (ca: string): Promise<any | null> => {
  try {
    const r = await fetch(`https://api.dexscreener.com/latest/dex/tokens/${ca}`);
    const json = await r.json();
    const pair = json.pairs?.[0];
    if (!pair) return null;
    return {
      id: ca,
      address: ca,
      symbol: pair.baseToken?.symbol || 'UNKNOWN',
      name: pair.baseToken?.name || 'Unknown Token',
      priceUsd: pair.priceUsd || '0',
      changePercent24Hr: pair.priceChange?.h24 || '0',
      change24h: parseFloat(pair.priceChange?.h24 || '0'),
      volume24h: parseFloat(pair.volume?.h24 || '0'),
      marketCap: parseFloat(pair.fdv || pair.marketCap || '0'),
      icon: pair.info?.imageUrl || `https://ui-avatars.com/api/?name=${pair.baseToken?.symbol}&background=random&color=fff&bold=true`,
      url: pair.url,
      isCustom: true,
      isPumpFun: ca.toLowerCase().endsWith('pump'),
    };
  } catch {
    return null;
  }
};

const fetchTokenBySymbol = async (symbol: string): Promise<any | null> => {
  try {
    const r = await fetch(`https://api.coincap.io/v2/assets?search=${symbol}&limit=1`);
    const json = await r.json();
    const asset = json.data?.[0];
    if (!asset) return null;
    return {
      id: asset.id,
      address: asset.id,
      symbol: asset.symbol,
      name: asset.name,
      priceUsd: asset.priceUsd || '0',
      changePercent24Hr: asset.changePercent24Hr || '0',
      change24h: parseFloat(asset.changePercent24Hr || '0'),
      volume24h: parseFloat(asset.volumeUsd24Hr || '0'),
      marketCap: parseFloat(asset.marketCapUsd || '0'),
      icon: `https://assets.coincap.io/assets/icons/${asset.symbol.toLowerCase()}@2x.png`,
      isCustom: true,
      isPumpFun: false,
    };
  } catch {
    return null;
  }
};

export const WatchlistSection: React.FC<WatchlistSectionProps> = ({
  tokens,
  onAdd,
  onRemove,
  onSelect,
  currencyMode = 'USD',
  solPrice = 145,
}) => {
  const [showSearch, setShowSearch] = useState(false);
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchResult, setSearchResult] = useState<any>(null);
  const [searchError, setSearchError] = useState('');

  const handleSearch = async () => {
    if (!query.trim()) return;
    setSearching(true);
    setSearchError('');
    setSearchResult(null);
    const q = query.trim();
    let found: any = null;
    
    if (q.length > 20) {
      found = await fetchTokenByCA(q);
    } else {
      found = await fetchTokenBySymbol(q);
    }

    if (found) {
      setSearchResult(found);
    } else {
      setSearchError('Token not found. Try a Solana contract address or symbol.');
    }
    setSearching(false);
  };

  const handleAdd = () => {
    if (!searchResult) return;
    onAdd(searchResult);
    setSearchResult(null);
    setQuery('');
    setShowSearch(false);
  };

  return (
    <>
      <section className="mt-2 mb-24">
        <div className="flex justify-between items-center mb-4 px-1">
          <h2 className="font-black text-sm text-gray-400 uppercase tracking-widest flex items-center gap-2">
            <span className="w-1.5 h-1.5 bg-yellow-400 rounded-full" />
            Watchlist
          </h2>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setShowSearch(true)}
            className="text-[10px] font-bold bg-primary/10 text-primary border border-primary/20 px-3 py-1.5 rounded-full hover:bg-primary hover:text-black transition flex items-center gap-1 active:scale-95"
          >
            <Plus size={12} /> Add Token
          </motion.button>
        </div>

        {tokens.length === 0 ? (
          <motion.div
            onClick={() => setShowSearch(true)}
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.98 }}
            className="flex flex-col items-center justify-center py-10 text-xs text-gray-500 border border-dashed border-white/10 rounded-[1.5rem] bg-white/5 hover:bg-white/8 transition cursor-pointer"
          >
            <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center mb-3 border border-white/5">
              <Search size={18} className="text-gray-400" />
            </div>
            <p className="font-bold">Track your favorite tokens</p>
            <p className="text-gray-600 mt-1">Paste a CA or search by symbol</p>
          </motion.div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {tokens.map((t: any, i: number) => (
              <motion.div
                key={t.id || t.address || i}
                onClick={() => onSelect?.(t)}
                whileHover={{ scale: 1.02, y: -2 }}
                whileTap={{ scale: 0.97 }}
                className="bg-[#0F172A] p-5 rounded-[1.5rem] border border-white/5 h-40 flex flex-col justify-between hover:border-primary/30 transition cursor-pointer active:scale-95 group relative overflow-hidden"
              >
                <div className="absolute top-0 right-0 w-16 h-16 bg-white/5 rounded-full blur-2xl -mr-8 -mt-8 group-hover:bg-primary/10 transition" />

                <div className="flex justify-between items-start relative z-10">
                  <div className="flex gap-2.5 items-center">
                    <div className="w-9 h-9 rounded-xl overflow-hidden bg-white/5 border border-white/5 flex-shrink-0 flex items-center justify-center">
                      <img
                        src={t.icon}
                        className="w-full h-full object-cover"
                        onError={(e: any) => { e.target.onerror = null; e.target.src = `https://ui-avatars.com/api/?name=${t.symbol}&background=random&color=fff&bold=true`; }}
                        alt={t.symbol}
                      />
                    </div>
                    <div>
                      <p className="font-black text-xs text-white leading-tight">{t.symbol}</p>
                      {t.isPumpFun && (
                        <span className="text-[8px] text-orange-400 flex items-center gap-0.5">
                          <Flame size={7} /> pump
                        </span>
                      )}
                    </div>
                  </div>
                  <div className={`text-[9px] font-black px-1.5 py-0.5 rounded-full ${parseFloat(t.changePercent24Hr || t.change24h || '0') >= 0 ? 'text-green-400 bg-green-500/10' : 'text-red-400 bg-red-500/10'}`}>
                    {parseFloat(t.changePercent24Hr || t.change24h || '0') >= 0 ? '+' : ''}{parseFloat(t.changePercent24Hr || t.change24h || '0').toFixed(1)}%
                  </div>
                </div>

                <div className="relative z-10 mt-auto">
                  <p className="font-black text-lg text-white tracking-tight leading-none">
                    {currencyMode === 'USD'
                      ? (parseFloat(t.priceUsd) < 0.01
                          ? `$${parseFloat(t.priceUsd).toExponential(2)}`
                          : `$${parseFloat(t.priceUsd).toLocaleString(undefined, { maximumFractionDigits: 4 })}`)
                      : `${(parseFloat(t.priceUsd) / (solPrice || 145)).toExponential(3)} SOL`}
                  </p>
                  <div className={`text-[9px] font-bold flex items-center gap-0.5 mt-1 ${parseFloat(t.changePercent24Hr || t.change24h || '0') >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                    {parseFloat(t.changePercent24Hr || t.change24h || '0') >= 0 ? <TrendingUp size={9} /> : <TrendingDown size={9} />}
                    24h
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </section>

      {/* Add Token Search Popup */}
      <AnimatePresence>
        {showSearch && (
          <div className="fixed inset-0 z-[500] flex items-end justify-center bg-black/80 backdrop-blur-sm" onClick={() => { setShowSearch(false); setSearchResult(null); setSearchError(''); }}>
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              onClick={(e) => e.stopPropagation()}
              className="bg-[#050D1A] w-full max-w-lg rounded-t-[3rem] border-t border-white/10 shadow-2xl p-8 pb-12"
            >
              <div className="w-12 h-1.5 bg-white/10 rounded-full mx-auto mb-6" />
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-black text-white">Add to Watchlist</h3>
                <button onClick={() => setShowSearch(false)} className="p-2 bg-white/5 rounded-full text-gray-400"><X size={20} /></button>
              </div>

              <div className="flex gap-2 mb-6">
                <input
                  value={query}
                  onChange={(e) => { setQuery(e.target.value); setSearchError(''); setSearchResult(null); }}
                  onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                  placeholder="CA or symbol (e.g. BTC, pump...)"
                  className="flex-1 bg-black/40 border border-white/10 rounded-2xl px-5 py-4 text-xs outline-none focus:border-primary text-white font-mono"
                  autoFocus
                />
                <button
                  onClick={handleSearch}
                  disabled={searching || !query.trim()}
                  className="px-5 py-4 bg-primary text-black font-black rounded-2xl text-xs uppercase tracking-widest disabled:opacity-40"
                >
                  {searching ? <Loader2 size={18} className="animate-spin" /> : <Search size={18} />}
                </button>
              </div>

              {searchError && <p className="text-[10px] text-red-400 font-bold mb-6 px-1">{searchError}</p>}

              {searchResult && (
                <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="bg-white/5 border border-white/10 rounded-[2rem] p-5 mb-8">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-2xl bg-white/5 border border-white/5 overflow-hidden flex items-center justify-center">
                        <img
                          src={searchResult.icon}
                          className="w-full h-full object-cover"
                          onError={(e: any) => { e.target.onerror = null; e.target.src = `https://ui-avatars.com/api/?name=${searchResult.symbol}&background=random&color=fff&bold=true`; }}
                        />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-black text-white">{searchResult.symbol}</p>
                          {searchResult.isPumpFun && (
                            <span className="text-[9px] text-orange-400 font-black flex items-center gap-0.5 bg-orange-500/10 px-2 py-0.5 rounded-full">
                              <Flame size={9} /> pump
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] text-gray-500 font-bold tracking-tight">{searchResult.name}</p>
                      </div>
                    </div>
                    <motion.button
                      whileTap={{ scale: 0.95 }}
                      onClick={handleAdd}
                      className="px-6 py-3 bg-primary text-black font-black rounded-xl text-[10px] uppercase tracking-widest shadow-lg shadow-primary/20"
                    >
                      Import
                    </motion.button>
                  </div>
                </motion.div>
              )}
              
              <p className="text-[9px] text-gray-700 font-bold text-center uppercase tracking-widest">Powered by DexScreener & CoinCap</p>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};