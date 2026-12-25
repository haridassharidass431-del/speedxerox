/**
 * ============================================================================
 * SUPER SPEED XEROX - LOYALTY CARD SYSTEM
 * Google Apps Script Backend (Code.gs)
 * ============================================================================
 *
 * Database: Google Sheets (5 sheets auto-created by initializeProject())
 *   1. MEMBERS
 *   2. POINTS_TRANSACTIONS
 *   3. ADMINS
 *   4. OFFERS
 *   5. SETTINGS
 *
 * Security Guarantees:
 *   - No plain-text passwords stored anywhere in Sheets or source code.
 *   - Admin passwords hashed with random salt + 1000-round iterated SHA-256
 *     and stored exclusively in PropertiesService (Script Properties).
 *   - Every admin operation requires a valid server-side session token.
 *   - Failed login lockout via CacheService (6 attempts -> 10 min lock).
 *   - Atomic point updates guarded by LockService.getScriptLock().
 *   - Negative balances strictly rejected server-side.
 *   - Duplicate MemberID / MembershipCard / Phone prevented.
 *   - Public endpoints NEVER expose Phone, Email, Address, or AdminID.
 *   - Formula-injection sanitization for user-supplied cell values.
 *
 * First-Time Setup:
 *   1. Open your Google Sheet -> Extensions -> Apps Script.
 *   2. Paste this entire file into Code.gs and save.
 *   3. Select `initializeProject` in the toolbar and click Run once.
 *      (Authorize when prompted.)
 *   4. Deploy -> New deployment -> Web app:
 *        - Execute as: Me
 *        - Who has access: Anyone
 *   5. Copy the Web App URL (ends with /exec) into Vercel env VITE_GAS_API_URL.
 *
 * To change/reset an admin password later:
 *   Run `setAdminPassword('superspeedxerox', 'YourNewStrongPass!')` from the
 *   Apps Script editor (or create a temporary helper function and delete it).
 * ============================================================================
 */

var SHEETS = {
  MEMBERS: 'MEMBERS',
  TRANSACTIONS: 'POINTS_TRANSACTIONS',
  ADMINS: 'ADMINS',
  OFFERS: 'OFFERS',
  SETTINGS: 'SETTINGS',
};

var HEADERS = {
  MEMBERS: [
    'MemberID',
    'FullName',
    'Phone',
    'Email',
    'Address',
    'MembershipCard',
    'Category',
    'TotalPoints',
    'Status',
    'CreatedAt',
    'UpdatedAt',
  ],
  POINTS_TRANSACTIONS: [
    'TransactionID',
    'MemberID',
    'TransactionType',
    'Points',
    'PreviousBalance',
    'NewBalance',
    'Description',
    'AdminID',
    'CreatedAt',
  ],
  ADMINS: ['AdminID', 'Email', 'Name', 'Role', 'Status'],
  OFFERS: ['OfferID', 'Title', 'Description', 'PointsRequired', 'Status', 'CreatedAt'],
  SETTINGS: ['SettingKey', 'SettingValue'],
};

var SESSION_TTL_SECONDS = 6 * 60 * 60; // 6 hours
var MAX_LOGIN_ATTEMPTS = 6;
var LOCKOUT_SECONDS = 10 * 60; // 10 minutes
var HASH_ITERATIONS = 1000;
var PROP_PREFIX_CRED = 'ADMIN_CRED_';
var PROP_PREFIX_SESSION = 'ADMIN_SESS_';

/**
 * Initial salted iterated SHA-256 credential record for username "superspeedxerox".
 * NO plain-text password is stored in this file or in Google Sheets.
 * You can rotate this at any time using setAdminPassword().
 */
var INITIAL_ADMIN_BOOTSTRAP = {
  adminId: 'ADM-001',
  username: 'superspeedxerox',
  email: 'superspeedxeroxtvr@gmail.com',
  name: 'SUPER SPEED XEROX Admin',
  role: 'Owner',
  salt: 'a2d0f937ac6a17f3a914b0a27bd2d438',
  iterations: 1000,
  hash: '1061578a8f88aa31a3c92c47a89dc6d2f655bdfc3d51d0dd883bb6162d960fe4',
};

var DEFAULT_CATEGORIES = [
  {
    name: 'Silver',
    color: '#64748B',
    badgeLabel: 'Silver Member',
    minPointsHint: 'Entry Tier',
    benefits: [
      'Earn loyalty points on Xerox, Print Out & Binding',
      'Digital membership card with unique QR code',
      'Access to seasonal member offers',
    ],
  },
  {
    name: 'Gold',
    color: '#D4AF37',
    badgeLabel: 'Gold Member',
    minPointsHint: '500+ Points (Admin Assigned)',
    benefits: [
      'Priority queue for urgent exam & bulk printing',
      'Bonus festive offers and binding discounts',
      'Dedicated WhatsApp order support',
    ],
  },
  {
    name: 'Platinum',
    color: '#7C3AED',
    badgeLabel: 'Platinum Member',
    minPointsHint: '1,500+ Points (Admin Assigned)',
    benefits: [
      'Higher reward redemptions on lamination & spiral binding',
      'Exclusive college/office bulk order pricing',
      'Early access to special loyalty campaigns',
    ],
  },
  {
    name: 'VIP',
    color: '#0B132B',
    badgeLabel: 'VIP Member',
    minPointsHint: 'Invite / Owner Assigned',
    benefits: [
      'Top-tier personalized printing & courier assistance',
      'Highest priority 24/7 Tamil Nadu delivery coordination',
      'Special VIP rewards and annual appreciation perks',
    ],
  },
];

var DEFAULT_SETTINGS = {
  brand_name: 'SUPER SPEED XEROX',
  brand_tagline: 'Thiruvarur – Fast Printing, Binding & 24/7 Door Delivery',
  contact_phone: '7094533248',
  contact_whatsapp: '917094533248',
  contact_email: 'superspeedxeroxtvr@gmail.com',
  contact_address: 'Kaveri Super Market - 1st Floor, Medical College Near, Thiruvarur, Tamil Nadu',
  business_hours: 'Open Daily • WhatsApp Orders & Tamil Nadu Door Delivery 24/7',
  points_earn_rule: 'Points are credited by our staff for every eligible bill at SUPER SPEED XEROX.',
  leaderboard_enabled: 'true',
  leaderboard_limit: '25',
  leaderboard_title: 'Top Loyalty Champions',
  auto_upgrade_enabled: 'false',
  membership_categories: JSON.stringify(DEFAULT_CATEGORIES),
};

// ============================================================================
// ONE-TIME SETUP & ADMIN MANAGEMENT (Run from Apps Script Editor)
// ============================================================================

/**
 * Run this function ONCE from the Apps Script editor to create all 5 sheets,
 * seed default SETTINGS (no fake customers!), and initialize the admin account.
 */
