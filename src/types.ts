export interface Score {
  id: string;
  value: number; // 1 to 45 Stableford
  date: string;  // YYYY-MM-DD
}

export interface CharityEvent {
  title: string;
  date: string;
  desc: string;
}

export interface Charity {
  id: string;
  name: string;
  description: string;
  image: string;
  upcomingEvents: CharityEvent[];
  featured: boolean;
  totalRaised: number;
}

export interface Payout {
  id: string;
  userId: string;
  userName: string;
  prizeTier: 3 | 4 | 5;
  amount: number;
  proofImage: string | null;
  status: 'pending' | 'paid';
  requestDate: string;
  payoutDate?: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'public' | 'subscriber' | 'admin';
  subscriptionStatus: 'active' | 'inactive' | 'lapsed';
  subscriptionPlanName: 'monthly' | 'yearly' | null;
  subscriptionRenewalDate: string | null;
  selectedCharityId: string | null;
  charityPercentage: number; // minimum 10%, can be increased
  scores: Score[]; // max 5 scores stored (rolling oldest)
  winningsBalance: number;
  drawTickets: string[]; // List of 5-digit tickets, e.g. ["28394"]
}

export interface DrawResult {
  id: string;
  date: string;
  drawNumbers: number[]; // e.g. [12, 24, 33, 41, 45] (or similar)
  drawnBy: string;
  logicUsed: 'random' | 'algorithmic';
  prizePoolTotal: number;
  jackpotRollover: number;
  tier5Winners: Array<{ userId: string; name: string; payout: number }>;
  tier4Winners: Array<{ userId: string; name: string; payout: number }>;
  tier3Winners: Array<{ userId: string; name: string; payout: number }>;
  published: boolean;
  simulation: boolean;
}

export interface SystemStats {
  totalUsers: number;
  activeSubscribers: number;
  totalPrizePool: number;
  charityContributionTotals: number;
  currentJackpot: number;
  totalDonationOnly: number; // Independent donation totals
}
