import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { Users, Heart, Crown, MessageSquare, Image as ImageIcon, RefreshCw, ArrowLeft, ShieldAlert } from 'lucide-react';
import API_URL from '../utils/config';
import brandConfig from '../utils/brandConfig';

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchStats = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await axios.get(`${API_URL}/api/admin/stats`);
      setStats(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load admin analytics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const cards = stats
    ? [
        { label: 'Total Users', value: stats.totalUsers, icon: Users, color: 'text-blue-400 bg-blue-500/15' },
        { label: 'Linked Couples', value: stats.linkedCouples, icon: Heart, color: 'text-rose-400 bg-rose-500/15' },
        { label: 'Plus Subscribers', value: stats.proUsers, icon: Crown, color: 'text-amber-400 bg-amber-500/15' },
        { label: 'Messages Sent', value: stats.totalMessages, icon: MessageSquare, color: 'text-emerald-400 bg-emerald-500/15' },
        { label: 'Saved Memories', value: stats.totalMemories, icon: ImageIcon, color: 'text-purple-400 bg-purple-500/15' },
      ]
    : [];

  return (
    <div className="min-h-screen bg-[#0b0314] text-white p-6 md:p-10 font-sans">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link to="/dashboard" className="inline-flex items-center gap-1.5 text-xs font-bold text-pink-400 hover:text-pink-300 mb-2">
              <ArrowLeft size={14} /> Back to Dashboard
            </Link>
            <h1 className="text-2xl md:text-3xl font-black tracking-tight">{brandConfig.appName} Admin Analytics</h1>
            <p className="text-xs text-gray-400 mt-0.5">Live users, linked couples, and Love-Verse Plus metrics</p>
          </div>
          <button
            onClick={fetchStats}
            disabled={loading}
            className="px-4 py-2.5 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold flex items-center gap-2"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
          </button>
        </div>

        {error ? (
          <div className="bg-red-500/10 border border-red-500/30 rounded-3xl p-6 flex items-center gap-4 text-red-200">
            <ShieldAlert size={28} className="text-red-400 shrink-0" />
            <div>
              <h3 className="font-bold text-sm">Access Restricted</h3>
              <p className="text-xs text-red-300/80 mt-0.5">{error}</p>
            </div>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              {cards.map((c, idx) => {
                const Icon = c.icon;
                return (
                  <div key={idx} className="bg-[#180829]/90 border border-white/10 rounded-3xl p-4 space-y-2">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${c.color}`}>
                      <Icon size={18} />
                    </div>
                    <div className="text-2xl font-black">{c.value}</div>
                    <div className="text-[11px] text-gray-400 font-bold">{c.label}</div>
                  </div>
                );
              })}
            </div>

            {stats?.recentUsers && (
              <div className="bg-[#180829]/90 border border-white/10 rounded-3xl p-5 space-y-4">
                <h2 className="text-sm font-black uppercase tracking-wider text-rose-300">Recent Signups</h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="text-gray-400 border-b border-white/10">
                      <tr>
                        <th className="py-2 pr-4">Name</th>
                        <th className="py-2 pr-4">Email</th>
                        <th className="py-2 pr-4">Plan</th>
                        <th className="py-2">Partner</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {stats.recentUsers.map((u) => (
                        <tr key={u._id} className="text-gray-200">
                          <td className="py-2.5 pr-4 font-bold">{u.name}</td>
                          <td className="py-2.5 pr-4 text-gray-400">{u.email}</td>
                          <td className="py-2.5 pr-4">
                            {u.isPremium ? (
                              <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-black">
                                👑 {u.premiumPlan || 'Plus'}
                              </span>
                            ) : (
                              <span className="text-gray-500">Free</span>
                            )}
                          </td>
                          <td className="py-2.5">
                            {u.partnerId ? (
                              <span className="text-emerald-400 font-bold">Linked</span>
                            ) : (
                              <span className="text-gray-500">Single</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
