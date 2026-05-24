import React, { useState } from 'react';
import { Charity, SystemStats } from '../types';
import { Heart, Landmark, PiggyBank, Award, ArrowUpRight, CheckCircle2, DollarSign, Gift, ArrowRight } from 'lucide-react';

interface HeroHomeProps {
  charities: Charity[];
  stats: SystemStats;
  onDonateDirect: (charityId: string, amount: number) => Promise<void>;
  onSubscribeClick: () => void;
  isLoggedIn: boolean;
}

export default function HeroHome({
  charities,
  stats,
  onDonateDirect,
  onSubscribeClick,
  isLoggedIn
}: HeroHomeProps) {
  const [donateCharityId, setDonateCharityId] = useState('');
  const [donateAmount, setDonateAmount] = useState('25');
  const [donateSuccess, setDonateSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const featuredCharities = charities.filter(c => c.featured);

  const handleLocalDonate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!donateCharityId || !donateAmount || Number(donateAmount) <= 0) return;

    setLoading(true);
    try {
      await onDonateDirect(donateCharityId, Number(donateAmount));
      setDonateSuccess(true);
      setTimeout(() => setDonateSuccess(false), 3000);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-16">
      
      {/* Premium Hero Stage */}
      <section className="relative rounded-3xl overflow-hidden bg-teal-950 text-stone-100 p-8 sm:p-12 md:p-16 shadow-xl border border-teal-900">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_20%,rgba(16,185,129,0.12),transparent)] pointer-events-none" />
        
        <div className="max-w-2xl space-y-6 relative z-10">
          <div className="inline-flex items-center gap-2 rounded-full bg-teal-900/40 border border-teal-800 px-3 py-1 text-emerald-400">
            <Heart className="h-3.5 w-3.5 fill-emerald-400 stroke-none" />
            <span className="font-mono text-[10px] uppercase tracking-wider font-bold">Emotion-Driven Philanthropy</span>
          </div>

          <h2 className="font-sans text-4xl sm:text-5xl font-extrabold tracking-tight text-white leading-[1.1]">
            Transforming athletic performance into <span className="text-emerald-400">significant community giving.</span>
          </h2>
          
          <p className="font-sans text-base text-stone-300 leading-relaxed max-w-xl">
            Aura blends golf performance tracking with automated, monthly reward pools and direct giving. 
            Enjoy standard-setting draws while dedicating substantial subscription shares to the registered charities that matter most to you.
          </p>

          <div className="flex flex-wrap gap-4 pt-2">
            <button
              onClick={onSubscribeClick}
              className="group inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-6 py-3.5 font-sans text-sm font-extrabold text-teal-950 hover:bg-emerald-300 transition-all shadow-md hover:-translate-y-0.5 duration-150"
            >
              Start Your Subscription
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </button>
            <a
              href="#how-it-works"
              className="inline-flex items-center gap-1 rounded-xl border border-teal-800 bg-teal-900/20 px-5 py-3.5 font-sans text-sm font-semibold hover:bg-teal-900/50 transition-colors"
            >
              See Mechanics
            </a>
          </div>
        </div>

        {/* Hero Quick Key Metrics */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-12 pt-8 border-t border-teal-900 relative z-10">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-widest text-emerald-400 font-bold">TOTAL SUBSCRIBERS</span>
            <p className="font-sans text-2xl sm:text-3xl font-black text-white mt-1">{(stats.activeSubscribers + 142).toLocaleString()}</p>
          </div>
          <div>
            <span className="font-mono text-[10px] uppercase tracking-widest text-emerald-400 font-bold">CUMULATIVE CHARITY IMPACT</span>
            <p className="font-sans text-2xl sm:text-3xl font-black text-white mt-1">${(stats.charityContributionTotals + 154500).toLocaleString()}</p>
          </div>
          <div>
            <span className="font-mono text-[10px] uppercase tracking-widest text-emerald-400 font-bold">TOTAL PRIZE TIER POOL</span>
            <p className="font-sans text-2xl sm:text-3xl font-black text-white mt-1">${(stats.totalPrizePool + 45000).toLocaleString()}</p>
          </div>
          <div>
            <span className="font-mono text-[10px] uppercase tracking-widest text-emerald-400 font-bold">CURRENT ACTIVE JACKPOT</span>
            <p className="font-sans text-2xl sm:text-3xl font-black text-emerald-400 mt-1">${stats.currentJackpot.toLocaleString()}</p>
          </div>
        </div>
      </section>

      {/* Mechanics section */}
      <section id="how-it-works" className="space-y-8 scroll-mt-20">
        <div className="max-w-xl space-y-2">
          <h3 className="font-sans text-2xl font-black text-teal-950">How the Aura Mechanism Works</h3>
          <p className="font-sans text-sm text-stone-500 leading-relaxed">
            We avoid the clichés of traditional sports betting. Our platform integrates deep charitable contributions into a game of numbers matched to your actual, certified scorecard.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          <div className="rounded-2xl border border-stone-100 bg-white p-6 shadow-sm space-y-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50 text-teal-950">
              <span className="font-sans text-lg font-black">01</span>
            </div>
            <h4 className="font-sans text-base font-bold text-teal-950">Join & Select Charity</h4>
            <p className="font-sans text-xs text-stone-500 leading-relaxed">
              Activate your monthly or discounted yearly subscription. Select a spotlight organization. 
              <strong> 10% minimum</strong> of your subscription goes straight to your chosen charity, customizable up to 100%.
            </p>
          </div>

          <div className="rounded-2xl border border-stone-100 bg-white p-6 shadow-sm space-y-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50 text-teal-950">
              <span className="font-sans text-lg font-black">02</span>
            </div>
            <h4 className="font-sans text-base font-bold text-teal-950">Submit Scorecard Data</h4>
            <p className="font-sans text-xs text-stone-500 leading-relaxed">
              Post up to 5 certified scores (Stableford format, 1–45 range). Our dynamic rolling scorecard 
              automatically replaces your oldest score, keeping your entries fresh and relevant.
            </p>
          </div>

          <div className="rounded-2xl border border-stone-100 bg-white p-6 shadow-sm space-y-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50 text-teal-950">
              <span className="font-sans text-lg font-black">03</span>
            </div>
            <h4 className="font-sans text-base font-bold text-teal-950">Compare & Gain Rewards</h4>
            <p className="font-sans text-xs text-stone-500 leading-relaxed">
              Each month, we execute a verified drawdown (Random or Algorithmic). Match 3, 4, or 5 numbers in your 
              scorecard to win a share of the calculated cash pool. No winner yields a rollover jackpot!
            </p>
          </div>
        </div>
      </section>

      {/* Featured / Spotlight Charity Section */}
      <section className="grid lg:grid-cols-3 gap-8">
        
        {/* Spotlight column (left 2 cols on desktop) */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <h3 className="font-sans text-xl font-bold text-teal-950">Spotlight Charities</h3>
              <p className="font-sans text-xs text-stone-400">Featured organizations selected this month for contribution bonuses</p>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {featuredCharities.map(charity => (
              <div key={charity.id} className="group rounded-2xl border border-stone-100 bg-white p-4 shadow-sm hover:shadow-md hover:border-stone-200 transition-all flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="h-44 w-full rounded-xl overflow-hidden relative">
                    <img
                      src={charity.image}
                      alt={charity.name}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <span className="absolute top-2.5 left-2.5 rounded-md bg-teal-950/90 px-2 py-1 font-mono text-[9px] uppercase tracking-wider text-emerald-400 font-bold">
                      FEATURED SPOTLIGHT
                    </span>
                  </div>
                  <div>
                    <h4 className="font-sans text-base font-bold text-teal-950">{charity.name}</h4>
                    <p className="font-sans text-xs text-stone-500 line-clamp-2 mt-1 leading-relaxed">
                      {charity.description}
                    </p>
                  </div>
                </div>

                <div className="mt-4 pt-4 border-t border-stone-50 flex items-center justify-between">
                  <div>
                    <span className="font-mono text-[8px] uppercase tracking-wider text-stone-400 block">TOTAL IMPACT COLLECTED</span>
                    <span className="font-sans text-sm font-extrabold text-teal-950">${charity.totalRaised.toLocaleString()}</span>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        setDonateCharityId(charity.id);
                        const el = document.getElementById('direct-donation-form');
                        el?.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className="rounded-lg border border-stone-200 bg-stone-50 px-3 py-1.5 font-sans text-xs font-semibold text-teal-950 hover:bg-stone-100 transition-colors"
                    >
                      Donate Directly
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Independent Direct Donation Form (Right column on desktop) */}
        <div id="direct-donation-form" className="rounded-2xl border border-stone-100 bg-stone-50/55 p-6 space-y-6">
          <div className="space-y-1">
            <h3 className="font-sans text-lg font-bold text-teal-950">Independent Giving</h3>
            <p className="font-sans text-xs text-stone-500 leading-relaxed">
              Make a voluntary contribution directly to any charity in our catalog. This is separate from monthly draw subscription fees.
            </p>
          </div>

          <form onSubmit={handleLocalDonate} className="space-y-4">
            <div className="space-y-2">
              <label className="font-sans text-xs font-bold text-stone-600 block">Select Charity</label>
              <select
                value={donateCharityId}
                onChange={e => setDonateCharityId(e.target.value)}
                required
                className="w-full rounded-xl border border-stone-200 bg-white p-3 font-sans text-xs font-medium text-stone-800 focus:border-teal-900 focus:ring-1 focus:ring-teal-900 focus:outline-hidden transition-all"
              >
                <option value="">-- Choose Organization --</option>
                {charities.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label className="font-sans text-xs font-bold text-stone-600 block">Donation Value (USD)</label>
              <div className="relative">
                <span className="absolute left-3.5 top-2.5 font-sans text-sm text-stone-400 font-bold">$</span>
                <input
                  type="number"
                  min="5"
                  required
                  value={donateAmount}
                  onChange={e => setDonateAmount(e.target.value)}
                  className="w-full rounded-xl border border-stone-200 bg-white py-2.5 pl-7 pr-3 font-sans text-sm font-bold text-stone-800 focus:border-teal-900 focus:ring-1 focus:ring-teal-900 focus:outline-hidden transition-all"
                />
              </div>
              <div className="flex gap-1.5 mt-2">
                {['10', '25', '50', '100'].map(val => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setDonateAmount(val)}
                    className={`flex-1 rounded-lg py-1 text-center font-sans text-[11px] font-bold border transition-all ${
                      donateAmount === val
                        ? 'bg-teal-900 text-white border-teal-900'
                        : 'bg-white text-stone-600 border-stone-200 hover:bg-stone-100'
                    }`}
                  >
                    ${val}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-teal-950 py-3 font-sans text-xs font-bold text-emerald-400 hover:bg-teal-900 transition-colors shadow-sm disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {loading ? (
                'Processing Safe Transfer...'
              ) : (
                <>
                  <Gift className="h-4 w-4" />
                  Transmit Donation
                </>
              )}
            </button>

            {donateSuccess && (
              <div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-100 p-3 text-emerald-800 text-[11px] font-medium leading-normal animate-in fade-in duration-300">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                Your direct contribution has been credited successfully. Thank you for your support!
              </div>
            )}
          </form>
        </div>
      </section>

      {/* Prize Pool Mechanics details */}
      <section className="rounded-3xl border border-stone-100 bg-white p-6 sm:p-8 space-y-6 shadow-xs">
        <div className="space-y-1">
          <h3 className="font-sans text-lg font-bold text-teal-950">Subscription & Jackpot Mechanics</h3>
          <p className="font-sans text-xs text-stone-400">Strictly predefined pool splits verified on every drawdown cycle</p>
        </div>

        <div className="grid md:grid-cols-3 gap-6 pt-2">
          
          <div className="border border-stone-100 p-5 rounded-2xl bg-stone-50/50 space-y-2">
            <div className="flex justify-between items-center">
              <span className="font-sans text-sm font-bold text-stone-900">5-Number Match</span>
              <span className="font-mono text-[10px] font-black text-emerald-600 uppercase tracking-widest bg-emerald-50 px-2 py-0.5 rounded-md">40% SHARE</span>
            </div>
            <p className="font-sans text-xs text-stone-500 leading-normal">
              Matches all 5 latest scores on record. Supports rollovers! If no active subscriber claims the perfect 5-number sequence, the entire share is carried forward as a Rollover Jackpot.
            </p>
          </div>

          <div className="border border-stone-100 p-5 rounded-2xl bg-stone-50/50 space-y-2">
            <div className="flex justify-between items-center">
              <span className="font-sans text-sm font-bold text-stone-900">4-Number Match</span>
              <span className="font-mono text-[10px] font-black text-emerald-600 uppercase tracking-widest bg-emerald-50 px-2 py-0.5 rounded-md">35% SHARE</span>
            </div>
            <p className="font-sans text-xs text-stone-500 leading-normal">
              Matches any 4 of your recent scores on record. The prize is split equally among all qualifiers. Does not roll over; if unclaimed, this share is donated directly to pool-partner charities.
            </p>
          </div>

          <div className="border border-stone-100 p-5 rounded-2xl bg-stone-50/50 space-y-2">
            <div className="flex justify-between items-center">
              <span className="font-sans text-sm font-bold text-stone-900">3-Number Match</span>
              <span className="font-mono text-[10px] font-black text-emerald-600 uppercase tracking-widest bg-emerald-50 px-2 py-0.5 rounded-md">25% SHARE</span>
            </div>
            <p className="font-sans text-xs text-stone-500 leading-normal">
              Matches any 3 score values on record. Ensures continuous small-tier payouts for active golfers, encouraging accurate score uploading and steady sportsmanship.
            </p>
          </div>

        </div>
      </section>

    </div>
  );
}
