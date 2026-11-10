import axios from 'axios';

/** Shared transport; authentication and response handling are attached separately. */
export function createHttpClient(baseURL: string) {
  const client = axios.create({
    baseURL,
    timeout: 30000,
    withCredentials: true,
    headers: { Accept: 'application/json' },
  });

  client.interceptors.request.use((config) => {
    // Let the browser generate multipart Content-Type including its boundary.
    // This also handles callers carrying a legacy JSON header on retries.
    if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
      // `false` also prevents Axios from adding its urlencoded POST default.
      config.headers.setContentType(false);
    }
    return config;
  });

  return client;
}
