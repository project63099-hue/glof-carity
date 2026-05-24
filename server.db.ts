import fs from 'fs';
import path from 'path';
import { User, Score, Charity, DrawResult, Payout, SystemStats } from './src/types';

const DB_FILE = path.join(process.cwd(), 'server.db.json');

// Default initial database state containing premium mock data
const INITIAL_DATABASE = {
  users: [
    {
      id: 'usr_admin',
      name: 'Sarah Jenkins',
      email: 'admin@golfcharity.org',
      role: 'admin',
      subscriptionStatus: 'active',
      subscriptionPlanName: 'yearly',
      subscriptionRenewalDate: '2027-04-15',
      selectedCharityId: 'char_save_swings',
      charityPercentage: 15,
      scores: [
        { id: 'sc_1', value: 38, date: '2026-05-18' },
        { id: 'sc_2', value: 42, date: '2026-05-12' },
        { id: 'sc_3', value: 36, date: '2026-05-02' },
        { id: 'sc_4', value: 39, date: '2026-04-25' },
        { id: 'sc_5', value: 31, date: '2026-04-18' }
      ],
      winningsBalance: 0,
      drawTickets: []
    },
    {
      id: 'usr_sub',
      name: 'Alexander Mercer',
      email: 'subscriber@golfcharity.org',
      role: 'subscriber',
      subscriptionStatus: 'active',
      subscriptionPlanName: 'yearly',
      subscriptionRenewalDate: '2027-03-20',
      selectedCharityId: 'char_green_canopy',
      charityPercentage: 20,
      scores: [
        { id: 'sc_6', value: 35, date: '2026-05-20' },
        { id: 'sc_7', value: 40, date: '2026-05-14' },
        { id: 'sc_8', value: 38, date: '2026-05-05' },
        { id: 'sc_9', value: 44, date: '2026-04-28' },
        { id: 'sc_10', value: 37, date: '2026-04-20' }
      ],
      winningsBalance: 450,
      drawTickets: []
    },
    {
      id: 'usr_visitor',
      name: 'Elena Rostova',
      email: 'visitor@golfcharity.org',
      role: 'public',
      subscriptionStatus: 'inactive',
      subscriptionPlanName: null,
      subscriptionRenewalDate: null,
      selectedCharityId: 'char_girls_code',
      charityPercentage: 10,
      scores: [],
      winningsBalance: 0,
      drawTickets: []
    }
  ] as User[],

  charities: [
    {
      id: 'char_green_canopy',
      name: 'Green Canopy Foundation',
      description: 'Dedicated to restoring native woodlands, protecting micro-habitats, and establishing inner-city green belts to fight air degradation. Our major campaigns involve reforesting depleted terrain with high-carbon absorbing plants.',
      image: 'https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&q=80&w=800',
      featured: true,
      totalRaised: 18450,
      upcomingEvents: [
        { title: 'Forest Planting Autumn Run', date: '2026-09-12', desc: 'Participate in our annual volunteer forest planting session in the highlands.' },
        { title: 'Charity Dinner and Eco-Art Auction', date: '2026-11-05', desc: 'A sustainable evening with eco-conscious artists and local sustainable dining.' }
      ]
    },
    {
      id: 'char_save_swings',
      name: 'Beyond the Bounds (Youth Play)',
      description: 'Eliminating the exclusivity barriers in sports and education by supplying high-performance golf accessories, computing hardware, and professional tutoring to high-potential youth from under-served districts.',
      image: 'https://images.unsplash.com/photo-1544698310-74ea9d1c8258?auto=format&fit=crop&q=80&w=800',
      featured: true,
      totalRaised: 24900,
      upcomingEvents: [
        { title: 'Ambassador Open Mentoring Day', date: '2026-06-18', desc: 'Youth golf introduction hosted by premier European Tour veterans.' }
      ]
    },
    {
      id: 'char_girls_code',
      name: 'Empower Girls Code',
      description: 'Funding professional software development courses, distributing notebooks, and creating worldwide technical mentoring communities for underserved young girls wanting a future in cybernetics and software engineering.',
      image: 'https://images.unsplash.com/photo-1573164713988-8665fc963095?auto=format&fit=crop&q=80&w=800',
      featured: false,
      totalRaised: 12100,
      upcomingEvents: [
        { title: 'AI Hackathon & Mentoring Sprint', date: '2026-07-22', desc: 'A remote intensive programming event targeting real-world environmental logic tasks.' }
      ]
    },
    {
      id: 'char_ocean_recovery',
      name: 'Ocean Recovery Alliance',
      description: 'Combating maritime plastic build-up through industrial-scale cleanup ships and creating marine preservation sanctuaries supported by local coastal communities and fishermen.',
      image: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&q=80&w=800',
      featured: false,
      totalRaised: 9400,
      upcomingEvents: [
        { title: 'Oceanic Cleanup Gala Night', date: '2026-08-30', desc: 'Annual black-tie presentation summarizing our marine volume recoveries.' }
      ]
    },
    {
      id: 'char_mental_bonds',
      name: 'Beyond the Green (Mind Focus)',
      description: 'A dedicated mental health organization establishing free community clinics, emergency counseling lines, and nature-therapy retreat options for individuals dealing with intense isolation and anxiety.',
      image: 'https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&q=80&w=800',
      featured: false,
      totalRaised: 15330,
      upcomingEvents: [
        { title: 'Mindfulness and Nature Walk Day', date: '2026-06-11', desc: 'An interactive seminar on meditative pacing and wilderness wellness.' }
      ]
    }
  ] as Charity[],

  draws: [
    {
      id: 'draw_1',
      date: '2026-04-30',
      drawNumbers: [31, 35, 38, 40, 44],
      drawnBy: 'System Auto',
      logicUsed: 'random',
      prizePoolTotal: 4500,
      jackpotRollover: 1800,
      tier5Winners: [],
      tier4Winners: [{ userId: 'usr_sub', name: 'Alexander Mercer', payout: 400 }],
      tier3Winners: [{ userId: 'usr_admin', name: 'Sarah Jenkins', payout: 250 }],
      published: true,
      simulation: false
    }
  ] as DrawResult[],

  payouts: [
    {
      id: 'pay_1',
      userId: 'usr_sub',
      userName: 'Alexander Mercer',
      prizeTier: 4,
      amount: 400,
      proofImage: 'https://images.unsplash.com/photo-1554415707-6e8cfc93fe23?auto=format&fit=crop&q=80&w=400',
      status: 'pending',
      requestDate: '2026-05-01'
    }
  ] as Payout[],

  currentJackpotRollover: 1800,
  totalDonationOnly: 2450
};

