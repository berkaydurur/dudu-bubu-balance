import { CardItem, CoupleProfile, SavingsGoal, StatementParseResult, Transaction } from '../types';

export const initialCoupleProfile: CoupleProfile = {
  id: 'couple-1',
  partner1: {
    id: 'dudu',
    name: 'Berkay',
    avatarMood: 'happy',
    color: '#5C4033',
    themeColor: '#8D6E63',
  },
  partner2: {
    id: 'bubu',
    name: 'Sultan',
    avatarMood: 'love',
    color: '#DB2777',
    themeColor: '#EC4899',
  },
  coupleSince: '2023-11-18',
  pairCode: 'BUBU-7429',
  currency: '₺',
  isSynced: true,
  lastSyncedAt: 'Az önce senkronize edildi',
  monthlyBudget: 60000,
};

export const initialCards: CardItem[] = [
  {
    id: 'card-1',
    bank: 'garanti',
    bankName: 'Garanti BBVA Bonus',
    cardName: 'Bonus Platinum Master',
    cardType: 'credit',
    owner: 'dudu',
    cardNumberLast4: '4192',
    totalLimit: 90000,
    currentDebt: 22400,
    availableLimit: 67600,
    statementDay: 15,
    dueDay: 25,
    interestRateMonthly: 4.25,
    minimumPaymentRate: 20,
    color: '#065F46',
    accentColor: '#059669',
  },
  {
    id: 'card-2',
    bank: 'akbank',
    bankName: 'Akbank Axess',
    cardName: 'Axess Platinum',
    cardType: 'credit',
    owner: 'bubu',
    cardNumberLast4: '8831',
    totalLimit: 75000,
    currentDebt: 17850,
    availableLimit: 57150,
    statementDay: 10,
    dueDay: 20,
    interestRateMonthly: 4.25,
    minimumPaymentRate: 20,
    color: '#991B1B',
    accentColor: '#DC2626',
  },
  {
    id: 'card-3',
    bank: 'yapikredi',
    bankName: 'Yapı Kredi World',
    cardName: 'World Gold Ortak Kart',
    cardType: 'credit',
    owner: 'joint',
    cardNumberLast4: '6205',
    totalLimit: 50000,
    currentDebt: 9350,
    availableLimit: 40650,
    statementDay: 5,
    dueDay: 15,
    interestRateMonthly: 4.25,
    minimumPaymentRate: 20,
    color: '#1E3A8A',
    accentColor: '#2563EB',
  },
  {
    id: 'card-4',
    bank: 'enpara',
    bankName: 'Enpara.com',
    cardName: 'Enpara Aidatsız Kredi Kartı',
    cardType: 'credit',
    owner: 'dudu',
    cardNumberLast4: '3044',
    totalLimit: 45000,
    currentDebt: 4200,
    availableLimit: 40800,
    statementDay: 22,
    dueDay: 2,
    interestRateMonthly: 4.25,
    minimumPaymentRate: 20,
    color: '#4C1D95',
    accentColor: '#7C3AED',
  },
];