function initializeProject() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) {
    throw new Error('Bind this script to a Google Sheet (Extensions -> Apps Script).');
  }

  Object.keys(HEADERS).forEach(function (sheetName) {
    ensureSheet_(ss, sheetName, HEADERS[sheetName]);
  });

  // Seed default SETTINGS without overwriting existing customized values
  var existingSettings = getSettingsMap_();
  var settingsSheet = ss.getSheetByName(SHEETS.SETTINGS);
  Object.keys(DEFAULT_SETTINGS).forEach(function (key) {
    if (!Object.prototype.hasOwnProperty.call(existingSettings, key)) {
      settingsSheet.appendRow([key, DEFAULT_SETTINGS[key]]);
    }
  });

  // Seed initial admin row in ADMINS sheet if empty
  var adminSheet = ss.getSheetByName(SHEETS.ADMINS);
  var adminRows = readObjects_(adminSheet);
  var hasInitialAdmin = adminRows.some(function (row) {
    return String(row.AdminID).trim() === INITIAL_ADMIN_BOOTSTRAP.adminId;
  });

  if (!hasInitialAdmin) {
    adminSheet.appendRow([
      INITIAL_ADMIN_BOOTSTRAP.adminId,
      INITIAL_ADMIN_BOOTSTRAP.email,
      INITIAL_ADMIN_BOOTSTRAP.name,
      INITIAL_ADMIN_BOOTSTRAP.role,
      'Active',
    ]);
  }

  // Store hashed credential in Script Properties only (never in sheet)
  var props = PropertiesService.getScriptProperties();
  var credKey = PROP_PREFIX_CRED + normalizeUsername_(INITIAL_ADMIN_BOOTSTRAP.username);
  if (!props.getProperty(credKey)) {
    props.setProperty(
      credKey,
      JSON.stringify({
        adminId: INITIAL_ADMIN_BOOTSTRAP.adminId,
        username: normalizeUsername_(INITIAL_ADMIN_BOOTSTRAP.username),
        email: INITIAL_ADMIN_BOOTSTRAP.email,
        salt: INITIAL_ADMIN_BOOTSTRAP.salt,
        iterations: INITIAL_ADMIN_BOOTSTRAP.iterations,
        hash: INITIAL_ADMIN_BOOTSTRAP.hash,
        updatedAt: nowIso_(),
      })
    );
  }

  Logger.log('SUPER SPEED XEROX Loyalty System initialized successfully.');
  Logger.log('Sheets verified: ' + Object.keys(HEADERS).join(', '));
  Logger.log('Initial admin username ready: ' + INITIAL_ADMIN_BOOTSTRAP.username);
}

/**
 * Create a new admin or rotate an existing admin password securely.
 * Example: setAdminPassword('superspeedxerox', 'NewStrongPassword!2026')
 */
function setAdminPassword(username, newPassword, name, email, role) {
  var normUser = normalizeUsername_(username);
  if (!normUser || normUser.length < 4) {
    throw new Error('Username must be at least 4 characters.');
  }
  if (!newPassword || String(newPassword).length < 8) {
    throw new Error('Password must be at least 8 characters.');
  }

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var adminSheet = ensureSheet_(ss, SHEETS.ADMINS, HEADERS.ADMINS);
  var props = PropertiesService.getScriptProperties();
  var credKey = PROP_PREFIX_CRED + normUser;
  var existingCred = null;
  var raw = props.getProperty(credKey);
  if (raw) {
    existingCred = JSON.parse(raw);
  }

  var adminId = existingCred ? existingCred.adminId : generateNextId_(adminSheet, 'AdminID', 'ADM-', 3);
  var salt = Utilities.getUuid().replace(/-/g, '');
  var hash = hashPassword_(String(newPassword), salt, HASH_ITERATIONS);

  var adminEmail = email ? String(email).trim() : (existingCred ? existingCred.email : normUser + '@local.admin');
  var adminName = name ? String(name).trim() : (existingCred ? existingCred.name : normUser);
  var adminRole = role ? String(role).trim() : 'Admin';

  // Ensure row exists in ADMINS sheet
  var rows = adminSheet.getDataRange().getValues();
  var rowIndex = -1;
  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][0]).trim() === adminId) {
      rowIndex = i + 1;
      break;
    }
  }
  if (rowIndex === -1) {
    adminSheet.appendRow([adminId, sanitizeCell_(adminEmail), sanitizeCell_(adminName), sanitizeCell_(adminRole), 'Active']);
  }

  props.setProperty(
    credKey,
    JSON.stringify({
      adminId: adminId,
      username: normUser,
      email: adminEmail,
      salt: salt,
      iterations: HASH_ITERATIONS,
      hash: hash,
      updatedAt: nowIso_(),
    })
  );

  Logger.log('Password updated securely for admin "' + normUser + '" (' + adminId + ').');
}

/**
 * Helper to verify credential setup in Logs without revealing password hashes.
 */
function listAdminsSafe() {
  var props = PropertiesService.getScriptProperties().getProperties();
  var keys = Object.keys(props).filter(function (k) {
    return k.indexOf(PROP_PREFIX_CRED) === 0;
  });
  Logger.log('Configured credential usernames (' + keys.length + '):');
  keys.forEach(function (k) {
    var rec = JSON.parse(props[k]);
    Logger.log(' - ' + rec.username + ' -> ' + rec.adminId + ' (updated: ' + rec.updatedAt + ')');
  });
}

// ============================================================================
// HTTP ENTRYPOINTS
// ============================================================================

function doGet(e) {
  try {
    var params = (e && e.parameter) || {};
    var action = String(params.action || 'health').trim();

    if (action === 'health') {
      return jsonResponse_({
        ok: true,
        service: 'SUPER SPEED XEROX Loyalty API',
        timestamp: nowIso_(),
      });
    }

    if (action === 'getPublicConfig') {
      return jsonResponse_(handleGetPublicConfig_());
    }

    if (action === 'getPublicOffers') {
      return jsonResponse_(handleGetPublicOffers_());
    }

    if (action === 'getLeaderboard') {
      return jsonResponse_(handleGetLeaderboard_(params));
    }

    if (action === 'lookupMember') {
      return jsonResponse_(handleLookupMember_(params.query || params.id || ''));
    }

    return jsonError_('Unknown GET action: ' + action, 400);
  } catch (err) {
    return handleError_(err);
  }
}

