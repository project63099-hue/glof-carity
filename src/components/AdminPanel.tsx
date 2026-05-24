import React, { useState } from 'react';
import { User, Score, Charity, Payout, DrawResult, SystemStats } from '../types';
import { Users, Shield, Shuffle, Trophy, Heart, Plus, Edit, Trash2, Check, X, Eye, TrendingUp, Sparkles, Filter, ChevronRight, AlertCircle } from 'lucide-react';

interface AdminPanelProps {
  currentUser: User;
  users: User[];
  charities: Charity[];
  payouts: Payout[];
  stats: SystemStats;
  onUpdateUserProfile: (userId: string, updates: Partial<User>) => Promise<void>;
  onAdminSubmitScore: (userId: string, value: number, date: string) => Promise<void>;
  onAdminUpdateScore: (userId: string, scoreId: string, value: number, date: string) => Promise<void>;
  onAdminDeleteScore: (userId: string, scoreId: string) => Promise<void>;
  onSimulateDraw: (logic: 'random' | 'algorithmic') => Promise<DrawResult>;
  onPublishDraw: (logic: 'random' | 'algorithmic') => Promise<void>;
  onAddCharity: (name: string, description: string, image: string, featured: boolean) => Promise<void>;
  onEditCharity: (id: string, updates: Partial<Charity>) => Promise<void>;
  onDeleteCharity: (id: string) => Promise<void>;
  onReviewPayout: (payoutId: string, action: 'approve' | 'reject') => Promise<void>;
}

