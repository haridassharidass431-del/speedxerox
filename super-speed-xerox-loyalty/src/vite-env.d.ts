/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_GAS_API_URL?: string;
  readonly VITE_PUBLIC_SITE_URL?: string;
  readonly VITE_BRAND_PHONE?: string;
  readonly VITE_BRAND_WHATSAPP?: string;
  readonly VITE_BRAND_EMAIL?: string;
  readonly VITE_BRAND_ADDRESS?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
