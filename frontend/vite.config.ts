import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    strictPort: false,
    // Chỉ dùng khi phát triển: trình duyệt gọi cùng origin, Vite chuyển tiếp đến backend.
    proxy: {
      '/api': {
        target: env.API_PROXY_TARGET || 'https://server.hrmss.cyou',
        changeOrigin: true,
        // Cookie có Domain của VPS cần đổi sang host localhost khi qua proxy.
        cookieDomainRewrite: '',
        configure(proxy) {
          proxy.on('proxyReq', (proxyReq, req) => {
            // Chỉ đổi Origin của request cùng origin với Vite khi phát triển.
            // Không chuyển đổi các request từ website khác thành nguồn đáng tin cậy.
            const origin = req.headers.origin;
            if (!origin || !req.headers.host) return;
            try {
              const source = new URL(origin);
              if (source.host === req.headers.host && ['http:', 'https:'].includes(source.protocol)) {
                // Tạm thời hỗ trợ Origin được backend cho phép trong lúc chuyển domain.
                proxyReq.setHeader('Origin', new URL(env.API_PROXY_ORIGIN || env.API_PROXY_TARGET || 'https://server.hrmss.cyou').origin);
              }
            } catch {
              // Giữ nguyên Origin không hợp lệ để backend tự từ chối.
            }
          });
        },
      },
    },
  },
  };
});
