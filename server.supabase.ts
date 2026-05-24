import { createClient } from '@supabase/supabase-js';
import { User, Score, Charity, DrawResult, Payout, SystemStats } from './src/types';

// Load variables from environment
const supabaseUrl = process.env.SUPABASE_URL || 'https://your-project.supabase.co';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || 'your-key';

// Initialize the secure Supabase Client
export const supabase = createClient(supabaseUrl, supabaseKey);

/**
 * PRODUCTION DATABASE BRIDGE CLASS (Supabase Postgres implementation of LibraryDB)
 * 
 * To activate this connector, replace your server.ts DB imports:
 *   const { dbInstance } = require('./server.supabase');
 * 
 * Ensure your PostgreSQL database contains the exact schema listed in SUPABASE_SETUP.md.
 */
export class SupabaseDB {
  
  // Real-time API methods using async/await

  public async getUsers(): Promise<User[]> {
    const { data, error } = await supabase
      .from('users')
      .select('*');
    if (error) throw error;
    
    // Convert DB output to standard User structure (fetching inner scores)
    const users: User[] = [];
    for (const d of data || []) {
      const u = await this.mapDbUserToModel(d);
      users.push(u);
    }
    return users;
  }

  public async getCharities(): Promise<Charity[]> {
    const { data, error } = await supabase
      .from('charities')
      .select('*')
      .order('name', { ascending: true });
    if (error) throw error;
    
    return (data || []).map(c => ({
      id: c.id,
      name: c.name,
      description: c.description,
      image: c.image,
      featured: c.featured,
      totalRaised: Number(c.total_raised || 0),
      upcomingEvents: Array.isArray(c.upcoming_events) ? c.upcoming_events : []
    }));
  }

  public async getDraws(): Promise<DrawResult[]> {
    const { data, error } = await supabase
      .from('draws')
      .select('*')
      .order('date', { ascending: false });
    if (error) throw error;

    return (data || []).map(d => ({
      id: d.id,
      date: d.date,
      drawNumbers: d.draw_numbers,
      drawnBy: d.drawn_by,
      logicUsed: d.logic_used,
      prizePoolTotal: Number(d.prize_pool_total || 0),
      jackpotRollover: Number(d.jackpot_rollover || 0),
      tier5Winners: d.tier5_winners || [],
      tier4Winners: d.tier4_winners || [],
      tier3Winners: d.tier3_winners || [],
      published: d.published,
      simulation: d.simulation
    }));
  }

  public async getPayouts(): Promise<Payout[]> {
    const { data, error } = await supabase
      .from('payouts')
      .select('*')
      .order('request_date', { ascending: false });
    if (error) throw error;

    return (data || []).map(p => ({
      id: p.id,
      userId: p.user_id,
      userName: p.user_name,
      prizeTier: p.prize_tier,
      amount: Number(p.amount || 0),
      proofImage: p.proof_image,
      status: p.status,
      requestDate: p.request_date,
      payoutDate: p.payout_date || undefined
    }));
  }

  public async getUserById(id: string): Promise<User | null> {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    if (error) throw error;
    if (!data) return null;
    return this.mapDbUserToModel(data);
  }

  public async getUserByEmail(email: string): Promise<User | null> {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .ilike('email', email.trim())
      .maybeSingle();
    if (error) throw error;
    if (!data) return null;
    return this.mapDbUserToModel(data);
  }

  public async registerUser(
    name: string, 
    email: string, 
    charityId: string, 
    charityPercentage: number
  ): Promise<User> {
    const existing = await this.getUserByEmail(email);
    if (existing) {
      throw new Error('Email address already registered.');
    }

    const newId = `usr_${Math.random().toString(36).substr(2, 9)}`;
    const dbPayload = {
      id: newId,
      name,
      email: email.toLowerCase().trim(),
      role: 'public',
      subscription_status: 'inactive',
      subscription_plan_name: null,
      subscription_renewal_date: null,
      selected_charity_id: charityId || null,
      charity_percentage: Math.max(10, charityPercentage || 10),
      winnings_balance: 0
    };

    const { error } = await supabase
      .from('users')
      .insert(dbPayload);
    if (error) throw error;

    const user = await this.getUserById(newId);
    if (!user) throw new Error('Failed to retrieve newly registered user.');
    return user;
  }

