# Ücretsiz Bulut Yayınlama Rehberi (Sunucusuz / Küçük Çevre)

Bu rehber ile kendi sunucunuz olmadan **Dudu & Bubu Balance** uygulamasını tamamen ücretsiz servisler üzerinde yayınlayabilir, telefonunuza uygulama gibi kurabilir ve küçük bir arkadaş çevresiyle paylaşabilirsiniz.

---

## 1. Adım: Ücretsiz PostgreSQL Veritabanı (Neon.tech)

1. [neon.tech](https://neon.tech) adresinden ücretsiz hesap açın ve yeni bir proje oluşturun (ör. `dudu-bubu-balance`, bölge: Frankfurt `eu-central-1`).
2. Açılan ekrandaki **Connection String (`DATABASE_URL`)** adresini kopyalayın:
   ```
   postgresql://neondb_owner:SIFRE@ep-xxx.eu-central-1.aws.neon.tech/neondb?sslmode=require
   ```
   *(Tablolar ilk açılışta `server/src/server.js` tarafından otomatik oluşturulur; ekstra SQL çalıştırmanıza gerek yoktur.)*

---

## 2. Adım: Ücretsiz Backend API (Render.com)

Projeyi GitHub'a yükledikten sonra:

1. [render.com](https://render.com) → **New +** → **Blueprint** (veya **Web Service**) seçin ve GitHub reponuzu bağlayın.
2. Kök dizindeki `render.yaml` ayarları otomatik okunur (`rootDir: server`, `startCommand: node --max-old-space-size=128 src/server.js`).
3. **Environment Variables** bölümüne Neon'dan aldığınız `DATABASE_URL` değerini yapıştırın.
4. Deploy tamamlandığında Render size şu şekilde bir HTTPS adresi verir:
   ```
   https://dudu-bubu-balance-api.onrender.com
   ```
   Tarayıcıdan `/health` ucunu açarak `{"ok":true,"db":"postgresql"}` yanıtını doğrulayın.

---

## 3. Adım: Web & Mobil PWA Yayını (Vercel)

1. [vercel.com](https://vercel.com) → **Add New Project** → aynı GitHub reposunu seçin.
2. Kök dizindeki `vercel.json` otomatik olarak `npm run build:web` çalıştırıp `dist/` klasörünü yayınlar.
3. **Environment Variables** bölümüne şu değişkeni ekleyin:
   - **Name:** `EXPO_PUBLIC_API_URL`
   - **Value:** `https://dudu-bubu-balance-api.onrender.com` *(2. adımda aldığınız adres, sonunda `/` olmadan)*
4. **Deploy** butonuna basın. Size özel canlı link hazır:
   ```
   https://dudu-bubu-balance.vercel.app
   ```

---

## 4. Adım: Telefona Uygulama Gibi Kurma (PWA) & Paylaşma

- **iPhone (Safari):** Linki açın → Alt ortadaki **Paylaş** simgesine dokunun → **Ana Ekrana Ekle**'yi seçin.
- **Android (Chrome):** Linki açın → Sağ üst menüden **Ana Ekrana Ekle / Uygulamayı Yükle**'yi seçin.
- **Arkadaş Çevresiyle Paylaşım:**
  - Her çift sağ üstteki **Ayarlar** simgesine dokunup **Partner Kodunu Girin** alanından kendilerine özel bir kod (ör. `ALI-AYSE-26`) yazarak izole bir ortak bütçe alanı açabilir.
  - Kimse birbirinin verisini görmez; aynı kodu giren iki telefon ise anlık olarak aynı veritabanını paylaşır.
