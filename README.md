# Şakül: metraj ve maliyet

iPhone ve Android uygulaması (Expo 58). İnternetsiz çalışır, projeler ve fotoğraflar telefonda saklanır, sunucusu yoktur. Yalnız “Fiyatları güncelle” düğmesi internet kullanır.

- `web/` uygulamanın ekranları ve hesapları. Değiştirince `npm run web` çalıştırın.
- `App.js`, `src/` telefon tarafı: alt menü, kayıt, PDF, Excel, kopyalama.
- `docs/` mağazaların istediği gizlilik, KVKK ve koşullar sayfaları (GitHub Pages ile yayınlanır).

## Aylık fiyat listesi

`docs/fiyat.json` dosyasındaki `surum` (örn. `2027-01`), `ad` ve fiyatları değiştirip GitHub'a yükleyin. Kullanıcılar “Fiyatları güncelle” düğmesiyle yeni listeyi alır, mağaza güncellemesi gerekmez. Mağazaya göndermeden önce GitHub Pages açık olmalıdır (kaynak: `main`, klasör: `/docs`); adres `src/fiyat.js` içindedir.

## Telefona kurma (Mac, Terminal)

```
cd sakul
npm install
npx expo install --fix
npx expo-doctor
npx eas-cli@latest login
npx eas-cli@latest init
```

**iPhone (TestFlight)**

```
npx eas-cli@latest build -p ios --profile production
npx eas-cli@latest submit -p ios --latest
```

**Android (telefona doğrudan APK)**

```
npx eas-cli@latest build -p android --profile preview
```

Paket adı `com.sakul.metraj`. İlk mağaza yüklemesinden sonra değiştirilemez.

## App Store bilgileri

- Ad: `Şakül: Metraj ve Maliyet`, alt başlık: `İnşaat metraj hesaplama`, kategori: İş
- Anahtar kelimeler: `metraj,inşaat,maliyet,keşif,sıva,beton,demir,kalıp,müteahhit,teklif,poz,hakediş`
- App Privacy: **Veri toplanmıyor**
- İnceleme notu: Üyelik gerekmez. Uygulama internetsiz çalışır (yalnız isteğe bağlı fiyat listesi indirilir); hesaplama, DXF/IFC inceleme, PDF teklif ve Excel paylaşımı telefonda yapılır.
- Gizlilik adresi: GitHub Pages açıldıktan sonra `https://fztg2h6ztt-debug.github.io/sakul/gizlilik.html`
