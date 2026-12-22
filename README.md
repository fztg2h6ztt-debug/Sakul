# Şakül: metraj ve maliyet

iPhone ve Android uygulaması (Expo 58). İnternetsiz çalışır, projeler ve fotoğraflar telefonda saklanır, sunucusu yoktur. Yalnız “Fiyatları güncelle” düğmesi internet kullanır.

- `web/` uygulamanın ekranları ve hesapları. Değiştirince `npm run web` çalıştırın.
- `web/oku.js` çizimden okuma (donatı, hasır, beton, duvar, minha, mahal), Excel ve IFC yazma.
- `App.js`, `src/` telefon tarafı: alt menü, kayıt, PDF, Excel, kopyalama.
- `docs/` mağazaların istediği gizlilik, KVKK ve koşullar sayfaları (uygulamanın içinde de var).

## Aylık fiyat listesi

`docs/fiyat.json` dosyasındaki `surum` (örn. `2027-01`), `ad` ve fiyatları değiştirip GitHub'a yükleyin. Kullanıcılar “Fiyatları güncelle” düğmesiyle yeni listeyi alır, mağaza güncellemesi gerekmez. Depo Public kalmalı ve adı değişmemelidir; adres `src/fiyat.js` içindedir.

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
- İnceleme notu: Üyelik gerekmez. Uygulama internetsiz çalışır (yalnız isteğe bağlı fiyat listesi indirilir); hesaplama, DXF çizimden metraj okuma, IFC inceleme, PDF ve Excel raporları telefonda yapılır.
- Gizlilik adresi: mağazaya gönderirken herkese açık bir bağlantı gerekir (`docs/gizlilik.html` metni)
