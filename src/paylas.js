import * as Clipboard from 'expo-clipboard';
import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

const temiz = (ad) => String(ad).replace(/[\\/:*?"<>|\s]+/g, '_').slice(0, 80) || 'Sakul';

export const kopyala = (metin) => Clipboard.setStringAsync(metin);

const TUR = {
  json: ['application/json', 'public.json'],
  csv: ['text/csv', 'public.comma-separated-values-text'],
  xlsx: ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'org.openxmlformats.spreadsheetml.sheet'],
  ifc: ['application/octet-stream', 'public.data'],
};

// Metin (yedek, CSV, IFC) veya base64 olarak gelen dosyayı (Excel) paylaşır
export async function dosyaPaylas(ad, icerik, b64) {
  const f = new File(Paths.cache, temiz(ad));
  if (f.exists) f.delete();
  f.create();
  await f.write(b64 ? Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)) : icerik);
  const [mimeType, UTI] = TUR[ad.split('.').pop()] || TUR.ifc;
  await Sharing.shareAsync(f.uri, { mimeType, UTI, dialogTitle: 'Dosyayı paylaş' });
}

export async function pdfPaylas(ad, html) {
  const { uri } = await Print.printToFileAsync({
    html,
    width: 595,
    height: 842,
    margins: { left: 40, right: 40, top: 44, bottom: 44 },
  });
  const f = new File(Paths.cache, `${temiz(ad)}.pdf`);
  if (f.exists) f.delete();
  await new File(uri).move(f);
  await Sharing.shareAsync(f.uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: 'PDF paylaş' });
}
