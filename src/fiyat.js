// Güncel fiyat listesi. Dosya: docs/fiyat.json (depodaki dosya doğrudan okunur)
export const FIYAT_ADRESI = 'https://raw.githubusercontent.com/fztg2h6ztt-debug/Sakul/main/docs/fiyat.json';

export async function fiyatIndir() {
  const dur = new AbortController();
  const t = setTimeout(() => dur.abort(), 15000);
  try {
    const c = await fetch(`${FIYAT_ADRESI}?g=${new Date().toISOString().slice(0, 10)}`, { signal: dur.signal });
    if (!c.ok) throw new Error(String(c.status));
    return await c.json();
  } finally {
    clearTimeout(t);
  }
}
