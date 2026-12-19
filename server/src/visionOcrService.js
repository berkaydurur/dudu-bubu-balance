const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
const ALLOWED_CATEGORIES = new Set([
  'market',
  'dining',
  'shopping',
  'bills',
  'home_rent',
  'transport',
  'health',
  'entertainment',
  'travel',
  'interest_fee',
  'other',
]);
const ALLOWED_BANKS = new Set([
  'garanti',
  'akbank',
  'yapikredi',
  'isbank',
  'enpara',
  'qnb',
  'ziraat',
  'other',
]);

const SYSTEM_PROMPT = `Sen bir Türkiye banka / kredi kartı ekstresi ayrıştırma uzmanısın.
Sana yüklenen bir veya daha fazla ekstre sayfasından (resim veya PDF) tüm bilgileri çıkar ve SADECE geçerli JSON döndür.

Kurallar:
1. "Borç Tutarı (TL)" / "Tutar (TL)" sütunundaki GERÇEK işlem tutarını al. "Chip-para", "Bonus", "Puan" sütunundaki küçük ödül tutarlarını (ör. 0.30, 0.01, 0.13) ASLA işlem tutarı olarak alma.
2. Karta yapılan ÖDEME / İADE satırlarını (ör. "Ödemeniz için Teşekkürler", "1,000.00(-)", "17.415,00+") ATLA, listeye ekleme.
3. "Önceki Dönem Hesap Özeti Bakiyesi", "Genel Toplam", "Toplam" gibi özet satırlarını listeye ekleme.
4. "Dönem Faizi", "Toplam Dönem Faizi", "Limit Aşım Faizi", "KKDF + BSMV", "Yıllık Kart Ücreti" gibi faiz/vergi/ücret satırlarını MUTLAKA ekle (type: "interest_fee", category: "interest_fee"). Tarihleri yoksa Hesap Kesim Tarihi'ni kullan.
5. Her işlem için tarih YYYY-MM-DD formatında olsun.
6. Her işlem tutarı pozitif sayı (float) olsun (nokta ondalık ayırıcı: 1826.68).
7. Taksit bilgisi varsa açıklamaya kısa not olarak bırak (ör. "ZARA-CEVAHİR AVM (1. Taksit)").
8. Kategoriler sadece şunlardan biri olsun:
   market, dining, shopping, bills, home_rent, transport, health, entertainment, travel, interest_fee, other.
9. bank sadece şunlardan biri olsun: garanti, akbank, yapikredi, isbank, enpara, qnb, ziraat, other.

Döndüreceğin JSON şeması:
{
  "bank": "akbank",
  "bankName": "Akbank Axess Platinum",
  "cardLast4": "2224",
  "statementDate": "27/11/2026",
  "totalDebt": 26895.99,
  "minimumDue": 6175.19,
  "items": [
    {
      "date": "2026-10-31",
      "description": "ALTUN GIDA İHT.TUK.MAD.İN",
      "amount": 302.96,
      "category": "market",
      "type": "expense"
    }
  ]
}`;

export function isVisionConfigured() {
  return Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim());
}

export async function parseStatementImagesWithGemini(files) {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    const err = new Error(
      'GEMINI_API_KEY tanımlı değil. Lütfen Render ortam değişkenlerine ekleyin.'
    );
    err.code = 'GEMINI_NOT_CONFIGURED';
    throw err;
  }

  if (!Array.isArray(files) || files.length === 0) {
    throw new Error('Gönderilen dosya bulunamadı.');
  }

  const parts = [{ text: SYSTEM_PROMPT }];
  for (const f of files.slice(0, 8)) {
    if (!f?.dataBase64 || !f?.mimeType) continue;
    parts.push({
      inline_data: {
        mime_type: String(f.mimeType),
        data: String(f.dataBase64),
      },
    });
  }

  if (parts.length <= 1) {
    throw new Error('Geçerli dosya içeriği bulunamadı.');
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    GEMINI_MODEL
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts }],
      generationConfig: {
        temperature: 0,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!response.ok) {
    const errBody = await response.text().catch(() => '');
    throw new Error(`Gemini API hatası (${response.status}): ${errBody.slice(0, 200)}`);
  }

  const data = await response.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    throw new Error('Gemini API boş yanıt döndürdü.');
  }

  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('Gemini yanıtı JSON olarak ayrıştırılamadı.');
    parsed = JSON.parse(jsonMatch[0]);
  }

  const rawItems = Array.isArray(parsed.items) ? parsed.items : [];
  let minIso = '';
  let maxIso = '';
  let totalInterestAndFees = 0;

  const items = rawItems
    .map((item, idx) => {
      const amount = Number(item.amount);
      const date = String(item.date || '').trim();
      const description = String(item.description || '').trim();
      if (!description || !Number.isFinite(amount) || amount <= 0) return null;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;

      if (!minIso || date < minIso) minIso = date;
      if (!maxIso || date > maxIso) maxIso = date;

      const rawCat = String(item.category || 'other').toLowerCase();
      const category = ALLOWED_CATEGORIES.has(rawCat) ? rawCat : 'other';
      const isInterest = item.type === 'interest_fee' || category === 'interest_fee';
      if (isInterest) totalInterestAndFees += amount;

      return {
        id: `ai-${idx + 1}-${Date.now()}`,
        date,
        description,
        amount: Math.round(amount * 100) / 100,
        category: isInterest ? 'interest_fee' : category,
        type: isInterest ? 'interest_fee' : 'expense',
        selected: true,
        assignedTo: 'dudu',
      };
    })
    .filter(Boolean);

  const rawBank = String(parsed.bank || 'other').toLowerCase();
  const bank = ALLOWED_BANKS.has(rawBank) ? rawBank : 'other';
  const totalDebt = Number(parsed.totalDebt) || 0;
  const minimumDue = Number(parsed.minimumDue) || (totalDebt ? Math.round(totalDebt * 0.2 * 100) / 100 : 0);

  return {
    source: 'gemini',
    bank,
    bankName: String(parsed.bankName || 'Banka Ekstresi'),
    cardLast4: String(parsed.cardLast4 || '----').replace(/\D/g, '').slice(-4) || '----',
    statementDate: String(parsed.statementDate || new Date().toLocaleDateString('tr-TR')),
    startDate: minIso || new Date().toISOString().split('T')[0],
    endDate: maxIso || new Date().toISOString().split('T')[0],
    totalDebt: totalDebt || items.reduce((s, i) => s + i.amount, 0),
    minimumDue,
    totalInterestAndFees: Math.round(totalInterestAndFees * 100) / 100,
    items,
  };
}
