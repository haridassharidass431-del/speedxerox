import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { isBackendConfigured, loyaltyApi } from '../services/api';
import type { PublicConfig } from '../types/loyalty';
import { DEFAULT_BRAND_CONFIG } from '../utils/brand';

interface PublicConfigContextValue {
  config: PublicConfig;
  backendConnected: boolean;
  loading: boolean;
  refresh: () => Promise<void>;
}

const PublicConfigContext = createContext<PublicConfigContextValue>({
  config: DEFAULT_BRAND_CONFIG,
  backendConnected: false,
  loading: false,
  refresh: async () => {},
});

export function PublicConfigProvider({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<PublicConfig>(DEFAULT_BRAND_CONFIG);
  const [loading, setLoading] = useState<boolean>(isBackendConfigured());
  const backendConnected = isBackendConfigured();

  const refresh = useCallback(async () => {
    if (!isBackendConfigured()) {
      setConfig(DEFAULT_BRAND_CONFIG);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await loyaltyApi.getPublicConfig();
      if (data) {
        setConfig({
          ...DEFAULT_BRAND_CONFIG,
          ...data,
          categories:
            Array.isArray(data.categories) && data.categories.length > 0
              ? data.categories
              : DEFAULT_BRAND_CONFIG.categories,
        });
      }
    } catch {
      // Keep default brand contact details if remote config fails temporarily
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return (
    <PublicConfigContext.Provider value={{ config, backendConnected, loading, refresh }}>
      {children}
    </PublicConfigContext.Provider>
  );
}

export function usePublicConfig(): PublicConfigContextValue {
  return useContext(PublicConfigContext);
}
