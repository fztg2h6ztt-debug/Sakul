import { Directory, File, Paths } from 'expo-file-system';

// Projeler telefonda iki dosyada tutulur: biri yazılırken bozulursa diğeri okunur.
const ana = () => new File(Paths.document, 'sakul.json');
const yedek = () => new File(Paths.document, 'sakul-yedek.json');

let sira = Promise.resolve();
const sirala = (is) => {
  const p = sira.then(is);
  sira = p.catch(() => {});
  return p;
};

const dosyaOku = async (f) => {
  try {
    if (!f.exists) return null;
    const v = await f.text();
    return Array.isArray(JSON.parse(v)?.projects) ? v : null;
  } catch {
    return null;
  }
};

const dosyaYaz = async (f, v) => {
  if (!f.exists) f.create();
  await f.write(v);
};

export const oku = async () => (await dosyaOku(ana())) ?? (await dosyaOku(yedek()));

export const yaz = (v) =>
  sirala(async () => {
    await dosyaYaz(yedek(), v);
    await dosyaYaz(ana(), v);
  });

export const sil = () =>
  sirala(async () => {
    for (const f of [ana(), yedek()]) if (f.exists) f.delete();
    const d = klasor();
    if (d.exists) d.delete();
  });

// Şantiye fotoğrafları: projelerden ayrı bir klasörde, her biri kendi dosyasında
const klasor = () => new Directory(Paths.document, 'foto');
const gecerli = (id) => /^[\w-]{1,40}$/.test(id);
const foto = (id) => new File(klasor(), `${id}.txt`);

export const fotoYaz = (id, v) =>
  sirala(async () => {
    if (!gecerli(id)) throw new Error('foto');
    if (!klasor().exists) klasor().create();
    await dosyaYaz(foto(id), v);
  });

export const fotoOku = async (id) => {
  if (!gecerli(id) || !foto(id).exists) return null;
  return foto(id).text();
};

// Artık hiçbir projede olmayan fotoğrafları siler
export const fotoTemizle = (ids) =>
  sirala(async () => {
    const d = klasor();
    if (!d.exists) return;
    const kalan = new Set(ids.map((x) => `${x}.txt`));
    for (const f of await d.list()) if (!kalan.has(f.name)) f.delete();
  });