function doPost(e) {
  try {
    var payload = parseBody_(e);
    var action = String(payload.action || '').trim();
    if (!action) {
      return jsonError_('Missing action parameter.', 400);
    }

    switch (action) {
      // --- Public read-only actions ---
      case 'getPublicConfig':
        return jsonResponse_(handleGetPublicConfig_());
      case 'getPublicOffers':
        return jsonResponse_(handleGetPublicOffers_());
      case 'getLeaderboard':
        return jsonResponse_(handleGetLeaderboard_(payload));
      case 'lookupMember':
        return jsonResponse_(handleLookupMember_(payload.query || payload.id || ''));

      // --- Admin Auth ---
      case 'adminLogin':
        return jsonResponse_(handleAdminLogin_(payload));
      case 'adminLogout':
        return jsonResponse_(handleAdminLogout_(payload));
      case 'verifyAdminSession':
        return jsonResponse_(handleVerifyAdminSession_(payload));

      // --- Protected Admin Operations ---
      case 'adminGetDashboard': {
        requireAdmin_(payload.token);
        return jsonResponse_(handleAdminGetDashboard_());
      }
      case 'adminListMembers': {
        requireAdmin_(payload.token);
        return jsonResponse_(handleAdminListMembers_(payload));
      }
      case 'adminCreateMember': {
        var creator = requireAdmin_(payload.token);
        return jsonResponse_(handleAdminCreateMember_(payload, creator));
      }
      case 'adminUpdateMember': {
        requireAdmin_(payload.token);
        return jsonResponse_(handleAdminUpdateMember_(payload));
      }
      case 'adminSetMemberStatus': {
        requireAdmin_(payload.token);
        return jsonResponse_(handleAdminSetMemberStatus_(payload));
      }
      case 'adminAdjustPoints': {
        var actor = requireAdmin_(payload.token);
        return jsonResponse_(handleAdminAdjustPoints_(payload, actor));
      }
      case 'adminListTransactions': {
        requireAdmin_(payload.token);
        return jsonResponse_(handleAdminListTransactions_(payload));
      }
      case 'adminListOffers': {
        requireAdmin_(payload.token);
        return jsonResponse_(handleAdminListOffers_());
      }
      case 'adminCreateOffer': {
        requireAdmin_(payload.token);
        return jsonResponse_(handleAdminCreateOffer_(payload));
      }
      case 'adminUpdateOffer': {
        requireAdmin_(payload.token);
        return jsonResponse_(handleAdminUpdateOffer_(payload));
      }
      case 'adminDeleteOffer': {
        requireAdmin_(payload.token);
        return jsonResponse_(handleAdminDeleteOffer_(payload));
      }
      case 'adminGetSettings': {
        requireAdmin_(payload.token);
        return jsonResponse_(handleAdminGetSettings_());
      }
      case 'adminSaveSettings': {
        requireAdmin_(payload.token);
        return jsonResponse_(handleAdminSaveSettings_(payload));
      }
      default:
        return jsonError_('Unknown action: ' + action, 400);
    }
  } catch (err) {
    return handleError_(err);
  }
}

// ============================================================================
// PUBLIC HANDLERS (NO PRIVATE CUSTOMER DATA EXPOSED)
// ============================================================================

function handleGetPublicConfig_() {
  var settings = getSettingsMap_();
  var categories = parseCategories_(settings.membership_categories);
  return {
    ok: true,
    data: {
      brandName: settings.brand_name || DEFAULT_SETTINGS.brand_name,
      brandTagline: settings.brand_tagline || DEFAULT_SETTINGS.brand_tagline,
      phone: settings.contact_phone || DEFAULT_SETTINGS.contact_phone,
      whatsapp: settings.contact_whatsapp || DEFAULT_SETTINGS.contact_whatsapp,
      email: settings.contact_email || DEFAULT_SETTINGS.contact_email,
      address: settings.contact_address || DEFAULT_SETTINGS.contact_address,
      businessHours: settings.business_hours || DEFAULT_SETTINGS.business_hours,
      pointsEarnRule: settings.points_earn_rule || DEFAULT_SETTINGS.points_earn_rule,
      leaderboardEnabled: String(settings.leaderboard_enabled || 'true').toLowerCase() !== 'false',
      leaderboardTitle: settings.leaderboard_title || DEFAULT_SETTINGS.leaderboard_title,
      leaderboardLimit: clampInt_(settings.leaderboard_limit, 1, 100, 25),
      autoUpgradeEnabled: String(settings.auto_upgrade_enabled || 'false').toLowerCase() === 'true',
      categories: categories,
    },
  };
}

function handleGetPublicOffers_() {
  var sheet = getSheet_(SHEETS.OFFERS);
  var rows = readObjects_(sheet);
  var offers = rows
    .filter(function (row) {
      return String(row.Status || '').trim().toLowerCase() === 'active';
    })
    .map(function (row) {
      return {
        OfferID: String(row.OfferID || ''),
        Title: String(row.Title || ''),
        Description: String(row.Description || ''),
        PointsRequired: toNumber_(row.PointsRequired, 0),
        Status: String(row.Status || 'Active'),
        CreatedAt: String(row.CreatedAt || ''),
      };
    })
    .sort(function (a, b) {
      return a.PointsRequired - b.PointsRequired;
    });

  return { ok: true, data: offers };
}

function handleGetLeaderboard_(params) {
  var settings = getSettingsMap_();
  var enabled = String(settings.leaderboard_enabled || 'true').toLowerCase() !== 'false';
  var title = settings.leaderboard_title || DEFAULT_SETTINGS.leaderboard_title;
  var limit = clampInt_(params && params.limit ? params.limit : settings.leaderboard_limit, 1, 100, 25);

  if (!enabled) {
    return {
      ok: true,
      data: {
        enabled: false,
        title: title,
        entries: [],
      },
    };
  }

  var members = readObjects_(getSheet_(SHEETS.MEMBERS));
  // ONLY include Active members. Strictly strip phone, email, address, card number, and MemberID.
  var entries = members
    .filter(function (m) {
      return String(m.Status || '').trim().toLowerCase() === 'active';
    })
    .sort(function (a, b) {
      var diff = toNumber_(b.TotalPoints, 0) - toNumber_(a.TotalPoints, 0);
      if (diff !== 0) return diff;
      return String(a.FullName || '').localeCompare(String(b.FullName || ''));
    })
    .slice(0, limit)
    .map(function (m, idx) {
      return {
        Rank: idx + 1,
        FullName: String(m.FullName || 'Member'),
        Category: String(m.Category || 'Silver'),
        TotalPoints: toNumber_(m.TotalPoints, 0),
      };
    });

  return {
    ok: true,
    data: {
      enabled: true,
      title: title,
      entries: entries,
    },
  };
}

function handleLookupMember_(rawQuery) {
  var query = String(rawQuery || '').trim();
  if (!query || query.length < 3) {
    throw createHttpError_('Please enter a valid Membership ID or 10-digit mobile number.', 400);
  }

  var qUpper = query.toUpperCase();
  var qCompact = qUpper.replace(/\s+/g, '');
  var qDigits = normalizePhone_(query);
  var isPhoneQuery = qDigits.length >= 10 && /^[+\d\s\-()]+$/.test(query);

  var members = readObjects_(getSheet_(SHEETS.MEMBERS));
  var found = null;

  for (var i = 0; i < members.length; i++) {
    var m = members[i];
    var memberId = String(m.MemberID || '').trim().toUpperCase();
    var cardNo = String(m.MembershipCard || '').trim().toUpperCase().replace(/\s+/g, '');
    var phone = normalizePhone_(m.Phone);

    if (memberId && memberId === qUpper) {
      found = m;
      break;
    }
    if (cardNo && cardNo === qCompact) {
      found = m;
      break;
    }
    if (isPhoneQuery && phone && phone === qDigits) {
      found = m;
      break;
    }
  }

  if (!found) {
    return { ok: true, data: null };
  }

  // Strictly read-only, non-private member view (NO Phone, Email, or Address returned)
  var safeMember = {
    MemberID: String(found.MemberID || ''),
    FullName: String(found.FullName || ''),
    MembershipCard: String(found.MembershipCard || ''),
    Category: String(found.Category || 'Silver'),
    TotalPoints: toNumber_(found.TotalPoints, 0),
    Status: String(found.Status || 'Active'),
    CreatedAt: String(found.CreatedAt || ''),
    UpdatedAt: String(found.UpdatedAt || ''),
  };

  var txSheet = getSheet_(SHEETS.TRANSACTIONS);
  var allTx = readObjects_(txSheet);
  var history = allTx
    .filter(function (tx) {
      return String(tx.MemberID || '').trim().toUpperCase() === safeMember.MemberID.toUpperCase();
    })
    .map(function (tx) {
      // Omit AdminID from public history
      return {
        TransactionID: String(tx.TransactionID || ''),
        TransactionType: String(tx.TransactionType || ''),
        Points: toNumber_(tx.Points, 0),
        PreviousBalance: toNumber_(tx.PreviousBalance, 0),
        NewBalance: toNumber_(tx.NewBalance, 0),
        Description: String(tx.Description || ''),
        CreatedAt: String(tx.CreatedAt || ''),
      };
    })
    .reverse();

  return {
    ok: true,
    data: {
      member: safeMember,
      history: history,
    },
  };
}