export default function AdminPanel({
  users,
  charities,
  payouts,
  stats,
  onUpdateUserProfile,
  onAdminSubmitScore,
  onAdminUpdateScore,
  onAdminDeleteScore,
  onSimulateDraw,
  onPublishDraw,
  onAddCharity,
  onEditCharity,
  onDeleteCharity,
  onReviewPayout
}: AdminPanelProps) {
  
  const [adminTab, setAdminTab] = useState<'users' | 'draws' | 'charities' | 'payouts'>('users');

  // --- Users & Scores state managers ---
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [editUserRole, setEditUserRole] = useState<'admin' | 'subscriber' | 'public'>('public');
  const [editUserSub, setEditUserSub] = useState<'active' | 'inactive' | 'lapsed'>('inactive');
  
  // Score edit state
  const [targetUserScoreVal, setTargetUserScoreVal] = useState('36');
  const [targetUserScoreDate, setTargetUserScoreDate] = useState(new Date().toISOString().split('T')[0]);
  const [isScoreEditing, setIsScoreEditing] = useState<string | null>(null); // score id if editing

  // --- Draw state managers ---
  const [drawLogic, setDrawLogic] = useState<'random' | 'algorithmic'>('random');
  const [simulatedResult, setSimulatedResult] = useState<DrawResult | null>(null);
  const [simLoading, setSimLoading] = useState(false);
  const [pubLoading, setPubLoading] = useState(false);
  const [pubSuccess, setPubSuccess] = useState(false);

  // --- Charity CRUD states ---
  const [editingCharityId, setEditingCharityId] = useState<string | null>(null);
  const [charityName, setCharityName] = useState('');
  const [charityDesc, setCharityDesc] = useState('');
  const [charityImg, setCharityImg] = useState('');
  const [charityFeatured, setCharityFeatured] = useState(false);
  const [charitySuccessMsg, setCharitySuccessMsg] = useState('');

  // Payout zoom state
  const [payoutProofZoom, setPayoutProofZoom] = useState<string | null>(null);

  // Load user for score review
  const selectUserForScores = (u: User) => {
    setSelectedUser(u);
    setEditUserRole(u.role);
    setEditUserSub(u.subscriptionStatus);
    setIsScoreEditing(null);
  };

  const handleUpdateUserStatus = async () => {
    if (!selectedUser) return;
    try {
      await onUpdateUserProfile(selectedUser.id, {
        role: editUserRole,
        subscriptionStatus: editUserSub
      });
      // refresh local copy
      const matches = users.find(u => u.id === selectedUser.id);
      if (matches) setSelectedUser({ ...matches, role: editUserRole, subscriptionStatus: editUserSub });
    } catch (e) {
      console.error(e);
    }
  };

  const handleAdminAddScore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;
    try {
      if (isScoreEditing) {
        // Edit existing
        await onAdminUpdateScore(selectedUser.id, isScoreEditing, Number(targetUserScoreVal), targetUserScoreDate);
        setIsScoreEditing(null);
      } else {
        // Add new
        await onAdminSubmitScore(selectedUser.id, Number(targetUserScoreVal), targetUserScoreDate);
      }
      // Re-fetch sync updated user scores
      const freshUser = users.find(u => u.id === selectedUser.id);
      if (freshUser) setSelectedUser(freshUser);
    } catch (e) {
      console.error(e);
    }
  };

  const startEditScore = (score: Score) => {
    setIsScoreEditing(score.id);
    setTargetUserScoreVal(score.value.toString());
    setTargetUserScoreDate(score.date);
  };

  const handleAdminDeleteScore = async (scoreId: string) => {
    if (!selectedUser) return;
    try {
      await onAdminDeleteScore(selectedUser.id, scoreId);
      const freshUser = users.find(u => u.id === selectedUser.id);
      if (freshUser) setSelectedUser(freshUser);
    } catch (e) {
      console.error(e);
    }
  };

  // Run drawdown simulation
  const triggerSimulation = async () => {
    setSimLoading(true);
    setSimulatedResult(null);
    try {
      const res = await onSimulateDraw(drawLogic);
      setSimulatedResult(res);
    } catch (e) {
      console.error(e);
    } finally {
      setSimLoading(false);
    }
  };

  // Publish Sweep
  const triggerPublish = async () => {
    setPubLoading(true);
    setPubSuccess(false);
    try {
      await onPublishDraw(drawLogic);
      setPubSuccess(true);
      setSimulatedResult(null);
      setTimeout(() => setPubSuccess(false), 4000);
    } catch (e) {
      console.error(e);
    } finally {
      setPubLoading(false);
    }
  };

  // Charity Add/Edit Submission
  const handleCharitySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingCharityId) {
        await onEditCharity(editingCharityId, {
          name: charityName,
          description: charityDesc,
          image: charityImg,
          featured: charityFeatured
        });
        setCharitySuccessMsg('Charity updated successfully!');
      } else {
        await onAddCharity(charityName, charityDesc, charityImg, charityFeatured);
        setCharitySuccessMsg('Charity registered successfully!');
      }
      // Reset inputs
      setCharityName('');
      setCharityDesc('');
      setCharityImg('');
      setCharityFeatured(false);
      setEditingCharityId(null);
      setTimeout(() => setCharitySuccessMsg(''), 3000);
    } catch (err) {
      console.error(err);
    }
  };

  const startEditCharity = (c: Charity) => {
    setEditingCharityId(c.id);
    setCharityName(c.name);
    setCharityDesc(c.description);
    setCharityImg(c.image);
    setCharityFeatured(c.featured);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8 animate-in fade-in duration-300">
      
      {/* Title block */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-stone-100 pb-6">
        <div>
          <span className="font-mono text-[9px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md uppercase tracking-wider">
            ADMIN WORKSPACE SECURE
          </span>
          <h2 className="font-sans text-3xl font-extrabold tracking-tight text-teal-950 mt-1">
            System Administrations
          </h2>
          <p className="font-sans text-xs text-stone-500">
            Control platform simulations, verify lottery-based drawings, configure audited charity targets, and manage users.
          </p>
        </div>
      </div>

      {/* Reports and quick statistics cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        
        <div className="border border-stone-100 p-5 rounded-2xl bg-white shadow-3xs">
          <span className="font-mono text-[8px] uppercase tracking-widest text-stone-400 font-bold block">REGISTERED USERS</span>
          <span className="font-sans text-2xl font-black text-teal-950 block mt-1">{stats.totalUsers}</span>
          <p className="font-sans text-[10px] text-stone-500 mt-0.5">Active Subscribers: {stats.activeSubscribers}</p>
        </div>

        <div className="border border-stone-100 p-5 rounded-2xl bg-white shadow-3xs">
          <span className="font-mono text-[8px] uppercase tracking-widest text-stone-400 font-bold block">PROVABLE GIVING (MIN 10%)</span>
          <span className="font-sans text-2xl font-black text-teal-950 block mt-1">${stats.charityContributionTotals.toLocaleString()}</span>
          <p className="font-sans text-[10px] text-stone-500 mt-0.5">Ind. Donations: ${stats.totalDonationOnly.toLocaleString()}</p>
        </div>

        <div className="border border-stone-100 p-5 rounded-2xl bg-white shadow-3xs">
          <span className="font-mono text-[8px] uppercase tracking-widest text-emerald-600 font-bold block">TOTAL SWEEPSTAKES POOL</span>
          <span className="font-sans text-2xl font-black text-teal-950 block mt-1">${stats.totalPrizePool.toLocaleString()}</span>
          <p className="font-sans text-[10px] text-stone-500 mt-0.5">60% of Subscription Volume</p>
        </div>

        <div className="border border-stone-100 p-5 rounded-2xl bg-white shadow-3xs">
          <span className="font-mono text-[8px] uppercase tracking-widest text-stone-400 font-bold block">JACKPOT ROLLOVERS</span>
          <span className="font-sans text-2xl font-black text-emerald-600 block mt-1">${stats.currentJackpot.toLocaleString()}</span>
          <p className="font-sans text-[10px] text-stone-500 mt-0.5">Carries until perfect 5 match</p>
        </div>

      </div>

      {/* Admin Tab Navigation */}
      <div className="flex border-b border-stone-100 space-x-2">
        <button
          onClick={() => { setAdminTab('users'); setSelectedUser(null); }}
          className={`pb-3 font-sans text-sm font-semibold transition-all relative ${
            adminTab === 'users' ? 'text-teal-950 font-extrabold border-b-2 border-teal-950' : 'text-stone-400 hover:text-stone-700'
          }`}
        >
          User & Scorecard Mgr
        </button>
        <button
          onClick={() => setAdminTab('draws')}
          className={`pb-3 font-sans text-sm font-semibold transition-all relative ${
            adminTab === 'draws' ? 'text-teal-950 font-extrabold border-b-2 border-teal-950' : 'text-stone-400 hover:text-stone-700'
          }`}
        >
          Draw Sweeps Simulator
        </button>
        <button
          onClick={() => setAdminTab('charities')}
          className={`pb-3 font-sans text-sm font-semibold transition-all relative ${
            adminTab === 'charities' ? 'text-teal-950 font-extrabold border-b-2 border-teal-950' : 'text-stone-400 hover:text-stone-700'
          }`}
        >
          Charities Config (CRUD)
        </button>
        <button
          onClick={() => setAdminTab('payouts')}
          className={`pb-3 font-sans text-sm font-semibold transition-all relative ${
            adminTab === 'payouts' ? 'text-teal-950 font-extrabold border-b-2 border-teal-950' : 'text-stone-400 hover:text-stone-700'
          }`}
        >
          Payout Audit Queue ({payouts.filter(p=>p.status==='pending').length})
        </button>
      </div>

      <div className="min-h-[400px]">
        
        {/* TAB 1: USER AND SCORE MANAGER */}
        {adminTab === 'users' && (
          <div className="grid lg:grid-cols-3 gap-8 items-start">
            
            {/* Left table user list (2 columns) */}
            <div className="lg:col-span-2 border border-stone-100 rounded-2xl bg-white overflow-hidden shadow-3xs">
              <div className="p-4 border-b border-stone-50 bg-stone-50/50">
                <span className="font-sans text-xs font-bold text-stone-700">Select Registered User Profile</span>
              </div>
              <div className="divide-y divide-stone-100">
                {users.map(u => (
                  <div
                    key={u.id}
                    onClick={() => selectUserForScores(u)}
                    className={`p-4 flex justify-between items-center cursor-pointer hover:bg-stone-50/70 transition-colors ${
                      selectedUser?.id === u.id ? 'bg-stone-50/80 font-semibold' : ''
                    }`}
                  >
                    <div className="space-y-0.5">
                      <p className="font-sans text-xs font-bold text-stone-900">{u.name}</p>
                      <p className="font-mono text-[10px] text-stone-400">{u.email}</p>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <span className="font-sans text-[10px] font-bold text-teal-800 bg-teal-50 px-2 py-0.5 rounded-md uppercase block">
                          {u.subscriptionStatus === 'active' ? 'SUBSCRIBER' : 'VISITOR'}
                        </span>
                        <span className="font-mono text-[9px] text-stone-400 mt-1 block">
                          {u.scores.length} scores logged
                        </span>
                      </div>
                      <ChevronRight className="h-4 w-4 text-stone-300" />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right side scorecard audit (1 column) */}
            <div>
              {selectedUser ? (
                <div className="border border-stone-100 rounded-2xl bg-white p-5 space-y-6">
                  <div className="space-y-1">
                    <span className="font-mono text-[8px] uppercase tracking-wider text-amber-700 font-extrabold">AUDITING WORKSPACE</span>
                    <h3 className="font-sans text-base font-bold text-teal-950">{selectedUser.name}</h3>
                    <p className="font-sans text-xs text-stone-500 truncate">{selectedUser.email}</p>
                  </div>

                  {/* Settings quick edits */}
                  <div className="p-3 bg-stone-50 rounded-xl space-y-3">
                    <span className="font-mono text-[8px] uppercase tracking-widest text-stone-400 font-black">MEMBERSHIP OVERRIDES</span>
                    
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="font-sans text-[10px] text-stone-500 font-bold block">Role</label>
                        <select
                          value={editUserRole}
                          onChange={e => setEditUserRole(e.target.value as any)}
                          className="w-full rounded-lg border border-stone-200 bg-white p-1.5 font-sans text-xs focus:ring-1 focus:ring-teal-950 focus:outline-hidden"
                        >
                          <option value="admin">Administrator</option>
                          <option value="subscriber">Subscriber</option>
                          <option value="public">Visitor</option>
                        </select>
                      </div>

                      <div>
                        <label className="font-sans text-[10px] text-stone-500 font-bold block">Status</label>
                        <select
                          value={editUserSub}
                          onChange={e => setEditUserSub(e.target.value as any)}
                          className="w-full rounded-lg border border-stone-200 bg-white p-1.5 font-sans text-xs focus:ring-1 focus:ring-teal-950 focus:outline-hidden"
                        >
                          <option value="active">Active</option>
                          <option value="inactive">Inactive</option>
                          <option value="lapsed">Lapsed</option>
                        </select>
                      </div>
                    </div>

                    <button
                      onClick={handleUpdateUserStatus}
                      className="w-full rounded-lg bg-teal-950 py-1.5 text-center font-sans text-[10px] font-bold text-emerald-400"
                    >
                      Apply Status Updates
                    </button>
                  </div>

                  {/* Selected user score overrides */}
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="font-sans text-xs font-bold text-teal-950">Golf Score Entries ({selectedUser.scores.length})</span>
                      {isScoreEditing && (
                        <button onClick={() => { setIsScoreEditing(null); setTargetUserScoreVal('36'); }} className="text-red-600 font-sans text-[10px] underline">
                          Cancel Edit
                        </button>
                      )}
                    </div>

                    {selectedUser.scores.length > 0 ? (
                      <div className="divide-y divide-stone-100 max-h-48 overflow-y-auto">
                        {selectedUser.scores.map(sc => (
                          <div key={sc.id} className="py-2.5 flex justify-between items-center">
                            <div className="text-left">
                              <span className="font-sans text-xs font-bold text-teal-950">{sc.value} points (Stableford)</span>
                              <span className="font-mono text-[9px] text-stone-400 block mt-0.5">{sc.date}</span>
                            </div>
                            <div className="flex gap-1">
                              <button
                                onClick={() => startEditScore(sc)}
                                className="p-1 hover:bg-stone-100 text-stone-500 rounded-md"
                              >
                                <Edit className="h-3.5 w-3.5" />
                              </button>
                              <button
                                onClick={() => handleAdminDeleteScore(sc.id)}
                                className="p-1 hover:bg-red-50 text-red-600 rounded-md"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="font-sans text-xs text-stone-400 italic">No historical scores saved.</p>
                    )}

                    {/* Add / Edit Score Form */}
                    <form onSubmit={handleAdminAddScore} className="p-3 border border-stone-100 rounded-xl bg-stone-50/40 space-y-3">
                      <span className="font-mono text-[8px] uppercase tracking-wider text-stone-400 font-bold block">
                        {isScoreEditing ? 'EDIT SCORE VALUE' : 'REGISTER SCORE VALUE OVERRIDE'}
                      </span>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="font-sans text-[9px] text-stone-500 block">Stableford Value</label>
                          <input
                            type="number"
                            min="1"
                            max="45"
                            required
                            value={targetUserScoreVal}
                            onChange={e => setTargetUserScoreVal(e.target.value)}
                            className="w-full rounded-lg border border-stone-200 bg-white p-1 font-sans text-xs"
                          />
                        </div>
                        <div>
                          <label className="font-sans text-[9px] text-stone-500 block">Record Date</label>
                          <input
                            type="date"
                            required
                            value={targetUserScoreDate}
                            onChange={e => setTargetUserScoreDate(e.target.value)}
                            className="w-full rounded-lg border border-stone-200 bg-white p-1 font-sans text-xs"
                          />
                        </div>
                      </div>
                      <button
                        type="submit"
                        className="w-full rounded-lg bg-stone-200 hover:bg-stone-300 py-1.5 font-sans text-[10px] font-bold text-stone-800"
                      >
                        {isScoreEditing ? 'Update Score' : 'Inject Score Override'}
                      </button>
                    </form>
                  </div>
                </div>
              ) : (
                <div className="border border-dashed border-stone-200 rounded-2xl p-8 bg-stone-50/30 text-center space-y-2">
                  <Shield className="h-8 w-8 text-stone-300 mx-auto" />
                  <p className="font-sans text-xs font-semibold text-stone-400">Auditing Desk Unfocused</p>
                  <p className="font-sans text-[11px] text-stone-400">Click a user profile card on the left sidebar to correct golf scoress or modify profile permissions.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: DRAW SWEEPS AND SIMULATION */}
        {adminTab === 'draws' && (
          <div className="space-y-8 animate-in fade-in duration-300 text-left">
            <div className="grid lg:grid-cols-3 gap-8 items-start">
              
              {/* Draw configs */}
              <div className="border border-stone-100 rounded-2xl bg-white p-5 space-y-6 shadow-3xs">
                <h3 className="font-sans text-sm font-bold text-teal-950">Configure Next Payout Sweep</h3>
                
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="font-sans text-xs font-bold text-stone-600">Dynamic Matching Algorithm</label>
                    
                    <div className="grid gap-2">
                      <label className="flex items-center gap-2 rounded-xl border border-stone-200 p-3 hover:bg-stone-100/30 cursor-pointer select-none">
                        <input
                          type="radio"
                          name="drawLogic"
                          checked={drawLogic === 'random'}
                          onChange={() => setDrawLogic('random')}
                          className="accent-teal-950"
                        />
                        <div className="text-left">
                          <span className="font-sans text-xs font-bold text-teal-950 block">Standard Random Sweepstakes</span>
                          <span className="font-sans text-[10px] text-stone-500 leading-normal block">Pure lottery-style randomness drawing 5 unique digits from 1 to 45</span>
                        </div>
                      </label>

                      <label className="flex items-center gap-2 rounded-xl border border-stone-200 p-3 hover:bg-stone-100/30 cursor-pointer select-none">
                        <input
                          type="radio"
                          name="drawLogic"
                          checked={drawLogic === 'algorithmic'}
                          onChange={() => setDrawLogic('algorithmic')}
                          className="accent-teal-950"
                        />
                        <div className="text-left">
                          <span className="font-sans text-xs font-bold text-teal-950 block">Algorithmic (User Frequency Heavy)</span>
                          <span className="font-sans text-[10px] text-stone-500 leading-normal block">Biased weights drawn numbers towards Stableford scorepoints registered by active users in the system this month</span>
                        </div>
                      </label>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-4 border-t border-stone-50">
                  <button
                    onClick={triggerSimulation}
                    disabled={simLoading}
                    className="rounded-xl border border-stone-200 bg-white py-2.5 font-sans text-xs font-bold text-stone-700 hover:bg-stone-50 transition-colors"
                  >
                    {simLoading ? 'Simulating...' : 'Run Simulation'}
                  </button>

                  <button
                    onClick={triggerPublish}
                    disabled={pubLoading}
                    className="rounded-xl bg-teal-950 py-2.5 font-sans text-xs font-bold text-emerald-400 hover:bg-teal-900 transition-colors shadow-sm"
                  >
                    {pubLoading ? 'Publishing...' : 'Officially Publish'}
                  </button>
                </div>

                {pubSuccess && (
                  <div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-100 p-3 text-emerald-800 text-[11px] font-semibold animate-in fade-in duration-300">
                    <Check className="h-4 w-4 text-emerald-600" />
                    Month draw results officially published! User wallets updated.
                  </div>
                )}
              </div>

              {/* Simulation Result / Outputs */}
              <div className="lg:col-span-2 border border-stone-100 rounded-2xl bg-white p-5 space-y-6 shadow-3xs">
                <div className="flex justify-between items-center border-b border-stone-50 pb-4">
                  <div className="space-y-0.5">
                    <h3 className="font-sans text-base font-bold text-teal-950">Pre-Analysis Sweep Monitor</h3>
                    <p className="font-sans text-xs text-stone-400">View draw simulation predictions, matching distributions, and payout estimations before executing formal sweeps.</p>
                  </div>
                </div>

                {simulatedResult ? (
                  <div className="space-y-6 animate-in fade-in duration-300">
                    
                    {/* Drawn digits row */}
                    <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center p-4 bg-teal-950 rounded-2xl text-white">
                      <div>
                        <span className="font-mono text-[9px] text-emerald-400 tracking-wider block font-bold">DRAWN SWEEP DIGITS</span>
                        <div className="flex gap-2 mt-1">
                          {simulatedResult.drawNumbers.map((num, i) => (
                            <span key={i} className="h-8 w-8 rounded-full bg-teal-900 flex items-center justify-center font-sans text-xs font-bold text-emerald-400">
                              {num}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="text-left sm:text-right">
                        <span className="font-mono text-[9px] text-stone-300 tracking-wider block">MATCH ALGORITHM DETECTED</span>
                        <span className="font-sans text-xs font-bold text-white uppercase block mt-1">{simulatedResult.logicUsed} Sweepstakes</span>
                      </div>
                    </div>

                    {/* Winners stats */}
                    <div className="grid sm:grid-cols-3 gap-4">
                      <div className="p-4 rounded-xl border border-stone-100 bg-stone-50/55 text-left">
                        <div className="flex justify-between items-center">
                          <span className="font-sans text-xs font-bold text-stone-700">Tier 5 (5 Match)</span>
                          <span className="text-[10px] bg-red-50 text-red-600 px-1.5 py-0.5 rounded-sm font-mono tracking-tight font-extrabold">40% POOL</span>
                        </div>
                        <span className="font-sans text-xl font-black text-teal-950 block mt-2">{simulatedResult.tier5Winners.length} Winners</span>
                        <p className="font-sans text-[10px] text-stone-400 block mt-1">
                          Estimate payout share: ${simulatedResult.tier5Winners.length > 0 ? (Math.floor((simulatedResult.prizePoolTotal * 0.40) / simulatedResult.tier5Winners.length)).toLocaleString() : simulatedResult.prizePoolTotal * 0.40}
                        </p>
                      </div>

                      <div className="p-4 rounded-xl border border-stone-100 bg-stone-50/55 text-left">
                        <div className="flex justify-between items-center">
                          <span className="font-sans text-xs font-bold text-stone-700">Tier 4 (4 Match)</span>
                          <span className="text-[10px] bg-amber-50 text-amber-600 px-1.5 py-0.5 rounded-sm font-mono tracking-tight font-extrabold">35% POOL</span>
                        </div>
                        <span className="font-sans text-xl font-black text-teal-950 block mt-2">{simulatedResult.tier4Winners.length} Winners</span>
                        <p className="font-sans text-[10px] text-stone-400 block mt-1">
                          Estimate payout share: ${simulatedResult.tier4Winners.length > 0 ? (Math.floor((simulatedResult.prizePoolTotal * 0.35) / simulatedResult.tier4Winners.length)).toLocaleString() : 0}
                        </p>
                      </div>

                      <div className="p-4 rounded-xl border border-stone-100 bg-stone-50/55 text-left">
                        <div className="flex justify-between items-center">
                          <span className="font-sans text-xs font-bold text-stone-700">Tier 3 (3 Match)</span>
                          <span className="text-[10px] bg-emerald-50 text-emerald-600 px-1.5 py-0.5 rounded-sm font-mono tracking-tight font-extrabold">25% POOL</span>
                        </div>
                        <span className="font-sans text-xl font-black text-teal-950 block mt-2">{simulatedResult.tier3Winners.length} Winners</span>
                        <p className="font-sans text-[10px] text-stone-400 block mt-1">
                          Estimate payout share: ${simulatedResult.tier3Winners.length > 0 ? (Math.floor((simulatedResult.prizePoolTotal * 0.25) / simulatedResult.tier3Winners.length)).toLocaleString() : 0}
                        </p>
                      </div>
                    </div>

                    {/* Target Simulated Winners List */}
                    <div className="space-y-2">
                      <span className="font-mono text-[9px] uppercase tracking-widest text-stone-400 font-extrabold block">SIMULATED MATCH REGISTRIES</span>
                      
                      <div className="divide-y divide-stone-100 max-h-48 overflow-y-auto">
                        {[...simulatedResult.tier5Winners, ...simulatedResult.tier4Winners, ...simulatedResult.tier3Winners].map((win, i) => (
                          <div key={i} className="py-2.5 flex justify-between items-center text-xs text-stone-600">
                            <div>
                              <span className="font-sans font-bold text-teal-950 block">{win.name}</span>
                              <span className="font-sans text-[10px] text-stone-400">UserId: {win.userId}</span>
                            </div>
                            <div className="text-right">
                              <span className="font-bold text-emerald-600 block">+${win.payout.toLocaleString()}</span>
                              <span className="font-mono text-[8px] uppercase text-stone-400 block tracking-wider font-semibold">MATCH MATCHED</span>
                            </div>
                          </div>
                        ))}

                        {simulatedResult.tier5Winners.length === 0 && simulatedResult.tier4Winners.length === 0 && simulatedResult.tier3Winners.length === 0 && (
                          <p className="font-sans text-xs text-stone-400 italic py-6 text-center bg-stone-50 rounded-xl">No subscriber scorecards matched the simulated digits.</p>
                        )}
                      </div>
                    </div>

                  </div>
                ) : (
                  <div className="py-24 text-center border border-dashed border-stone-200 rounded-2xl bg-stone-50/30 space-y-2 max-w-sm mx-auto my-6">
                    <Sparkles className="h-8 w-8 text-stone-300 mx-auto animate-pulse" />
                    <p className="font-sans text-xs font-semibold text-stone-400">Pre-Sweep Analyzer Empty</p>
                    <p className="font-sans text-[10px] text-stone-400 px-4 leading-normal">
                      Select a math matching logic on the left and click "Run Simulation" to study draw outcome values.
                    </p>
                  </div>
                )}
              </div>

            </div>
          </div>
        )}

        {/* TAB 3: CHARITY CONFIGURATOR (CRUD) */}
        {adminTab === 'charities' && (
          <div className="grid lg:grid-cols-3 gap-8 items-start animate-in fade-in duration-300 text-left">
            
            {/* Form to Create/Update Charities */}
            <div className="border border-stone-100 bg-white p-5 rounded-2xl shadow-3xs space-y-6">
              <div className="space-y-0.5">
                <span className="font-mono text-[8px] uppercase tracking-wider text-amber-700 font-extrabold block">CRUD REGISTRATION</span>
                <h3 className="font-sans text-sm font-bold text-teal-950">{editingCharityId ? 'Update Charity Record' : 'Register New Partner'}</h3>
                <p className="font-sans text-[10px] text-stone-500">Edit values and links to refresh database indices instantenously.</p>
              </div>

              <form onSubmit={handleCharitySubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="font-sans text-xs font-bold text-stone-600 block">Organization Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Save the Swings"
                    value={charityName}
                    onChange={e => setCharityName(e.target.value)}
                    className="w-full rounded-lg border border-stone-200 bg-white p-2 font-sans text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-sans text-xs font-bold text-stone-600 block">Overview Description</label>
                  <textarea
                    rows={4}
                    required
                    placeholder="Describe their major campaign focal point..."
                    value={charityDesc}
                    onChange={e => setCharityDesc(e.target.value)}
                    className="w-full rounded-lg border border-stone-200 bg-white p-2 font-sans text-xs"
                  />
                </div>

                <div className="space-y-1.5 font-sans">
                  <label className="font-sans text-xs font-bold text-stone-600 block">Cover Media Link (Image URL)</label>
                  <input
                    type="text"
                    placeholder="e.g. https://images.unsplash.com/..."
                    value={charityImg}
                    onChange={e => setCharityImg(e.target.value)}
                    className="w-full rounded-lg border border-stone-200 bg-white p-2 font-sans text-xs"
                  />
                  <span className="text-[10px] text-stone-400 font-medium block">
                    Supported extensions: jpg, jpeg, png, unsplash links. Leave blank for default cover.
                  </span>
                </div>

                <label className="flex items-center gap-2 select-none font-sans text-xs font-extrabold text-stone-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={charityFeatured}
                    onChange={e => setCharityFeatured(e.target.checked)}
                    className="accent-teal-950"
                  />
                  Promote as Spotlight Feature Pick
                </label>

                <div className="grid grid-cols-2 gap-2 pt-2">
                  <button
                    type="submit"
                    className="rounded-xl bg-teal-950 py-2.5 font-sans text-xs font-bold text-emerald-400"
                  >
                    {editingCharityId ? 'Save Changes' : 'Inject Partner'}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setEditingCharityId(null);
                      setCharityName('');
                      setCharityDesc('');
                      setCharityImg('');
                      setCharityFeatured(false);
                    }}
                    className="rounded-xl border border-stone-200 bg-stone-50 py-2.5 font-sans text-xs font-bold text-stone-600 hover:bg-stone-100"
                  >
                    Reset
                  </button>
                </div>

                {charitySuccessMsg && (
                  <div className="rounded-xl bg-emerald-50 border border-emerald-100 p-3 text-emerald-800 text-[11px] font-semibold text-center animate-in fade-in duration-300">
                    {charitySuccessMsg}
                  </div>
                )}
              </form>
            </div>

            {/* List to read / delete charities */}
            <div className="lg:col-span-2 border border-stone-100 bg-white rounded-2xl overflow-hidden shadow-3xs text-left">
              <div className="p-4 border-b border-stone-50 bg-stone-50/50">
                <span className="font-sans text-xs font-semibold text-stone-700">Registered Partner Directories</span>
              </div>
              <div className="divide-y divide-stone-100">
                {charities.map(c => (
                  <div key={c.id} className="p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 hover:bg-stone-50/50 transition-colors">
                    <div className="flex gap-3 items-start sm:items-center">
                      <div className="h-12 w-20 rounded-lg overflow-hidden shrink-0 border border-stone-100 bg-stone-50">
                        <img src={c.image} alt={c.name} className="h-full w-full object-cover" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-sans text-xs font-bold text-teal-950 leading-tight">{c.name}</h4>
                          {c.featured && (
                            <span className="rounded-md bg-amber-50 px-1.5 py-0.5 font-mono text-[8px] tracking-tight uppercase font-extrabold text-amber-700 block">
                              SPOTLIGHTED
                            </span>
                          )}
                        </div>
                        <p className="font-sans text-[11px] text-stone-400 line-clamp-1 mt-0.5 leading-normal max-w-sm">{c.description}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 w-full sm:w-auto sm:ml-auto">
                      <div className="text-left sm:text-right">
                        <span className="font-mono text-[8px] text-stone-400 uppercase tracking-widest block font-bold">TOTAL CAPITAL RAISED</span>
                        <span className="font-sans text-xs font-black text-teal-950 block mt-0.5">${c.totalRaised.toLocaleString()}</span>
                      </div>
                      <div className="flex gap-1">
                        <button
                          onClick={() => startEditScore && startEditCharity(c)}
                          className="p-1.5 hover:bg-stone-100 border border-stone-200 text-stone-600 rounded-md"
                          title="Edit Profile"
                        >
                          <Edit className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => onDeleteCharity(c.id)}
                          className="p-1.5 hover:bg-red-50 border border-red-200 text-red-600 rounded-md"
                          title="Remove Partner"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>
        )}

        {/* TAB 4: WINNER PAYOUT REVIEWS */}
        {adminTab === 'payouts' && (
          <div className="border border-stone-100 bg-white rounded-2xl overflow-hidden shadow-3xs animate-in fade-in duration-300 text-left">
            <div className="p-4 border-b border-stone-50 bg-stone-50/50">
              <span className="font-sans text-xs font-bold text-stone-700">Audit Verifications Screenshot Submission Queue</span>
            </div>

            <div className="divide-y divide-stone-100">
              {payouts.map(pay => (
                <div key={pay.id} className="p-5 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 hover:bg-stone-50/30 transition-colors">
                  
                  <div className="space-y-1 text-left">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[8px] bg-red-50 text-red-800 px-1.5 py-0.5 rounded-sm font-bold tracking-wider">
                        TIER {pay.prizeTier} CLAIM
                      </span>
                      <span className="font-sans text-xs font-bold text-teal-950">{pay.userName} (UserId: {pay.userId})</span>
                    </div>
                    <div className="flex items-center gap-3 text-stone-400 font-mono text-[9px] font-semibold uppercase tracking-wider">
                      <span>REQ DATE: {pay.requestDate}</span>
                      <span>•</span>
                      <span>PAYOUT SUM: <strong className="text-teal-950">${pay.amount.toLocaleString()}</strong></span>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 w-full md:w-auto md:ml-auto">
                    
                    {pay.proofImage ? (
                      <div className="relative group shrink-0">
                        <img
                          src={pay.proofImage}
                          alt="Submitted Proof"
                          className="h-10 w-16 object-cover rounded-md border border-stone-200"
                        />
                        <button
                          onClick={() => pay.proofImage && setPayoutProofZoom(pay.proofImage)}
                          className="absolute inset-0 bg-teal-950/20 rounded-md flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <Eye className="h-3.5 w-3.5 text-white" />
                        </button>
                      </div>
                    ) : (
                      <span className="font-sans text-[11px] text-stone-400 italic">No image copy found</span>
                    )}

                    <div>
                      {pay.status === 'pending' ? (
                        <div className="flex gap-1.5">
                          <button
                            onClick={() => onReviewPayout(pay.id, 'approve')}
                            className="flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 font-sans text-xs font-bold text-white shadow-xs"
                          >
                            <Check className="h-3 w-3" /> Approve Payout
                          </button>
                          <button
                            onClick={() => onReviewPayout(pay.id, 'reject')}
                            className="flex items-center gap-1 rounded-lg border border-red-200 text-red-600 px-3 py-1.5 font-sans text-xs font-bold hover:bg-red-50"
                          >
                            <X className="h-3 w-3" /> Reject
                          </button>
                        </div>
                      ) : (
                        <span className="flex items-center gap-1 text-emerald-700 font-sans text-xs font-extrabold bg-emerald-50 border border-emerald-100 px-2.5 py-1 rounded-lg select-none">
                          <Check className="h-3.5 w-3.5" /> PAID OUT ({pay.payoutDate})
                        </span>
                      )}
                    </div>

                  </div>

                </div>
              ))}

              {payouts.length === 0 && (
                <div className="py-20 text-center space-y-2">
                  <span className="font-sans text-xs text-stone-400 italic">No verification proofs pending in administrative queries list.</span>
                </div>
              )}
            </div>
          </div>
        )}

      </div>

      {/* Proof Viewer Popover */}
      {payoutProofZoom && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-teal-950/40 p-4 backdrop-blur-xs">
          <div className="relative w-full max-w-xl rounded-2xl border border-stone-100 bg-white p-4 shadow-2xl animate-in zoom-in-95 duration-200">
            <button
              onClick={() => setPayoutProofZoom(null)}
              className="absolute top-3 right-3 h-8 w-8 flex items-center justify-center rounded-full bg-teal-950 text-white font-sans text-xs font-bold hover:bg-teal-905"
            >
              ✕
            </button>
            <div className="aspect-video w-full rounded-lg overflow-hidden bg-stone-100">
              <img src={payoutProofZoom} alt="Zoomed Proof Invoice" className="h-full w-full object-contain" />
            </div>
            <div className="text-right mt-2">
              <button
                type="button"
                onClick={() => setPayoutProofZoom(null)}
                className="font-sans text-xs font-bold text-stone-600 underline"
              >
                Close Viewport
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
