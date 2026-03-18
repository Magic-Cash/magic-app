import React, { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { BottomNav } from '../../components/layout/BottomNav';
import { 
  User, Shield, LogOut, ChevronRight, Moon, Globe, DollarSign, 
  X, Check, ScanLine, Lock, Eye, EyeOff, Key, Mail, 
  Camera, Calendar, Loader2, HelpCircle, ShieldCheck, ArrowLeft, Copy
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import bs58 from 'bs58';

export const Settings = () => {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<any>(null);
  const [currency, setCurrency] = useState('USD');
  
  const [showCurrencyModal, setShowCurrencyModal] = useState(false);
  const [showSecurityModal, setShowSecurityModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);

  const [secData, setSecData] = useState({ 
    view: 'main', 
    oldPin: '', 
    newPin: '', 
    confirmPin: '', 
    newPassword: '', 
    confirmPassword: '', 
    error: ''
  });
  const [showPass, setShowPass] = useState(false);

  const [editProfile, setEditProfile] = useState({ username: '', bio: '', birthday: '', avatar_url: '' });
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);

  const currencies = [
    { code: 'USD', name: 'US Dollar' },
    { code: 'IDR', name: 'Indonesian Rupiah' },
    { code: 'MYR', name: 'Malaysian Ringgit' },
    { code: 'EUR', name: 'Euro' },
    { code: 'GBP', name: 'British Pound' }
  ];

  useEffect(() => {
    fetchProfile();
    const savedCur = localStorage.getItem('appCurrency');
    if(savedCur) setCurrency(savedCur);
  }, []);

  const fetchProfile = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data } = await supabase.from('profiles').select('*').eq('id', user.id).single();
      setProfile({ ...data, email: user.email });
      setEditProfile({
        username: data?.username || '',
        bio: data?.bio || '',
        birthday: data?.birthday || '',
        avatar_url: data?.avatar_url || ''
      });
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/login');
  };

  const uploadAvatar = async (event: any) => {
    try {
      setUploading(true);
      if (!event.target.files || event.target.files.length === 0) return;
      const file = event.target.files[0];
      const fileExt = file.name.split('.').pop();
      const fileName = `${Math.random()}.${fileExt}`;
      const filePath = `${profile.id}/${fileName}`;
      const { error: uploadError } = await supabase.storage.from('avatars').upload(filePath, file);
      if (uploadError) throw uploadError;
      const { data } = supabase.storage.from('avatars').getPublicUrl(filePath);
      const { error: updateError } = await supabase.from('profiles').update({ avatar_url: data.publicUrl }).eq('id', profile.id);
      if (updateError) throw updateError;
      setEditProfile({ ...editProfile, avatar_url: data.publicUrl });
      setProfile({ ...profile, avatar_url: data.publicUrl });
      alert('Avatar updated!');
    } catch (error: any) { alert(error.message); } finally { setUploading(false); }
  };

  const handleSaveProfile = async () => {
    setLoading(true);
    try {
      const { error } = await supabase.from('profiles').update({
        username: editProfile.username, bio: editProfile.bio, birthday: editProfile.birthday,
      }).eq('id', profile.id);
      if (error) throw error;
      setProfile({ ...profile, ...editProfile });
      alert("Profile updated!"); setShowProfileModal(false);
    } catch (err: any) { alert("Failed: " + err.message); } finally { setLoading(false); }
  };

  const handleChangePin = async () => {
      setSecData({...secData, error: ''});
      
      if(secData.oldPin !== profile.transaction_pin) {
          setSecData(prev => ({...prev, error: 'Incorrect Old PIN'})); return;
      }
      if(secData.newPin.length !== 6) {
          setSecData(prev => ({...prev, error: 'New PIN must be 6 digits'})); return;
      }
      if(secData.newPin !== secData.confirmPin) {
          setSecData(prev => ({...prev, error: 'PINs do not match'})); return;
      }

      setLoading(true);
      const { error } = await supabase.from('profiles').update({ transaction_pin: secData.newPin }).eq('id', profile.id);
      if(!error) {
          setProfile({...profile, transaction_pin: secData.newPin});
          alert("PIN Successfully Changed!");
          setSecData({ view: 'main', oldPin: '', newPin: '', confirmPin: '', newPassword: '', confirmPassword: '', error: '' });
          setShowSecurityModal(false);
      } else {
          alert("Error updating PIN");
      }
      setLoading(false);
  };

  const handleChangePassword = async () => {
      setSecData({...secData, error: ''});

      if(secData.newPassword.length < 6) {
          setSecData(prev => ({...prev, error: 'Password min 6 chars'})); return;
      }
      if(secData.newPassword !== secData.confirmPassword) {
          setSecData(prev => ({...prev, error: 'Passwords do not match'})); return;
      }

      setLoading(true);
      const { error } = await supabase.auth.updateUser({ password: secData.newPassword });
      if(!error) {
          alert("Password Successfully Changed!");
          setSecData({ view: 'main', oldPin: '', newPin: '', confirmPin: '', newPassword: '', confirmPassword: '', error: '' });
          setShowSecurityModal(false);
      } else {
          setSecData(prev => ({...prev, error: error.message}));
      }
      setLoading(false);
  };

  const selectCurrency = (code: string) => {
    setCurrency(code); localStorage.setItem('appCurrency', code); setShowCurrencyModal(false);
  };

  return (
    <div className="h-screen w-full bg-black text-white flex justify-center font-sans selection:bg-primary/30">
      <div className="w-full max-w-md h-full bg-[#020617] overflow-hidden flex flex-col font-sans selection:bg-primary/30 shadow-[0_0_50px_rgba(0,0,0,0.5)] border-x border-white/5">
      <header className="px-6 pt-8 pb-4 shrink-0 bg-[#020617] z-10">
        <h1 className="text-2xl font-black tracking-tight">Settings</h1>
      </header>

      <div className="flex-1 overflow-y-auto px-6 pb-32 scrollbar-hide">
        <div className="flex items-center gap-5 p-6 bg-[#0F172A] rounded-[2rem] border border-white/5 shadow-lg mb-8 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-primary/5 to-transparent"></div>
          <div className="relative z-10">
              <div className="w-20 h-20 bg-gradient-to-tr from-primary to-yellow-300 rounded-full flex items-center justify-center text-black font-black text-3xl shadow-xl shadow-primary/20 overflow-hidden border-4 border-[#0F172A]">
                 {profile?.avatar_url ? (<img src={profile.avatar_url} className="w-full h-full object-cover" />) : (profile?.username?.charAt(0).toUpperCase() || 'U')}
              </div>
              <div className={`absolute bottom-0 right-0 w-6 h-6 rounded-full border-4 border-[#0F172A] ${profile?.verified ? 'bg-green-500' : 'bg-gray-500'}`}></div>
          </div>
          <div className="relative z-10">
            <h2 className="font-black text-xl text-white tracking-tight">@{profile?.username || 'User'}</h2>
            <p className="text-xs text-gray-400 break-all w-48 mb-2 font-medium">{profile?.email}</p>
            <span className={`px-2 py-0.5 text-[10px] font-black rounded border tracking-wide ${profile?.verified ? 'bg-green-500/10 text-green-500 border-green-500/30' : 'bg-gray-800 text-gray-400 border-gray-700'}`}>
                {profile?.verified ? 'VERIFIED' : 'UNVERIFIED'}
            </span>
          </div>
        </div>

        <div className="space-y-8">
          <Section title="Preferences">
            <button onClick={() => setShowCurrencyModal(true)} className="w-full">
               <SettingItem icon={<DollarSign />} label="Currency" value={currency} />
            </button>
            <SettingItem icon={<Globe />} label="Language" value="English" />
            <SettingItem icon={<Moon />} label="Dark Mode" value="On" />
          </Section>

          <Section title="Account & Security">
            <button onClick={() => setShowProfileModal(true)} className="w-full">
               <SettingItem icon={<User />} label="Personal Information" />
            </button>
            <button onClick={() => setShowSecurityModal(true)} className="w-full">
               <SettingItem icon={<Shield />} label="Security & PIN" />
            </button>
            <button onClick={() => { setSecData({...secData, view: 'export_keys', error: ''}); setShowSecurityModal(true); }} className="w-full">
               <SettingItem icon={<Key />} label="Export Wallet Keys" />
            </button>
            <button onClick={() => window.open('https://magiccash.io/support', '_blank')} className="w-full">
               <SettingItem icon={<HelpCircle />} label="Contact Support" />
            </button>
            <button onClick={() => setSecData({...secData, error: 'KYC Portal Opening Soon!'})} className="w-full">
               <SettingItem icon={<ScanLine />} label="KYC Verification" />
            </button>
          </Section>

          <button onClick={handleLogout} className="w-full bg-[#0F172A] border border-red-500/20 text-red-500 font-black py-4 rounded-xl mt-4 hover:bg-red-500 hover:text-white transition flex items-center justify-center gap-2 text-sm uppercase tracking-widest active:scale-95 shadow-lg">
            <LogOut size={18} /> Log Out
          </button>
          <p className="text-center text-[10px] text-gray-600 mt-8 font-mono">v2.4.1 (Build 502)</p>
        </div>
      </div>

      <BottomNav />

      <AnimatePresence>
        {showCurrencyModal && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4">
              <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="absolute inset-0 bg-black/80 backdrop-blur-md" onClick={() => setShowCurrencyModal(false)}></motion.div>
              <motion.div initial={{y: 100}} animate={{y: 0}} exit={{y: 100}} className="bg-[#0F172A] w-full max-w-sm rounded-[2rem] p-6 border border-white/10 relative z-10 shadow-2xl">
                 <div className="flex justify-between items-center mb-6">
                    <h3 className="font-black text-xl">Select Currency</h3>
                    <button onClick={() => setShowCurrencyModal(false)} className="p-2 bg-white/5 rounded-full hover:bg-white/10 transition"><X size={18}/></button>
                 </div>
                 <div className="space-y-2">
                    {currencies.map((c) => (
                       <button key={c.code} onClick={() => selectCurrency(c.code)} className={`w-full flex justify-between items-center p-4 rounded-xl border transition active:scale-95 ${currency === c.code ? 'bg-primary/10 border-primary/50 text-primary' : 'bg-white/5 border-transparent hover:bg-white/10'}`}>
                          <div className="flex items-center gap-3"><span className="font-black">{c.code}</span><span className="text-xs text-gray-400 font-bold">{c.name}</span></div>
                          {currency === c.code && <Check size={18} />}
                       </button>
                    ))}
                 </div>
              </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showProfileModal && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
              <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="absolute inset-0 bg-black/90 backdrop-blur-md" onClick={() => setShowProfileModal(false)}></motion.div>
              <motion.div initial={{scale:0.95, y:20}} animate={{scale:1, y:0}} exit={{scale:0.95, y:20}} className="bg-[#0F172A] w-full max-w-sm rounded-[2.5rem] p-8 border border-white/10 relative z-10 shadow-2xl">
                 <div className="flex justify-between items-center mb-8">
                    <h3 className="font-black text-xl text-white flex items-center gap-2"><User size={20} className="text-primary"/> Personal Info</h3>
                    <button onClick={() => setShowProfileModal(false)} className="p-2 bg-white/5 rounded-full hover:bg-white/10 transition"><X size={18}/></button>
                 </div>
                 <div className="flex flex-col items-center mb-8 relative">
                    <div className="w-24 h-24 bg-white/5 rounded-full flex items-center justify-center border border-white/10 overflow-hidden relative group shadow-inner">
                       {uploading ? <Loader2 className="animate-spin text-primary"/> : editProfile.avatar_url ? (<img src={editProfile.avatar_url} className="w-full h-full object-cover"/>) : (<span className="text-4xl font-black text-gray-600">{editProfile.username.charAt(0).toUpperCase()}</span>)}
                       <label className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition cursor-pointer"><Camera size={24} className="text-white"/><input type="file" accept="image/*" onChange={uploadAvatar} className="hidden" /></label>
                    </div>
                    <p className="text-[10px] text-gray-500 mt-3 font-bold uppercase tracking-wide">Tap to upload</p>
                 </div>
                 <div className="space-y-5">
                    <div><label className="text-[10px] font-black text-gray-500 uppercase tracking-wider mb-2 block ml-1">Username</label><input value={editProfile.username} onChange={(e) => setEditProfile({...editProfile, username: e.target.value})} className="w-full bg-[#020617] border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-primary outline-none font-bold" /></div>
                    <div className="w-full"><label className="text-[10px] font-black text-gray-500 uppercase tracking-wider mb-2 block ml-1 flex items-center gap-1"><Calendar size={12}/> Date of Birth</label><div className="w-full bg-[#020617] border border-white/10 rounded-xl px-4 py-3 relative"><input type="date" value={editProfile.birthday} onChange={(e) => setEditProfile({...editProfile, birthday: e.target.value})} className="w-full bg-transparent text-sm text-white focus:outline-none block font-bold" /></div></div>
                    <div><label className="text-[10px] font-black text-gray-500 uppercase tracking-wider mb-2 block ml-1">Bio</label><textarea rows={2} value={editProfile.bio} onChange={(e) => setEditProfile({...editProfile, bio: e.target.value})} placeholder="Tell us about yourself..." className="w-full bg-[#020617] border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-primary outline-none resize-none font-medium" /></div>
                    <button onClick={handleSaveProfile} disabled={loading} className="w-full bg-primary text-black font-black py-4 rounded-xl hover:bg-yellow-400 transition mt-4 disabled:opacity-50 shadow-lg active:scale-95 uppercase tracking-widest text-xs">{loading ? 'Saving...' : 'Save Profile'}</button>
                 </div>
              </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showSecurityModal && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="absolute inset-0 bg-black/90 backdrop-blur-md" onClick={() => setShowSecurityModal(false)}></motion.div>
            <motion.div initial={{scale:0.95, y:20}} animate={{scale:1, y:0}} exit={{scale:0.95, y:20}} className="bg-[#0F172A] w-full max-w-sm rounded-[2.5rem] p-8 border border-white/10 relative z-10 shadow-2xl overflow-hidden">
               
               {secData.view === 'main' && (
                   <>
                       <div className="flex justify-between items-center mb-8">
                          <h3 className="font-black text-xl text-white flex items-center gap-2"><ShieldCheck size={24} className="text-primary"/> Security & PIN</h3>
                          <button onClick={() => setShowSecurityModal(false)} className="p-2 bg-white/5 rounded-full hover:bg-white/10 transition"><X size={18}/></button>
                       </div>
                       <div className="space-y-4">
                          <div className="bg-[#020617] p-4 rounded-2xl border border-white/5 space-y-4 mb-4">
                             <div><label className="text-[10px] font-black text-gray-500 uppercase tracking-wider mb-2 flex items-center gap-1"><Mail size={12}/> Email Address</label><input disabled value={profile?.email || ''} className="w-full bg-white/5 border border-white/5 rounded-xl px-4 py-3 text-sm text-gray-400 cursor-not-allowed font-medium"/></div>
                          </div>
                          
                          <button onClick={() => setSecData({...secData, view: 'change_pin', error: ''})} className="w-full flex items-center justify-between bg-[#020617] p-4 rounded-2xl border border-white/5 hover:border-primary/30 transition active:scale-98 group">
                              <div className="flex items-center gap-4">
                                  <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-black transition"><Key size={20}/></div>
                                  <div className="text-left"><p className="font-black text-sm text-white">Change PIN</p><p className="text-[10px] text-gray-500 font-bold">Update transaction PIN</p></div>
                              </div>
                              <ChevronRight size={18} className="text-gray-500 group-hover:text-white transition"/>
                          </button>

                          <button onClick={() => setSecData({...secData, view: 'change_password', error: ''})} className="w-full flex items-center justify-between bg-[#020617] p-4 rounded-2xl border border-white/5 hover:border-primary/30 transition active:scale-98 group">
                              <div className="flex items-center gap-4">
                                  <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-black transition"><Lock size={20}/></div>
                                  <div className="text-left"><p className="font-black text-sm text-white">Change Password</p><p className="text-[10px] text-gray-500 font-bold">Update login password</p></div>
                              </div>
                              <ChevronRight size={18} className="text-gray-500 group-hover:text-white transition"/>
                          </button>
                       </div>
                   </>
               )}

               {secData.view === 'change_pin' && (
                   <>
                       <div className="flex justify-between items-center mb-8">
                          <div className="flex items-center gap-3">
                              <button onClick={() => setSecData({...secData, view: 'main', error: ''})} className="p-2 bg-white/5 rounded-full hover:bg-white/10 transition"><ArrowLeft size={18}/></button>
                              <h3 className="font-black text-xl text-white">Change PIN</h3>
                          </div>
                       </div>
                       <div className="space-y-5">
                           <div>
                               <label className="text-[10px] font-black text-gray-500 uppercase tracking-wider mb-2 block ml-1">Current PIN</label>
                               <input type="tel" maxLength={6} value={secData.oldPin} onChange={(e) => setSecData({...secData, oldPin: e.target.value.replace(/[^0-9]/g, '')})} className="w-full bg-[#020617] border border-white/10 rounded-xl px-4 py-4 text-center tracking-[0.5em] font-black text-white focus:border-primary outline-none text-xl"/>
                           </div>
                           <div>
                               <label className="text-[10px] font-black text-gray-500 uppercase tracking-wider mb-2 block ml-1">New PIN</label>
                               <input type="tel" maxLength={6} value={secData.newPin} onChange={(e) => setSecData({...secData, newPin: e.target.value.replace(/[^0-9]/g, '')})} className="w-full bg-[#020617] border border-white/10 rounded-xl px-4 py-4 text-center tracking-[0.5em] font-black text-white focus:border-primary outline-none text-xl"/>
                           </div>
                           <div>
                               <label className="text-[10px] font-black text-gray-500 uppercase tracking-wider mb-2 block ml-1">Confirm New PIN</label>
                               <input type="tel" maxLength={6} value={secData.confirmPin} onChange={(e) => setSecData({...secData, confirmPin: e.target.value.replace(/[^0-9]/g, '')})} className="w-full bg-[#020617] border border-white/10 rounded-xl px-4 py-4 text-center tracking-[0.5em] font-black text-white focus:border-primary outline-none text-xl"/>
                           </div>
                           
                           {secData.error && <p className="text-red-500 text-xs text-center font-bold animate-pulse bg-red-500/10 py-2 rounded-lg">{secData.error}</p>}

                           <button onClick={handleChangePin} disabled={loading} className="w-full bg-primary text-black font-black py-4 rounded-xl hover:bg-yellow-400 transition mt-4 disabled:opacity-50 shadow-lg active:scale-95 uppercase tracking-widest text-xs">
                               {loading ? <Loader2 className="animate-spin mx-auto"/> : 'Update PIN'}
                           </button>
                       </div>
                   </>
               )}

               {secData.view === 'change_password' && (
                   <>
                       <div className="flex justify-between items-center mb-8">
                          <div className="flex items-center gap-3">
                              <button onClick={() => setSecData({...secData, view: 'main', error: ''})} className="p-2 bg-white/5 rounded-full hover:bg-white/10 transition"><ArrowLeft size={18}/></button>
                              <h3 className="font-black text-xl text-white">Change Password</h3>
                          </div>
                       </div>
                       <div className="space-y-5">
                           <div className="relative">
                               <label className="text-[10px] font-black text-gray-500 uppercase tracking-wider mb-2 block ml-1">New Password</label>
                               <input type={showPass ? 'text' : 'password'} value={secData.newPassword} onChange={(e) => setSecData({...secData, newPassword: e.target.value})} className="w-full bg-[#020617] border border-white/10 rounded-xl px-4 py-4 text-white focus:border-primary outline-none font-bold"/>
                               <button onClick={() => setShowPass(!showPass)} className="absolute right-4 top-[2.8rem] text-gray-500 hover:text-white transition">{showPass ? <EyeOff size={18}/> : <Eye size={18}/>}</button>
                           </div>
                           <div>
                               <label className="text-[10px] font-black text-gray-500 uppercase tracking-wider mb-2 block ml-1">Confirm Password</label>
                               <input type={showPass ? 'text' : 'password'} value={secData.confirmPassword} onChange={(e) => setSecData({...secData, confirmPassword: e.target.value})} className="w-full bg-[#020617] border border-white/10 rounded-xl px-4 py-4 text-white focus:border-primary outline-none font-bold"/>
                           </div>
                           
                           {secData.error && <p className="text-red-500 text-xs text-center font-bold animate-pulse bg-red-500/10 py-2 rounded-lg">{secData.error}</p>}

                           <button onClick={handleChangePassword} disabled={loading} className="w-full bg-primary text-black font-black py-4 rounded-xl hover:bg-yellow-400 transition mt-4 disabled:opacity-50 shadow-lg active:scale-95 uppercase tracking-widest text-xs">
                               {loading ? <Loader2 className="animate-spin mx-auto"/> : 'Update Password'}
                           </button>
                       </div>
                   </>
               )}

               {secData.view === 'export_keys' && (
                   <>
                       <div className="flex justify-between items-center mb-8">
                          <div className="flex items-center gap-3">
                              <button onClick={() => setSecData({...secData, view: 'main', error: ''})} className="p-2 bg-white/5 rounded-full hover:bg-white/10 transition"><ArrowLeft size={18}/></button>
                              <h3 className="font-black text-xl text-white">Export Keys</h3>
                          </div>
                          <button onClick={() => setShowSecurityModal(false)} className="p-2 bg-white/5 rounded-full hover:bg-white/10 transition"><X size={18}/></button>
                       </div>
                       <div className="space-y-5">
                           <div className="bg-red-500/10 border border-red-500/20 p-4 rounded-xl mb-4">
                               <h4 className="flex items-center gap-2 text-red-500 font-black text-sm mb-2"><Shield size={16}/> Warning: Keep it safe!</h4>
                               <p className="text-xs text-red-400/80 leading-relaxed font-medium">Never share your private key with anyone. Anyone with your private key has full control of your assets.</p>
                           </div>
                           
                           <div>
                               <label className="text-[10px] font-black text-gray-500 uppercase tracking-wider mb-2 block ml-1">Public Key (Wallet Address)</label>
                               <div className="w-full bg-[#020617] border border-white/10 rounded-xl px-4 py-4 text-white font-mono text-xs break-all relative">
                                   {profile?.wallet_address}
                                   <button onClick={() => {navigator.clipboard.writeText(profile?.wallet_address); alert("Copied Public Key") }} className="absolute right-2 top-2 p-2 bg-white/5 hover:bg-white/10 rounded-lg transition"><Copy size={16} className="text-primary"/></button>
                               </div>
                           </div>
                           
                           <div className="relative">
                               <label className="text-[10px] font-black text-gray-500 uppercase tracking-wider mb-2 block ml-1">Private Key</label>
                               <div className="w-full bg-[#020617] border border-white/10 rounded-xl px-4 py-4 text-white font-mono text-xs break-all relative pr-12 min-h-[50px]">
                                   {(() => {
                                       if (!showPass) return "••••••••••••••••••••••••••••••••••••••••••••••";
                                       
                                       const sk = localStorage.getItem('mc_sk');
                                       if (!sk) return "Not generated locally";
                                       
                                       try {
                                           // Try to parse if it's an array
                                           const parsed = JSON.parse(sk);
                                           if (Array.isArray(parsed)) return bs58.encode(Uint8Array.from(parsed));
                                           return sk; // Return as-is if not an array but valid JSON string
                                       } catch (e) {
                                           // If it's a raw base58 string or just invalid JSON, return the raw string
                                           return sk; 
                                       }
                                   })()}
                                   <div className="absolute right-2 top-2 flex flex-col gap-2">
                                       <button onClick={() => setShowPass(!showPass)} className="p-2 bg-white/5 hover:bg-white/10 rounded-lg transition"><Eye size={16} className="text-gray-400"/></button>
                                       {showPass && localStorage.getItem('mc_sk') && (
                                           <button onClick={() => {
                                               const sk = localStorage.getItem('mc_sk') || '';
                                               try {
                                                   const parsed = JSON.parse(sk);
                                                   navigator.clipboard.writeText(Array.isArray(parsed) ? bs58.encode(Uint8Array.from(parsed)) : sk);
                                               } catch(e) {
                                                   navigator.clipboard.writeText(sk);
                                               }
                                               alert("Copied Private Key") 
                                           }} className="p-2 bg-white/5 hover:bg-white/10 rounded-lg transition"><Copy size={16} className="text-red-400"/></button>
                                       )}
                                   </div>
                               </div>
                           </div>
                       </div>
                   </>
               )}

            </motion.div>
          </div>
        )}
      </AnimatePresence>
      </div>
    </div>
  );
};

const Section = ({ title, children }: any) => (<div><h3 className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-3 px-1">{title}</h3><div className="space-y-2">{children}</div></div>);
const SettingItem = ({ icon, label, value }: any) => (
  <div className="w-full flex justify-between items-center py-4 bg-[#0F172A] border border-white/5 rounded-2xl px-4 hover:border-primary/30 hover:bg-[#1E293B] transition cursor-pointer active:scale-98 group">
      <div className="flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-[#020617] flex items-center justify-center text-gray-400 group-hover:text-white transition border border-white/5">{React.cloneElement(icon, { size: 18 })}</div>
          <span className="font-bold text-sm text-gray-200 group-hover:text-white transition">{label}</span>
      </div>
      <div className="flex items-center gap-2 text-gray-500">
          {value && <span className="text-xs font-black text-primary bg-primary/10 px-2 py-1 rounded">{value}</span>}
          <ChevronRight size={16} className="group-hover:text-primary transition"/>
      </div>
  </div>
);