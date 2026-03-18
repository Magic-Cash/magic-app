import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowUpRight, ArrowDownLeft, Clock, X, TrendingUp, Calendar } from 'lucide-react';

interface TokenDetailProps {
  coin: any;
  onClose: () => void;
}

export const TokenDetail = ({ coin, onClose }: TokenDetailProps) => {
  const [activeTab, setActiveTab] = useState < 'chart' | 'history' > ('chart');
  
  return (
    <motion.div 
      initial={{ y: "100%" }}
      animate={{ y: 0 }}
      exit={{ y: "100%" }}
      transition={{ type: "spring", damping: 25, stiffness: 200 }}
      className="fixed inset-0 z-[200] bg-[#020617] flex flex-col h-screen"
    >
      <div className="pt-6 pb-4 px-6 bg-[#020617] border-b border-white/5 flex justify-between items-center z-10 sticky top-0">
        <button 
          onClick={onClose}
          className="p-2.5 bg-white/5 rounded-full text-gray-400 hover:text-white hover:bg-white/10 transition active:scale-95"
        >
          <ArrowLeft size={20} />
        </button>
        <div className="text-center">
          <h2 className="font-black text-lg text-white tracking-tight">{coin.name}</h2>
          <span className="text-xs font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-full">{coin.symbol}</span>
        </div>
        <div className="w-10"></div>
      </div>

      <div className="flex-1 overflow-y-auto bg-[#020617] scrollbar-hide">
        <div className="p-6">
          <div className="flex justify-between items-end mb-8">
            <div>
              <p className="text-gray-500 text-xs font-bold uppercase tracking-wider mb-2">Current Price</p>
              <h1 className="text-5xl font-black text-white tracking-tighter">
                ${parseFloat(coin.priceUsd).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </h1>
            </div>
            <div className={`px-3 py-1.5 rounded-full font-black text-xs flex items-center gap-1 ${parseFloat(coin.changePercent24Hr) >= 0 ? 'bg-green-500/10 text-green-400 border border-green-500/20' : 'bg-red-500/10 text-red-400 border border-red-500/20'}`}>
              {parseFloat(coin.changePercent24Hr) >= 0 ? <ArrowUpRight size={12}/> : <ArrowDownLeft size={12}/>}
              {Math.abs(parseFloat(coin.changePercent24Hr)).toFixed(2)}%
            </div>
          </div>

          <div className="flex gap-2 mb-6 bg-white/5 p-1 rounded-2xl border border-white/5">
            <TabButton label="Live Chart" icon={<TrendingUp size={14}/>} active={activeTab === 'chart'} onClick={() => setActiveTab('chart')} />
            <TabButton label="History" icon={<Clock size={14}/>} active={activeTab === 'history'} onClick={() => setActiveTab('history')} />
          </div>

          {activeTab === 'chart' ? (
            <div className="h-[400px] w-full bg-[#0F172A] rounded-[2rem] border border-white/5 overflow-hidden relative shadow-2xl">
               <iframe 
                src={`https://s.tradingview.com/widgetembed/?frameElementId=tradingview_widget&symbol=${coin.symbol}USD&interval=D&hidesidetoolbar=1&symboledit=0&saveimage=0&toolbarbg=f1f3f6&studies=[]&theme=dark&style=1&timezone=Etc%2FUTC`}
                className="w-full h-full border-none opacity-80 hover:opacity-100 transition"
                title="Chart"
              />
            </div>
          ) : (
            <div className="space-y-4">
              <HistoryItem type="receive" amount="2.5" symbol={coin.symbol} date="Today, 10:30 AM" status="Success" />
              <HistoryItem type="send" amount="0.5" symbol={coin.symbol} date="Yesterday, 4:15 PM" status="Success" />
              <HistoryItem type="receive" amount="10.0" symbol={coin.symbol} date="Jan 12, 2026" status="Success" />
            </div>
          )}
        </div>
      </div>

      <div className="p-6 bg-[#020617] border-t border-white/5 flex gap-4 pb-8">
        <ActionButton label="Send" icon={<ArrowUpRight size={18} />} variant="primary" />
        <ActionButton label="Receive" icon={<ArrowDownLeft size={18} />} variant="secondary" />
      </div>
    </motion.div>
  );
};

const TabButton = ({ label, icon, active, onClick }: { label: string, icon: any, active: boolean, onClick: () => void }) => (
  <button 
    onClick={onClick}
    className={`flex-1 py-3 rounded-xl font-bold text-xs transition-all duration-300 flex items-center justify-center gap-2 ${
      active 
      ? 'bg-[#1E293B] text-white shadow-lg' 
      : 'text-gray-500 hover:text-gray-300'
    }`}
  >
    {icon} {label}
  </button>
);

const HistoryItem = ({ type, amount, symbol, date, status }: any) => (
  <div className="flex justify-between items-center bg-[#0F172A] p-4 rounded-2xl border border-white/5 hover:border-primary/30 transition cursor-pointer active:scale-98">
    <div className="flex items-center gap-4">
      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${type === 'receive' ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'}`}>
        {type === 'receive' ? <ArrowDownLeft size={18} /> : <ArrowUpRight size={18} />}
      </div>
      <div>
        <h4 className="font-bold text-white text-sm capitalize">{type}</h4>
        <p className="text-[10px] text-gray-500 flex items-center gap-1"><Calendar size={10}/> {date}</p>
      </div>
    </div>
    <div className="text-right">
      <p className={`font-black text-sm ${type === 'receive' ? 'text-green-400' : 'text-white'}`}>
        {type === 'receive' ? '+' : '-'}{amount} {symbol}
      </p>
      <span className="text-[9px] font-bold px-2 py-0.5 bg-white/5 text-gray-400 rounded-full">{status}</span>
    </div>
  </div>
);

const ActionButton = ({ label, icon, variant }: { label: string, icon: any, variant: 'primary' | 'secondary' }) => (
  <button className={`flex-1 flex items-center justify-center gap-2 py-4 rounded-2xl font-black text-sm transition-all transform active:scale-95 ${
    variant === 'primary' 
    ? 'bg-primary text-black hover:bg-yellow-400 shadow-[0_0_20px_rgba(250,204,21,0.2)]' 
    : 'bg-[#1E293B] text-white hover:bg-[#283548] border border-white/5'
  }`}>
    {icon} {label}
  </button>
);