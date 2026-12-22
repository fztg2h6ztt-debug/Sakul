import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, BackHandler, Keyboard, Linking, Platform, Pressable, StyleSheet, Text, useColorScheme, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import { WebView } from 'react-native-webview';
import * as SplashScreen from 'expo-splash-screen';

import html from './src/web';
import { fotoOku, fotoTemizle, fotoYaz, oku, sil, yaz } from './src/kayit';
import { fiyatIndir } from './src/fiyat';
import { dosyaPaylas, kopyala, pdfPaylas } from './src/paylas';

SplashScreen.preventAutoHideAsync();

const ADRES = 'https://sakul.local/';
const MAVI = '#1b2fd6';

const SEKMELER = [
  { k: 'ana', ad: 'Ana sayfa', d: 'M4 11 12 4l8 7v9H4zM10 20v-6h4v6' },
  { k: 'oku', ad: 'Çizim', d: 'M3 5h18v13H3zM7 10h6M7 14h9' },
  { k: 'rapor', ad: 'Raporlar', d: 'M5 3h10l4 4v14H5zM9 17v-3M12 17v-6M15 17v-4' },
  { k: 'ayar', ad: 'Ayarlar', d: 'M4 7h9m4 0h3M4 17h3m4 0h9', c: [[15, 7], [9, 17]] },
];

