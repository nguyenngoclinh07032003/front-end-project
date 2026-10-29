interface HealthResponse { status: 'ok'; service: string }

const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export async function getHealth(signal?: AbortSignal): Promise<HealthResponse> {
  const response = await fetch(`${API_URL}/api/health`, { signal });
  if (!response.ok) {
    throw new Error('API health check failed');
  }
  const data: unknown = await response.json();
  if (typeof data !== 'object' || data === null || !('status' in data) || data.status !== 'ok' || !('service' in data) || typeof data.service !== 'string') {
    throw new Error('Invalid API health response');
  }
  return { status: data.status, service: data.service };
}