export const initialSavingsGoals: SavingsGoal[] = [
  {
    id: 'goal-1',
    title: 'Paris & Disneyland Tatili',
    targetAmount: 80000,
    currentAmount: 52000,
    monthlyTarget: 10000,
    targetDate: '2027-04',
    category: 'travel',
    icon: 'airplane-outline',
    duduContribution: 27000,
    bubuContribution: 25000,
    history: [
      { id: 'gh-1', date: '2026-10-05', amount: 5000, by: 'dudu', note: 'Ekim ayı düzenli birikim payı' },
      { id: 'gh-2', date: '2026-10-05', amount: 5000, by: 'bubu', note: 'Ekim ayı düzenli birikim payı' },
      { id: 'gh-3', date: '2026-09-05', amount: 4000, by: 'dudu' },
      { id: 'gh-4', date: '2026-09-05', amount: 4000, by: 'bubu' },
    ],
  },
  {
    id: 'goal-2',
    title: 'Ortak Ev Peşinatı Kumbarası',
    targetAmount: 500000,
    currentAmount: 185000,
    monthlyTarget: 25000,
    targetDate: '2028-06',
    category: 'home',
    icon: 'home-outline',
    duduContribution: 95000,
    bubuContribution: 90000,
    history: [
      { id: 'gh-5', date: '2026-10-01', amount: 12500, by: 'dudu', note: 'Maaş peşinat aktarımı' },
      { id: 'gh-6', date: '2026-10-01', amount: 12500, by: 'bubu', note: 'Maaş peşinat aktarımı' },
    ],
  },
  {
    id: 'goal-3',
    title: 'Acil Durum & Gelecek Güvencesi',
    targetAmount: 70000,
    currentAmount: 42000,
    monthlyTarget: 6000,
    targetDate: '2026-12',
    category: 'emergency',
    icon: 'shield-checkmark-outline',
    duduContribution: 22000,
    bubuContribution: 20000,
    history: [
      { id: 'gh-7', date: '2026-10-10', amount: 3000, by: 'dudu', note: 'Huzur fonu katkısı' },
      { id: 'gh-8', date: '2026-10-10', amount: 3000, by: 'bubu', note: 'Huzur fonu katkısı' },
    ],
  },
];

export const initialTransactions: Transaction[] = [
  {
    id: 'tx-1',
    title: 'Macrocenter Haftalık Ortak Alışveriş',
    amount: 2840,
    type: 'expense',
    category: 'market',
    categoryLabel: 'Market & Gıda',
    paidBy: 'dudu',
    split: { type: 'equal', duduAmount: 1420, bubuAmount: 1420 },
    cardId: 'card-1',
    date: '2026-10-16',
    note: 'Haftalık mutfak malzemeleri',
  },
  {
    id: 'tx-2',
    title: 'Trattoria Enzo Akşam Yemeği',
    amount: 1950,
    type: 'expense',
    category: 'dining',
    categoryLabel: 'Yeme - İçme',
    paidBy: 'bubu',
    split: { type: 'equal', duduAmount: 975, bubuAmount: 975 },
    cardId: 'card-2',
    date: '2026-10-15',
    note: 'Cuma akşam yemeği',
  },
  {
    id: 'tx-3',
    title: 'Akbank Kredi Kartı Akdi Faizi',
    amount: 685.4,
    type: 'interest_fee',
    category: 'interest_fee',
    categoryLabel: 'Faiz & Finansal Gider',
    paidBy: 'bubu',
    split: { type: 'bubu_100', duduAmount: 0, bubuAmount: 685.4 },
    cardId: 'card-2',
    date: '2026-10-14',
    isInterestOrFee: true,
    interestDetails: {
      feeType: 'akdi_faiz',
      baseAmount: 16127,
      rate: 4.25,
    },
    note: 'Önceki dönem kalan borç akdi faizi',
  },
  {
    id: 'tx-4',
    title: 'Faiz Vergisi (BSMV + KKDF Kesintisi)',
    amount: 205.62,
    type: 'interest_fee',
    category: 'interest_fee',
    categoryLabel: 'Faiz & Finansal Gider',
    paidBy: 'bubu',
    split: { type: 'bubu_100', duduAmount: 0, bubuAmount: 205.62 },
    cardId: 'card-2',
    date: '2026-10-14',
    isInterestOrFee: true,
    interestDetails: {
      feeType: 'bsmv',
      baseAmount: 685.4,
      rate: 30,
    },
    note: 'Faiz tutarı üzerinden %15 KKDF + %15 BSMV kesintisi',
  },
  {
    id: 'tx-5',
    title: 'Ev Kirası & Aidat Transferi',
    amount: 24000,
    type: 'expense',
    category: 'home_rent',
    categoryLabel: 'Kira & Aidat',
    paidBy: 'dudu',
    split: { type: 'equal', duduAmount: 12000, bubuAmount: 12000 },
    date: '2026-10-12',
    note: 'Ekim ayı ev kirası ve apartman aidatı',
  },
  {
    id: 'tx-6',
    title: 'Garanti Bonus Kart Gecikme Faizi',
    amount: 142.8,
    type: 'interest_fee',
    category: 'interest_fee',
    categoryLabel: 'Faiz & Finansal Gider',
    paidBy: 'dudu',
    split: { type: 'dudu_100', duduAmount: 142.8, bubuAmount: 0 },
    cardId: 'card-1',
    date: '2026-10-11',
    isInterestOrFee: true,
    interestDetails: {
      feeType: 'gecikme_faizi',
      baseAmount: 3100,
      rate: 4.55,
    },
    note: 'Asgari ödeme gecikme faiz yansıtması',
  },
  {
    id: 'tx-7',
    title: 'Starbucks Kahve & Tatlı',
    amount: 360,
    type: 'expense',
    category: 'dining',
    categoryLabel: 'Yeme - İçme',
    paidBy: 'dudu',
    split: { type: 'equal', duduAmount: 180, bubuAmount: 180 },
    cardId: 'card-4',
    date: '2026-10-10',
    note: 'Pazar yürüyüşü molası',
  },
  {
    id: 'tx-8',
    title: 'Netflix & Spotify Aile Aboneliği',
    amount: 320,
    type: 'expense',
    category: 'bills',
    categoryLabel: 'Abonelik & Faturalar',
    paidBy: 'bubu',
    split: { type: 'equal', duduAmount: 160, bubuAmount: 160 },
    cardId: 'card-2',
    date: '2026-10-08',
  },
  {
    id: 'tx-9',
    title: 'Berkay Aylık Maaş Girişi',
    amount: 62000,
    type: 'income',
    category: 'other',
    categoryLabel: 'Maaş',
    paidBy: 'dudu',
    split: { type: 'dudu_100', duduAmount: 62000, bubuAmount: 0 },
    date: '2026-10-01',
  },
  {
    id: 'tx-10',
    title: 'Sultan Aylık Maaş Girişi',
    amount: 58000,
    type: 'income',
    category: 'other',
    categoryLabel: 'Maaş',
    paidBy: 'bubu',
    split: { type: 'bubu_100', duduAmount: 0, bubuAmount: 58000 },
    date: '2026-10-01',
  },
  {
    id: 'tx-11',
    title: 'Paris Tatil Fonu Aktarımı (Düzenli Birikim)',
    amount: 10000,
    type: 'savings',
    category: 'savings',
    categoryLabel: 'Düzenli Birikim',
    paidBy: 'joint',
    split: { type: 'equal', duduAmount: 5000, bubuAmount: 5000 },
    date: '2026-10-05',
    note: 'Ekim ayı Paris kumbarası katkısı',
  },
  {
    id: 'tx-12',
    title: 'Zara Sonbahar Alışverişi',
    amount: 3450,
    type: 'expense',
    category: 'shopping',
    categoryLabel: 'Giyim & Alışveriş',
    paidBy: 'bubu',
    split: { type: 'bubu_100', duduAmount: 0, bubuAmount: 3450 },
    cardId: 'card-2',
    date: '2026-10-03',
  },
];