function Ekran() {
  const kenar = useSafeAreaInsets();
  const koyu = useColorScheme() === 'dark';
  const web = useRef(null);
  const son = useRef(null); // telefondaki en son kayıt
  const [veri, setVeri] = useState(undefined);
  const [sayac, setSayac] = useState(0);
  const [sekme, setSekme] = useState('ana');
  const [hazir, setHazir] = useState(false);
  const [pencere, setPencere] = useState('');

  useEffect(() => {
    oku().then((v) => {
      son.current = v;
      setVeri(v);
    });
  }, []);

  const js = useCallback((kod) => web.current?.injectJavaScript(`${kod};true;`), []);

  useEffect(() => {
    const b = BackHandler.addEventListener('hardwareBackPress', () => {
      js('window.Sakul&&Sakul.geri()');
      return true;
    });
    return () => b.remove();
  }, [js]);

  const mesaj = useCallback(
    async (olay) => {
      let m;
      try {
        m = JSON.parse(olay.nativeEvent.data);
      } catch {
        return;
      }
      const uyar = (metin) => js(`window.Sakul&&Sakul.toast(${JSON.stringify(metin)})`);
      try {
        switch (m.t) {
          case 'save':
            son.current = m.v;
            await yaz(m.v);
            break;
          case 'wipe':
            son.current = null;
            await sil();
            break;
          case 'tab':
            setSekme(m.v);
            break;
          case 'ready':
            setHazir(true);
            break;
          case 'modal':
            setPencere(m.v);
            break;
          case 'copy':
            await kopyala(m.v);
            break;
          case 'file':
            await dosyaPaylas(m.name, m.v, m.b64);
            break;
          case 'pdf':
            await pdfPaylas(m.name, m.v);
            break;
          case 'fkoy':
            try {
              await fotoYaz(m.id, m.v);
              js(`window.Sakul&&Sakul.cvp(${JSON.stringify(m.n)},true)`);
            } catch {
              js(`window.Sakul&&Sakul.cvp(${JSON.stringify(m.n)},null)`);
            }
            break;
          case 'fal': {
            const v = await fotoOku(m.id).catch(() => null);
            js(`window.Sakul&&Sakul.cvp(${JSON.stringify(m.n)},${JSON.stringify(v)})`);
            break;
          }
          case 'ftem':
            await fotoTemizle(m.ids).catch(() => {});
            break;
          case 'fiyat':
            try {
              const v = JSON.stringify(await fiyatIndir()).replace(/\u2028|\u2029/g, '');
              js(`window.Sakul&&Sakul.fiyat(${v})`);
            } catch {
              uyar('Liste şu an alınamadı. İnternetinizi kontrol edin veya fiyat dosyası yükleyin.');
            }
            break;
          case 'cik':
            BackHandler.exitApp();
            break;
        }
      } catch {
        if (m.t === 'save') Alert.alert('Kaydedilemedi', 'Telefonda boş yer kalmamış olabilir. Yer açıp yeniden deneyin.');
        else uyar(m.t === 'pdf' ? 'PDF oluşturulamadı. Yeniden deneyin.' : 'İşlem tamamlanamadı. Yeniden deneyin.');
      }
    },
    [js]
  );

  // Sayfa yeniden kurulursa (bellek azalması gibi) en son kayıtla açılır
  const once = useMemo(
    () => (veri === undefined ? '' : `window.__S=${JSON.stringify(son.current ?? 'null').replace(/\u2028|\u2029/g, '')};true;`),
    [veri, sayac]
  );
  const kaynak = useMemo(() => ({ html, baseUrl: ADRES }), []);
  const yenile = useCallback(() => {
    setHazir(false);
    setSekme('ana');
    setPencere('');
    setSayac((n) => n + 1);
  }, []);

  if (veri === undefined) return <View style={[s.tam, { backgroundColor: MAVI }]} />;

  const ust = !hazir || pencere === 'full' ? MAVI : koyu ? '#1626a8' : MAVI;
  const renk = koyu
    ? { zemin: '#0b0f26', cizgi: '#333c6b', secili: '#9db0ff', diger: '#aab2d6' }
    : { zemin: '#ffffff', cizgi: '#ccd2ea', secili: MAVI, diger: '#555c7d' };
  const menu = hazir && pencere !== 'full';

  return (
    <View style={[s.tam, { backgroundColor: ust, paddingTop: kenar.top }]}>
      <StatusBar style="light" />
      <WebView
        key={sayac}
        ref={web}
        source={kaynak}
        originWhitelist={['*']}
        injectedJavaScriptBeforeContentLoaded={once}
        onMessage={mesaj}
        onLoadEnd={() => SplashScreen.hide()}
        onContentProcessDidTerminate={yenile}
        onRenderProcessGone={yenile}
        onShouldStartLoadWithRequest={(i) => {
          if (i.url.startsWith(ADRES) || i.url.startsWith('about:') || i.url.startsWith('data:')) return true;
          if (/^https:\/\//.test(i.url)) Linking.openURL(i.url);
          return false;
        }}
        style={{ backgroundColor: ust }}
        bounces={false}
        overScrollMode="never"
        setSupportMultipleWindows={false}
        hideKeyboardAccessoryView={false}
        keyboardDisplayRequiresUserAction={false}
        textZoom={100}
      />
      {menu ? (
        <View
          accessibilityRole="tablist"
          style={[s.menu, { backgroundColor: renk.zemin, borderTopColor: renk.cizgi, paddingBottom: Math.max(kenar.bottom, 8) }]}
        >
          {SEKMELER.map((t) => {
            const on = sekme === t.k;
            const r = on ? renk.secili : renk.diger;
            return (
              <Pressable
                key={t.k}
                accessibilityRole="tab"
                accessibilityLabel={t.ad}
                accessibilityState={{ selected: on }}
                style={s.dugme}
                onPress={() => {
                  Keyboard.dismiss();
                  js(`window.Sakul&&(document.querySelector('dialog[open]')?.close(),Sakul.git('${t.k}'))`);
                }}
              >
                <Svg width={26} height={26} viewBox="0 0 24 24" fill="none" stroke={r} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round">
                  <Path d={t.d} />
                  {(t.c || []).map(([x, y]) => (
                    <Circle key={x} cx={x} cy={y} r={2} />
                  ))}
                </Svg>
                <Text allowFontScaling={false} style={[s.yazi, { color: r }]}>
                  {t.ad}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : (
        <View style={{ height: Platform.OS === 'ios' ? kenar.bottom / 2 : kenar.bottom, backgroundColor: MAVI }} />
      )}
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <Ekran />
    </SafeAreaProvider>
  );
}

const s = StyleSheet.create({
  tam: { flex: 1 },
  menu: { flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 8, paddingHorizontal: 8 },
  dugme: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 48, gap: 2 },
  yazi: { fontSize: 12, fontWeight: '600' },
});
