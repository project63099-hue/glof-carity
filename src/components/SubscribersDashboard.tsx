import React, { useState } from 'react';
import { User, Score, Charity } from '../types';
import { Calendar, Plus, Trash2, Shield, Heart, Award, CreditCard, UploadCloud, CheckCircle2, AlertTriangle, BadgePercent, Shuffle } from 'lucide-react';

interface SubscribersDashboardProps {
  currentUser: User;
  charities: Charity[];
  onAddScore: (value: number, date: string) => Promise<void>;
  onDeleteScore: (id: string) => Promise<void>;
  onUpdateSubscription: (plan: 'monthly' | 'yearly' | null) => Promise<void>;
  onUpdateAllocation: (charityId: string, percentage: number) => Promise<void>;
  onSubmitPayout: (imgUrlUrl: string) => Promise<void>;
}

export default function SubscribersDashboard({
  currentUser,
  charities,
  onAddScore,
  onDeleteScore,
  onUpdateSubscription,
  onUpdateAllocation,
  onSubmitPayout
}: SubscribersDashboardProps) {
  
  // Score Input State
  const [newScoreVal, setNewScoreVal] = useState('38');
  const [newScoreDate, setNewScoreDate] = useState(new Date().toISOString().split('T')[0]);
  const [scoreError, setScoreError] = useState('');
  const [scoreLoading, setScoreLoading] = useState(false);

  // Charity Allocation State
  const [selectedCharityId, setSelectedCharityId] = useState(currentUser.selectedCharityId || '');
  const [charityPercentage, setCharityPercentage] = useState(currentUser.charityPercentage || 10);
  const [allocationSuccess, setAllocationSuccess] = useState(false);
  const [allocationLoading, setAllocationLoading] = useState(false);

  // Payout states
  const [payoutProofUrl, setPayoutProofUrl] = useState('');
  const [payoutLoading, setPayoutLoading] = useState(false);
  const [payoutSuccess, setPayoutSuccess] = useState(false);

  // Sub module toggle
  const [subLoading, setSubLoading] = useState(false);

  const currentSelectedCharity = charities.find(c => c.id === currentUser.selectedCharityId);

  const handleLocalAddScore = async (e: React.FormEvent) => {
    e.preventDefault();
    setScoreError('');
    const val = Number(newScoreVal);
    if (isNaN(val) || val < 1 || val > 45) {
      setScoreError('Stableford score must be in the 1 - 45 range.');
      return;
    }
    if (!newScoreDate) {
      setScoreError('A valid score date is required.');
      return;
    }

    setScoreLoading(true);
    try {
      await onAddScore(val, newScoreDate);
    } catch (err: any) {
      setScoreError(err.message || 'Error occurred submitting score.');
    } finally {
      setScoreLoading(false);
    }
  };

  const handleUpdateAllocationLocal = async (e: React.FormEvent) => {
    e.preventDefault();
    setAllocationSuccess(false);
    setAllocationLoading(true);
    try {
      await onUpdateAllocation(selectedCharityId, Number(charityPercentage));
      setAllocationSuccess(true);
      setTimeout(() => setAllocationSuccess(false), 3000);
    } catch (e) {
      console.error(e);
    } finally {
      setAllocationLoading(false);
    }
  };

  const simulateRandomScore = () => {
    const randomVal = Math.floor(Math.random() * 20) + 24; // 24-44 points
    setNewScoreVal(randomVal.toString());
  };

  // Drag & drop file / screenshots simulation
  const handleScreenshotSimulation = () => {
    // Standard secure stock proof preview image
    const stockProofs = [
      'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&q=80&w=400',
      'https://images.unsplash.com/photo-1554415707-6e8cfc93fe23?auto=format&fit=crop&q=80&w=400',
      'https://images.unsplash.com/photo-1618005198143-e5283b519a7f?auto=format&fit=crop&q=80&w=400'
    ];
    const pick = stockProofs[Math.floor(Math.random() * stockProofs.length)];
    setPayoutProofUrl(pick);
  };

  const handleLocalPayoutSubmit = async () => {
    if (!payoutProofUrl) return;
    setPayoutLoading(true);
    try {
      await onSubmitPayout(payoutProofUrl);
      setPayoutSuccess(true);
      setPayoutProofUrl('');
      setTimeout(() => setPayoutSuccess(false), 4000);
    } catch (err) {
      console.error(err);
    } finally {
      setPayoutLoading(false);
    }
  };

  const handleToggleSubscription = async (tgtPlan: 'monthly' | 'yearly' | null) => {
    setSubLoading(true);
    try {
      await onUpdateSubscription(tgtPlan);
    } catch (e) {
      console.error(e);
    } finally {
      setSubLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-10 animate-in fade-in duration-300">
      
      {/* Member summary banner */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-stone-50 p-6 rounded-2xl border border-stone-100">
        <div>
          <span className="font-mono text-[9px] font-bold text-stone-400 uppercase tracking-widest block">SUBSCRIBER WORKSPACE</span>
          <h2 className="font-sans text-2xl font-black text-teal-950">
            Welcome, {currentUser.name}
          </h2>
          <p className="font-sans text-xs text-stone-500 mt-0.5">
            Manage your authenticated subscription status, record physical scores, and modify charity yields.
          </p>
        </div>

        {/* Current status card */}
        <div className="flex items-center gap-4">
          <div className="text-right">
            <span className="font-mono text-[9px] font-bold text-stone-400 uppercase tracking-widest block">BILLING CADENCE</span>
            <span className="font-sans text-xs font-semibold text-stone-800">
              {currentUser.subscriptionStatus === 'active' 
                ? `${currentUser.subscriptionPlanName?.toUpperCase()} PLAN`
                : 'NO ACTIVE SUBSCRIPTION'}
            </span>
          </div>

          <div className="flex select-none items-center gap-1.5 rounded-full px-3 py-1 font-sans text-[11px] font-extrabold border shadow-xs bg-white text-emerald-800 border-emerald-100">
            <div className={`h-2 w-2 rounded-full ${currentUser.subscriptionStatus === 'active' ? 'bg-emerald-500 animate-pulse' : 'bg-stone-300'}`} />
            {currentUser.subscriptionStatus === 'active' ? 'ACTIVE MEMBERSHIP' : 'NON-SUBSCRIBER'}
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        
        {/* Core Scores and entry (2 columns) */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* Scoring panel */}
          <div className="border border-stone-100 rounded-3xl bg-white p-6 shadow-xs space-y-6">
            <div className="flex items-center justify-between border-b border-stone-50 pb-4">
              <div className="space-y-0.5">
                <h3 className="font-sans text-lg font-bold text-teal-950">Stableford Rolling Scorecard</h3>
                <p className="font-sans text-xs text-stone-400">Values must be in range 1 - 45. Excess items automatically roll off the database.</p>
              </div>
              <span className="font-mono text-xs font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-lg">
                {currentUser.scores.length}/5 Registered
              </span>
            </div>

            {/* Score lists */}
            {currentUser.scores.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {currentUser.scores.map((score, idx) => (
                  <div key={score.id} className="relative border border-stone-100 rounded-2xl p-4 text-center bg-stone-50/20 group hover:border-red-100 transition-all">
                    
                    {/* Delete handler absolute on hover */}
                    <button
                      onClick={() => onDeleteScore(score.id)}
                      className="absolute top-2 right-2 p-1 text-stone-300 hover:text-red-500 rounded-md transition-colors"
                      title="Remove Score"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>

                    <span className="font-mono text-[9px] text-stone-400 uppercase tracking-widest block font-bold">
                      ENTRY {idx + 1}
                    </span>
                    <span className="font-sans text-3xl font-black text-teal-950 block my-1">
                      {score.value}
                    </span>
                    <span className="font-mono text-[9px] text-stone-400 block font-semibold">
                      {score.date}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-8 text-center border border-dashed border-stone-200 rounded-2xl bg-stone-50/50 space-y-2">
                <p className="font-sans text-xs font-medium text-stone-400">No score entry detected in your database.</p>
                <p className="font-sans text-[11px] text-stone-400">A score card of 5 values is required to participate in draw sweeps!</p>
              </div>
            )}

            {/* Form score entry */}
            <form onSubmit={handleLocalAddScore} className="p-4 border border-stone-100 rounded-2xl bg-stone-50/25 space-y-4">
              <h4 className="font-sans text-xs font-extrabold text-stone-400 uppercase tracking-widest">Register New Scorecard Info</h4>
              <div className="grid sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="font-sans text-xs font-semibold text-stone-600">Points (1 - 45)</label>
                  <div className="flex gap-1">
                    <input
                      type="number"
                      min="1"
                      max="45"
                      required
                      value={newScoreVal}
                      onChange={e => setNewScoreVal(e.target.value)}
                      className="w-full rounded-xl border border-stone-200 bg-white p-2.5 font-sans text-xs font-bold text-stone-800 focus:border-teal-900 focus:outline-hidden focus:ring-1 focus:ring-teal-900"
                    />
                    <button
                      type="button"
                      onClick={simulateRandomScore}
                      className="rounded-xl border border-stone-200 bg-white p-2.5 hover:bg-stone-100 text-stone-500 transition-colors"
                      title="Generate dynamic random score"
                    >
                      <Shuffle className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="font-sans text-xs font-semibold text-stone-600">Date Recorded</label>
                  <input
                    type="date"
                    required
                    value={newScoreDate}
                    onChange={e => setNewScoreDate(e.target.value)}
                    className="w-full rounded-xl border border-stone-200 bg-white p-2.5 font-sans text-xs font-bold text-stone-800 focus:border-teal-900 focus:outline-hidden focus:ring-1 focus:ring-teal-900"
                  />
                </div>

                <div className="flex items-end">
                  <button
                    type="submit"
                    disabled={scoreLoading}
                    className="w-full rounded-xl bg-teal-950 py-3 font-sans text-xs font-bold text-emerald-400 shadow-sm hover:bg-teal-900 transition-colors disabled:opacity-50"
                  >
                    {scoreLoading ? 'Saving Entry...' : 'Post Stableford Score'}
                  </button>
                </div>
              </div>

              {scoreError && (
                <div className="flex items-center gap-2 rounded-xl bg-red-50 border border-red-100 p-3 text-red-800 text-[11px] font-medium leading-normal animate-in fade-in duration-300">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-red-600" />
                  {scoreError}
                </div>
              )}
            </form>
          </div>

          {/* Charity yields percentage */}
          <div className="border border-stone-100 rounded-3xl bg-white p-6 shadow-xs space-y-6">
            <div className="space-y-0.5 border-b border-stone-50 pb-4">
              <h3 className="font-sans text-lg font-bold text-teal-950">Dynamic Donation Manager</h3>
              <p className="font-sans text-xs text-stone-400">Audited parameters dictate that a minimum of 10% from every membership goes straight to partners.</p>
            </div>

            <form onSubmit={handleUpdateAllocationLocal} className="space-y-6">
              <div className="grid sm:grid-cols-2 gap-6">
                
                <div className="space-y-2">
                  <label className="font-sans text-xs font-bold text-stone-600 block">Recipient partner charity</label>
                  <select
                    value={selectedCharityId}
                    onChange={e => setSelectedCharityId(e.target.value)}
                    required
                    className="w-full rounded-xl border border-stone-200 bg-white p-3 font-sans text-xs font-medium text-stone-800 focus:border-teal-900 focus:outline-hidden transition-all"
                  >
                    <option value="">-- Change Recipient --</option>
                    {charities.map(c => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>

                  {currentSelectedCharity && (
                    <div className="p-3 bg-stone-50 rounded-xl space-y-1 block text-left">
                      <span className="font-mono text-[8px] uppercase tracking-widest text-stone-400 font-extrabold">RECIPIENT SUMMARY</span>
                      <p className="font-sans text-[11px] font-bold text-teal-900">{currentSelectedCharity.name}</p>
                      <p className="font-sans text-[10px] text-stone-500 line-clamp-2 leading-relaxed">{currentSelectedCharity.description}</p>
                    </div>
                  )}
                </div>

                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <label className="font-sans text-xs font-bold text-stone-600">Contribution Rate</label>
                    <span className="font-sans text-sm font-extrabold text-teal-950">{charityPercentage}%</span>
                  </div>

                  <input
                    type="range"
                    min="10"
                    max="100"
                    step="5"
                    value={charityPercentage}
                    onChange={e => setCharityPercentage(Number(e.target.value))}
                    className="w-full h-1.5 bg-stone-100 rounded-lg appearance-none cursor-pointer accent-teal-950"
                  />

                  <div className="flex justify-between text-[10px] font-bold text-stone-400 font-mono">
                    <span>10% (MINIMUM REQUIRED)</span>
                    <span>50%</span>
                    <span>100% (PURE GIVING)</span>
                  </div>
                </div>

              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={allocationLoading}
                  className="rounded-xl bg-teal-950 px-6 py-2.5 font-sans text-xs font-bold text-emerald-400 shadow-sm hover:bg-teal-900 transition-colors disabled:opacity-50"
                >
                  {allocationLoading ? 'Updating Allocation...' : 'Lock Giving Allocation'}
                </button>
              </div>

              {allocationSuccess && (
                <div className="rounded-xl bg-emerald-50 border border-emerald-100 p-3 text-emerald-800 text-[11px] font-semibold text-center animate-in fade-in duration-300">
                  Allocation changes updated live in subscription billing records.
                </div>
              )}
            </form>
          </div>

        </div>

        {/* Right column: Subscription control / Payouts claim */}
        <div className="space-y-8">
          
          {/* Active Winnings card */}
          <div className="border border-stone-100 bg-emerald-900 rounded-3xl p-6 text-white shadow-lg space-y-6">
            <div className="flex justify-between items-start">
              <div className="space-y-1">
                <span className="font-mono text-[9px] font-bold text-emerald-300 uppercase tracking-widest">VERIFIED PRIZE WALLET</span>
                <p className="font-sans text-3xl font-black">${currentUser.winningsBalance.toLocaleString()}</p>
              </div>
              <Award className="h-8 w-8 text-emerald-300" />
            </div>

            <p className="font-sans text-[11px] text-emerald-100/80 leading-relaxed">
              Winnings accumulate from monthly prize payouts matching your rolling score card. Claiming requires a proof screenshot verifying your golf platform record.
            </p>

            {currentUser.winningsBalance > 0 ? (
              <div className="space-y-4 pt-2 border-t border-emerald-800">
                <h4 className="font-sans text-[11px] font-bold text-emerald-300">File Claims For verification Payouts</h4>
                
                {payoutProofUrl ? (
                  <div className="space-y-3">
                    <div className="aspect-video w-full rounded-xl overflow-hidden border border-emerald-700/50 bg-emerald-950 relative">
                      <img src={payoutProofUrl} alt="Claim proof preview" className="h-full w-full object-cover" />
                      <button
                        onClick={() => setPayoutProofUrl('')}
                        className="absolute top-2 right-2 rounded-full h-6 w-6 bg-teal-950 bg-opacity-70 text-white font-sans text-xs font-bold hover:bg-teal-950 transition-colors"
                      >
                        ✕
                      </button>
                    </div>

                    <button
                      onClick={handleLocalPayoutSubmit}
                      disabled={payoutLoading}
                      className="w-full rounded-xl bg-white py-2.5 font-sans text-xs font-extrabold text-emerald-900 hover:bg-stone-50 transition-all shadow-md"
                    >
                      {payoutLoading ? 'Transmitting claim...' : 'Submit Proof For Admin Review'}
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={handleScreenshotSimulation}
                    className="w-full border border-dashed border-emerald-500/50 rounded-xl py-6 flex flex-col items-center justify-center gap-1.5 cursor-pointer hover:bg-emerald-800/20 transition-all text-center"
                  >
                    <UploadCloud className="h-6 w-6 text-emerald-300" />
                    <div>
                      <span className="font-sans text-xs font-extrabold block">Select Verification Proof</span>
                      <span className="font-sans text-[9px] text-emerald-200 block mt-0.5">Simulate scorecard screenshot</span>
                    </div>
                  </button>
                )}
              </div>
            ) : (
              <div className="pt-2 border-t border-emerald-800 text-center">
                <span className="font-sans text-xs text-emerald-200/50 italic">Claim disabled (Winnings balance is $0)</span>
              </div>
            )}

            {payoutSuccess && (
              <div className="rounded-xl bg-white/10 p-3 text-emerald-200 text-[10px] font-semibold text-center border border-white/10 animate-in fade-in duration-300 leading-normal">
                Winnings logged for Review. View pending queues in your general profile.
              </div>
            )}
          </div>

          {/* Subscription lifecycle module */}
          <div className="border border-stone-100 bg-stone-50/50 rounded-3xl p-6 shadow-xs space-y-6">
            <div className="space-y-0.5">
              <h3 className="font-sans text-sm font-bold text-teal-950">Subscription Services</h3>
              <p className="font-sans text-xs text-stone-400">Lock high-value pricing models through secure checkout simulators</p>
            </div>

            {currentUser.subscriptionStatus === 'active' ? (
              <div className="space-y-4">
                <div className="p-3 bg-white rounded-xl border border-stone-100 text-xs text-stone-600 block text-left">
                  <div className="flex justify-between font-bold text-teal-950">
                    <span>Active Plan: {currentUser.subscriptionPlanName === 'yearly' ? 'Yearly Saver' : 'Standard Monthly'}</span>
                    <span>{currentUser.subscriptionPlanName === 'yearly' ? '$15/mo' : '$25/mo'}</span>
                  </div>
                  <div className="mt-1 font-mono text-[9px] block text-stone-400 uppercase tracking-wider">
                    RENEW DATE: {currentUser.subscriptionRenewalDate || '2027-04-15'}
                  </div>
                </div>

                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => handleToggleSubscription(null)}
                    disabled={subLoading}
                    className="w-full text-center rounded-xl bg-white border border-stone-200 py-2.5 font-sans text-xs font-bold text-red-600 hover:bg-red-50/50 transition-colors"
                  >
                    Cancel Membership
                  </button>
                  <p className="font-sans text-[10px] text-stone-400 text-center leading-normal italic">
                    Note: Canceling takes effect at the end of the billing period.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <p className="font-sans text-xs text-stone-500 leading-relaxed">
                  Unlock premium scorecard participation, lottery sweepstakes eligibility, and 100% verified contribution multipliers today.
                </p>

                <div className="grid gap-3">
                  
                  <div className="border border-stone-200 bg-white rounded-2xl p-4 flex flex-col justify-between">
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="font-sans text-xs font-black text-teal-950 block">Yearly Package</span>
                        <span className="font-mono text-[9px] text-emerald-600 font-extrabold block">SAVE OVER 40%</span>
                      </div>
                      <span className="font-sans text-sm font-black text-teal-950">$15 <span className="text-stone-400 font-normal text-xs">/ month</span></span>
                    </div>
                    <button
                      onClick={() => handleToggleSubscription('yearly')}
                      disabled={subLoading}
                      className="w-full mt-4 rounded-xl bg-teal-950 py-2 font-sans text-xs font-semibold text-emerald-400 hover:bg-teal-900 transition-colors"
                    >
                      Subscribe Yearly
                    </button>
                  </div>

                  <div className="border border-stone-200 bg-white rounded-2xl p-4 flex flex-col justify-between">
                    <div className="flex justify-between items-start font-sans">
                      <div>
                        <span className="font-sans text-xs font-black text-teal-950 block">Monthly Package</span>
                        <span className="font-mono text-[9px] text-stone-400 font-bold block">FLEXIBLE CANCEL</span>
                      </div>
                      <span className="font-sans text-sm font-black text-teal-950">$25 <span className="text-stone-400 font-normal text-xs">/ mo</span></span>
                    </div>
                    <button
                      onClick={() => handleToggleSubscription('monthly')}
                      disabled={subLoading}
                      className="w-full mt-4 rounded-xl border border-stone-200 bg-stone-50 py-2 font-sans text-xs font-semibold text-stone-700 hover:bg-stone-100 transition-colors"
                    >
                      Subscribe Monthly
                    </button>
                  </div>

                </div>
              </div>
            )}
          </div>

        </div>

      </div>

    </div>
  );
}
