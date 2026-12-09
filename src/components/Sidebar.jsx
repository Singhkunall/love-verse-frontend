import React, { useState } from 'react';
import { Heart, Home, MessageCircle, Zap, Image as ImageIcon, Calendar as CalendarIcon, Gamepad2, ShoppingBag, LogOut, RotateCw, Menu, X, PlaySquare, Globe, Trophy, Radio, Touchpad, Settings, Lock } from 'lucide-react';
function SidebarBtn({ icon, label, active, onClick, badge, isPro }) {
    return (
        <button
            onClick={onClick}
            className={`w-full flex items-center gap-4 p-4 rounded-2xl font-bold transition-all duration-300 ${active
                    ? 'bg-white shadow-md text-rose-500 scale-[1.02] border border-white'
                    : 'text-gray-500 hover:bg-white/40 hover:text-gray-700'
                }`}
        >
            <div className={`relative ${active ? 'text-rose-500' : 'text-gray-400'}`}>
                {icon}
                {badge > 0 && !active && (
                    <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-rose-500 rounded-full ring-2 ring-white animate-pulse" />
                )}
            </div>
            <span className="text-sm tracking-tight">{label}</span>
            {isPro && (
                <span className="ml-auto px-2 py-0.5 text-[9px] font-black bg-amber-100 text-amber-700 border border-amber-200 rounded-full">
                    👑 PRO
                </span>
            )}
            {badge > 0 && !active && (
                <span className="ml-auto px-2 py-0.5 text-[10px] font-black bg-rose-500 text-white rounded-full shadow-sm animate-bounce">
                    {badge > 9 ? '9+' : badge}
                </span>
            )}
            {active && !isPro && <div className="ml-auto w-1.5 h-1.5 bg-rose-500 rounded-full shadow-[0_0_8px_rgba(244,63,94,0.6)]"></div>}
        </button>
    );
}

// Mobile bottom nav button
function BottomNavBtn({ icon, label, active, onClick, badge, isPro }) {
    return (
        <button
            onClick={onClick}
            className={`flex flex-col items-center justify-center gap-1 flex-1 py-2 transition-all ${active ? 'text-rose-500' : 'text-gray-400'
                }`}
        >
            <div className={`p-1.5 rounded-xl transition-all relative ${active ? 'bg-rose-50' : ''}`}>
                {icon}
                {isPro && (
                    <span className="absolute -top-1 -right-1 text-[9px] leading-none" title="Love-Verse Plus">👑</span>
                )}
                {badge > 0 && !active && (
                    <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 bg-rose-500 text-white text-[9px] font-black rounded-full flex items-center justify-center shadow-md animate-pulse">
                        {badge > 9 ? '9+' : badge}
                    </span>
                )}
            </div>
            <span className="text-[9px] font-black uppercase tracking-tight">{label}</span>
        </button>
    );
}

