export type MemberStatus = 'Active' | 'Suspended';
export type OfferStatus = 'Active' | 'Inactive';
export type TransactionType = 'EARN' | 'REDEEM' | 'ADJUST_ADD' | 'ADJUST_DEDUCT';

export interface MembershipCategoryConfig {
  name: string;
  color: string;
  badgeLabel: string;
  minPointsHint: string;
  benefits: string[];
}

export interface PublicConfig {
  brandName: string;
  brandTagline: string;
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  businessHours: string;
  pointsEarnRule: string;
  leaderboardEnabled: boolean;
  leaderboardTitle: string;
  leaderboardLimit: number;
  autoUpgradeEnabled: boolean;
  categories: MembershipCategoryConfig[];
}

/** Public read-only member object (no phone, email, or address). */
export interface PublicMember {
  MemberID: string;
  FullName: string;
  MembershipCard: string;
  Category: string;
  TotalPoints: number;
  Status: MemberStatus;
  CreatedAt: string;
  UpdatedAt: string;
}

/** Public read-only transaction row (no AdminID). */
export interface PublicTransaction {
  TransactionID: string;
  TransactionType: TransactionType;
  Points: number;
  PreviousBalance: number;
  NewBalance: number;
  Description: string;
  CreatedAt: string;
}

export interface MemberLookupResult {
  member: PublicMember;
  history: PublicTransaction[];
}

export interface LeaderboardEntry {
  Rank: number;
  FullName: string;
  Category: string;
  TotalPoints: number;
}

export interface LeaderboardData {
  enabled: boolean;
  title: string;
  entries: LeaderboardEntry[];
}

export interface LoyaltyOffer {
  OfferID: string;
  Title: string;
  Description: string;
  PointsRequired: number;
  Status: OfferStatus;
  CreatedAt: string;
}

/** Admin-only full member record. */
export interface AdminMember extends PublicMember {
  Phone: string;
  Email: string;
  Address: string;
}

export interface AdminTransaction extends PublicTransaction {
  MemberID: string;
  MemberName?: string;
  AdminID: string;
}

export interface AdminProfile {
  AdminID: string;
  Username: string;
  Email: string;
  Name: string;
  Role: string;
  Status: string;
}

export interface AdminDashboardStats {
  totalMembers: number;
  activeMembers: number;
  suspendedMembers: number;
  totalCurrentPoints: number;
  totalPointsIssued: number;
  totalPointsRedeemed: number;
  totalTransactions: number;
  activeOffersCount: number;
  categoryBreakdown: Record<string, number>;
  recentTransactions: AdminTransaction[];
}

export interface ApiResponse<T> {
  ok: boolean;
  data?: T;
  error?: string;
  status?: number;
}