// ============================================================================
// ADMIN AUTHENTICATION (SERVER-SIDE ONLY)
// ============================================================================

function handleAdminLogin_(payload) {
  var username = normalizeUsername_(payload.username || payload.email || '');
  var password = String(payload.password || '');

  if (!username || !password) {
    throw createHttpError_('Username and password are required.', 400);
  }

  // Check rate-limit lockout
  var cache = CacheService.getScriptCache();
  var failKey = 'LOGIN_FAIL_' + username;
  var lockKey = 'LOGIN_LOCK_' + username;
  if (cache.get(lockKey)) {
    throw createHttpError_('Too many failed attempts. Please try again in 10 minutes.', 429);
  }

  var props = PropertiesService.getScriptProperties();
  var credRaw = props.getProperty(PROP_PREFIX_CRED + username);

  // Fallback: allow login by email if it maps to a stored credential
  if (!credRaw) {
    var allProps = props.getProperties();
    var keys = Object.keys(allProps);
    for (var k = 0; k < keys.length; k++) {
      if (keys[k].indexOf(PROP_PREFIX_CRED) === 0) {
        var candidate = JSON.parse(allProps[keys[k]]);
        if (String(candidate.email || '').trim().toLowerCase() === username) {
          credRaw = allProps[keys[k]];
          break;
        }
      }
    }
  }

  var valid = false;
  var cred = null;
  if (credRaw) {
    cred = JSON.parse(credRaw);
    var computed = hashPassword_(password, cred.salt, cred.iterations || HASH_ITERATIONS);
    valid = timingSafeEqual_(computed, String(cred.hash || ''));
  }

  if (!valid || !cred) {
    var attempts = toNumber_(cache.get(failKey), 0) + 1;
    cache.put(failKey, String(attempts), LOCKOUT_SECONDS);
    if (attempts >= MAX_LOGIN_ATTEMPTS) {
      cache.put(lockKey, '1', LOCKOUT_SECONDS);
    }
    Utilities.sleep(350); // slight slowdown against brute-force
    throw createHttpError_('Invalid username or password.', 401);
  }

  // Verify admin is still Active in ADMINS sheet
  var adminProfile = getAdminById_(cred.adminId);
  if (!adminProfile || String(adminProfile.Status || '').trim().toLowerCase() !== 'active') {
    throw createHttpError_('This admin account is inactive or suspended.', 403);
  }

  // Reset failed attempts
  cache.remove(failKey);
  cache.remove(lockKey);

  // Issue session token stored server-side
  var rawToken = Utilities.getUuid() + '-' + sha256Hex_(Utilities.getUuid() + ':' + nowIso_() + ':' + cred.adminId);
  var tokenKey = PROP_PREFIX_SESSION + sha256Hex_(rawToken);
  var expiresAt = Date.now() + SESSION_TTL_SECONDS * 1000;
  var sessionObj = {
    adminId: adminProfile.AdminID,
    username: cred.username,
    name: adminProfile.Name,
    email: adminProfile.Email,
    role: adminProfile.Role,
    expiresAt: expiresAt,
  };

  cache.put(tokenKey, JSON.stringify(sessionObj), SESSION_TTL_SECONDS);

  return {
    ok: true,
    data: {
      token: rawToken,
      expiresAt: new Date(expiresAt).toISOString(),
      admin: {
        AdminID: adminProfile.AdminID,
        Username: cred.username,
        Email: adminProfile.Email,
        Name: adminProfile.Name,
        Role: adminProfile.Role,
        Status: adminProfile.Status,
      },
    },
  };
}

function handleAdminLogout_(payload) {
  var token = String(payload.token || '').trim();
  if (token) {
    var cache = CacheService.getScriptCache();
    cache.remove(PROP_PREFIX_SESSION + sha256Hex_(token));
  }
  return { ok: true, data: { loggedOut: true } };
}

function handleVerifyAdminSession_(payload) {
  var admin = requireAdmin_(payload.token);
  return {
    ok: true,
    data: {
      admin: {
        AdminID: admin.AdminID,
        Username: admin.Username,
        Email: admin.Email,
        Name: admin.Name,
        Role: admin.Role,
        Status: admin.Status,
      },
    },
  };
}

function requireAdmin_(rawToken) {
  var token = String(rawToken || '').trim();
  if (!token) {
    throw createHttpError_('Authentication required. Please log in.', 401);
  }
  var cache = CacheService.getScriptCache();
  var tokenKey = PROP_PREFIX_SESSION + sha256Hex_(token);
  var raw = cache.get(tokenKey);
  if (!raw) {
    throw createHttpError_('Session expired or invalid. Please log in again.', 401);
  }
  var session = JSON.parse(raw);
  if (!session || Date.now() > Number(session.expiresAt || 0)) {
    cache.remove(tokenKey);
    throw createHttpError_('Session expired. Please log in again.', 401);
  }
  var adminProfile = getAdminById_(session.adminId);
  if (!adminProfile || String(adminProfile.Status || '').trim().toLowerCase() !== 'active') {
    cache.remove(tokenKey);
    throw createHttpError_('Admin access revoked.', 403);
  }
  adminProfile.Username = session.username;
  return adminProfile;
}

// ============================================================================
// PROTECTED ADMIN HANDLERS
// ============================================================================

