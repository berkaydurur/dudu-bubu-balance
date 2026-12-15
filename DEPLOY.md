# Dudu & Bubu Balance — Yayınlama Mimarisi, Platformlar ve Akış

Bu doküman **Dudu & Bubu Balance** uygulamasının canlıya alınan tüm platformlarını, uçtan uca veri akışını ve güncelleme sürecini özetler.

---

## 1. Platformlar ve Canlı Adresler

| Katman | Platform | Görevi | Canlı Adres / Detay | Plan |
| :--- | :--- | :--- | :--- | :--- |
| **Kaynak Kod & CI/CD** | **GitHub** | Kod barındırma ve otomatik tetikleme | `https://github.com/berkaydurur/dudu-bubu-balance` (`main`) | Ücretsiz |
| **Frontend (Web & PWA)** | **Vercel** | Expo Web üretim paketi (`dist/`) | `https://dudu-bubu-balance.vercel.app/` | Ücretsiz (Hobby) |
| **Backend API** | **Render** | Node.js HTTP API (`server/src/server.js`) | `https://dudu-bubu-balance-api.onrender.com` | Ücretsiz (Free) |
| **Veritabanı** | **Neon** | PostgreSQL 16 (`neondb`, AWS Frankfurt `eu-central-1`) | Proje: `dudu-bubu-balance` | Ücretsiz (Free) |

---

## 2. Sistem ve Veri Akışı

```mermaid
flowchart LR
    U["Telefon (PWA) / Tarayici"] -->|"HTTPS"| V["Vercel\ndudu-bubu-balance.vercel.app"]
    U -->|"fetch + x-pair-code"| R["Render API\ndudu-bubu-balance-api.onrender.com"]
    R -->|"pg Pool (SSL, max: 5)"| N["Neon PostgreSQL 16\nAWS Frankfurt (eu-central-1)"]
    G["GitHub (main)"] -->|"Auto Deploy (vercel.json)"| V
    G -->|"Auto Deploy (render.yaml)"| R
```

### İstek ve Senkronizasyon Akışı
1. **Uygulama Açılışı:** Kullanıcı `https://dudu-bubu-balance.vercel.app/` adresini açtığında tarayıcı `EXPO_PUBLIC_API_URL` üzerinden Render API'ye `GET /api/sync` isteği atar (`x-pair-code` header'ı ile, varsayılan `BUBU-7429`).
2. **Çift İzolasyonu (Multi-Couple):** Render API, `x-pair-code` değerine göre Neon PostgreSQL'deki `couples` tablosundan ilgili çifti bulur (yeni bir kod girildiyse otomatik yeni kayıt açar) ve yalnızca o çifte ait `cards`, `transactions`, `savings_goals`, `goal_history`, `category_budgets` ve `settlements` verilerini döner.
3. **Atomik İşlemler:**
   - **Taksitli Harcama (`POST /api/transactions`):** Taksit sayısına göre gelecek aylara bölünmüş kayıtlar oluşturulur ve toplam tutar tek seferde bağlı kartın `current_debt` alanına eklenir.
   - **Düzenleme / Silme (`PUT` / `DELETE /api/transactions/:id`):** İşlem güncellendiğinde veya silindiğinde bağlı kart borcu otomatik geri alınır/düzeltilir.
   - **Kumbara Katkısı (`POST /api/goals/:id/contribute`):** `savings_goals`, `goal_history` ve `transactions` tabloları tek SQL transaction içinde güncellenir.

---

## 3. Ortam Değişkenleri

### Frontend (Vercel)
- `EXPO_PUBLIC_API_URL`: `https://dudu-bubu-balance-api.onrender.com`

### Backend (Render)
- `DATABASE_URL`: Neon PostgreSQL bağlantı adresi (`sslmode=require`)
- `PORT`: `3001`

---

## 4. Telefona Uygulama Gibi Kurma (PWA) & Paylaşma

- **iPhone (Safari):** `https://dudu-bubu-balance.vercel.app/` adresini açın → **Paylaş** → **Ana Ekrana Ekle**.
- **Android (Chrome):** Linki açın → Sağ üst menü → **Ana Ekrana Ekle / Uygulamayı Yükle**.
- **Arkadaş Çevresiyle Paylaşım:**
  - Sağ üstteki **Ayarlar** simgesinden **Partner Kodunu Girin** alanına özel bir kod (ör. `CAN-EDA-26`) yazılarak izole bir ortak bütçe açılabilir.
  - Aynı kodu giren iki cihaz anlık olarak aynı veritabanını paylaşır.

---

## 5. Güncelleme ve Geliştirme Akışı

### Yerel Geliştirme (Local)
- **Local PostgreSQL:** `postgresql://localhost:5432/dudu_bubu_balance`
- **Local API:** `cd server && npm start` (`http://localhost:3001`)
- **Local Frontend:** `npm start` (`http://localhost:8081`)

### Canlıyı Güncelleme (CI/CD)
`main` dalına yapılan her push hem **Render API**'yi hem de **Vercel Web PWA**'yı otomatik olarak günceller:

```bash
git add .
git commit -m "Yeni özellik veya düzeltme"
git push origin main
```

> **Not (Render Free Plan):** 15 dakika boyunca trafik olmazsa Render servisi uyku moduna geçer; uzun aradan sonraki ilk istekte uyanması ~20–30 saniye sürebilir.

---

## 6. İleride Kendi Sunucunuza (Oracle VPS) Taşımak İsterseniz
Sunucusuz kurulum yerine kendi Oracle Cloud Free VPS'inize geçmek isterseniz [`server/vps/setup-oracle-vps.md`](server/vps/setup-oracle-vps.md) ve [`server/vps/postgresql-lowmem.conf`](server/vps/postgresql-lowmem.conf) dosyalarından faydalanabilirsiniz.
