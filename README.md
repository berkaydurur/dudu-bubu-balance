# 🐻 Dudu & Bubu Balance: Couple Budget & Money 🐼

> Kız arkadaşınızla ortak bütçenizi, harcamalarınızı, kart limitlerinizi ve düzenli birikimlerinizi takip edebileceğiniz, sevimli **Dudu & Bubu** maskotlarıyla güçlendirilmiş modern mobil finans uygulaması.

---

## ✨ Öne Çıkan Özellikler

### 1. 🐻 & 🐼 Dudu ve Bubu Maskot Entegrasyonu
- **Dinamik Duygu Motoru**: Bütçe durumunuza, birikim hedeflerinize ve ekstre faizlerinize göre anlık tepki veren, tavsiyeler fısıldayan sevimli Dudu & Bubu maskotları.
- **Yürüyen Maskot İlerleme Çubuğu**: Düzenli birikim hedeflerinize ulaştıkça Dudu ve Bubu finiş bayrağına doğru el ele yürür.
- **Partner Profilleri**: Berkay (Dudu 🐼) ve Sultan (Bubu 🐻) özelleştirilebilir çift profilleri, beraberlik gün sayacı (`Birlikte 480. Gün ✨`).

### 2. 📑 Akıllı Ekstre OCR & Dönem Tarih Filtresi
- **Türkiye Popüler Bankaları**: Garanti BBVA Bonus, Akbank Axess, Yapı Kredi World, Enpara.com ve Türkiye İş Bankası Maximum formatlarını anında tanıma.
- **Tarih Aralığı Seçicisi**: Ekstre kesim tarihine göre kullanıcının belirlediği başlangıç ve bitiş tarihleri arasındaki harcama ve faizleri çekme.
- **Otomatik Faiz & Kesinti Tespiti**: Akdi faiz, gecikme faizi, KKDF, BSMV, kart aidatı ve nakit avans masraflarını otomatik olarak tespit eder ve ayırır.
- **Tek Tıkla Bütçeye Aktarma**: Taranan kalemler arasından istediklerinizi seçip kime ait olduğunu belirleyerek ortak bütçeye aktarın.

### 3. 💳 Kartlarım & Limit Yönetimi
- **Kişiselleştirilmiş Kartlar**: Kredi kartlarınızı tanımlayın; Garanti, Akbank, Yapı Kredi, İş Bankası, Enpara kart renkleri ve logoları.
- **Limit & Borç Takibi**: Toplam limit, kullanılabilir limit ve güncel dönem borcu görsel doluluk çubuğu ile izlenir.
- **Son Ödeme Geri Sayımı**: Hesap kesim ve son ödeme gününe kalan süre sayacı ve aciliyet uyarıları.
- **Faiz & Asgari Hesaplayıcı**: Aylık akdi faiz oranı (%4.25) ve asgari ödeme tutarı simülasyonu.

### 4. 🌟 Düzenli Birikim & Kumbaralar
- **Ortak Hedefler**: "Paris & Disneyland Tatili ✈️🥐", "Ortak Ev Peşinatı Kumbarası 🏡🔑", "Acil Durum Fonu 🛡️✨".
- **Aylık Düzenli Katkı Planı**: Her ay hedefe konulması gereken tutar ve partnerlerin katkı payı (Dudu vs Bubu).
- **Kumbaraya Para Atma**: Tek tıkla harika konfeti ve maskot kutlamaları eşliğinde birikim ekleme.

### 5. 📊 Açıklayıcı ve Şık Grafikler & Finansal Raporlar
- **Aylık Nakit Akışı**: Gelir vs Gider vs Düzenli Birikim çubukları.
- **Kim Ne Kadar Harcadı?**: Eşler arası tüketim ve ödeme karşılaştırması, kimin kime ne kadar borçlu olduğunu gösteren net hesaplaşma özeti.
- **Faiz & Finansal Ek Gider Paneli**: Bu ay ne kadar faiz ve vergi ödendiğini gösteren detaylı alarm kartı ve tasarruf tüyoları.
- **Kategori Dağılımı**: Market, Restoran, Ev, Faturalar, Ulaşım, Alışveriş ve Faiz kategorileri.