function handleAdminGetDashboard_() {
  var members = readObjects_(getSheet_(SHEETS.MEMBERS));
  var transactions = readObjects_(getSheet_(SHEETS.TRANSACTIONS));
  var offers = readObjects_(getSheet_(SHEETS.OFFERS));

  var activeMembers = 0;
  var suspendedMembers = 0;
  var totalCurrentPoints = 0;
  var categoryBreakdown = {};

  members.forEach(function (m) {
    var status = String(m.Status || '').trim().toLowerCase();
    if (status === 'active') activeMembers++;
    else suspendedMembers++;
    totalCurrentPoints += toNumber_(m.TotalPoints, 0);

    var cat = String(m.Category || 'Silver').trim() || 'Silver';
    categoryBreakdown[cat] = (categoryBreakdown[cat] || 0) + 1;
  });

  var totalPointsIssued = 0;
  var totalPointsRedeemed = 0;
  transactions.forEach(function (tx) {
    var type = String(tx.TransactionType || '').toUpperCase();
    var pts = toNumber_(tx.Points, 0);
    if (type === 'EARN' || type === 'ADJUST_ADD') {
      totalPointsIssued += pts;
    } else if (type === 'REDEEM' || type === 'ADJUST_DEDUCT') {
      totalPointsRedeemed += pts;
    }
  });

  var activeOffersCount = offers.filter(function (o) {
    return String(o.Status || '').trim().toLowerCase() === 'active';
  }).length;

  var memberNameById = {};
  members.forEach(function (m) {
    memberNameById[String(m.MemberID)] = String(m.FullName || '');
  });

  var recentTransactions = transactions
    .slice()
    .reverse()
    .slice(0, 15)
    .map(function (tx) {
      return {
        TransactionID: String(tx.TransactionID || ''),
        MemberID: String(tx.MemberID || ''),
        MemberName: memberNameById[String(tx.MemberID)] || '',
        TransactionType: String(tx.TransactionType || ''),
        Points: toNumber_(tx.Points, 0),
        PreviousBalance: toNumber_(tx.PreviousBalance, 0),
        NewBalance: toNumber_(tx.NewBalance, 0),
        Description: String(tx.Description || ''),
        AdminID: String(tx.AdminID || ''),
        CreatedAt: String(tx.CreatedAt || ''),
      };
    });

  return {
    ok: true,
    data: {
      totalMembers: members.length,
      activeMembers: activeMembers,
      suspendedMembers: suspendedMembers,
      totalCurrentPoints: totalCurrentPoints,
      totalPointsIssued: totalPointsIssued,
      totalPointsRedeemed: totalPointsRedeemed,
      totalTransactions: transactions.length,
      activeOffersCount: activeOffersCount,
      categoryBreakdown: categoryBreakdown,
      recentTransactions: recentTransactions,
    },
  };
}

function handleAdminListMembers_(payload) {
  var search = String(payload.search || '').trim().toLowerCase();
  var statusFilter = String(payload.status || '').trim().toLowerCase();
  var categoryFilter = String(payload.category || '').trim().toLowerCase();

  var members = readObjects_(getSheet_(SHEETS.MEMBERS))
    .map(formatAdminMember_)
    .filter(function (m) {
      if (statusFilter && statusFilter !== 'all' && m.Status.toLowerCase() !== statusFilter) {
        return false;
      }
      if (categoryFilter && categoryFilter !== 'all' && m.Category.toLowerCase() !== categoryFilter) {
        return false;
      }
      if (search) {
        var haystack = [m.MemberID, m.FullName, m.Phone, m.Email, m.MembershipCard, m.Category]
          .join(' ')
          .toLowerCase();
        if (haystack.indexOf(search) === -1) return false;
      }
      return true;
    })
    .reverse();

  return { ok: true, data: members };
}

function handleAdminCreateMember_(payload, creator) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var fullName = String(payload.FullName || '').trim();
    var phone = normalizePhone_(payload.Phone || '');
    var email = String(payload.Email || '').trim();
    var address = String(payload.Address || '').trim();
    var category = String(payload.Category || 'Silver').trim() || 'Silver';
    var status = String(payload.Status || 'Active').trim() === 'Suspended' ? 'Suspended' : 'Active';
    var initialPoints = Math.max(0, Math.floor(toNumber_(payload.InitialPoints, 0)));

    if (!fullName) throw createHttpError_('Full Name is required.', 400);
    if (!phone || phone.length < 10) throw createHttpError_('Valid 10-digit mobile number is required.', 400);
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw createHttpError_('Please enter a valid email address.', 400);
    }

    var sheet = getSheet_(SHEETS.MEMBERS);
    var existing = readObjects_(sheet);

    var requestedId = String(payload.MemberID || '').trim().toUpperCase();
    var memberId = requestedId || generateNextMemberId_(existing);
    var cardNo = String(payload.MembershipCard || '').trim() || generateCardNumber_(existing);

    // Prevent duplicates
    existing.forEach(function (m) {
      if (String(m.MemberID || '').trim().toUpperCase() === memberId) {
        throw createHttpError_('Duplicate Membership ID: ' + memberId, 409);
      }
      if (String(m.MembershipCard || '').replace(/\s+/g, '') === cardNo.replace(/\s+/g, '')) {
        throw createHttpError_('Duplicate Membership Card number.', 409);
      }
      if (normalizePhone_(m.Phone) === phone) {
        throw createHttpError_('A member with this mobile number already exists (' + m.MemberID + ').', 409);
      }
    });

    var now = nowIso_();
    sheet.appendRow([
      sanitizeCell_(memberId),
      sanitizeCell_(fullName),
      sanitizeCell_(phone),
      sanitizeCell_(email),
      sanitizeCell_(address),
      sanitizeCell_(cardNo),
      sanitizeCell_(category),
      initialPoints,
      status,
      now,
      now,
    ]);

    if (initialPoints > 0) {
      var txSheet = getSheet_(SHEETS.TRANSACTIONS);
      var txId = generateTransactionId_();
      txSheet.appendRow([
        txId,
        memberId,
        'EARN',
        initialPoints,
        0,
        initialPoints,
        sanitizeCell_(String(payload.OpeningNote || 'Welcome opening balance')),
        creator.AdminID,
        now,
      ]);
    }

    return {
      ok: true,
      data: {
        MemberID: memberId,
        FullName: fullName,
        Phone: phone,
        Email: email,
        Address: address,
        MembershipCard: cardNo,
        Category: category,
        TotalPoints: initialPoints,
        Status: status,
        CreatedAt: now,
        UpdatedAt: now,
      },
    };
  } finally {
    lock.releaseLock();
  }
}

