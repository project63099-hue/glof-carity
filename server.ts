import 'dotenv/config';
import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { dbInstance as localDb } from './server.db';
import { dbInstance as supabaseDb } from './server.supabase';

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Determine if Supabase has been configured by the user
  const isSupabaseConfigured = 
    process.env.SUPABASE_URL && 
    process.env.SUPABASE_URL !== 'https://your-project.supabase.co' &&
    process.env.SUPABASE_URL.trim() !== '';

  const db: any = isSupabaseConfigured ? supabaseDb : localDb;

  console.log(`[AURA DATABASE] Active backend mode: ${isSupabaseConfigured ? '🟢 SUPABASE CLOUD POSTGRES' : '🟡 LOCAL PRE-SEEDED JSON'}`);

  app.use(express.json({ limit: '10mb' }));

  // Middleware to authenticate via X-User-Id header (for front-end query ease)
  app.use(async (req, res, next) => {
    const userId = req.headers['x-user-id'] as string;
    if (userId) {
      try {
        const user = await db.getUserById(userId);
        if (user) {
          (req as any).user = user;
        }
      } catch (err) {
        console.warn('Authentication middleware lookup error:', err);
      }
    }
    next();
  });

  // Helper authentication check
  const requireAuth = (req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (!(req as any).user) {
      return res.status(401).json({ error: 'Authentication required. Please log in.' });
    }
    next();
  };

  const requireAdmin = (req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (!(req as any).user || (req as any).user.role !== 'admin') {
      return res.status(403).json({ error: 'Administrator access required.' });
    }
    next();
  };

  // Auth Operations
  app.post('/api/auth/login', async (req, res) => {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ error: 'Email address is required.' });
    }

    try {
      const user = await db.getUserByEmail(email);
      if (!user) {
        return res.status(404).json({ error: 'User registration not found. Please click Sign Up.' });
      }
      return res.json({ user });
    } catch (e: any) {
      return res.status(500).json({ error: e.message });
    }
  });

  app.post('/api/auth/register', async (req, res) => {
    const { name, email, charityId, charityPercentage } = req.body;
    if (!name || !email) {
      return res.status(400).json({ error: 'Name and email are required.' });
    }

    try {
      const registered = await db.registerUser(name, email, charityId, charityPercentage);
      return res.json({ user: registered });
    } catch (e: any) {
      return res.status(400).json({ error: e.message });
    }
  });

  // Current User Operations
  app.get('/api/user/me', requireAuth, (req, res) => {
    return res.json({ user: (req as any).user });
  });

  app.put('/api/user/profile', requireAuth, async (req, res) => {
    const { name, selectedCharityId, charityPercentage } = req.body;
    try {
      const updated = await db.updateUserProfile((req as any).user.id, {
        name,
        selectedCharityId,
        charityPercentage
      });
      return res.json({ user: updated });
    } catch (e: any) {
      return res.status(400).json({ error: e.message });
    }
  });

  // Simulate payment / stripe registration
  app.post('/api/user/subscription', requireAuth, async (req, res) => {
    const { plan } = req.body; // 'monthly' | 'yearly' | null
    try {
      let renewDate: string | null = null;
      if (plan === 'monthly') {
        const d = new Date();
        d.setMonth(d.getMonth() + 1);
        renewDate = d.toISOString().split('T')[0];
      } else if (plan === 'yearly') {
        const d = new Date();
        d.setFullYear(d.getFullYear() + 1);
        renewDate = d.toISOString().split('T')[0];
      }

      const updated = await db.updateSubscription((req as any).user.id, plan, renewDate);
      return res.json({ user: updated });
    } catch (e: any) {
      return res.status(400).json({ error: e.message });
    }
  });

  // Score Management: Adds score, rolling 5 overall limit
  app.post('/api/user/score', requireAuth, async (req, res) => {
    const { value, date } = req.body;
    try {
      const updated = await db.submitScore((req as any).user.id, Number(value), date);
      return res.json({ user: updated });
    } catch (e: any) {
      return res.status(400).json({ error: e.message });
    }
  });

  app.delete('/api/user/score/:scoreId', requireAuth, async (req, res) => {
    const { scoreId } = req.params;
    try {
      const updated = await db.deleteScore((req as any).user.id, scoreId);
      return res.json({ user: updated });
    } catch (e: any) {
      return res.status(400).json({ error: e.message });
    }
  });

  // Independent Donation
  app.post('/api/donation', async (req, res) => {
    const { charityId, amount } = req.body;
    if (!charityId || !amount || Number(amount) <= 0) {
      return res.status(400).json({ error: 'Valid charity and donation amount are required.' });
    }

    try {
      await db.createDirectDonation(charityId, Number(amount));
      const charities = await db.getCharities();
      return res.json({ success: true, charities });
    } catch (e: any) {
      return res.status(400).json({ error: e.message });
    }
  });

  // Winner payout submission
  app.post('/api/user/payout', requireAuth, async (req, res) => {
    const { proofImage } = req.body;
    if (!proofImage) {
      return res.status(400).json({ error: 'Proof screenshot file is required.' });
    }

    const user = (req as any).user;
    if (user.winningsBalance <= 0) {
      return res.status(400).json({ error: 'No winnings balance available for payout.' });
    }

    try {
      const request = await db.submitPayoutProof(user.id, `pay_${Math.random()}`, proofImage);
      const updatedUser = await db.getUserById(user.id);
      return res.json({ success: true, user: updatedUser, request });
    } catch (e: any) {
      return res.status(400).json({ error: e.message });
    }
  });

  // Shared Directories
  app.get('/api/charities', async (req, res) => {
    try {
      const charities = await db.getCharities();
      res.json({ charities });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.get('/api/draws', async (req, res) => {
    try {
      const draws = await db.getDraws();
      res.json({ draws: draws.filter((d: any) => d.published) });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.get('/api/stats', async (req, res) => {
    try {
      const stats = await db.getSystemStats();
      res.json({ stats });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // Admin Controls
  app.get('/api/admin/users', requireAdmin, async (req, res) => {
    try {
      const users = await db.getUsers();
      res.json({ users });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.put('/api/admin/users/:userId', requireAdmin, async (req, res) => {
    const { userId } = req.params;
    const { role, subscriptionStatus, name, selectedCharityId, charityPercentage } = req.body;
    try {
      const updated = await db.updateUserProfile(userId, {
        role,
        subscriptionStatus,
        name,
        selectedCharityId,
        charityPercentage
      });
      res.json({ user: updated });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  app.post('/api/admin/user-scores/:userId', requireAdmin, async (req, res) => {
    const { userId } = req.params;
    const { value, date } = req.body;
    try {
      const updated = await db.submitScore(userId, Number(value), date);
      res.json({ user: updated });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  app.put('/api/admin/user-scores/:userId/:scoreId', requireAdmin, async (req, res) => {
    const { userId, scoreId } = req.params;
    const { value, date } = req.body;
    try {
      const updated = await db.updateScoreDirectly(userId, scoreId, Number(value), date);
      res.json({ user: updated });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  app.delete('/api/admin/user-scores/:userId/:scoreId', requireAdmin, async (req, res) => {
    const { userId, scoreId } = req.params;
    try {
      const updated = await db.deleteScore(userId, scoreId);
      res.json({ user: updated });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  app.post('/api/admin/draw/simulate', requireAdmin, async (req, res) => {
    const { logic } = req.body; // 'random' | 'algorithmic'
    try {
      const simulated = await db.runDrawSimulation(logic || 'random', true);
      res.json({ simulated });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  app.post('/api/admin/draw/publish', requireAdmin, async (req, res) => {
    const { logic } = req.body;
    try {
      const published = await db.runDrawSimulation(logic || 'random', false);
      const draws = await db.getDraws();
      res.json({ published, draws: draws.filter((d: any) => d.published) });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  app.post('/api/admin/charity', requireAdmin, async (req, res) => {
    const { name, description, image, featured } = req.body;
    try {
      const newCh = await db.addCharity(name, description, image, featured);
      const charities = await db.getCharities();
      res.json({ charity: newCh, charities });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  app.put('/api/admin/charity/:charityId', requireAdmin, async (req, res) => {
    const { charityId } = req.params;
    const { name, description, image, featured } = req.body;
    try {
      const updated = await db.editCharity(charityId, { name, description, image, featured });
      const charities = await db.getCharities();
      res.json({ charity: updated, charities });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  app.delete('/api/admin/charity/:charityId', requireAdmin, async (req, res) => {
    const { charityId } = req.params;
    try {
      await db.deleteCharity(charityId);
      const charities = await db.getCharities();
      res.json({ success: true, charities });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  app.get('/api/admin/payouts', requireAdmin, async (req, res) => {
    try {
      const payouts = await db.getPayouts();
      res.json({ payouts });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post('/api/admin/payout/:payoutId', requireAdmin, async (req, res) => {
    const { payoutId } = req.params;
    const { action } = req.body; // 'approve' | 'reject'
    try {
      const updated = await db.reviewPayout(payoutId, action);
      const payouts = await db.getPayouts();
      res.json({ updated, payouts });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  // Vite Integration for full SPA development and static handling
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Express server running on http://localhost:${PORT}`);
  });
}

startServer();