### 6. 📱 Çift Eşleştirme & Çift Modu
- **Çift Bağlantı Kodu**: `BUBU-7429` gibi benzersiz çift kodu ile iki farklı telefondan anlık ortak bütçe takibi.
- **Offline-First & Yedekleme**: İnternet bağlantısı olmasa bile tam çalışır; tek tıkla JSON yedek alma ve geri yükleme desteği.

---

## 🚀 Kurulum ve Çalıştırma

Proje **React Native (Expo SDK 57) + TypeScript** ile geliştirilmiştir. iOS, Android ve Web'de sorunsuz çalışır.

### Gereksinimler
- Node.js (v18 veya üzeri)
- npm

### Projeyi Başlatma

```bash
cd dudu-bubu-balance

# Bağımlılıkları kontrol et / başlat
npm start
```

### Platform Seçenekleri:
- **Web Önizlemesi**: Klavyeden `w` tuşuna basarak veya `npm run web` komutuyla doğrudan tarayıcınızda açabilirsiniz.
- **iOS Simülatörü**: `npm run ios` veya Expo Go uygulamasından QR kodunu okutarak.
- **Android Emülatörü**: `npm run android` veya Expo Go uygulamasından QR kodunu okutarak.

---

## 📂 Proje Mimarisi

```
dudu-bubu-balance/
├── assets/
│   ├── images/
│   │   ├── dudu_bubu_couple.jpg  # Maskot çift illüstrasyonu
│   │   ├── dudu_bubu_saving.jpg  # Birikim kutlaması illüstrasyonu
│   │   └── dudu_bubu_cards.jpg   # Ekstre inceleme illüstrasyonu
├── src/
│   ├── constants/
│   │   ├── theme.ts              # Dudu & Bubu renkleri, banka temaları, gölgeler
│   │   └── mockData.ts           # Başlangıç kartları, birikimler, ekstre şablonları
│   ├── types/
│   │   └── index.ts              # TypeScript arayüzleri ve modeller
│   ├── services/
│   │   ├── budgetService.ts      # Bütçe, bölüşüm ve faiz hesaplamaları
│   │   ├── ocrService.ts         # Akıllı banka ekstresi parser & tarih filtresi
│   │   └── storageService.ts     # Yerel veri kalıcılığı ve yedekleme servisi
│   └── components/
│       ├── DuduBubuMascots.tsx   # Maskot bileşeni & konuşma balonları
│       ├── CoupleHeader.tsx      # Çift başlığı & beraberlik sayacı
│       ├── SummaryCard.tsx       # Ana bütçe & faiz gösterge kartı
│       ├── CardCarousel.tsx      # Kredi/Banka kartları & limit takibi
│       ├── SavingsGoalList.tsx   # Düzenli birikimler & maskot ilerleme yolu
│       ├── TransactionList.tsx   # Filtreli harcama & gelir hareketleri
│       ├── AnalyticsCharts.tsx   # Şık analiz grafikleri & faiz tablosu
│       ├── OCRScannerModal.tsx   # Ekstre OCR tarama ve tarih filtreleme
│       ├── AddTransactionModal.tsx # Harcama, faiz ve gelir ekleme modalı
│       ├── AddCardModal.tsx      # Yeni kart tanımlama modalı
│       ├── AddSavingsModal.tsx   # Kumbaraya birikim ekleme modalı
│       ├── AddNewGoalModal.tsx   # Yeni birikim hedefi modalı
│       └── CoupleSyncModal.tsx   # Çift kodu & eşleştirme modalı
├── App.tsx                       # Ana uygulama ve tab navigasyonu
├── app.json                      # Expo yapılandırması
├── tsconfig.json                 # TypeScript yapılandırması
└── package.json
```

---

## 🎨 Tasarım Prensipleri
- **Pastel & Chic Palette**: Sıcak şeftali (`#FFF9F6`), marshmallow beyazı (`#FFFFFF`), Dudu sıcak kakao kahvesi (`#4E342E`), Bubu tatlı gül pembesi (`#E91E63`) ve birikim altını (`#FFA000`).
- **Faiz Şeffaflığı**: Kullanıcıyı şaşırtan gizli banka masrafları ve akdi faizler özenle ayrıştırılarak mercan kırmızısı (`#FF5252`) uyarı rozetleriyle gösterilir.
- **Birlikte Büyüme**: Harcama bölüşümünde kimin kime ne kadar borçlu olduğunu net, sevgi dolu ve şeffaf bir dille sunar.