  public async updateUserProfile(id: string, updates: Partial<User>): Promise<User> {
    const dbPayload: any = {};
    if (updates.name !== undefined) dbPayload.name = updates.name;
    if (updates.selectedCharityId !== undefined) dbPayload.selected_charity_id = updates.selectedCharityId;
    if (updates.charityPercentage !== undefined) dbPayload.charity_percentage = Math.max(10, updates.charityPercentage);
    if (updates.role !== undefined) dbPayload.role = updates.role;
    if (updates.subscriptionStatus !== undefined) dbPayload.subscription_status = updates.subscriptionStatus;

    const { error } = await supabase
      .from('users')
      .update(dbPayload)
      .eq('id', id);
    if (error) throw error;

    const user = await this.getUserById(id);
    if (!user) throw new Error('User not found after update.');
    return user;
  }

  public async updateSubscription(
    userId: string, 
    plan: 'monthly' | 'yearly' | null, 
    renewDate: string | null
  ): Promise<User> {
    const dbPayload = {
      subscription_status: plan ? 'active' : 'inactive',
      subscription_plan_name: plan,
      subscription_renewal_date: renewDate,
      role: plan ? 'subscriber' : 'public'
    };

    const { error } = await supabase
      .from('users')
      .update(dbPayload)
      .eq('id', userId);
    if (error) throw error;

    const user = await this.getUserById(userId);
    if (!user) throw new Error('User not found after subscription change.');
    return user;
  }

  // Score management: rolling 5 overall limit
  public async submitScore(userId: string, scoreValue: number, dateStr: string): Promise<User> {
    if (scoreValue < 1 || scoreValue > 45) {
      throw new Error('Stableford score must be in range 1 - 45.');
    }

    const dateExpression = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateExpression.test(dateStr)) {
      throw new Error('Invalid date format. Expected YYYY-MM-DD.');
    }

    const { data: scores, error: getError } = await supabase
      .from('scores')
      .select('*')
      .eq('user_id', userId)
      .order('date', { ascending: false });
    if (getError) throw getError;

    const newScoreId = `sc_${Math.random().toString(36).substr(2, 9)}`;
    const { error: insertError } = await supabase
      .from('scores')
      .insert({
        id: newScoreId,
        user_id: userId,
        value: scoreValue,
        date: dateStr
      });
    if (insertError) throw insertError;

    // Fetch existing scores to apply rolling 5 scores bounds enforcement
    const allScores = [...(scores || []), { id: newScoreId, value: scoreValue, date: dateStr }] as any[];
    allScores.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    if (allScores.length > 5) {
      const scoresToDelete = allScores.slice(5);
      for (const st of scoresToDelete) {
        if (st.id && !st.id.startsWith('sc_temp_')) {
          await supabase
            .from('scores')
            .delete()
            .eq('id', st.id);
        }
      }
    }

