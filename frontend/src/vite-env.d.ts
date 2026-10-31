/// <reference types="vite/client" />

interface ImportMetaEnv {
  // DEMO AUTH: Xóa khi đã tích hợp API thật.
  readonly VITE_ENABLE_DEMO_AUTH?: string;
  readonly VITE_API_URL?: string;
}
