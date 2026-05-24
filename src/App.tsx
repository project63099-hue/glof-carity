import { useState, useEffect } from 'react';
import { User, Score, Charity, Payout, DrawResult, SystemStats } from './types';
import Navigation from './components/Navigation';
import HeroHome from './components/HeroHome';
import CharityDirectory from './components/CharityDirectory';
import SubscribersDashboard from './components/SubscribersDashboard';
import AdminPanel from './components/AdminPanel';
import AuthRegister from './components/AuthRegister';
import { Heart, Landmark, PiggyBank, Award, ExternalLink, ShieldAlert, Sparkles, CheckCircle, Info } from 'lucide-react';

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [charities, setCharities] = useState<Charity[]>([]);
  const [pastDraws, setPastDraws] = useState<DrawResult[]>([]);
  const [adminPayouts, setAdminPayouts] = useState<Payout[]>([]);
  const [adminUsers, setAdminUsers] = useState<User[]>([]);
  const [stats, setStats] = useState<SystemStats>({
    totalUsers: 0,
    activeSubscribers: 0,
    totalPrizePool: 0,
    charityContributionTotals: 18450 + 24900 + 12100 + 9400 + 15330,
    currentJackpot: 1800,
    totalDonationOnly: 2450
  });

  const [activeTab, setActiveTab] = useState<string>('home');
  const [globalLoading, setGlobalLoading] = useState(true);
  const [apiError, setApiError] = useState<string | null>(null);
  const [activeBannerMsg, setActiveBannerMsg] = useState<string | null>(null);

  // Keep track of localStorage for user logins
  const getUserIdHeader = () => {
    return localStorage.getItem('aura_userId') || '';
  };

  // Centralized fetching headers helper
  const getRequestHeaders = () => {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json'
    };
    const userId = getUserIdHeader();
    if (userId) {
      headers['x-user-id'] = userId;
    }
    return headers;
  };

  // Check user and populate stats & directory content
  const loadInitialData = async () => {
    try {
      const charRes = await fetch('/api/charities');
      if (charRes.ok) {
        const d = await charRes.json();
        setCharities(d.charities);
      }

      const statsRes = await fetch('/api/stats');
      if (statsRes.ok) {
        const d = await statsRes.json();
        setStats(d.stats);
      }

      const drawsRes = await fetch('/api/draws');
      if (drawsRes.ok) {
        const d = await drawsRes.json();
        setPastDraws(d.draws);
      }

      const localUid = getUserIdHeader();
      if (localUid) {
        const meRes = await fetch('/api/user/me', {
          headers: getRequestHeaders()
        });
        if (meRes.ok) {
          const d = await meRes.json();
          setCurrentUser(d.user);
          // If admin, load specific dashboards
          if (d.user.role === 'admin') {
            await loadAdminData();
          }
        } else {
          localStorage.removeItem('aura_userId');
        }
      }
    } catch (e) {
      console.warn('Network endpoints initializing or standalone index view activated', e);
    } finally {
      setGlobalLoading(false);
    }
  };

  const loadAdminData = async () => {
    try {
      const uRes = await fetch('/api/admin/users', { headers: getRequestHeaders() });
      if (uRes.ok) {
        const d = await uRes.json();
        setAdminUsers(d.users);
      }
      const payRes = await fetch('/api/admin/payouts', { headers: getRequestHeaders() });
      if (payRes.ok) {
        const d = await payRes.json();
        setAdminPayouts(d.payouts);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadInitialData();
  }, []);

  // Sync admin details if current user status changes
  useEffect(() => {
    if (currentUser?.role === 'admin') {
      loadAdminData();
    }
  }, [currentUser]);

  const handleRegister = async (name: string, email: string, charityId: string, charityPercentage: number) => {
    setApiError(null);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, charityId, charityPercentage })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Server error signing up');

      setCurrentUser(data.user);
      localStorage.setItem('aura_userId', data.user.id);
      setActiveTab('dashboard');
      showFlashBanner(`Welcome, ${name}! Your profile was registered successfully.`);
      await loadInitialData();
    } catch (err: any) {
      setApiError(err.message || 'An error occurred during registration.');
      throw err;
    }
  };

  const handleLogin = async (email: string) => {
    setApiError(null);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'User details not found');

      setCurrentUser(data.user);
      localStorage.setItem('aura_userId', data.user.id);
      
      if (data.user.role === 'admin') {
        setActiveTab('admin');
        showFlashBanner(`System Access Authorized: SARAH JENKINS (ADMIN)`);
      } else {
        setActiveTab('dashboard');
        showFlashBanner(`Access RESTORED: Welcome back, ${data.user.name}.`);
      }

      await loadInitialData();
    } catch (err: any) {
      setApiError(err.message || 'Error occurred logging in.');
      throw err;
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('aura_userId');
    setCurrentUser(null);
    setAdminUsers([]);
    setAdminPayouts([]);
    setActiveTab('home');
    showFlashBanner('Cleared secure cookies session successfully.');
  };

  // --- CURRENT USER DASHBOARD CALLBACKS ---
  const handleAddScore = async (value: number, date: string) => {
    try {
      const res = await fetch('/api/user/score', {
        method: 'POST',
        headers: getRequestHeaders(),
        body: JSON.stringify({ value, date })
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Error processing score');
      
      setCurrentUser(d.user);
      showFlashBanner(`Score card submitted. Recorded points: ${value}`);
      await loadInitialData();
    } catch (e: any) {
      showFlashBanner(`Error: ${e.message}`);
      throw e;
    }
  };

  const handleDeleteScore = async (scoreId: string) => {
    try {
      const res = await fetch(`/api/user/score/${scoreId}`, {
        method: 'DELETE',
        headers: getRequestHeaders()
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Error deleting score');
      
      setCurrentUser(d.user);
      showFlashBanner('Removed scorecard from active drawings roster.');
      await loadInitialData();
    } catch (e) {
      console.error(e);
    }
  };

  const handleUpdateSubscription = async (plan: 'monthly' | 'yearly' | null) => {
    try {
      const res = await fetch('/api/user/subscription', {
        method: 'POST',
        headers: getRequestHeaders(),
        body: JSON.stringify({ plan })
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Subscription update error');
      
      setCurrentUser(d.user);
      showFlashBanner(plan ? `Payment simulation complete. Activated ${plan} membership!` : 'Subscription canceled.');
      await loadInitialData();
    } catch (e) {
      console.error(e);
    }
  };

  const handleUpdateAllocation = async (selectedCharityId: string, charityPercentage: number) => {
    try {
      const res = await fetch('/api/user/profile', {
        method: 'PUT',
        headers: getRequestHeaders(),
        body: JSON.stringify({ selectedCharityId, charityPercentage })
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Allocation error');
      
      setCurrentUser(d.user);
      showFlashBanner(`Allocation adjusted. Directing ${charityPercentage}% to partner.`);
      await loadInitialData();
    } catch (e) {
      console.error(e);
    }
  };

  const handleSubmitPayout = async (proofImage: string) => {
    try {
      const res = await fetch('/api/user/payout', {
        method: 'POST',
        headers: getRequestHeaders(),
        body: JSON.stringify({ proofImage })
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Payout submission failed');
      
      setCurrentUser(d.user);
      showFlashBanner('Winnings payout code logged for verification audit.');
      await loadInitialData();
    } catch (e) {
      console.error(e);
    }
  };

  // --- HOME PAGE CALLBACKS ---
  const handleDonateDirectIndependent = async (charityId: string, amount: number) => {
    try {
      const res = await fetch('/api/donation', {
        method: 'POST',
        headers: getRequestHeaders(),
        body: JSON.stringify({ charityId, amount })
      });
      if (res.ok) {
        const d = await res.json();
        setCharities(d.charities);
        showFlashBanner(`Direct contribution of $${amount} received. thank you!`);
        await loadInitialData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  // --- ADMIN PANEL CALLBACKS ---
  const handleUpdateUserProfileByAdmin = async (userId: string, updates: Partial<User>) => {
    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: 'PUT',
        headers: getRequestHeaders(),
        body: JSON.stringify(updates)
      });
      if (res.ok) {
        showFlashBanner('Profile metadata locked by admin overseer.');
        await loadInitialData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleAdminAddScore = async (userId: string, value: number, date: string) => {
    try {
      const res = await fetch(`/api/admin/user-scores/${userId}`, {
        method: 'POST',
        headers: getRequestHeaders(),
        body: JSON.stringify({ value, date })
      });
      if (res.ok) {
        showFlashBanner('Score entry injected by executive action.');
        await loadInitialData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleAdminUpdateScore = async (userId: string, scoreId: string, value: number, date: string) => {
    try {
      const res = await fetch(`/api/admin/user-scores/${userId}/${scoreId}`, {
        method: 'PUT',
        headers: getRequestHeaders(),
        body: JSON.stringify({ value, date })
      });
      if (res.ok) {
        showFlashBanner('Scorecard calibrated manually by admin.');
        await loadInitialData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleAdminDeleteScore = async (userId: string, scoreId: string) => {
    try {
      const res = await fetch(`/api/admin/user-scores/${userId}/${scoreId}`, {
        method: 'DELETE',
        headers: getRequestHeaders()
      });
      if (res.ok) {
        showFlashBanner('Scorepoint removed from user dossier by admin.');
        await loadInitialData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleSimulateDrawByAdmin = async (logic: 'random' | 'algorithmic') => {
    try {
      const res = await fetch('/api/admin/draw/simulate', {
        method: 'POST',
        headers: getRequestHeaders(),
        body: JSON.stringify({ logic })
      });
      if (res.ok) {
        const d = await res.json();
        return d.simulated;
      }
    } catch (e) {
      console.error(e);
    }
    return null;
  };

  const handlePublishDrawByAdmin = async (logic: 'random' | 'algorithmic') => {
    try {
      const res = await fetch('/api/admin/draw/publish', {
        method: 'POST',
        headers: getRequestHeaders(),
        body: JSON.stringify({ logic })
      });
      if (res.ok) {
        showFlashBanner(`Draw successfully executed and published near-realtime indices.`);
        await loadInitialData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleAddCharityByAdmin = async (name: string, description: string, image: string, featured: boolean) => {
    try {
      const res = await fetch('/api/admin/charity', {
        method: 'POST',
        headers: getRequestHeaders(),
        body: JSON.stringify({ name, description, image, featured })
      });
      if (res.ok) {
        showFlashBanner(`Successfully added ${name} to directories.`);
        await loadInitialData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleEditCharityByAdmin = async (id: string, updates: Partial<Charity>) => {
    try {
      const res = await fetch(`/api/admin/charity/${id}`, {
        method: 'PUT',
        headers: getRequestHeaders(),
        body: JSON.stringify(updates)
      });
      if (res.ok) {
        showFlashBanner('Assault / edit parameter synced safely.');
        await loadInitialData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteCharityByAdmin = async (id: string) => {
    try {
      const res = await fetch(`/api/admin/charity/${id}`, {
        method: 'DELETE',
        headers: getRequestHeaders()
      });
      if (res.ok) {
        showFlashBanner('Target charity removed from listing index.');
        await loadInitialData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleReviewPayoutByAdmin = async (payoutId: string, action: 'approve' | 'reject') => {
    try {
      const res = await fetch(`/api/admin/payout/${payoutId}`, {
        method: 'POST',
        headers: getRequestHeaders(),
        body: JSON.stringify({ action })
      });
      if (res.ok) {
        showFlashBanner(`Verification check complete: ${action.toUpperCase()}`);
        await loadInitialData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const showFlashBanner = (msg: string) => {
    setActiveBannerMsg(msg);
    setTimeout(() => {
      setActiveBannerMsg(null);
    }, 4500);
  };

  if (globalLoading) {
    return (
      <div className="flex h-screen w-screen flex-col items-center justify-center bg-stone-50 gap-2">
        <Heart className="h-6 w-6 text-emerald-600 animate-pulse fill-emerald-600" />
        <h2 className="font-display text-base font-bold text-teal-900 tracking-wider">
          AURA
        </h2>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-50/20 text-stone-800 flex flex-col font-sans selection:bg-emerald-100 selection:text-teal-950">
      
      {/* Banner notification system */}
      {activeBannerMsg && (
        <div className="bg-teal-950 text-emerald-400 text-xs py-3 px-4 border-b border-teal-900 absolute top-16 left-0 right-0 z-40 transition-all text-center font-semibold tracking-tight shadow-md flex items-center justify-center gap-1.5 animate-in slide-in-from-top-4 duration-300">
          <CheckCircle className="h-4 w-4 shrink-0 text-emerald-400" />
          {activeBannerMsg}
        </div>
      )}

      {/* Head section */}
      <Navigation
        currentUser={currentUser}
        onLogout={handleLogout}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        stats={stats}
      />

      {/* Main stage component routing */}
      <main className="flex-1 min-h-[500px] pb-16">
        {activeTab === 'home' && (
          <HeroHome
            charities={charities}
            stats={stats}
            onDonateDirect={handleDonateDirectIndependent}
            onSubscribeClick={() => {
              if (currentUser) {
                setActiveTab('dashboard');
              } else {
                setActiveTab('auth-register');
              }
            }}
            isLoggedIn={!!currentUser}
          />
        )}

        {activeTab === 'charities' && (
          <CharityDirectory
            charities={charities}
            selectedCharityId={currentUser?.selectedCharityId || null}
            onSelectCharity={async id => {
              if (currentUser) {
                await handleUpdateAllocation(id, currentUser.charityPercentage);
              } else {
                setActiveTab('auth-register');
              }
            }}
            onDonateDirect={handleDonateDirectIndependent}
          />
        )}

        {activeTab === 'dashboard' && currentUser && (
          <SubscribersDashboard
            currentUser={currentUser}
            charities={charities}
            onAddScore={handleAddScore}
            onDeleteScore={handleDeleteScore}
            onUpdateSubscription={handleUpdateSubscription}
            onUpdateAllocation={handleUpdateAllocation}
            onSubmitPayout={handleSubmitPayout}
          />
        )}

        {activeTab === 'admin' && currentUser?.role === 'admin' && (
          <AdminPanel
            currentUser={currentUser}
            users={adminUsers}
            charities={charities}
            payouts={adminPayouts}
            stats={stats}
            onUpdateUserProfile={handleUpdateUserProfileByAdmin}
            onAdminSubmitScore={handleAdminAddScore}
            onAdminUpdateScore={handleAdminUpdateScore}
            onAdminDeleteScore={handleAdminDeleteScore}
            onSimulateDraw={handleSimulateDrawByAdmin}
            onPublishDraw={handlePublishDrawByAdmin}
            onAddCharity={handleAddCharityByAdmin}
            onEditCharity={handleEditCharityByAdmin}
            onDeleteCharity={handleDeleteCharityByAdmin}
            onReviewPayout={handleReviewPayoutByAdmin}
          />
        )}

        {activeTab === 'auth-register' && (
          <AuthRegister
            charities={charities}
            onRegister={handleRegister}
            onLogin={handleLogin}
            onBackToHome={() => setActiveTab('home')}
          />
        )}
      </main>

      {/* Footer information section */}
      <footer className="border-t border-stone-150 bg-white py-8 text-stone-500 font-sans mt-auto">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row justify-between items-center gap-4 text-xs">
          <div className="text-center sm:text-left space-y-1">
            <h4 className="font-display text-sm font-bold text-teal-950 tracking-wider">AURA</h4>
            <p className="text-stone-400">Connecting athletic performance with community giving.</p>
          </div>

          <div className="text-center sm:text-right space-y-1 text-stone-400">
            <p>© 2026 Aura Platform. All rights reserved.</p>
            <p className="text-[10px]">A dedicated percentage of subscription fees supports featured charity campaigns.</p>
          </div>
        </div>
      </footer>

    </div>
  );
}