    const user = await this.getUserById(userId);
    if (!user) throw new Error('User details not found.');
    return user;
  }

  public async deleteScore(userId: string, scoreId: string): Promise<User> {
    const { error } = await supabase
      .from('scores')
      .delete()
      .eq('id', scoreId)
      .eq('user_id', userId);
    if (error) throw error;

    const user = await this.getUserById(userId);
    if (!user) throw new Error('User details not found.');
    return user;
  }

  public async updateScoreDirectly(userId: string, scoreId: string, value: number, date: string): Promise<User> {
    if (value < 1 || value > 45) throw new Error('Score must be 1-45.');
    
    const { error } = await supabase
      .from('scores')
      .update({ value, date })
      .eq('id', scoreId)
      .eq('user_id', userId);
    if (error) throw error;

    const user = await this.getUserById(userId);
    if (!user) throw new Error('User details not found.');
    return user;
  }

  // Create voluntary independent donation
  public async createDirectDonation(charityId: string, amount: number): Promise<void> {
    const { data: charity, error: getError } = await supabase
      .from('charities')
      .select('*')
      .eq('id', charityId)
      .single();
    if (getError) throw new Error('Charity not found.');

    const newRaised = Number(charity.total_raised || 0) + amount;
    const { error: charityError } = await supabase
      .from('charities')
      .update({ total_raised: newRaised })
      .eq('id', charityId);
    if (charityError) throw charityError;

    // Increment overall donation metadata
    const { data: meta, error: metaErr } = await supabase
      .from('system_metadata')
      .select('*')
      .eq('key', 'total_donation_only')
      .maybeSingle();

    const currentTotal = meta ? Number(meta.value) : 2450;
    await supabase
      .from('system_metadata')
      .upsert({ key: 'total_donation_only', value: currentTotal + amount });
  }

  // Admin Charity CRUD
  public async addCharity(name: string, description: string, image: string, featured = false): Promise<Charity> {
    const id = `char_${Math.random().toString(36).substr(2, 9)}`;
    const { error } = await supabase
      .from('charities')
      .insert({
        id,
        name,
        description,
        image: image || 'https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&q=80&w=800',
        featured,
        total_raised: 0,
        upcoming_events: []
      });
    if (error) throw error;

    return {
      id,
      name,
      description,
      image,
      featured,
      totalRaised: 0,
      upcomingEvents: []
    };
  }

  public async editCharity(id: string, updates: Partial<Charity>): Promise<Charity> {
    const dbPayload: any = {};
    if (updates.name !== undefined) dbPayload.name = updates.name;
    if (updates.description !== undefined) dbPayload.description = updates.description;
    if (updates.image !== undefined) dbPayload.image = updates.image;
    if (updates.featured !== undefined) dbPayload.featured = updates.featured;
    if (updates.upcomingEvents !== undefined) dbPayload.upcoming_events = updates.upcomingEvents;

    const { error } = await supabase
      .from('charities')
      .update(dbPayload)
      .eq('id', id);
    if (error) throw error;

    const { data: updated, error: getError } = await supabase
      .from('charities')
      .select('*')
      .eq('id', id)
      .single();
    if (getError) throw getError;

    return {
      id: updated.id,
      name: updated.name,
      description: updated.description,
      image: updated.image,
      featured: updated.featured,
      totalRaised: Number(updated.total_raised || 0),
      upcomingEvents: updated.upcoming_events || []
    };
  }

  public async deleteCharity(id: string): Promise<void> {
    const { error } = await supabase
      .from('charities')
      .delete()
      .eq('id', id);
    if (error) throw error;
  }

  public async submitPayoutProof(userId: string, pId: string, imgDataUrl: string): Promise<Payout> {
    const user = await this.getUserById(userId);
    if (!user) throw new Error('User not found.');

    const newId = `pay_${Math.random().toString(36).substr(2, 9)}`;
    const payoutPayload = {
      id: newId,
      user_id: userId,
      user_name: user.name,
      prize_tier: 5, // Default highest visual verification tier
      amount: user.winningsBalance,
      proof_image: imgDataUrl,
      status: 'pending',
      request_date: new Date().toISOString().split('T')[0]
    };

    const { error } = await supabase
      .from('payouts')
      .insert(payoutPayload);
    if (error) throw error;

    // Reset user winnings balance as it is locked for review
    const { error: userError } = await supabase
      .from('users')
      .update({ winnings_balance: 0 })
      .eq('id', userId);
    if (userError) throw userError;

    return {
      id: newId,
      userId,
      userName: user.name,
      prizeTier: 5,
      amount: user.winningsBalance,
      proofImage: imgDataUrl,
      status: 'pending',
      requestDate: payoutPayload.request_date
    };
  }

  public async reviewPayout(payoutId: string, action: 'approve' | 'reject'): Promise<Payout> {
    const { data: payout, error: getError } = await supabase
      .from('payouts')
      .select('*')
      .eq('id', payoutId)
      .single();
    if (getError) throw new Error('Payout request not found.');

    if (action === 'approve') {
       const { error } = await supabase
         .from('payouts')
         .update({
           status: 'paid',
           payout_date: new Date().toISOString().split('T')[0]
         })
         .eq('id', payoutId);
       if (error) throw error;
    } else {
       // Reset balance back to user account
       const { data: userRecord } = await supabase
         .from('users')
         .select('winnings_balance')
         .eq('id', payout.user_id)
         .single();
       
       const currentBalance = userRecord ? Number(userRecord.winnings_balance || 0) : 0;
       await supabase
         .from('users')
         .update({ winnings_balance: currentBalance + Number(payout.amount) })
         .eq('id', payout.user_id);

       // Remove pending payout request
       await supabase
         .from('payouts')
         .delete()
         .eq('id', payoutId);
    }

    const { data: updatedPayout } = await supabase
      .from('payouts')
      .select('*')
      .eq('id', payoutId)
      .maybeSingle();

    return {
      id: payoutId,
      userId: payout.user_id,
      userName: payout.user_name,
      prizeTier: payout.prize_tier,
      amount: Number(payout.amount),
      proofImage: payout.proof_image,
      status: action === 'approve' ? 'paid' : 'pending',
      requestDate: payout.request_date,
      payoutDate: action === 'approve' ? new Date().toISOString().split('T')[0] : undefined
    };
  }

  // Draw simulation core logic synced across relational tables
  public async runDrawSimulation(logic: 'random' | 'algorithmic', isSimulation: boolean): Promise<DrawResult> {
    // 1. Get active subscribers
    const { data: activeUsers, error: usersErr } = await supabase
      .from('users')
      .select('*')
      .eq('subscription_status', 'active');
    if (usersErr) throw usersErr;

    const activeSubscribersCount = activeUsers?.length || 0;
    const baseSubscriptionCash = activeSubscribersCount * 25 + 500;
    const totalPrizePool = Math.floor(baseSubscriptionCash * 0.6);

    // 2. Generate draw numbers
    let drawNumbers: number[] = [];
    if (logic === 'random') {
      const pool: number[] = Array.from({ length: 45 }, (_, i) => i + 1);
      for (let j = 0; j < 5; j++) {
        const index = Math.floor(Math.random() * pool.length);
        drawNumbers.push(pool.splice(index, 1)[0]);
      }
      drawNumbers.sort((a, b) => a - b);
    } else {
      // Fetch user scores to bias numbers towards actual player entries
      const { data: activeScores } = await supabase.from('scores').select('value');
      const frequencyMap: Record<number, number> = {};
      (activeScores || []).forEach(s => {
        frequencyMap[s.value] = (frequencyMap[s.value] || 0) + 1;
      });

      const frequencyPool = Object.keys(frequencyMap).map(Number).sort((a, b) => frequencyMap[b] - frequencyMap[a]);
      const selectedSet = new Set<number>();
      for (const num of frequencyPool) {
        if (selectedSet.size < 3) selectedSet.add(num);
      }
      while (selectedSet.size < 5) {
        const rand = Math.floor(Math.random() * 45) + 1;
        selectedSet.add(rand);
      }
      drawNumbers = Array.from(selectedSet).sort((a, b) => a - b);
    }

    // 3. Fetch current jackpot rollover from system metadata state
    const { data: metaRollover } = await supabase
      .from('system_metadata')
      .select('value')
      .eq('key', 'current_jackpot_rollover')
      .maybeSingle();
    
    const currentRollover = metaRollover ? Number(metaRollover.value) : 1800;
    const tier5Share = Math.floor(totalPrizePool * 0.40) + currentRollover;
    const tier4Share = Math.floor(totalPrizePool * 0.35);
    const tier3Share = Math.floor(totalPrizePool * 0.25);

    const t5WinList: any[] = [];
    const t4WinList: any[] = [];
    const t3WinList: any[] = [];

    // Calculate match tallies for each active subscriber
    for (const u of activeUsers || []) {
      const { data: uScores } = await supabase
        .from('scores')
        .select('value')
        .eq('user_id', u.id)
        .order('date', { ascending: false })
        .limit(5);

      const userNumbers = (uScores || []).map(s => s.value);
      const matchSubset = userNumbers.filter(n => drawNumbers.includes(n));
      const matchCount = matchSubset.length;

      if (matchCount === 5) {
        t5WinList.push({ userId: u.id, name: u.name, payout: 0 });
      } else if (matchCount === 4) {
        t4WinList.push({ userId: u.id, name: u.name, payout: 0 });
      } else if (matchCount === 3) {
        t3WinList.push({ userId: u.id, name: u.name, payout: 0 });
      }
    }

    // Distribute payouts
    const t5Payout = t5WinList.length > 0 ? Math.floor(tier5Share / t5WinList.length) : 0;
    const t4Payout = t4WinList.length > 0 ? Math.floor(tier4Share / t4WinList.length) : 0;
    const t3Payout = t3WinList.length > 0 ? Math.floor(tier3Share / t3WinList.length) : 0;

    t5WinList.forEach(w => w.payout = t5Payout);
    t4WinList.forEach(w => w.payout = t4Payout);
    t3WinList.forEach(w => w.payout = t3Payout);

    let nextRollover = currentRollover;
    if (!isSimulation) {
      if (t5WinList.length === 0) {
        nextRollover = currentRollover + Math.floor(totalPrizePool * 0.40);
      } else {
        nextRollover = 0; // standard jackpot emptied!
      }
    }

    const drawId = `draw_${Math.random().toString(36).substr(2, 9)}`;
    const result: DrawResult = {
      id: drawId,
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
      // Store completed drawing on database
      const { error: insErr } = await supabase
        .from('draws')
        .insert({
          id: drawId,
          date: result.date,
          draw_numbers: result.drawNumbers,
          drawn_by: result.drawnBy,
          logic_used: result.logicUsed,
          prize_pool_total: result.prizePoolTotal,
          jackpot_rollover: result.jackpotRollover,
          tier5_winners: result.tier5Winners,
          tier4_winners: result.tier4Winners,
          tier3_winners: result.tier3Winners,
          published: true,
          simulation: false
        });
      if (insErr) throw insErr;

      // Update jacket rollover status
      await supabase
        .from('system_metadata')
        .upsert({ key: 'current_jackpot_rollover', value: nextRollover });

      // Apply winnings to users
      const allWinners = [...t5WinList, ...t4WinList, ...t3WinList];
      for (const win of allWinners) {
        const { data: currentU } = await supabase
          .from('users')
          .select('winnings_balance')
          .eq('id', win.userId)
          .single();
        
        const balance = currentU ? Number(currentU.winnings_balance || 0) : 0;
        await supabase
          .from('users')
          .update({ winnings_balance: balance + win.payout })
          .eq('id', win.userId);
      }

      // Calculate voluntary subscription charity percentages
      for (const u of activeUsers || []) {
        const subsPlanFee = u.subscription_plan_name === 'yearly' ? 15 : 25;
        const donationAmount = Math.floor(subsPlanFee * ((u.charity_percentage || 10) / 100));
        
        if (u.selected_charity_id) {
          const { data: charData } = await supabase
            .from('charities')
            .select('total_raised')
            .eq('id', u.selected_charity_id)
            .maybeSingle();

          if (charData) {
            const raised = Number(charData.total_raised || 0) + donationAmount;
            await supabase
              .from('charities')
              .update({ total_raised: raised })
              .eq('id', u.selected_charity_id);
          }
        }
      }
    }

    return result;
  }

  public async getSystemStats(): Promise<SystemStats> {
    const { count: totalUsers } = await supabase
      .from('users')
      .select('*', { count: 'exact', head: true });

    const { count: activeSubscribers } = await supabase
      .from('users')
      .select('*', { count: 'exact', head: true })
      .eq('subscription_status', 'active');

    const { data: charities } = await supabase
      .from('charities')
      .select('total_raised');

    let charityContributionTotals = 0;
    (charities || []).forEach(c => {
      charityContributionTotals += Number(c.total_raised || 0);
    });

    const { data: metaRollover } = await supabase
      .from('system_metadata')
      .select('value')
      .eq('key', 'current_jackpot_rollover')
      .maybeSingle();
    const currentJackpot = metaRollover ? Number(metaRollover.value) : 1800;

    const { data: metaDonation } = await supabase
      .from('system_metadata')
      .select('value')
      .eq('key', 'total_donation_only')
      .maybeSingle();
    const totalDonationOnly = metaDonation ? Number(metaDonation.value) : 2450;

    return {
      totalUsers: totalUsers || 0,
      activeSubscribers: activeSubscribers || 0,
      totalPrizePool: (activeSubscribers || 0) * 120 + 2400,
      charityContributionTotals,
      currentJackpot,
      totalDonationOnly
    };
  }

  // Helper Mapper to transform raw flat Database user roles to dynamic models
  private async mapDbUserToModel(raw: any): Promise<User> {
    // Fetch scores from related scores table
    const { data: scoresData } = await supabase
      .from('scores')
      .select('*')
      .eq('user_id', raw.id)
      .order('date', { ascending: false });

    const formattedScores: Score[] = (scoresData || []).map(s => ({
      id: s.id,
      value: s.value,
      date: s.date
    }));

    return {
      id: raw.id,
      name: raw.name,
      email: raw.email,
      role: raw.role || 'public',
      subscriptionStatus: raw.subscription_status || 'inactive',
      subscriptionPlanName: raw.subscription_plan_name || null,
      subscriptionRenewalDate: raw.subscription_renewal_date || null,
      selectedCharityId: raw.selected_charity_id || null,
      charityPercentage: Number(raw.charity_percentage || 10),
      scores: formattedScores,
      winningsBalance: Number(raw.winnings_balance || 0),
      drawTickets: []
    };
  }
}

export const dbInstance = new SupabaseDB();