function handleAdminUpdateMember_(payload) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var memberId = String(payload.MemberID || '').trim().toUpperCase();
    if (!memberId) throw createHttpError_('MemberID is required.', 400);

    var sheet = getSheet_(SHEETS.MEMBERS);
    var values = sheet.getDataRange().getValues();
    var headers = values[0];
    var col = indexMap_(headers);
    var rowIdx = -1;

    for (var i = 1; i < values.length; i++) {
      if (String(values[i][col.MemberID] || '').trim().toUpperCase() === memberId) {
        rowIdx = i;
        break;
      }
    }
    if (rowIdx === -1) throw createHttpError_('Member not found: ' + memberId, 404);

    var current = values[rowIdx];
    var fullName = payload.FullName !== undefined ? String(payload.FullName).trim() : String(current[col.FullName]);
    var phone = payload.Phone !== undefined ? normalizePhone_(payload.Phone) : normalizePhone_(current[col.Phone]);
    var email = payload.Email !== undefined ? String(payload.Email).trim() : String(current[col.Email]);
    var address = payload.Address !== undefined ? String(payload.Address).trim() : String(current[col.Address]);
    var category = payload.Category !== undefined ? String(payload.Category).trim() : String(current[col.Category]);
    var status = payload.Status !== undefined
      ? (String(payload.Status).trim() === 'Suspended' ? 'Suspended' : 'Active')
      : String(current[col.Status]);

    if (!fullName) throw createHttpError_('Full Name is required.', 400);
    if (!phone || phone.length < 10) throw createHttpError_('Valid 10-digit mobile number is required.', 400);
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw createHttpError_('Please enter a valid email address.', 400);
    }

    // Check duplicate phone against other rows
    for (var j = 1; j < values.length; j++) {
      if (j === rowIdx) continue;
      if (normalizePhone_(values[j][col.Phone]) === phone) {
        throw createHttpError_('Mobile number already assigned to ' + values[j][col.MemberID], 409);
      }
    }

    var now = nowIso_();
    var sheetRow = rowIdx + 1;
    sheet.getRange(sheetRow, col.FullName + 1).setValue(sanitizeCell_(fullName));
    sheet.getRange(sheetRow, col.Phone + 1).setValue(sanitizeCell_(phone));
    sheet.getRange(sheetRow, col.Email + 1).setValue(sanitizeCell_(email));
    sheet.getRange(sheetRow, col.Address + 1).setValue(sanitizeCell_(address));
    sheet.getRange(sheetRow, col.Category + 1).setValue(sanitizeCell_(category));
    sheet.getRange(sheetRow, col.Status + 1).setValue(status);
    sheet.getRange(sheetRow, col.UpdatedAt + 1).setValue(now);

    return {
      ok: true,
      data: {
        MemberID: String(current[col.MemberID]),
        FullName: fullName,
        Phone: phone,
        Email: email,
        Address: address,
        MembershipCard: String(current[col.MembershipCard]),
        Category: category,
        TotalPoints: toNumber_(current[col.TotalPoints], 0),
        Status: status,
        CreatedAt: String(current[col.CreatedAt]),
        UpdatedAt: now,
      },
    };
  } finally {
    lock.releaseLock();
  }
}

function handleAdminSetMemberStatus_(payload) {
  var status = String(payload.Status || '').trim() === 'Suspended' ? 'Suspended' : 'Active';
  return handleAdminUpdateMember_({
    MemberID: payload.MemberID,
    Status: status,
  });
}

/**
 * ATOMIC points update guarded by LockService.
 * Strictly prevents negative balances and records every change in POINTS_TRANSACTIONS.
 */
function handleAdminAdjustPoints_(payload, actor) {
  var memberId = String(payload.MemberID || '').trim().toUpperCase();
  var txType = String(payload.TransactionType || '').trim().toUpperCase();
  var rawPoints = Number(payload.Points);
  var description = String(payload.Description || '').trim();

  var allowedTypes = ['EARN', 'REDEEM', 'ADJUST_ADD', 'ADJUST_DEDUCT'];
  if (!memberId) throw createHttpError_('MemberID is required.', 400);
  if (allowedTypes.indexOf(txType) === -1) {
    throw createHttpError_('Invalid TransactionType. Use EARN, REDEEM, ADJUST_ADD, or ADJUST_DEDUCT.', 400);
  }
  if (!isFinite(rawPoints) || rawPoints <= 0 || Math.floor(rawPoints) !== rawPoints) {
    throw createHttpError_('Points must be a positive whole number.', 400);
  }
  if (rawPoints > 1000000) {
    throw createHttpError_('Single transaction exceeds maximum allowed limit (1,000,000 points).', 400);
  }

  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var sheet = getSheet_(SHEETS.MEMBERS);
    var values = sheet.getDataRange().getValues();
    var col = indexMap_(values[0]);
    var rowIdx = -1;

    for (var i = 1; i < values.length; i++) {
      if (String(values[i][col.MemberID] || '').trim().toUpperCase() === memberId) {
        rowIdx = i;
        break;
      }
    }
    if (rowIdx === -1) throw createHttpError_('Member not found: ' + memberId, 404);

    var memberStatus = String(values[rowIdx][col.Status] || '').trim();
    if (memberStatus.toLowerCase() === 'suspended' && (txType === 'EARN' || txType === 'REDEEM')) {
      throw createHttpError_('Cannot earn or redeem points for a suspended member. Activate the member first.', 400);
    }

    var previousBalance = toNumber_(values[rowIdx][col.TotalPoints], 0);
    var isCredit = txType === 'EARN' || txType === 'ADJUST_ADD';
    var newBalance = isCredit ? previousBalance + rawPoints : previousBalance - rawPoints;

    if (newBalance < 0) {
      throw createHttpError_(
        'Insufficient points balance. Available: ' + previousBalance + ' pts, requested deduction: ' + rawPoints + ' pts.',
        400
      );
    }

    var now = nowIso_();
    var sheetRow = rowIdx + 1;
    sheet.getRange(sheetRow, col.TotalPoints + 1).setValue(newBalance);
    sheet.getRange(sheetRow, col.UpdatedAt + 1).setValue(now);

    var txSheet = getSheet_(SHEETS.TRANSACTIONS);
    var txId = generateTransactionId_();
    var note = description || defaultTxNote_(txType, rawPoints);

    txSheet.appendRow([
      txId,
      memberId,
      txType,
      rawPoints,
      previousBalance,
      newBalance,
      sanitizeCell_(note),
      actor.AdminID,
      now,
    ]);

    SpreadsheetApp.flush();

    return {
      ok: true,
      data: {
        member: {
          MemberID: String(values[rowIdx][col.MemberID]),
          FullName: String(values[rowIdx][col.FullName]),
          Phone: String(values[rowIdx][col.Phone]),
          Email: String(values[rowIdx][col.Email]),
          Address: String(values[rowIdx][col.Address]),
          MembershipCard: String(values[rowIdx][col.MembershipCard]),
          Category: String(values[rowIdx][col.Category]),
          TotalPoints: newBalance,
          Status: memberStatus,
          CreatedAt: String(values[rowIdx][col.CreatedAt]),
          UpdatedAt: now,
        },
        transaction: {
          TransactionID: txId,
          MemberID: memberId,
          TransactionType: txType,
          Points: rawPoints,
          PreviousBalance: previousBalance,
          NewBalance: newBalance,
          Description: note,
          AdminID: actor.AdminID,
          CreatedAt: now,
        },
      },
    };
  } finally {
    lock.releaseLock();
  }
}

