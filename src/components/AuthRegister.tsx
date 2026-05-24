import React, { useState } from 'react';
import { Charity } from '../types';
import { Heart, Mail, User, Shield, BadgePercent } from 'lucide-react';

interface AuthRegisterProps {
  charities: Charity[];
  onRegister: (name: string, email: string, charityId: string, charityPercentage: number) => Promise<void>;
  onLogin: (email: string) => Promise<void>;
  onBackToHome: () => void;
}

export default function AuthRegister({
  charities,
  onRegister,
  onLogin,
  onBackToHome
}: AuthRegisterProps) {
  const [isLoginMode, setIsLoginMode] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [selectedCharityId, setSelectedCharityId] = useState('');
  const [charityPercent, setCharityPercent] = useState('15');
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);

    try {
      if (isLoginMode) {
        await onLogin(email);
      } else {
        await onRegister(name, email, selectedCharityId, Number(charityPercent));
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Verification Error occurred. Check inputs.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12 animate-in fade-in duration-300">
      
      <div className="rounded-3xl border border-stone-100 bg-white p-6 sm:p-8 shadow-xl space-y-6 text-center">
        
        {/* Brand visual header */}
        <div className="space-y-2">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-950 text-emerald-400 font-bold shadow-sm">
            <Heart className="h-6 w-6 fill-emerald-400 stroke-none" />
          </div>
          <h3 className="font-sans text-xl font-extrabold text-teal-950">
            {isLoginMode ? 'Access Your Dashboard' : 'Join the Giving Network'}
          </h3>
          <p className="font-sans text-xs text-stone-500">
            {isLoginMode 
              ? 'Enter email credentials or use quick-switch shortcuts below.' 
              : 'Submit scorecards, match sweeps, and allocate subscription percentages.'}
          </p>
        </div>

        {/* Form fields */}
        <form onSubmit={handleSubmit} className="space-y-4 text-left">
          
          {!isLoginMode && (
            <div className="space-y-1.5 focus-within:text-teal-950">
              <label className="font-sans text-xs font-bold text-stone-600 block">Full Name</label>
              <div className="relative">
                <User className="absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
                <input
                  type="text"
                  required
                  placeholder="e.g. Thomas Vance"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  className="w-full rounded-xl border border-stone-200 bg-white py-2 pl-9 pr-3 font-sans text-xs font-semibold focus:border-teal-900 focus:outline-hidden focus:ring-1 focus:ring-teal-900 transition-all text-stone-800"
                />
              </div>
            </div>
          )}

          <div className="space-y-1.5 focus-within:text-teal-950">
            <label className="font-sans text-xs font-bold text-stone-600 block">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
              <input
                type="email"
                required
                placeholder="e.g. thomas@golfcharity.org"
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="w-full rounded-xl border border-stone-200 bg-white py-2 pl-9 pr-3 font-sans text-xs font-semibold focus:border-teal-900 focus:outline-hidden focus:ring-1 focus:ring-teal-900 transition-all text-stone-800"
              />
            </div>
          </div>

          {!isLoginMode && (
            <>
              <div className="space-y-1.5">
                <label className="font-sans text-xs font-bold text-stone-600 block">Select Target Charity</label>
                <select
                  required
                  value={selectedCharityId}
                  onChange={e => setSelectedCharityId(e.target.value)}
                  className="w-full rounded-xl border border-stone-200 bg-white p-2.5 font-sans text-xs font-medium text-stone-700 focus:border-teal-900 focus:outline-hidden focus:ring-1 focus:ring-teal-900"
                >
                  <option value="">-- Choose Organization --</option>
                  {charities.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <label className="font-sans text-xs font-bold text-stone-600">Voluntary Giving Rate</label>
                  <span className="font-sans text-xs font-black text-teal-950">{charityPercent}%</span>
                </div>
                <select
                  value={charityPercent}
                  onChange={e => setCharityPercent(e.target.value)}
                  className="w-full rounded-xl border border-stone-200 bg-white p-2.5 font-sans text-xs font-medium text-stone-700 focus:border-teal-900 "
                >
                  <option value="10">10% (Required Base)</option>
                  <option value="15">15% (Recommended Core)</option>
                  <option value="20">20% (Active Supporter)</option>
                  <option value="35">35% (Pave the Way)</option>
                  <option value="50">50% (Pure Equality)</option>
                </select>
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-teal-950 py-3 font-sans text-xs font-extrabold text-emerald-400 shadow-md hover:bg-teal-900 transition-colors disabled:opacity-50 mt-2"
          >
            {loading ? 'Authenticating secure connection...' : (isLoginMode ? 'Sign In' : 'Establish Member Record')}
          </button>

          {errorMsg && (
            <div className="rounded-xl bg-red-50 border border-red-100 p-3 text-red-800 text-[11px] font-semibold tracking-tight text-center leading-normal animate-in fade-in duration-305">
              {errorMsg}
            </div>
          )}
        </form>

        {/* Change Mode selector */}
        <div className="border-t border-stone-100 pt-4 flex flex-col items-center gap-2">
          <button
            onClick={() => setIsLoginMode(!isLoginMode)}
            className="font-sans text-xs font-semibold text-stone-500 hover:text-teal-950 transition-colors"
          >
            {isLoginMode ? "No profile? Register new membership" : "Existing account? Access profile console"}
          </button>
          
          <button
            onClick={onBackToHome}
            className="font-sans text-xs font-medium text-stone-400 hover:text-stone-600 transition-colors"
          >
            Cancel & Back to Home
          </button>
        </div>

      </div>

    </div>
  );
}