export class LibraryDB {
  private data: typeof INITIAL_DATABASE;

  constructor() {
    this.data = INITIAL_DATABASE;
    this.load();
  }

  private load() {
    try {
      if (fs.existsSync(DB_FILE)) {
        const fileContent = fs.readFileSync(DB_FILE, 'utf-8');
        this.data = JSON.parse(fileContent);
      } else {
        this.save();
      }
    } catch (e) {
      console.error('Error loading server database: ', e);
      this.data = INITIAL_DATABASE;
    }
  }

  private save() {
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(this.data, null, 2), 'utf-8');
    } catch (e) {
      console.error('Error saving database file: ', e);
    }
  }

  public getUsers(): User[] {
    return this.data.users;
  }

  public getCharities(): Charity[] {
    return this.data.charities;
  }

  public getDraws(): DrawResult[] {
    return this.data.draws;
  }

  public getPayouts(): Payout[] {
    return this.data.payouts;
  }

  public getUserById(id: string): User | undefined {
    return this.data.users.find(u => u.id === id);
  }

  public getUserByEmail(email: string): User | undefined {
    return this.data.users.find(u => u.email.toLowerCase() === email.toLowerCase());
  }

  public registerUser(name: string, email: string, charityId: string, charityPercentage: number): User {
    const existing = this.getUserByEmail(email);
    if (existing) {
      throw new Error('Email address already registered.');
    }

    const newUser: User = {
      id: `usr_${Math.random().toString(36).substr(2, 9)}`,
      name,
      email,
      role: 'public',
      subscriptionStatus: 'inactive',
      subscriptionPlanName: null,
      subscriptionRenewalDate: null,
      selectedCharityId: charityId || 'char_green_canopy',
      charityPercentage: Math.max(10, charityPercentage || 10),
      scores: [],
      winningsBalance: 0,
      drawTickets: []
    };

    this.data.users.push(newUser);
    this.save();
    return newUser;
  }

  public updateUserProfile(id: string, updates: Partial<User>): User {
    const user = this.getUserById(id);
    if (!user) {
      throw new Error('User not found.');
    }

    if (updates.name !== undefined) user.name = updates.name;
    if (updates.selectedCharityId !== undefined) user.selectedCharityId = updates.selectedCharityId;
    if (updates.charityPercentage !== undefined) user.charityPercentage = Math.max(10, updates.charityPercentage);
    if (updates.role !== undefined && ['admin', 'subscriber', 'public'].includes(updates.role)) {
      user.role = updates.role as any;
    }
    if (updates.subscriptionStatus !== undefined) {
      user.subscriptionStatus = updates.subscriptionStatus as any;
    }

    this.save();
    return user;
  }

  public updateSubscription(userId: string, plan: 'monthly' | 'yearly' | null, renewDate: string | null): User {
    const user = this.getUserById(userId);
    if (!user) {
      throw new Error('User not found.');
    }

    if (plan) {
      user.subscriptionStatus = 'active';
      user.subscriptionPlanName = plan;
      user.subscriptionRenewalDate = renewDate;
      user.role = 'subscriber';
    } else {
      user.subscriptionStatus = 'inactive';
      user.subscriptionPlanName = null;
      user.subscriptionRenewalDate = null;
      user.role = 'public';
    }

    this.save();
    return user;
  }

  // Score management: rolling 5 scores, reverse chronological order
  public submitScore(userId: string, scoreValue: number, dateStr: string): User {
    const user = this.getUserById(userId);
    if (!user) {
      throw new Error('User not found.');
    }

    if (scoreValue < 1 || scoreValue > 45) {
      throw new Error('Stableford score must be in range 1 - 45.');
    }

    const dateExpression = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateExpression.test(dateStr)) {
      throw new Error('Invalid date format. Expected YYYY-MM-DD.');
    }

    const newScore: Score = {
      id: `sc_${Math.random().toString(36).substr(2, 9)}`,
      value: scoreValue,
      date: dateStr
    };

    // Add new score then sort scores desc chronological, then limit to latest 5
    const combinedScores = [...user.scores, newScore];
    combinedScores.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    // Only latest 5 retained
    user.scores = combinedScores.slice(0, 5);

    this.save();
    return user;
  }

  public deleteScore(userId: string, scoreId: string): User {
    const user = this.getUserById(userId);
    if (!user) throw new Error('User not found.');

    user.scores = user.scores.filter(s => s.id !== scoreId);
    this.save();
    return user;
  }

  public updateScoreDirectly(userId: string, scoreId: string, value: number, date: string): User {
    const user = this.getUserById(userId);
    if (!user) throw new Error('User not found.');
    const target = user.scores.find(s => s.id === scoreId);
    if (!target) throw new Error('Score not found.');

    if (value < 1 || value > 45) throw new Error('Score must be 1-45.');
    target.value = value;
    target.date = date;

    // Resort
    user.scores.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    this.save();
    return user;
  }

  // Create voluntary independent donation
  public createDirectDonation(charityId: string, amount: number): void {
    const charity = this.data.charities.find(c => c.id === charityId);
    if (!charity) {
      throw new Error('Charity not found.');
    }
    charity.totalRaised += amount;
    this.data.totalDonationOnly += amount;
    this.save();
  }

  // Admin Charity CRUD
  public addCharity(name: string, description: string, image: string, featured = false): Charity {
    const newCharity: Charity = {
      id: `char_${Math.random().toString(36).substr(2, 9)}`,
      name,
      description,
      image: image || 'https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&q=80&w=800',
      featured,
      totalRaised: 0,
      upcomingEvents: []
    };
    this.data.charities.push(newCharity);
    this.save();
    return newCharity;
  }

  public editCharity(id: string, updates: Partial<Charity>): Charity {
    const charity = this.data.charities.find(c => c.id === id);
    if (!charity) {
      throw new Error('Charity not found.');
    }
    if (updates.name !== undefined) charity.name = updates.name;
    if (updates.description !== undefined) charity.description = updates.description;
    if (updates.image !== undefined) charity.image = updates.image;
    if (updates.featured !== undefined) charity.featured = updates.featured;
    if (updates.upcomingEvents !== undefined) charity.upcomingEvents = updates.upcomingEvents;
    
    this.save();
    return charity;
  }

  public deleteCharity(id: string): void {
    this.data.charities = this.data.charities.filter(c => c.id !== id);
    this.save();
  }

  // Payout / Winner workflow
  public submitPayoutProof(userId: string, pId: string, imgDataUrl: string): Payout {
    const user = this.getUserById(userId);
    if (!user) throw new Error('User not found.');

    const newPayout: Payout = {
      id: `pay_${Math.random().toString(36).substr(2, 9)}`,
      userId,
      userName: user.name,
      prizeTier: 5, // Defaulting to high tier for visual engagement
      amount: user.winningsBalance,
      proofImage: imgDataUrl,
      status: 'pending',
      requestDate: new Date().toISOString().split('T')[0]
    };

    this.data.payouts.push(newPayout);
    user.winningsBalance = 0; // lock balance in payout query
    this.save();
    return newPayout;
  }

  public reviewPayout(payoutId: string, action: 'approve' | 'reject'): Payout {
    const p = this.data.payouts.find(pay => pay.id === payoutId);
    if (!p) throw new Error('Payout file not found');

    if (action === 'approve') {
      p.status = 'paid';
      p.payoutDate = new Date().toISOString().split('T')[0];
    } else {
      p.status = 'pending'; // or rejected, we reset to let them try again
      // recover target user balance
      const user = this.getUserById(p.userId);
      if (user) {
        user.winningsBalance += p.amount;
      }
      this.data.payouts = this.data.payouts.filter(pay => pay.id !== payoutId);
    }
    this.save();
    return p;
  }

  // Simulate Draw / Execute Draw
  // Checks matches based on user's rolling scores representing lottery selections
  public runDrawSimulation(logic: 'random' | 'algorithmic', isSimulation: boolean): DrawResult {
    const activeSubscribersCount = this.data.users.filter(u => u.subscriptionStatus === 'active').length;
    
    // Auto pool calculation
    const baseSubscriptionCash = activeSubscribersCount * 25 + 500; // Simulated values for presentation depth
    const totalPrizePool = Math.floor(baseSubscriptionCash * 0.6); // 60% standard match support
    
    let drawNumbers: number[] = [];
    if (logic === 'random') {
      // Draw 5 numbers between 1 and 45
      const pool: number[] = [];
      for (let i = 1; i <= 45; i++) pool.push(i);
      for (let j = 0; j < 5; j++) {
        const index = Math.floor(Math.random() * pool.length);
        drawNumbers.push(pool.splice(index, 1)[0]);
      }
      drawNumbers.sort((a, b) => a - b);
    } else {
      // Algorithmic: biased towards scores that users actually posted!
      const frequencyMap: Record<number, number> = {};
      this.data.users.forEach(u => {
        u.scores.forEach(s => {
          frequencyMap[s.value] = (frequencyMap[s.value] || 0) + 1;
        });
      });

      // Get numbers sorted by submitted scores frequency descending
      const frequencyPool = Object.keys(frequencyMap).map(Number).sort((a, b) => frequencyMap[b] - frequencyMap[a]);
      
      const selectedSet = new Set<number>();
      // seed from frequent scores
      for (const num of frequencyPool) {
        if (selectedSet.size < 3) { // force top 3 numbers to be popular score values
          selectedSet.add(num);
        }
      }

      // Fill rest
      while (selectedSet.size < 5) {
        const rand = Math.floor(Math.random() * 45) + 1;
        selectedSet.add(rand);
      }

      drawNumbers = Array.from(selectedSet).sort((a, b) => a - b);
    }

    const currentRollover = this.data.currentJackpotRollover;
    const tier5Share = Math.floor(totalPrizePool * 0.40) + currentRollover;
    const tier4Share = Math.floor(totalPrizePool * 0.35);
    const tier3Share = Math.floor(totalPrizePool * 0.25);

    const t5WinList: typeof INITIAL_DATABASE.draws[0]['tier5Winners'] = [];
    const t4WinList: typeof INITIAL_DATABASE.draws[0]['tier4Winners'] = [];
    const t3WinList: typeof INITIAL_DATABASE.draws[0]['tier3Winners'] = [];

    // Evaluate users:
    this.data.users.forEach(u => {
      if (u.subscriptionStatus !== 'active' || u.scores.length === 0) return;
      
      // User numbers are their score values
      const userNumbers = u.scores.map(s => s.value);
      const matchSubset = userNumbers.filter(n => drawNumbers.includes(n));
      const matchCount = matchSubset.length;

      if (matchCount === 5) {
        t5WinList.push({ userId: u.id, name: u.name, payout: 0 }); // update payout split below
      } else if (matchCount === 4) {
        t4WinList.push({ userId: u.id, name: u.name, payout: 0 });
      } else if (matchCount === 3) {
        t3WinList.push({ userId: u.id, name: u.name, payout: 0 });
      }
    });

    // Solve payout distributions equally
    const t5Payout = t5WinList.length > 0 ? Math.floor(tier5Share / t5WinList.length) : 0;
    const t4Payout = t4WinList.length > 0 ? Math.floor(tier4Share / t4WinList.length) : 0;
    const t3Payout = t3WinList.length > 0 ? Math.floor(tier3Share / t3WinList.length) : 0;

    t5WinList.forEach(w => w.payout = t5Payout);
    t4WinList.forEach(w => w.payout = t4Payout);
    t3WinList.forEach(w => w.payout = t3Payout);

    let nextRollover = currentRollover;
    if (!isSimulation) {
      if (t5WinList.length === 0) {
        // rollover is retained
        nextRollover = currentRollover + Math.floor(totalPrizePool * 0.40);
      } else {
        nextRollover = 0; // standard jackpot emptied!
      }
    }

    const result: DrawResult = {
      id: `draw_${Math.random().toString(36).substr(2, 9)}`,
      date: new Date().toISOString().split('T')[0],
      drawNumbers,
      drawnBy: 'Administrator',
      logicUsed: logic,
      prizePoolTotal: totalPrizePool,
      jackpotRollover: currentRollover,
      tier5Winners: t5WinList,
      tier4Winners: t4WinList,
      tier3Winners: t3WinList,
      published: !isSimulation,
      simulation: isSimulation
    };

    if (!isSimulation) {
      this.data.draws.unshift(result);
      this.data.currentJackpotRollover = nextRollover;

      // Distribute charity fees & winnings to actual db user wallets
      this.data.users.forEach(u => {
        // Find winnings
        const won5 = t5WinList.find(w => w.userId === u.id);
        const won4 = t4WinList.find(w => w.userId === u.id);
        const won3 = t3WinList.find(w => w.userId === u.id);

        const earned = (won5?.payout || 0) + (won4?.payout || 0) + (won3?.payout || 0);
        if (earned > 0) {
          u.winningsBalance += earned;
        }

        // Charity calculations: Each subscriber pays subscription. Say monthly subscription is $20.
        // 10% minimum is given. Some might raise to higher values, e.g. 20%. Let's calculate based on that:
        if (u.subscriptionStatus === 'active') {
          const subsFee = u.subscriptionPlanName === 'yearly' ? 15 : 25; // per month
          const donationAmount = Math.floor(subsFee * (u.charityPercentage / 100));
          
          const ch = this.data.charities.find(c => c.id === u.selectedCharityId);
          if (ch) {
            ch.totalRaised += donationAmount;
          }
        }
      });

      this.save();
    }

    return result;
  }

  public getSystemStats(): SystemStats {
    const totalUsers = this.data.users.length;
    const activeSubscribers = this.data.users.filter(u => u.subscriptionStatus === 'active').length;
    const currentJackpot = this.data.currentJackpotRollover;
    
    // Charity raised totals
    let charityContributionTotals = 0;
    this.data.charities.forEach(c => {
      charityContributionTotals += c.totalRaised;
    });

    const activeDonors = this.data.users.filter(u => u.subscriptionStatus === 'active');
    const estimatedMonthlyCharityIncome = activeDonors.reduce((acc, current) => {
      const subsFee = current.subscriptionPlanName === 'yearly' ? 15 : 25;
      return acc + (subsFee * (current.charityPercentage / 100));
    }, 0);

    return {
      totalUsers,
      activeSubscribers,
      totalPrizePool: activeSubscribers * 120 + 2400, // dynamic representation
      charityContributionTotals,
      currentJackpot,
      totalDonationOnly: this.data.totalDonationOnly
    };
  }
}

export const dbInstance = new LibraryDB();
