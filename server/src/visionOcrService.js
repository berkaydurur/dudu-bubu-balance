const DEFAULT_MODELS = [
  process.env.GEMINI_MODEL,
  'gemini-3.5-flash-lite',
  'gemini-3.8-flash',
  'gemini-flash-latest',
].filter(Boolean);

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
Sana yüklenen TÜM ekstre sayfalarındaki (resim veya PDF) HER BİR harcama satırını eksiksiz çıkar ve SADECE geçerli JSON döndür.
Satır atlama, özetleme yapma — tablodaki tüm harcama kalemlerini tek tek ekle.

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

function normalizeDateToIso(value) {
  const s = String(value || '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const m = /^(\d{1,2})[./\-](\d{1,2})[./\-](\d{2,4})$/.exec(s);
  if (m) {
    const day = m[1].padStart(2, '0');
    const month = m[2].padStart(2, '0');
    const year = m[3].length === 2 ? `20${m[3]}` : m[3];
    return `${year}-${month}-${day}`;
  }
  return '';
}

function parseFlexibleAmount(val) {
  if (typeof val === 'number') return Number.isFinite(val) ? Math.abs(val) : 0;
  const raw = String(val || '').replace(/[^\d,.-]/g, '').trim();
  if (!raw) return 0;
  const lastComma = raw.lastIndexOf(',');
  const lastDot = raw.lastIndexOf('.');
  let norm = raw;
  if (lastComma > lastDot) {
    norm = raw.replace(/\./g, '').replace(',', '.');
  } else if (lastDot > lastComma) {
    norm = raw.replace(/,/g, '');
  } else {
    norm = raw.replace(/,/g, '.');
  }
  const n = Number.parseFloat(norm);
  return Number.isFinite(n) ? Math.abs(n) : 0;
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

  const uniqueModels = [...new Set(DEFAULT_MODELS)];
  let lastError = null;
  let usedModel = null;
  let rawText = null;

  for (const model of uniqueModels) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts }],
          generationConfig: {
            temperature: 0,
            maxOutputTokens: 8192,
            responseMimeType: 'application/json',
          },
        }),
      });

      if (!response.ok) {
        const errBody = await response.text().catch(() => '');
        lastError = `Model ${model} HTTP ${response.status}: ${errBody.slice(0, 200)}`;
        console.error('[visionOcr]', lastError);
        continue;
      }

      const data = await response.json();
      const textCandidate = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!textCandidate) {
        lastError = `Model ${model} boş yanıt döndürdü.`;
        console.error('[visionOcr]', lastError);
        continue;
      }

      rawText = textCandidate;
      usedModel = model;
      break;
    } catch (err) {
      lastError = `Model ${model} istek hatası: ${err.message}`;
      console.error('[visionOcr]', lastError);
    }
  }

  if (!rawText) {
    throw new Error(lastError || 'Gemini API yanıt vermedi.');
  }

  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      console.error('[visionOcr] JSON parse failed, snippet:', rawText.slice(0, 300));
      throw new Error('Gemini yanıtı JSON olarak ayrıştırılamadı.');
    }
    parsed = JSON.parse(jsonMatch[0]);
  }

  const rawItems = Array.isArray(parsed.items) ? parsed.items : [];
  let minIso = '';
  let maxIso = '';
  let totalInterestAndFees = 0;

  const items = rawItems
    .map((item, idx) => {
      const amount = parseFlexibleAmount(item.amount);
      const date = normalizeDateToIso(item.date);
      const description = String(item.description || '').trim();
      if (!description || amount <= 0 || !date) return null;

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

  console.log(`[visionOcr] Success with ${usedModel}: ${items.length} items extracted from ${files.length} file(s)`);

  const rawBank = String(parsed.bank || 'other').toLowerCase();
  const bank = ALLOWED_BANKS.has(rawBank) ? rawBank : 'other';
  const totalDebt = parseFlexibleAmount(parsed.totalDebt);
  const minimumDue =
    parseFlexibleAmount(parsed.minimumDue) ||
    (totalDebt ? Math.round(totalDebt * 0.2 * 100) / 100 : 0);

  return {
    source: 'gemini',
    model: usedModel,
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
