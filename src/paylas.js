import * as Clipboard from 'expo-clipboard';
import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

const temiz = (ad) => String(ad).replace(/[\\/:*?"<>|\s]+/g, '_').slice(0, 80) || 'Sakul';

export const kopyala = (metin) => Clipboard.setStringAsync(metin);

// Excel'in açtığı CSV veya yedek/fiyat (JSON) dosyası
export async function dosyaPaylas(ad, icerik) {
  const f = new File(Paths.cache, temiz(ad));
  if (f.exists) f.delete();
  f.create();
  await f.write(icerik);
  await Sharing.shareAsync(f.uri, /\.json$/.test(ad)
    ? { mimeType: 'application/json', UTI: 'public.json', dialogTitle: 'Dosyayı kaydet' }
    : { mimeType: 'text/csv', UTI: 'public.comma-separated-values-text', dialogTitle: 'Paylaş' });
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