function handleAdminListTransactions_(payload) {
  var memberFilter = String(payload.memberId || '').trim().toUpperCase();
  var typeFilter = String(payload.type || '').trim().toUpperCase();
  var limit = clampInt_(payload.limit, 1, 500, 150);

  var members = readObjects_(getSheet_(SHEETS.MEMBERS));
  var nameMap = {};
  members.forEach(function (m) {
    nameMap[String(m.MemberID).toUpperCase()] = String(m.FullName || '');
  });

  var rows = readObjects_(getSheet_(SHEETS.TRANSACTIONS))
    .filter(function (tx) {
      if (memberFilter && String(tx.MemberID || '').trim().toUpperCase() !== memberFilter) return false;
      if (typeFilter && typeFilter !== 'ALL' && String(tx.TransactionType || '').trim().toUpperCase() !== typeFilter) return false;
      return true;
    })
    .reverse()
    .slice(0, limit)
    .map(function (tx) {
      var mid = String(tx.MemberID || '');
      return {
        TransactionID: String(tx.TransactionID || ''),
        MemberID: mid,
        MemberName: nameMap[mid.toUpperCase()] || '',
        TransactionType: String(tx.TransactionType || ''),
        Points: toNumber_(tx.Points, 0),
        PreviousBalance: toNumber_(tx.PreviousBalance, 0),
        NewBalance: toNumber_(tx.NewBalance, 0),
        Description: String(tx.Description || ''),
        AdminID: String(tx.AdminID || ''),
        CreatedAt: String(tx.CreatedAt || ''),
      };
    });

  return { ok: true, data: rows };
}

function handleAdminListOffers_() {
  var rows = readObjects_(getSheet_(SHEETS.OFFERS)).map(function (row) {
    return {
      OfferID: String(row.OfferID || ''),
      Title: String(row.Title || ''),
      Description: String(row.Description || ''),
      PointsRequired: toNumber_(row.PointsRequired, 0),
      Status: String(row.Status || 'Active'),
      CreatedAt: String(row.CreatedAt || ''),
    };
  });
  return { ok: true, data: rows.reverse() };
}

function handleAdminCreateOffer_(payload) {
  var title = String(payload.Title || '').trim();
  var description = String(payload.Description || '').trim();
  var pts = Math.max(0, Math.floor(toNumber_(payload.PointsRequired, 0)));
  var status = String(payload.Status || 'Active').trim() === 'Inactive' ? 'Inactive' : 'Active';

  if (!title) throw createHttpError_('Offer title is required.', 400);
  if (!description) throw createHttpError_('Offer description is required.', 400);

  var sheet = getSheet_(SHEETS.OFFERS);
  var offerId = generateNextId_(sheet, 'OfferID', 'OFR-', 3);
  var now = nowIso_();

  sheet.appendRow([offerId, sanitizeCell_(title), sanitizeCell_(description), pts, status, now]);

  return {
    ok: true,
    data: {
      OfferID: offerId,
      Title: title,
      Description: description,
      PointsRequired: pts,
      Status: status,
      CreatedAt: now,
    },
  };
}

function handleAdminUpdateOffer_(payload) {
  var offerId = String(payload.OfferID || '').trim().toUpperCase();
  if (!offerId) throw createHttpError_('OfferID is required.', 400);

  var sheet = getSheet_(SHEETS.OFFERS);
  var values = sheet.getDataRange().getValues();
  var col = indexMap_(values[0]);
  var rowIdx = -1;

  for (var i = 1; i < values.length; i++) {
    if (String(values[i][col.OfferID] || '').trim().toUpperCase() === offerId) {
      rowIdx = i;
      break;
    }
  }
  if (rowIdx === -1) throw createHttpError_('Offer not found: ' + offerId, 404);

  var cur = values[rowIdx];
  var title = payload.Title !== undefined ? String(payload.Title).trim() : String(cur[col.Title]);
  var desc = payload.Description !== undefined ? String(payload.Description).trim() : String(cur[col.Description]);
  var pts = payload.PointsRequired !== undefined ? Math.max(0, Math.floor(toNumber_(payload.PointsRequired, 0))) : toNumber_(cur[col.PointsRequired], 0);
  var status = payload.Status !== undefined ? (String(payload.Status).trim() === 'Inactive' ? 'Inactive' : 'Active') : String(cur[col.Status]);

  if (!title) throw createHttpError_('Offer title is required.', 400);

  var r = rowIdx + 1;
  sheet.getRange(r, col.Title + 1).setValue(sanitizeCell_(title));
  sheet.getRange(r, col.Description + 1).setValue(sanitizeCell_(desc));
  sheet.getRange(r, col.PointsRequired + 1).setValue(pts);
  sheet.getRange(r, col.Status + 1).setValue(status);

  return {
    ok: true,
    data: {
      OfferID: String(cur[col.OfferID]),
      Title: title,
      Description: desc,
      PointsRequired: pts,
      Status: status,
      CreatedAt: String(cur[col.CreatedAt]),
    },
  };
}

function handleAdminDeleteOffer_(payload) {
  var offerId = String(payload.OfferID || '').trim().toUpperCase();
  if (!offerId) throw createHttpError_('OfferID is required.', 400);

  var sheet = getSheet_(SHEETS.OFFERS);
  var values = sheet.getDataRange().getValues();
  var col = indexMap_(values[0]);

  for (var i = 1; i < values.length; i++) {
    if (String(values[i][col.OfferID] || '').trim().toUpperCase() === offerId) {
      sheet.deleteRow(i + 1);
      return { ok: true, data: { deleted: true, OfferID: offerId } };
    }
  }
  throw createHttpError_('Offer not found: ' + offerId, 404);
}

function handleAdminGetSettings_() {
  return { ok: true, data: getSettingsMap_() };
}

function handleAdminSaveSettings_(payload) {
  var updates = payload.settings || {};
  if (typeof updates !== 'object' || Array.isArray(updates)) {
    throw createHttpError_('Invalid settings payload.', 400);
  }

  var allowedKeys = Object.keys(DEFAULT_SETTINGS);
  var sheet = getSheet_(SHEETS.SETTINGS);
  var values = sheet.getDataRange().getValues();
  var rowByKey = {};
  for (var i = 1; i < values.length; i++) {
    rowByKey[String(values[i][0]).trim()] = i + 1;
  }

  Object.keys(updates).forEach(function (key) {
    if (allowedKeys.indexOf(key) === -1) return;
    var val = updates[key];
    if (key === 'membership_categories' && typeof val !== 'string') {
      val = JSON.stringify(val);
    }
    var safeVal = key === 'membership_categories' ? String(val) : sanitizeCell_(String(val));
    if (rowByKey[key]) {
      sheet.getRange(rowByKey[key], 2).setValue(safeVal);
    } else {
      sheet.appendRow([key, safeVal]);
    }
  });

  return { ok: true, data: getSettingsMap_() };
}

// ============================================================================
// UTILITIES
// ============================================================================

function getSheet_(name) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ensureSheet_(ss, name, HEADERS[name]);
  }
  return sheet;
}

function ensureSheet_(ss, name, headers) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
    var headerRange = sheet.getRange(1, 1, 1, headers.length);
    headerRange.setFontWeight('bold');
    headerRange.setBackground('#0B132B');
    headerRange.setFontColor('#F3D982');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function readObjects_(sheet) {
  var data = sheet.getDataRange().getValues();
  if (data.length <= 1) return [];
  var headers = data[0];
  var out = [];
  for (var r = 1; r < data.length; r++) {
    var row = data[r];
    if (row.every(function (cell) { return cell === '' || cell === null; })) continue;
    var obj = {};
    for (var c = 0; c < headers.length; c++) {
      var val = row[c];
      if (val instanceof Date) val = val.toISOString();
      obj[String(headers[c]).trim()] = val;
    }
    out.push(obj);
  }
  return out;
}

