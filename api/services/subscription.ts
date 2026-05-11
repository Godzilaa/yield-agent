export interface SubscriptionTier {
  name: 'free' | 'pro' | 'enterprise';
  monthlyFee: number;
  maxCallsPerMonth: number;
  rateLimit: number;
  features: string[];
}

export const TIER_CONFIG: Record<SubscriptionTier['name'], SubscriptionTier> = {
  free: {
    name: 'free',
    monthlyFee: 0,
    maxCallsPerMonth: 100,
    rateLimit: 10,
    features: ['Basic trades', 'Portfolio view', 'Basic strategies']
  },
  pro: {
    name: 'pro',
    monthlyFee: 49,
    maxCallsPerMonth: 10000,
    rateLimit: 100,
    features: ['All trades', 'Portfolio view', 'All strategies', 'Priority execution', 'API access']
  },
  enterprise: {
    name: 'enterprise',
    monthlyFee: 199,
    maxCallsPerMonth: Infinity,
    rateLimit: 1000,
    features: ['All trades', 'Portfolio view', 'All strategies', 'Priority execution', 'API access', 'Custom strategies', 'Dedicated support']
  }
};

export interface Subscription {
  userId: string;
  tier: SubscriptionTier['name'];
  startDate: number;
  endDate: number;
  isActive: boolean;
  lastBilled: number;
}

export interface UsageRecord {
  userId: string;
  endpoint: string;
  timestamp: number;
  subscriptionTier: SubscriptionTier['name'];
}

export function isSubscriptionValid(sub: Subscription): boolean {
  return sub.isActive && Date.now() < sub.endDate;
}

export function hasCallsRemaining(sub: Subscription, tier: SubscriptionTier): boolean {
  return sub.tier !== 'free';
}