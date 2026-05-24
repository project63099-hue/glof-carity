import { useState } from 'react';
import { Charity } from '../types';
import { Search, MapPin, Calendar, Heart, ShieldAlert, Award, ArrowUpRight, Plus, Check } from 'lucide-react';

interface CharityDirectoryProps {
  charities: Charity[];
  selectedCharityId: string | null;
  onSelectCharity: (id: string) => Promise<void>;
  onDonateDirect: (charityId: string, amount: number) => Promise<void>;
}

export default function CharityDirectory({
  charities,
  selectedCharityId,
  onSelectCharity,
  onDonateDirect
}: CharityDirectoryProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterFeatured, setFilterFeatured] = useState<boolean | null>(null);
  const [activeCharityDetails, setActiveCharityDetails] = useState<Charity | null>(null);

  const [donateAmount, setDonateAmount] = useState('50');
  const [donateSuccess, setDonateSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const filteredCharities = charities.filter(c => {
    const matchesSearch = c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          c.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFilter = filterFeatured === null ? true : (filterFeatured ? c.featured : !c.featured);
    return matchesSearch && matchesFilter;
  });

  const handleModalDonate = async (charityId: string) => {
    if (!donateAmount || Number(donateAmount) <= 0) return;
    setLoading(true);
    try {
      await onDonateDirect(charityId, Number(donateAmount));
      setDonateSuccess(true);
      setTimeout(() => {
        setDonateSuccess(false);
      }, 3000);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8 animate-in fade-in duration-300">
      
      {/* Directory Title */}
      <div className="space-y-2">
        <h2 className="font-sans text-3xl font-extrabold tracking-tight text-teal-950">
          Charity Directory
        </h2>
        <p className="font-sans text-sm text-stone-500 max-w-2xl">
          Browse our audited collection of global partner organizations. Allocate your monthly subscription percentage, read about their upcoming campaigns, and see how your involvement scales actual funding.
        </p>
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-center bg-stone-50 p-4 rounded-2xl border border-stone-100">
        <div className="relative w-full sm:max-w-md">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-stone-400" />
          <input
            type="text"
            placeholder="Search organizations or profiles..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full rounded-xl border border-stone-200 bg-white py-2 pl-10 pr-4 font-sans text-sm focus:border-teal-900 focus:outline-hidden focus:ring-1 focus:ring-teal-900 transition-all"
          />
        </div>

        <div className="flex gap-2 w-full sm:w-auto">
          <button
            onClick={() => setFilterFeatured(null)}
            className={`flex-1 sm:flex-none rounded-xl px-4 py-2 font-sans text-xs font-semibold border transition-all ${
              filterFeatured === null
                ? 'bg-teal-950 text-white border-teal-950'
                : 'bg-white text-stone-600 border-stone-200 hover:bg-stone-50'
            }`}
          >
            All Partners
          </button>
          <button
            onClick={() => setFilterFeatured(true)}
            className={`flex-1 sm:flex-none rounded-xl px-4 py-2 font-sans text-xs font-semibold border transition-all ${
              filterFeatured === true
                ? 'bg-teal-950 text-white border-teal-950'
                : 'bg-white text-stone-600 border-stone-200 hover:bg-stone-50'
            }`}
          >
            Spotlight Featured
          </button>
        </div>
      </div>

      {/* Charity Aggregator Grid */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredCharities.map(charity => {
          const isSelected = selectedCharityId === charity.id;
          return (
            <div
              key={charity.id}
              className={`rounded-2xl border overflow-hidden bg-white shadow-xs hover:shadow-md transition-all flex flex-col justify-between ${
                isSelected ? 'border-emerald-600 ring-1 ring-emerald-600' : 'border-stone-100'
              }`}
            >
              <div>
                <div className="h-48 w-full overflow-hidden relative">
                  <img
                    src={charity.image}
                    alt={charity.name}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute top-2.5 right-2.5 flex gap-1.5">
                    {charity.featured && (
                      <span className="rounded-md bg-teal-950 px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider text-emerald-400 font-bold shadow-xs">
                        Refined Pick
                      </span>
                    )}
                    {isSelected && (
                      <span className="rounded-md bg-emerald-600 px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider text-white font-bold shadow-xs flex items-center gap-1">
                        <Check className="h-3 w-3" /> Selected Allocator
                      </span>
                    )}
                  </div>
                </div>

                <div className="p-5 space-y-2">
                  <h4 className="font-sans text-base font-extrabold text-teal-950 leading-snug">{charity.name}</h4>
                  <p className="font-sans text-xs text-stone-500 line-clamp-3 leading-relaxed">
                    {charity.description}
                  </p>
                </div>
              </div>

              <div className="p-5 border-t border-stone-50 bg-stone-50/20 space-y-4">
                <div className="flex justify-between items-center text-xs">
                  <div>
                    <span className="font-mono text-[9px] uppercase tracking-wider text-stone-400 block">RECORDED FUNDING</span>
                    <span className="font-sans text-sm font-black text-teal-950">${charity.totalRaised.toLocaleString()}</span>
                  </div>
                  <div>
                    <span className="font-mono text-[9px] uppercase tracking-wider text-stone-400 block text-right">EVENTS PLANNED</span>
                    <span className="font-sans text-xs font-semibold text-stone-700 block text-right">
                      {charity.upcomingEvents.length} active campaings
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => {
                      setDonateSuccess(false);
                      setActiveCharityDetails(charity);
                    }}
                    className="rounded-xl border border-stone-200 bg-white py-2 text-center font-sans text-xs font-bold text-stone-700 hover:bg-stone-50 transition-colors"
                  >
                    Read Profile & Events
                  </button>
                  
                  {isSelected ? (
                    <div className="rounded-xl bg-emerald-50 border border-emerald-100 py-2 text-center font-sans text-xs font-bold text-emerald-800 flex items-center justify-center gap-1">
                      <Check className="h-3.5 w-3.5" /> Allocated
                    </div>
                  ) : (
                    <button
                      onClick={() => onSelectCharity(charity.id)}
                      className="rounded-xl bg-teal-950 py-2 text-center font-sans text-xs font-bold text-emerald-400 hover:bg-teal-900 transition-colors shadow-sm"
                    >
                      Allocate Subscription
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {filteredCharities.length === 0 && (
          <div className="col-span-full py-16 text-center border border-dashed border-stone-200 rounded-3xl bg-stone-50/50 space-y-2">
            <p className="font-sans text-sm font-semibold text-stone-500">No organizations match your query.</p>
            <button
              onClick={() => {
                setSearchQuery('');
                setFilterFeatured(null);
              }}
              className="font-sans text-xs font-bold text-teal-900 underline"
            >
              Reset Directories Search
            </button>
          </div>
        )}
      </div>

      {/* Expand Details Modal */}
      {activeCharityDetails && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-teal-950/40 p-4 backdrop-blur-xs">
          <div className="relative w-full max-w-2xl rounded-2xl border border-stone-100 bg-white p-6 shadow-2xl animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto space-y-6">
            
            {/* Header image within modal */}
            <div className="h-56 w-full rounded-xl overflow-hidden relative">
              <img
                src={activeCharityDetails.image}
                alt={activeCharityDetails.name}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <button
                onClick={() => setActiveCharityDetails(null)}
                className="absolute top-3 right-3 h-8 w-8 flex items-center justify-center rounded-full bg-teal-950/80 hover:bg-teal-950 transition-all text-white font-sans text-xs font-bold"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3">
              <h3 className="font-sans text-xl font-bold text-teal-950">{activeCharityDetails.name}</h3>
              <p className="font-sans text-xs text-stone-500 leading-relaxed text-left">
                {activeCharityDetails.description}
              </p>
            </div>

            {/* Upcoming Events Module */}
            <div className="space-y-3">
              <h4 className="font-sans text-xs font-extrabold text-stone-400 uppercase tracking-widest">Upcoming Special Campaigns</h4>
              {activeCharityDetails.upcomingEvents.length > 0 ? (
                <div className="grid gap-3">
                  {activeCharityDetails.upcomingEvents.map((evt, idx) => (
                    <div key={idx} className="p-3.5 border border-stone-100 rounded-xl bg-stone-50/40 text-left space-y-1">
                      <div className="flex justify-between items-center">
                        <span className="font-sans text-xs font-extrabold text-teal-950">{evt.title}</span>
                        <span className="font-mono text-[9px] text-stone-400 uppercase tracking-wider font-semibold">{evt.date}</span>
                      </div>
                      <p className="font-sans text-xs text-stone-500 leading-relaxed">{evt.desc}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="font-sans text-xs text-stone-400 italic">No formal campaigns announced yet in this sector.</p>
              )}
            </div>

            {/* Direct Donation from inside Modal */}
            <div className="border-t border-stone-100 pt-5 space-y-4">
              <h4 className="font-sans text-xs font-extrabold text-stone-400 uppercase tracking-widest text-left">Contribute Safely Directly</h4>
              
              <div className="flex flex-col sm:flex-row gap-3 items-center">
                <div className="relative w-full sm:max-w-[160px]">
                  <span className="absolute left-3 top-2 font-sans text-xs text-stone-400 font-bold">$</span>
                  <input
                    type="number"
                    min="5"
                    value={donateAmount}
                    onChange={e => setDonateAmount(e.target.value)}
                    className="w-full rounded-lg border border-stone-200 bg-white py-1.5 pl-6 pr-2 font-sans text-xs font-bold focus:border-teal-900 focus:outline-hidden focus:ring-1 focus:ring-teal-900 transition-all"
                  />
                </div>
                <div className="flex gap-1 w-full sm:w-auto">
                  {['25', '50', '250'].map(val => (
                    <button
                      key={val}
                      onClick={() => setDonateAmount(val)}
                      className={`rounded-lg px-2.5 py-1.5 font-sans text-[11px] font-bold border transition-all ${
                        donateAmount === val
                          ? 'bg-teal-950 text-white border-teal-950'
                          : 'bg-white text-stone-600 border-stone-200 hover:bg-stone-50'
                      }`}
                    >
                      ${val}
                    </button>
                  ))}
                </div>

                <button
                  onClick={() => handleModalDonate(activeCharityDetails.id)}
                  disabled={loading}
                  className="w-full sm:w-auto sm:ml-auto rounded-lg bg-teal-950 px-4 py-2 font-sans text-xs font-bold text-emerald-400 hover:bg-teal-900 transition-colors shadow-sm disabled:opacity-50"
                >
                  {loading ? 'Processing...' : 'Send Contribution'}
                </button>
              </div>

              {donateSuccess && (
                <div className="rounded-xl bg-emerald-50 border border-emerald-100 p-3 text-emerald-800 text-[11px] font-semibold tracking-tight text-center animate-in fade-in duration-300">
                  Contribution credited and published in organization statistics!
                </div>
              )}
            </div>

            <div className="flex justify-between items-center border-t border-stone-100 pt-4">
              <div className="flex flex-col text-left">
                <span className="font-mono text-[8px] uppercase tracking-wider text-stone-400">AUDITED CUMULATIVE SUPPORT</span>
                <span className="font-sans text-sm font-black text-teal-950">${activeCharityDetails.totalRaised.toLocaleString()}</span>
              </div>
              <button
                type="button"
                onClick={() => setActiveCharityDetails(null)}
                className="rounded-xl border border-stone-200 bg-stone-50 px-4 py-2 font-sans text-xs font-semibold hover:bg-stone-100 transition-colors"
              >
                Done
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