function getSettingsMap_() {
  var sheet = getSheet_(SHEETS.SETTINGS);
  var rows = readObjects_(sheet);
  var map = {};
  rows.forEach(function (r) {
    var key = String(r.SettingKey || '').trim();
    if (key) map[key] = String(r.SettingValue !== undefined ? r.SettingValue : '');
  });
  return map;
}

function getAdminById_(adminId) {
  var admins = readObjects_(getSheet_(SHEETS.ADMINS));
  for (var i = 0; i < admins.length; i++) {
    if (String(admins[i].AdminID || '').trim() === String(adminId || '').trim()) {
      return {
        AdminID: String(admins[i].AdminID || ''),
        Email: String(admins[i].Email || ''),
        Name: String(admins[i].Name || ''),
        Role: String(admins[i].Role || 'Admin'),
        Status: String(admins[i].Status || 'Active'),
      };
    }
  }
  return null;
}

function formatAdminMember_(m) {
  return {
    MemberID: String(m.MemberID || ''),
    FullName: String(m.FullName || ''),
    Phone: String(m.Phone || ''),
    Email: String(m.Email || ''),
    Address: String(m.Address || ''),
    MembershipCard: String(m.MembershipCard || ''),
    Category: String(m.Category || 'Silver'),
    TotalPoints: toNumber_(m.TotalPoints, 0),
    Status: String(m.Status || 'Active'),
    CreatedAt: String(m.CreatedAt || ''),
    UpdatedAt: String(m.UpdatedAt || ''),
  };
}

function parseCategories_(rawJson) {
  try {
    var parsed = JSON.parse(rawJson || '[]');
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
  } catch (e) {
    // fallback to defaults
  }
  return DEFAULT_CATEGORIES;
}

function generateNextMemberId_(existingMembers) {
  var year = new Date().getFullYear();
  var prefix = 'SSX-' + year + '-';
  var maxNum = 0;
  existingMembers.forEach(function (m) {
    var id = String(m.MemberID || '').toUpperCase();
    if (id.indexOf(prefix) === 0) {
      var n = parseInt(id.slice(prefix.length), 10);
      if (!isNaN(n) && n > maxNum) maxNum = n;
    }
  });
  return prefix + pad_(maxNum + 1, 4);
}

function generateCardNumber_(existingMembers) {
  var used = {};
  existingMembers.forEach(function (m) {
    used[String(m.MembershipCard || '').replace(/\s+/g, '')] = true;
  });
  for (var attempt = 0; attempt < 25; attempt++) {
    var block1 = '7094';
    var block2 = pad_(Math.floor(Math.random() * 10000), 4);
    var block3 = pad_(Math.floor(Math.random() * 10000), 4);
    var block4 = pad_(Math.floor(Math.random() * 10000), 4);
    var raw = block1 + block2 + block3 + block4;
    if (!used[raw]) {
      return block1 + ' ' + block2 + ' ' + block3 + ' ' + block4;
    }
  }
  return '7094 ' + String(Date.now()).slice(-12).replace(/(\d{4})(\d{4})(\d{4})/, '$1 $2 $3');
}

function generateTransactionId_() {
  var ts = Utilities.formatDate(new Date(), 'Asia/Kolkata', 'yyyyMMddHHmmss');
  var rand = Math.floor(1000 + Math.random() * 9000);
  return 'TXN-' + ts + '-' + rand;
}

function generateNextId_(sheet, colName, prefix, width) {
  var rows = readObjects_(sheet);
  var max = 0;
  rows.forEach(function (r) {
    var id = String(r[colName] || '');
    if (id.indexOf(prefix) === 0) {
      var num = parseInt(id.slice(prefix.length), 10);
      if (!isNaN(num) && num > max) max = num;
    }
  });
  return prefix + pad_(max + 1, width || 3);
}

function defaultTxNote_(type, pts) {
  switch (type) {
    case 'EARN':
      return 'Earned ' + pts + ' loyalty points';
    case 'REDEEM':
      return 'Redeemed ' + pts + ' loyalty points';
    case 'ADJUST_ADD':
      return 'Admin bonus adjustment (+' + pts + ' pts)';
    case 'ADJUST_DEDUCT':
      return 'Admin adjustment (-' + pts + ' pts)';
    default:
      return 'Points updated';
  }
}

function indexMap_(headers) {
  var map = {};
  for (var i = 0; i < headers.length; i++) {
    map[String(headers[i]).trim()] = i;
  }
  return map;
}

function normalizePhone_(val) {
  var digits = String(val || '').replace(/\D/g, '');
  if (digits.length > 10 && digits.indexOf('91') === 0) {
    digits = digits.slice(2);
  }
  return digits;
}

function normalizeUsername_(val) {
  return String(val || '').trim().toLowerCase();
}

function sanitizeCell_(val) {
  var s = String(val === null || val === undefined ? '' : val);
  if (/^[=+\-@\t\r]/.test(s)) {
    return "'" + s;
  }
  return s;
}

function hashPassword_(password, salt, iterations) {
  var iters = iterations || HASH_ITERATIONS;
  var digest = salt + ':' + password;
  for (var i = 0; i < iters; i++) {
    digest = sha256Hex_(digest + ':' + salt);
  }
  return digest;
}

function sha256Hex_(input) {
  var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(input), Utilities.Charset.UTF_8);
  var out = [];
  for (var i = 0; i < bytes.length; i++) {
    var v = bytes[i] < 0 ? bytes[i] + 256 : bytes[i];
    var h = v.toString(16);
    out.push(h.length === 1 ? '0' + h : h);
  }
  return out.join('');
}

function timingSafeEqual_(a, b) {
  var sa = String(a);
  var sb = String(b);
  if (sa.length !== sb.length) return false;
  var diff = 0;
  for (var i = 0; i < sa.length; i++) {
    diff |= sa.charCodeAt(i) ^ sb.charCodeAt(i);
  }
  return diff === 0;
}

function parseBody_(e) {
  if (!e || !e.postData || !e.postData.contents) {
    return (e && e.parameter) || {};
  }
  var parsed = JSON.parse(e.postData.contents);
  return parsed && typeof parsed === 'object' ? parsed : {};
}

function toNumber_(val, fallback) {
  var n = Number(val);
  return isFinite(n) ? n : (fallback || 0);
}

function clampInt_(val, min, max, fallback) {
  var n = parseInt(String(val || ''), 10);
  if (isNaN(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function pad_(n, width) {
  var s = String(n);
  while (s.length < width) s = '0' + s;
  return s;
}

function nowIso_() {
  return new Date().toISOString();
}

function createHttpError_(message, status) {
  var err = new Error(message);
  err.status = status || 400;
  return err;
}

function handleError_(err) {
  var status = err && err.status ? err.status : 500;
  var message = err && err.message ? err.message : 'Unexpected server error.';
  return jsonError_(message, status);
}

function jsonResponse_(body) {
  return ContentService
    .createTextOutput(JSON.stringify(body))
    .setMimeType(ContentService.MimeType.JSON);
}

function jsonError_(message, status) {
  return jsonResponse_({
    ok: false,
    status: status || 400,
    error: message,
  });
}