// Bank Statement Templates for Turkish Banks
export const sampleBankStatements: Record<string, StatementParseResult> = {
  garanti: {
    bankName: 'Garanti BBVA Bonus Kredi Kartı',
    bank: 'garanti',
    cardLast4: '4192',
    statementDate: '15/10/2026',
    startDate: '16/09/2026',
    endDate: '15/10/2026',
    totalDebt: 22400.0,
    minimumDue: 4480.0,
    totalInterestAndFees: 348.42,
    rawTextPreview: `GARANTİ BBVA HESAP ÖZETİ
Müşteri: Berkay & Sultan
Kart No: **** **** **** 4192
Hesap Kesim Tarihi: 15.10.2026
Son Ödeme Tarihi: 25.10.2026
Dönem Borcu: 22.400,00 TL
Asgari Ödeme Tutarı: 4.480,00 TL
Akdi Faiz Oranı: %4,25
Gecikme Faiz Oranı: %4,55

DÖNEM İÇİ HAREKETLER:
18.09.2026  MİGROS TİC A.Ş. İSTANBUL              1.450,00 TL
22.09.2026  SHELL PETROL CADDE                      980,00 TL
28.09.2026  TRENDYOL PAZARYERİ                     1.720,00 TL
02.10.2026  DECATHLON MARMARA FORUM                  890,00 TL
07.10.2026  NETFLIX ODEME ISTANBUL                   210,00 TL
11.10.2026  GECİKME FAİZİ                            142,80 TL
11.10.2026  FAİZ BSMV (%15)                          21,42 TL
11.10.2026  FAİZ KKDF (%15)                          21,42 TL
14.10.2026  MACROCENTER CADDE                      2.840,00 TL
15.10.2026  AYLIK KART BİLGİLENDİRME ÜCRETİ           24,00 TL`,
    items: [
      { id: 'sb-1', date: '2026-09-18', description: 'Migros Tic A.Ş. Market', amount: 1450, category: 'market', type: 'expense', selected: true, assignedTo: 'joint' },
      { id: 'sb-2', date: '2026-09-22', description: 'Shell Petrol Akaryakıt', amount: 980, category: 'transport', type: 'expense', selected: true, assignedTo: 'dudu' },
      { id: 'sb-3', date: '2026-09-28', description: 'Trendyol Alışveriş', amount: 1720, category: 'shopping', type: 'expense', selected: true, assignedTo: 'joint' },
      { id: 'sb-4', date: '2026-10-02', description: 'Decathlon Spor Giyim', amount: 890, category: 'shopping', type: 'expense', selected: true, assignedTo: 'dudu' },
      { id: 'sb-5', date: '2026-10-07', description: 'Netflix Dijital Abonelik', amount: 210, category: 'bills', type: 'expense', selected: true, assignedTo: 'joint' },
      { id: 'sb-6', date: '2026-10-11', description: 'Gecikme Faizi Yansıtması', amount: 142.8, category: 'interest_fee', type: 'interest_fee', selected: true, assignedTo: 'dudu' },
      { id: 'sb-7', date: '2026-10-11', description: 'Faiz Kesintisi (BSMV)', amount: 21.42, category: 'interest_fee', type: 'interest_fee', selected: true, assignedTo: 'dudu' },
      { id: 'sb-8', date: '2026-10-11', description: 'Faiz Kesintisi (KKDF)', amount: 21.42, category: 'interest_fee', type: 'interest_fee', selected: true, assignedTo: 'dudu' },
      { id: 'sb-9', date: '2026-10-14', description: 'Macrocenter Cadde Haftalık', amount: 2840, category: 'market', type: 'expense', selected: true, assignedTo: 'joint' },
      { id: 'sb-10', date: '2026-10-15', description: 'Aylık Kart Bilgilendirme Ücreti', amount: 24, category: 'interest_fee', type: 'interest_fee', selected: true, assignedTo: 'dudu' },
    ],
  },
  akbank: {
    bankName: 'Akbank Axess Kredi Kartı',
    bank: 'akbank',
    cardLast4: '8831',
    statementDate: '10/10/2026',
    startDate: '11/09/2026',
    endDate: '10/10/2026',
    totalDebt: 17850.0,
    minimumDue: 3570.0,
    totalInterestAndFees: 891.02,
    rawTextPreview: `AKBANK AXESS HESAP BİLDİRİM CETVELİ
Kart No: **** **** **** 8831
Hesap Kesim: 10.10.2026 | Son Ödeme: 20.10.2026
Dönem Borcu: 17.850,00 TL
Asgari Ödeme: 3.570,00 TL
Akdi Faiz Tutarı: 685,40 TL | KKDF: 102,81 TL | BSMV: 102,81 TL

HARCAMALAR:
12.09.2026  ZARA GİYİM NİŞANTAŞI                   3.450,00 TL
19.09.2026  SEPHORA KOZMETİK                         1.240,00 TL
25.09.2026  TRATTORIA ENZO AKŞAM YEMEĞİ            1.950,00 TL
01.10.2026  İKEA EV DEKORASYON                     2.800,00 TL
05.10.2026  SPOTIFY AİLE PLANI                       110,00 TL
08.10.2026  DÖNEM AKDİ FAİZİ                         685,40 TL
08.10.2026  KKDF VERGİ KESİNTİSİ                     102,81 TL
08.10.2026  BSMV VERGİ KESİNTİSİ                     102,81 TL`,
    items: [
      { id: 'ak-1', date: '2026-09-12', description: 'Zara Giyim Nişantaşı', amount: 3450, category: 'shopping', type: 'expense', selected: true, assignedTo: 'bubu' },
      { id: 'ak-2', date: '2026-09-19', description: 'Sephora Kozmetik', amount: 1240, category: 'shopping', type: 'expense', selected: true, assignedTo: 'bubu' },
      { id: 'ak-3', date: '2026-09-25', description: 'Trattoria Enzo Akşam Yemeği', amount: 1950, category: 'dining', type: 'expense', selected: true, assignedTo: 'joint' },
      { id: 'ak-4', date: '2026-10-01', description: 'İkea Ev Dekorasyon & Mutfak', amount: 2800, category: 'home_rent', type: 'expense', selected: true, assignedTo: 'joint' },
      { id: 'ak-5', date: '2026-10-05', description: 'Spotify Aile Planı', amount: 110, category: 'bills', type: 'expense', selected: true, assignedTo: 'joint' },
      { id: 'ak-6', date: '2026-10-08', description: 'Dönem Akdi Faizi', amount: 685.4, category: 'interest_fee', type: 'interest_fee', selected: true, assignedTo: 'bubu' },
      { id: 'ak-7', date: '2026-10-08', description: 'KKDF Vergi Kesintisi (%15)', amount: 102.81, category: 'interest_fee', type: 'interest_fee', selected: true, assignedTo: 'bubu' },
      { id: 'ak-8', date: '2026-10-08', description: 'BSMV Vergi Kesintisi (%15)', amount: 102.81, category: 'interest_fee', type: 'interest_fee', selected: true, assignedTo: 'bubu' },
    ],
  },
  enpara: {
    bankName: 'Enpara.com Masrafsız Kredi Kartı',
    bank: 'enpara',
    cardLast4: '3044',
    statementDate: '22/09/2026',
    startDate: '23/08/2026',
    endDate: '22/09/2026',
    totalDebt: 4200.0,
    minimumDue: 840.0,
    totalInterestAndFees: 0.0,
    rawTextPreview: `ENPARA.COM KREDİ KARTI EKSTRESİ
Kart Sahibi: Berkay
Kart No: **** 3044
Aidat ve Gizli Masraf Yok!
Dönem Borcu: 4.200,00 TL

HAREKETLER:
25.08.2026  GETİR YEMEK SİPARİŞİ                     480,00 TL
03.09.2026  D&R KİTAP & KIRTASİYE                    350,00 TL
10.09.2026  STARBUCKS KAHVE                          360,00 TL
14.09.2026  AMAZON TÜRKİYE ELEKTRONİK              1.850,00 TL
18.09.2026  ECZANE İLAÇ & VİTAMİN                    620,00 TL`,
    items: [
      { id: 'en-1', date: '2026-08-25', description: 'Getir Yemek Siparişi', amount: 480, category: 'dining', type: 'expense', selected: true, assignedTo: 'joint' },
      { id: 'en-2', date: '2026-09-03', description: 'D&R Kitap & Kırtasiye', amount: 350, category: 'entertainment', type: 'expense', selected: true, assignedTo: 'dudu' },
      { id: 'en-3', date: '2026-09-10', description: 'Starbucks Kahve Molası', amount: 360, category: 'dining', type: 'expense', selected: true, assignedTo: 'joint' },
      { id: 'en-4', date: '2026-09-14', description: 'Amazon Türkiye Elektronik', amount: 1850, category: 'shopping', type: 'expense', selected: true, assignedTo: 'dudu' },
      { id: 'en-5', date: '2026-09-18', description: 'Eczane İlaç & Vitamin', amount: 620, category: 'health', type: 'expense', selected: true, assignedTo: 'joint' },
    ],
  },
  yapikredi: {
    bankName: 'Yapı Kredi World Kart',
    bank: 'yapikredi',
    cardLast4: '6205',
    statementDate: '05/10/2026',
    startDate: '06/09/2026',
    endDate: '05/10/2026',
    totalDebt: 9350.0,
    minimumDue: 1870.0,
    totalInterestAndFees: 120.0,
    rawTextPreview: `YAPI KREDİ WORLD HESAP ÖZETİ
Kart No: **** **** **** 6205
Hesap Kesim: 05.10.2026 | Son Ödeme: 15.10.2026
Dönem Borcu: 9.350,00 TL
Asgari Ödeme: 1.870,00 TL

HAREKETLER:
10.09.2026  KOÇTAŞ EV TADİLAT                      3.200,00 TL
16.09.2026  BİLETİX KONSER BİLETİ                    1.600,00 TL
22.09.2026  İGDAŞ DOĞALGAZ FATURASI                    850,00 TL
29.09.2026  ENERJİSA ELEKTRİK FATURASI                 720,00 TL
04.10.2026  YILLIK ÜYELİK ÜCRETİ İNDİRİM FARKI         120,00 TL`,
    items: [
      { id: 'yk-1', date: '2026-09-10', description: 'Koçtaş Ev Tadilat & Bakım', amount: 3200, category: 'home_rent', type: 'expense', selected: true, assignedTo: 'joint' },
      { id: 'yk-2', date: '2026-09-16', description: 'Biletix Ortak Konser Bileti', amount: 1600, category: 'entertainment', type: 'expense', selected: true, assignedTo: 'joint' },
      { id: 'yk-3', date: '2026-09-22', description: 'İGDAŞ Doğalgaz Faturası', amount: 850, category: 'bills', type: 'expense', selected: true, assignedTo: 'joint' },
      { id: 'yk-4', date: '2026-09-29', description: 'Enerjisa Elektrik Faturası', amount: 720, category: 'bills', type: 'expense', selected: true, assignedTo: 'joint' },
      { id: 'yk-5', date: '2026-10-04', description: 'Yıllık Kart Üyelik Ücreti Farkı', amount: 120, category: 'interest_fee', type: 'interest_fee', selected: true, assignedTo: 'joint' },
    ],
  },
  isbank: {
    bankName: 'Türkiye İş Bankası Maximum',
    bank: 'isbank',
    cardLast4: '5540',
    statementDate: '18/10/2026',
    startDate: '19/09/2026',
    endDate: '18/10/2026',
    totalDebt: 8650.0,
    minimumDue: 1730.0,
    totalInterestAndFees: 240.5,
    rawTextPreview: `TÜRKİYE İŞ BANKASI MAXIMUM HESAP ÖZETİ
Kart No: **** 5540
Dönem Borcu: 8.650,00 TL
Asgari Ödeme: 1.730,00 TL
Nakit Çekim / Avans Faizi: 240,50 TL

HAREKETLER:
21.09.2026  BOYNER MAĞAZALARI                      2.400,00 TL
28.09.2026  GRATİS KİŞİSEL BAKIM                      650,00 TL
04.10.2026  OTOPARK & OGS/HGS YÜKLEME                 520,00 TL
10.10.2026  NAKİT AVANS FAİZİ                         240,50 TL
15.10.2026  CINEMAPINK SİNEMA                         480,00 TL`,
    items: [
      { id: 'is-1', date: '2026-09-21', description: 'Boyner Mağazaları Alışveriş', amount: 2400, category: 'shopping', type: 'expense', selected: true, assignedTo: 'joint' },
      { id: 'is-2', date: '2026-09-28', description: 'Gratis Kişisel Bakım', amount: 650, category: 'health', type: 'expense', selected: true, assignedTo: 'bubu' },
      { id: 'is-3', date: '2026-10-04', description: 'Otopark & HGS Yüklemesi', amount: 520, category: 'transport', type: 'expense', selected: true, assignedTo: 'dudu' },
      { id: 'is-4', date: '2026-10-10', description: 'Nakit Avans İşlem Faizi', amount: 240.5, category: 'interest_fee', type: 'interest_fee', selected: true, assignedTo: 'dudu' },
      { id: 'is-5', date: '2026-10-15', description: 'CinemaPink Sinema Bileti', amount: 480, category: 'entertainment', type: 'expense', selected: true, assignedTo: 'joint' },
    ],
  },
};