const Sidebar = ({ activeTab, setActiveTab, user, handleLogout, sendNudge, onSendAnniversaryToast, unreadChatCount = 0, onOpenSettings, onOpenLock, isPremium = false }) => {
    const glassStyle = "bg-white/70 backdrop-blur-2xl border border-white/50 shadow-xl";
    const [isNudging, setIsNudging] = useState(false);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    const handleNudgeClick = () => {
        if (isNudging) return;
        setIsNudging(true);
        sendNudge();
        setTimeout(() => setIsNudging(false), 2000);
    };

    const navItems = [
        { icon: <Home size={20} />, label: "Home", tab: 'home' },
        { icon: <MessageCircle size={20} />, label: "Chat", tab: 'chat' },
        { icon: <Gamepad2 size={20} />, label: "Games", tab: 'games' },
        { icon: <ImageIcon size={20} />, label: "Memories", tab: 'memories_tab' },
        { icon: <Menu size={20} />, label: "More", tab: 'more' },
        { icon: <Globe size={20} />, label: "Universe", tab: 'universe' },

    ];

    return (
        <>
            {/* DESKTOP SIDEBAR */}
            <aside className={`w-[320px] ${glassStyle} rounded-[3rem] p-6 hidden lg:flex flex-col gap-8 sticky top-8 h-[92vh]`}>
                <div className="flex items-center gap-3 px-4">
                    <div className="bg-gradient-to-tr from-rose-500 to-pink-500 p-2.5 rounded-2xl shadow-lg shadow-rose-200">
                        <Heart className="text-white fill-white" size={22} />
                    </div>
                    <h1 className="text-xl font-black tracking-tighter text-gray-800 italic">Love-Verse</h1>
                </div>

                <div className="flex flex-col gap-6 flex-1 overflow-y-auto pr-1">
                    <div className="space-y-1">
                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] ml-4 mb-2">The Essentials</p>
                        <SidebarBtn icon={<Home size={20} />} label="Home" active={activeTab === 'home'} onClick={() => setActiveTab('home')} />
                        <SidebarBtn icon={<MessageCircle size={20} />} label="Chat & Call" active={activeTab === 'chat'} onClick={() => setActiveTab('chat')} badge={unreadChatCount} />
                        <SidebarBtn icon={<PlaySquare size={20} />} label="Watch Together" active={activeTab === 'watch_together'} onClick={() => setActiveTab('watch_together')} isPro={!isPremium} />
                    </div>
                    <div className="space-y-1">
                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] ml-4 mb-2">Our Connection</p>
                        <SidebarBtn icon={<Trophy size={20} className="text-amber-500" />} label="Send 1-Year Surprise 🎁" active={false} onClick={onSendAnniversaryToast} />
                        <SidebarBtn icon={<Touchpad size={20} />} label="Virtual Touch" active={activeTab === 'virtual_touch'} onClick={() => setActiveTab('virtual_touch')} />
                        <SidebarBtn icon={<Zap size={20} />} label="Daily Routine" active={activeTab === 'routine'} onClick={() => setActiveTab('routine')} />
                        <SidebarBtn icon={<ImageIcon size={20} />} label="Memories" active={activeTab === 'memories_tab'} onClick={() => setActiveTab('memories_tab')} />
                        <SidebarBtn icon={<CalendarIcon size={20} />} label="Love Calendar" active={activeTab === 'calendar'} onClick={() => setActiveTab('calendar')} />
                        <SidebarBtn icon={<Globe size={20} />} label="Our Universe" active={activeTab === 'universe'} onClick={() => setActiveTab('universe')} />
                    </div>
                    <div className="space-y-1">
                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] ml-4 mb-2">Playground</p>
                        <SidebarBtn icon={<Gamepad2 size={20} />} label="Games" active={activeTab === 'games'} onClick={() => setActiveTab('games')} isPro={!isPremium} />
                        <SidebarBtn icon={<RotateCw size={20} />} label="Love Roulette" active={activeTab === 'roulette'} onClick={() => setActiveTab('roulette')} />
                        <SidebarBtn icon={<ShoppingBag size={20} />} label="Wishlist" active={activeTab === 'wishlist'} onClick={() => setActiveTab('wishlist')} />
                    </div>
                    <div className="pt-4">
                        <button
                            onClick={handleNudgeClick}
                            disabled={isNudging}
                            className={`w-full py-4 bg-gradient-to-r from-rose-400 to-pink-500 text-white rounded-[1.5rem] font-black text-xs shadow-lg hover:scale-[1.03] active:scale-95 transition-all flex items-center justify-center gap-2 group ${isNudging ? 'opacity-80' : ''}`}
                        >
                            <Heart size={16} fill="white" className={`${isNudging ? 'animate-bounce' : 'group-hover:animate-ping'}`} />
                            {isNudging ? 'HUG SENT! ✨' : 'SEND A HUG ❤️'}
                        </button>
                    </div>
                </div>

                <div className="pt-6 border-t border-gray-100">
                    <div className="flex items-center gap-3 px-2">
                        <div className="w-10 h-10 rounded-full bg-rose-500 flex items-center justify-center text-white font-black border-2 border-white">
                            {user?.name?.charAt(0)}
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="text-xs font-black text-gray-800 truncate">{user?.name}</p>
                            <p className="text-[9px] font-bold text-green-500 uppercase">Active Now</p>
                        </div>
                        <button onClick={onOpenSettings} title="Settings" className="p-2 text-gray-400 hover:text-rose-500 rounded-xl hover:bg-rose-50 transition-colors">
                            <Settings size={18} />
                        </button>
                        <button onClick={handleLogout} title="Logout" className="p-2 text-gray-400 hover:text-red-500 rounded-xl hover:bg-red-50 transition-colors">
                            <LogOut size={18} />
                        </button>
                    </div>
                </div>
            </aside>

            {/* MOBILE FLOATING GLASS BOTTOM DOCK (Ultra-Clean Light Theme) */}
            <div className="lg:hidden fixed bottom-2 left-3 right-3 z-50 pointer-events-auto">
                <div className="bg-white/95 backdrop-blur-2xl border border-rose-100/90 rounded-full px-3 py-1 shadow-[0_10px_35px_rgba(244,63,94,0.12)] flex items-center justify-around">
                    <BottomNavBtn icon={<Home size={20} />} label="Home" active={activeTab === 'home'} onClick={() => { setActiveTab('home'); setMobileMenuOpen(false); }} />
                    <BottomNavBtn icon={<PlaySquare size={20} />} label="Watch" active={activeTab === 'watch_together'} onClick={() => { setActiveTab('watch_together'); setMobileMenuOpen(false); }} isPro={!isPremium} />

                    {/* Elevated Pink Heart Center Hug Action Button */}
                    <button
                        onClick={handleNudgeClick}
                        className="flex flex-col items-center justify-center flex-1 py-0.5 relative"
                    >
                        <div className={`w-11 h-11 bg-gradient-to-tr from-rose-500 via-pink-500 to-rose-600 rounded-full flex items-center justify-center shadow-lg shadow-rose-300 -mt-6 border-2 border-white transition-all ${isNudging ? 'scale-90 rotate-12' : 'scale-105'}`}>
                            <Heart size={20} className="text-white fill-white" />
                        </div>
                        <span className="text-[9px] font-black text-rose-500 uppercase mt-0.5">{isNudging ? 'Sent!' : 'Hug'}</span>
                    </button>

                    <BottomNavBtn icon={<MessageCircle size={20} />} label="Chat" active={activeTab === 'chat'} onClick={() => { setActiveTab('chat'); setMobileMenuOpen(false); }} badge={unreadChatCount} />
                    <BottomNavBtn icon={<Menu size={20} />} label="Hub" active={mobileMenuOpen} onClick={() => setMobileMenuOpen(!mobileMenuOpen)} />
                </div>
            </div>

            {/* MOBILE MORE HUB DRAWER */}
            {mobileMenuOpen && (
                <div className="lg:hidden fixed inset-0 z-40 bg-black/30 backdrop-blur-sm animate-in fade-in" onClick={() => setMobileMenuOpen(false)}>
                    <div
                        className="absolute bottom-20 left-3 right-3 bg-white/95 backdrop-blur-2xl rounded-[2.5rem] p-5 shadow-2xl border border-white/80 space-y-4 max-h-[75vh] overflow-y-auto"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* User Header */}
                        <div className="flex items-center gap-3 pb-3 border-b border-rose-100/80">
                            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-rose-500 to-pink-500 flex items-center justify-center text-white font-black text-base shadow-md border-2 border-white">
                                {user?.name?.charAt(0)}
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="text-sm font-black text-gray-800 truncate">{user?.name}</p>
                                <p className="text-[10px] font-bold text-emerald-500 uppercase flex items-center gap-1">
                                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" /> Active Couple Sanctuary
                                </p>
                            </div>
                            <button onClick={() => setMobileMenuOpen(false)} aria-label="Close menu" className="p-2 text-gray-400 hover:text-gray-600 rounded-full bg-rose-50 border border-rose-100">
                                <X size={16} />
                            </button>
                        </div>

                        {/* Feature Grid Categories with Descriptions & Cohesive Palette */}
                        <div className="space-y-4">
                            {/* Section 1: Media & Cinema */}
                            <div>
                                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1 mb-2 flex items-center gap-1.5">
                                  MEDIA & CINEMA <span className="text-xs">🍿</span>
                                </p>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                    {[
                                        { icon: <PlaySquare size={18} className="text-rose-500" />, label: "Watch Together", desc: "Sync movies & shows live", tab: 'watch_together', pro: true },
                                        { icon: <Touchpad size={18} className="text-rose-500" />, label: "Virtual Touch", desc: "Touch the canvas together", tab: 'virtual_touch' },
                                    ].map((item) => (
                                        <button
                                            key={item.tab}
                                            onClick={() => {
                                                setActiveTab(item.tab);
                                                setMobileMenuOpen(false);
                                            }}
                                            className={`flex items-center gap-3 p-3 rounded-2xl border transition-all text-left shadow-sm ${activeTab === item.tab ? 'bg-rose-50/90 border-rose-300 ring-1 ring-rose-200' : 'bg-white border-rose-100/70 hover:bg-rose-50/50'}`}
                                        >
                                            <div className="w-9 h-9 rounded-xl bg-rose-50/80 border border-rose-100 flex items-center justify-center shrink-0">
                                                {item.icon}
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <div className="flex items-center justify-between gap-2">
                                                    <h5 className="text-xs font-black text-gray-800 leading-tight">{item.label}</h5>
                                                    {item.pro && !isPremium && (
                                                        <span className="px-1.5 py-0.5 text-[8px] font-black bg-amber-100 text-amber-700 rounded-full shrink-0">👑 PRO</span>
                                                    )}
                                                </div>
                                                <p className="text-[9px] text-gray-400 font-medium truncate mt-0.5">{item.desc}</p>
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Section 2: Routine & Memories */}
                            <div>
                                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1 mb-2 flex items-center gap-1.5">
                                  ROUTINE & MEMORIES <span className="text-xs">💕</span>
                                </p>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                    {[
                                        { icon: <Zap size={18} className="text-amber-500" />, label: "Daily Routine", desc: "Check off tasks together", tab: 'routine' },
                                        { icon: <ImageIcon size={18} className="text-rose-500" />, label: "Memories", desc: "Photo album & timeline", tab: 'memories_tab' },
                                        { icon: <CalendarIcon size={18} className="text-amber-500" />, label: "Love Calendar", desc: "Plan special date nights", tab: 'calendar' },
                                    ].map((item) => (
                                        <button
                                            key={item.tab}
                                            onClick={() => {
                                                setActiveTab(item.tab);
                                                setMobileMenuOpen(false);
                                            }}
                                            className={`flex items-center gap-3 p-3 rounded-2xl border transition-all text-left shadow-sm ${activeTab === item.tab ? 'bg-rose-50/90 border-rose-300 ring-1 ring-rose-200' : 'bg-white border-rose-100/70 hover:bg-rose-50/50'}`}
                                        >
                                            <div className="w-9 h-9 rounded-xl bg-amber-50/80 border border-amber-100 flex items-center justify-center shrink-0">
                                                {item.icon}
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <h5 className="text-xs font-black text-gray-800 leading-tight">{item.label}</h5>
                                                <p className="text-[9px] text-gray-400 font-medium truncate mt-0.5">{item.desc}</p>
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Section 3: Playground & More */}
                            <div>
                                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1 mb-2 flex items-center gap-1.5">
                                  PLAYGROUND & MORE <span className="text-xs">🎮</span>
                                </p>
                                <div className="grid grid-cols-2 gap-2">
                                    {[
                                        { icon: <Gamepad2 size={18} className="text-rose-500" />, label: "Couple Games", desc: "1v1 chess, ludo & trivia", tab: 'games', pro: true },
                                        { icon: <RotateCw size={18} className="text-amber-500" />, label: "Love Roulette", desc: "Spin for fun date picks", tab: 'roulette' },
                                        { icon: <ShoppingBag size={18} className="text-rose-500" />, label: "Wishlist", desc: "Gifts & dream places", tab: 'wishlist' },
                                        { icon: <Globe size={18} className="text-amber-500" />, label: "Our Universe", desc: "View shared world map", tab: 'universe' },
                                    ].map((item) => (
                                        <button
                                            key={item.tab}
                                            onClick={() => {
                                                setActiveTab(item.tab);
                                                setMobileMenuOpen(false);
                                            }}
                                            className={`flex items-center gap-3 p-3 rounded-2xl border transition-all text-left shadow-sm ${activeTab === item.tab ? 'bg-rose-50/90 border-rose-300 ring-1 ring-rose-200' : 'bg-white border-rose-100/70 hover:bg-rose-50/50'}`}
                                        >
                                            <div className="w-9 h-9 rounded-xl bg-rose-50/80 border border-rose-100 flex items-center justify-center shrink-0">
                                                {item.icon}
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <div className="flex items-center justify-between gap-1">
                                                    <h5 className="text-xs font-black text-gray-800 leading-tight">{item.label}</h5>
                                                    {item.pro && !isPremium && (
                                                        <span className="px-1.5 py-0.5 text-[8px] font-black bg-amber-100 text-amber-700 rounded-full shrink-0">👑</span>
                                                    )}
                                                </div>
                                                <p className="text-[9px] text-gray-400 font-medium truncate mt-0.5">{item.desc}</p>
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Account Settings & Logout */}
                        <div className="pt-3 border-t border-rose-100/80 space-y-2">
                            <div className="grid grid-cols-2 gap-2">
                                <button
                                    onClick={() => {
                                        setMobileMenuOpen(false);
                                        onOpenLock?.();
                                    }}
                                    className="py-2.5 bg-white hover:bg-rose-50 text-gray-700 border border-rose-100 rounded-2xl font-bold text-xs transition-all flex items-center justify-center gap-1.5 active:scale-95 shadow-sm"
                                >
                                    <Lock size={14} className="text-rose-500" /> App PIN Lock
                                </button>
                                <button
                                    onClick={() => {
                                        setMobileMenuOpen(false);
                                        onOpenSettings?.();
                                    }}
                                    className="py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200/80 rounded-2xl font-bold text-xs transition-all flex items-center justify-center gap-1.5 active:scale-95 shadow-sm"
                                >
                                    <Settings size={14} /> Settings
                                </button>
                            </div>
                            <button
                                onClick={() => {
                                    handleLogout();
                                    setMobileMenuOpen(false);
                                }}
                                className="w-full py-2.5 mb-20 bg-red-50/60 hover:bg-red-100/80 text-red-600 border border-red-200/60 rounded-2xl font-bold text-xs transition-all flex items-center justify-center gap-2 active:scale-95 shadow-sm"
                            >
                                <LogOut size={15} /> Logout from Love-Verse
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

export default Sidebar;