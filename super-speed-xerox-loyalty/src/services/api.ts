import type {
  AdminDashboardStats,
  AdminMember,
  AdminProfile,
  AdminTransaction,
  ApiResponse,
  LeaderboardData,
  LoyaltyOffer,
  MemberLookupResult,
  MemberStatus,
  OfferStatus,
  PublicConfig,
  TransactionType,
} from '../types/loyalty';

const API_URL = (import.meta.env.VITE_GAS_API_URL || '').trim();

export class ApiError extends Error {
  status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export function isBackendConfigured(): boolean {
  return /^https:\/\/script\.google\.com\/macros\/s\/.+\/exec(\?.*)?$/.test(API_URL) || /^https?:\/\//.test(API_URL);
}

/**
 * Calls the Google Apps Script Web App backend.
 * Uses Content-Type: text/plain;charset=utf-8 to avoid browser CORS preflight
 * OPTIONS requests (which Google Apps Script Web Apps do not answer).
 */
async function postAction<T>(
  action: string,
  payload: Record<string, unknown> = {},
  token?: string | null
): Promise<T> {
  if (!isBackendConfigured()) {
    throw new ApiError(
      'Google Apps Script backend is not configured yet. Set VITE_GAS_API_URL in your environment variables.',
      503
    );
  }

  const body = JSON.stringify({
    action,
    ...payload,
    ...(token ? { token } : {}),
  });

  let response: Response;
  try {
    response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body,
      redirect: 'follow',
    });
  } catch {
    throw new ApiError(
      'Unable to reach the loyalty server. Check your internet connection and Apps Script deployment URL.',
      0
    );
  }

  let json: ApiResponse<T>;
  try {
    json = (await response.json()) as ApiResponse<T>;
  } catch {
    throw new ApiError(
      'Received an invalid response from the backend. Ensure the Apps Script Web App is deployed with access set to "Anyone".',
      response.status
    );
  }

  if (!json.ok) {
    throw new ApiError(json.error || 'Request failed. Please try again.', json.status || response.status);
  }

  return json.data as T;
}

export const loyaltyApi = {
  // ---------------- PUBLIC ----------------
  getPublicConfig(): Promise<PublicConfig> {
    return postAction<PublicConfig>('getPublicConfig');
  },

  getPublicOffers(): Promise<LoyaltyOffer[]> {
    return postAction<LoyaltyOffer[]>('getPublicOffers');
  },

  getLeaderboard(limit?: number): Promise<LeaderboardData> {
    return postAction<LeaderboardData>('getLeaderboard', limit ? { limit } : {});
  },

  lookupMember(query: string): Promise<MemberLookupResult | null> {
    return postAction<MemberLookupResult | null>('lookupMember', { query });
  },

  // ---------------- ADMIN AUTH ----------------
  adminLogin(
    username: string,
    password: string
  ): Promise<{ token: string; expiresAt: string; admin: AdminProfile }> {
    return postAction('adminLogin', { username, password });
  },

  adminLogout(token: string): Promise<{ loggedOut: boolean }> {
    return postAction('adminLogout', {}, token);
  },

  verifyAdminSession(token: string): Promise<{ admin: AdminProfile }> {
    return postAction('verifyAdminSession', {}, token);
  },

  // ---------------- ADMIN OPERATIONS ----------------
  getDashboard(token: string): Promise<AdminDashboardStats> {
    return postAction('adminGetDashboard', {}, token);
  },

  listMembers(
    token: string,
    filters: { search?: string; status?: string; category?: string } = {}
  ): Promise<AdminMember[]> {
    return postAction('adminListMembers', filters, token);
  },

  createMember(
    token: string,
    member: {
      MemberID?: string;
      FullName: string;
      Phone: string;
      Email?: string;
      Address?: string;
      Category: string;
      Status: MemberStatus;
      InitialPoints?: number;
      OpeningNote?: string;
    }
  ): Promise<AdminMember> {
    return postAction('adminCreateMember', member, token);
  },

  updateMember(
    token: string,
    member: {
      MemberID: string;
      FullName?: string;
      Phone?: string;
      Email?: string;
      Address?: string;
      Category?: string;
      Status?: MemberStatus;
    }
  ): Promise<AdminMember> {
    return postAction('adminUpdateMember', member, token);
  },

  setMemberStatus(
    token: string,
    memberId: string,
    status: MemberStatus
  ): Promise<AdminMember> {
    return postAction('adminSetMemberStatus', { MemberID: memberId, Status: status }, token);
  },

  adjustPoints(
    token: string,
    payload: {
      MemberID: string;
      TransactionType: TransactionType;
      Points: number;
      Description?: string;
    }
  ): Promise<{ member: AdminMember; transaction: AdminTransaction }> {
    return postAction('adminAdjustPoints', payload, token);
  },

  listTransactions(
    token: string,
    filters: { memberId?: string; type?: string; limit?: number } = {}
  ): Promise<AdminTransaction[]> {
    return postAction('adminListTransactions', filters, token);
  },

  listOffers(token: string): Promise<LoyaltyOffer[]> {
    return postAction('adminListOffers', {}, token);
  },

  createOffer(
    token: string,
    offer: { Title: string; Description: string; PointsRequired: number; Status: OfferStatus }
  ): Promise<LoyaltyOffer> {
    return postAction('adminCreateOffer', offer, token);
  },

  updateOffer(
    token: string,
    offer: {
      OfferID: string;
      Title?: string;
      Description?: string;
      PointsRequired?: number;
      Status?: OfferStatus;
    }
  ): Promise<LoyaltyOffer> {
    return postAction('adminUpdateOffer', offer, token);
  },

  deleteOffer(token: string, offerId: string): Promise<{ deleted: boolean; OfferID: string }> {
    return postAction('adminDeleteOffer', { OfferID: offerId }, token);
  },

  getSettings(token: string): Promise<Record<string, string>> {
    return postAction('adminGetSettings', {}, token);
  },

  saveSettings(
    token: string,
    settings: Record<string, string>
  ): Promise<Record<string, string>> {
    return postAction('adminSaveSettings', { settings }, token);
  },
};
