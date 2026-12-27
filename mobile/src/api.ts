import type { Rule, State, Catalog } from './domain';

export const host = (process.env.EXPO_PUBLIC_API_URL || '').trim().replace(/\/+$/, '');

export function client(base: string) {
  async function request<T>(path: string, method = 'GET', payload?: unknown): Promise<T> {
    const cancellation = new AbortController();
    const timeout = setTimeout(() => cancellation.abort(), 8_000);
    try {
      const response = await fetch(base + path, {
        method,
        signal: cancellation.signal,
        ...(payload
          ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }
          : {}),
      });
      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.error || 'Sunucu isteği başarısız.');
      }
      return response.status === 204 ? (undefined as T) : await response.json();
    } catch (e) {
      if (cancellation.signal.aborted) throw new Error('Sunucu yanıt vermedi.');
      if (e instanceof TypeError)
        throw new Error('API bağlantısını ve cihazın ağ ayarlarını kontrol et.');
      throw e;
    } finally {
      clearTimeout(timeout);
    }
  }
  return {
    async load(): Promise<State> {
      const [catalog, alerts] = await Promise.all([
        request<Catalog>('/api/catalog'),
        request<Rule[]>('/api/alerts'),
      ]);
      if (
        ![catalog.stores, catalog.offers, catalog.products, alerts].every(Array.isArray) ||
        !Number.isFinite(Date.parse(catalog.asOf))
      )
        throw new Error('Sunucudaki katalog okunamadı.');
      return { ...catalog, alerts };
    },
    save: ({ productId, targetCents, radiusM, enabled }: Rule) =>
      request<Rule>('/api/alerts', 'POST', { productId, targetCents, radiusM, enabled }),
    remove: (id: string) => request<void>('/api/alerts/' + encodeURIComponent(id), 'DELETE'),
  };
}
