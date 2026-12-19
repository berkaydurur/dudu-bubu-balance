import { BankType, ExpenseCategory, ParsedStatementItem, StatementParseResult } from '../types';

export interface DateRangeFilter {
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
}

export interface CustomCategoryRule {
  id: string;
  keyword: string;
  category: ExpenseCategory;
}

const RULES_STORAGE_KEY = 'capacious_ocr_category_rules';
let memoryRules: CustomCategoryRule[] = [];

export const getCustomCategoryRules = (): CustomCategoryRule[] => {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(RULES_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }
  return memoryRules;
};

export const saveCustomCategoryRules = (rules: CustomCategoryRule[]): void => {
  memoryRules = rules;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(RULES_STORAGE_KEY, JSON.stringify(rules));
    }
  } catch {
    // ignore storage errors
  }
};

// Helper to normalize Turkish characters for parsing
const normalizeTurkish = (str: string): string => {
  return str
    .replace(/İ/g, 'I')
    .replace(/ı/g, 'i')
    .replace(/Ğ/g, 'G')
    .replace(/ğ/g, 'g')
    .replace(/Ü/g, 'U')
    .replace(/ü/g, 'u')
    .replace(/Ş/g, 'S')
    .replace(/ş/g, 's')
    .replace(/Ö/g, 'O')
    .replace(/ö/g, 'o')
    .replace(/Ç/g, 'C')
    .replace(/ç/g, 'c')
    .toUpperCase();
};

export const detectBankFromText = (text: string): { bank: BankType; bankName: string } => {
  const norm = normalizeTurkish(text);
  if (norm.includes('GARANTI') || norm.includes('BONUS')) {
    return { bank: 'garanti', bankName: 'Garanti BBVA Bonus' };
  }
  if (norm.includes('AKBANK') || norm.includes('AXESS') || norm.includes('WINGS')) {
    return { bank: 'akbank', bankName: 'Akbank Axess' };
  }
  if (norm.includes('YAPI KREDI') || norm.includes('WORLD')) {
    return { bank: 'yapikredi', bankName: 'Yapı Kredi World' };
  }
  if (norm.includes('IS BANKASI') || norm.includes('MAXIMUM')) {
    return { bank: 'isbank', bankName: 'Türkiye İş Bankası Maximum' };
  }
  if (norm.includes('ENPARA')) {
    return { bank: 'enpara', bankName: 'Enpara.com' };
  }
  if (norm.includes('QNB') || norm.includes('FINANSBANK') || norm.includes('CARD') || norm.includes('PARAF')) {
    return { bank: 'qnb', bankName: 'QNB Finansbank' };
  }
  return { bank: 'other', bankName: 'Banka / Kredi Kartı Ekstresi' };
};

export const categorizeDescription = (
  desc: string,
  customRules?: CustomCategoryRule[]
): { category: ExpenseCategory; isInterest: boolean } => {
  const norm = normalizeTurkish(desc);
  const rules = customRules ?? getCustomCategoryRules();

  for (const rule of rules) {
    const normKeyword = normalizeTurkish(rule.keyword.trim());
    if (normKeyword && norm.includes(normKeyword)) {
      return {
        category: rule.category,
        isInterest: rule.category === 'interest_fee',
      };
    }
  }

  if (
    norm.includes('FAIZ') ||
    norm.includes('BSMV') ||
    norm.includes('KKDF') ||
    norm.includes('AIDAT') ||
    norm.includes('UYELIK UCRETI') ||
    norm.includes('GECIKME') ||
    norm.includes('MASRAF') ||
    norm.includes('NAKIT AVANS')
  ) {
    return { category: 'interest_fee', isInterest: true };
  }

  if (
    norm.includes('MIGROS') ||
    norm.includes('CARREFOUR') ||
    norm.includes('MACROCENTER') ||
    norm.includes('BIM') ||
    norm.includes('A101') ||
    norm.includes('SOK') ||
    norm.includes('FILE') ||
    norm.includes('MARKET') ||
    norm.includes('GIDA') ||
    norm.includes('MANAV') ||
    norm.includes('KASAP')
  ) {
    return { category: 'market', isInterest: false };
  }

  if (
    norm.includes('STARBUCKS') ||
    norm.includes('YEMEK') ||
    norm.includes('RESTORAN') ||
    norm.includes('CAFE') ||
    norm.includes('KAHVE') ||
    norm.includes('BURGER') ||
    norm.includes('PIZZA') ||
    norm.includes('TRATTORIA') ||
    norm.includes('LOKANTA') ||
    norm.includes('PASTANE') ||
    norm.includes('GETIR YEMEK')
  ) {
    return { category: 'dining', isInterest: false };
  }

  if (
    norm.includes('ZARA') ||
    norm.includes('TRENDYOL') ||
    norm.includes('AMAZON') ||
    norm.includes('HEPSIBURADA') ||
    norm.includes('SEPHORA') ||
    norm.includes('BOYNER') ||
    norm.includes('DECATHLON') ||
    norm.includes('MANGO') ||
    norm.includes('H&M') ||
    norm.includes('BERSHKA') ||
    norm.includes('GIYIM') ||
    norm.includes('AVM')
  ) {
    return { category: 'shopping', isInterest: false };
  }

  if (
    norm.includes('NETFLIX') ||
    norm.includes('SPOTIFY') ||
    norm.includes('TURKCELL') ||
    norm.includes('VODAFONE') ||
    norm.includes('TELEKOM') ||
    norm.includes('IGDAS') ||
    norm.includes('ENERJISA') ||
    norm.includes('ISKI') ||
    norm.includes('FATURA') ||
    norm.includes('YOUTUBE') ||
    norm.includes('APPLE.COM/BILL')
  ) {
    return { category: 'bills', isInterest: false };
  }

  if (
    norm.includes('SHELL') ||
    norm.includes('OPET') ||
    norm.includes('PETROL') ||
    norm.includes('BP') ||
    norm.includes('UBER') ||
    norm.includes('BITAKSI') ||
    norm.includes('OTOPARK') ||
    norm.includes('HGS') ||
    norm.includes('OGS') ||
    norm.includes('MARTI')
  ) {
    return { category: 'transport', isInterest: false };
  }

  if (
    norm.includes('ECZANE') ||
    norm.includes('HASTANE') ||
    norm.includes('SAGLIK') ||
    norm.includes('DOKTOR') ||
    norm.includes('DIS')
  ) {
    return { category: 'health', isInterest: false };
  }

  if (
    norm.includes('KIRA') ||
    norm.includes('AIDAT') ||
    norm.includes('IKEA') ||
    norm.includes('KOCTAS') ||
    norm.includes('EV TEKSTILI')
  ) {
    return { category: 'home_rent', isInterest: false };
  }

  if (
    norm.includes('BILETIX') ||
    norm.includes('SINEMA') ||
    norm.includes('CINEMA') ||
    norm.includes('TIYATRO') ||
    norm.includes('KONSER') ||
    norm.includes('D&R') ||
    norm.includes('KITAP')
  ) {
    return { category: 'entertainment', isInterest: false };
  }

  return { category: 'other', isInterest: false };
};

const TR_MONTH_MAP: Record<string, string> = {
  OCA: '01', OCAK: '01',
  SUB: '02', SUBAT: '02',
  MAR: '03', MART: '03',
  NIS: '04', NISAN: '04',
  MAY: '05', MAYIS: '05',
  HAZ: '06', HAZIRAN: '06',
  TEM: '07', TEMMUZ: '07',
  AGU: '08', AGUSTOS: '08',
  EYL: '09', EYLUL: '09',
  EKI: '10', EKIM: '10',
  KAS: '11', KASIM: '11',
  ARA: '12', ARALIK: '12',
};

// Converts date formats like 15.10.2026, 15/10/26, 15-10-2026, or "15 Ara 2026" to YYYY-MM-DD
export const parseTurkishDateToISO = (dateStr: string): string => {
  const trimmed = dateStr.trim();
  const numericParts = trimmed.replace(/[\/\-]/g, '.').split('.');
  if (numericParts.length === 3 && numericParts.every((p) => /^\d+$/.test(p))) {
    const day = numericParts[0].padStart(2, '0');
    const month = numericParts[1].padStart(2, '0');
    let year = numericParts[2];
    if (year.length === 2) year = `20${year}`;
    return `${year}-${month}-${day}`;
  }

  const norm = normalizeTurkish(trimmed);
  const textMatch = norm.match(/^(\d{1,2})\s+([A-Z]{3,8})(?:\s+(\d{2,4}))?$/);
  if (textMatch) {
    const day = textMatch[1].padStart(2, '0');
    const monthKey = textMatch[2].slice(0, 3);
    const month = TR_MONTH_MAP[textMatch[2]] || TR_MONTH_MAP[monthKey];
    if (month) {
      let year = textMatch[3] || String(new Date().getFullYear());
      if (year.length === 2) year = `20${year}`;
      return `${year}-${month}-${day}`;
    }
  }

  return trimmed;
};

// Extracts numerical amount from Turkish ("1.450,50 TL") or US ("1,450.50") format
export const parseTurkishAmount = (amountStr: string): number => {
  const raw = amountStr.replace(/[^\d,.-]/g, '').replace(/-$/g, '');
  if (!raw) return 0;

  // Determine decimal separator by last occurrence of ',' vs '.'
  const lastComma = raw.lastIndexOf(',');
  const lastDot = raw.lastIndexOf('.');
  let normalized = raw;

  if (lastComma > lastDot) {
    // Turkish format: 1.450,50 -> 1450.50
    normalized = raw.replace(/\./g, '').replace(',', '.');
  } else if (lastDot > lastComma) {
    // US format or plain decimal: 1,450.50 -> 1450.50
    normalized = raw.replace(/,/g, '');
  } else {
    normalized = raw.replace(/,/g, '.');
  }

  const num = parseFloat(normalized);
  return isNaN(num) ? 0 : Math.abs(num);
};

export const parseRawStatementText = (
  rawText: string,
  filter?: DateRangeFilter,
  customRules?: CustomCategoryRule[]
): StatementParseResult => {
  const { bank, bankName } = detectBankFromText(rawText);

  // Extract card last 4 digits
  let cardLast4 = '----';
  const cardMatch =
    rawText.match(/(?:\*{3,4}\s*){1,3}(\d{4})/i) ||
    rawText.match(/Kart\s*No[^\d]*(\d{4})/i) ||
    rawText.match(/\b(\d{4})\s*$/m);
  if (cardMatch) {
    cardLast4 = cardMatch[1];
  }

  // Extract statement date
  let statementDate = new Date().toLocaleDateString('tr-TR');
  const statementDateMatch =
    rawText.match(/Hesap\s*Kesim(?:\s*Tarihi)?[:\s]*(\d{2}[./\-]\d{2}[./\-]\d{4})/i) ||
    rawText.match(/(\d{2}[./\-]\d{2}[./\-]\d{4})/);
  if (statementDateMatch) {
    statementDate = statementDateMatch[1];
  }

  // Extract total debt and minimum payment
  let totalDebt = 0;
  const debtMatch =
    rawText.match(/D[oö]nem\s*Borcu[:\s]*([0-9.,]+)/i) ||
    rawText.match(/Toplam\s*Bor[cç][:\s]*([0-9.,]+)/i);
  if (debtMatch) {
    totalDebt = parseTurkishAmount(debtMatch[1]);
  }

  let minimumDue = 0;
  const minMatch = rawText.match(/Asgari\s*[Öö]deme(?:\s*Tutar[ıi])?[:\s]*([0-9.,]+)/i);
  if (minMatch) {
    minimumDue = parseTurkishAmount(minMatch[1]);
  }

  // Parse transaction lines flexibly for Turkish bank PDFs
  const lines = rawText.split(/\r?\n/);
  const items: ParsedStatementItem[] = [];
  let totalInterestAndFees = 0;

  const datePrefixRegex =
    /^(\d{1,2}[./\-]\d{1,2}[./\-]\d{2,4}|\d{1,2}\s+(?:Ocak|Şubat|Mart|Nisan|Mayıs|Haziran|Temmuz|Ağustos|Eylül|Ekim|Kasım|Aralık|Oca|Şub|Mar|Nis|May|Haz|Tem|Ağu|Eyl|Eki|Kas|Ara)(?:\s+\d{2,4})?)\s+(.+)$/i;

  const amountTokenRegex = /([+-]?\s*\d{1,3}(?:[.,]\d{3})*[.,]\d{2})\s*(?:TL|TRY|USD|EUR)?/gi;

  const skipLineKeywords = [
    'HESAP KESIM',
    'SON ODEME',
    'DONEM BORCU',
    'ASGARI ODEME',
    'ONCEKI DONEM',
    'KULLANILABILIR LIMIT',
    'KART LIMITI',
    'MUSTERI LIMITI',
    'ODEME - TESEKKUR',
    'TOPLAM BORC',
  ];

  let index = 1;
  let minIsoDate = '';
  let maxIsoDate = '';

  for (const line of lines) {
    const trimmed = line.replace(/\s+/g, ' ').trim();
    if (!trimmed || trimmed.length < 10) continue;

    const normLine = normalizeTurkish(trimmed);
    if (skipLineKeywords.some((kw) => normLine.includes(kw))) {
      continue;
    }

    const dateMatch = trimmed.match(datePrefixRegex);
    if (!dateMatch) continue;

    const rawDate = dateMatch[1];
    const rest = dateMatch[2].trim();

    // Find all monetary amount tokens in the line; usually the transaction amount is the first or last
    const amountMatches = [...rest.matchAll(amountTokenRegex)];
    if (amountMatches.length === 0) continue;

    // Pick the last substantial amount token (works when descriptions include numbers/installments)
    const chosen = amountMatches[amountMatches.length - 1];
    const rawAmt = chosen[1];
    const amount = parseTurkishAmount(rawAmt);
    if (amount <= 0) continue;

    const descRaw = rest.slice(0, chosen.index).replace(/[+-]\s*$/, '').trim();
    const desc = descRaw.replace(/\s{2,}/g, ' ').trim();
    if (!desc || desc.length < 2) continue;

    const isoDate = parseTurkishDateToISO(rawDate);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) continue;

    if (!minIsoDate || isoDate < minIsoDate) minIsoDate = isoDate;
    if (!maxIsoDate || isoDate > maxIsoDate) maxIsoDate = isoDate;

    // Only apply date range filter when explicitly passed
    if (filter) {
      if (filter.startDate && isoDate < filter.startDate) continue;
      if (filter.endDate && isoDate > filter.endDate) continue;
    }

    const { category, isInterest } = categorizeDescription(desc, customRules);
    if (isInterest) {
      totalInterestAndFees += amount;
    }

    items.push({
      id: `ocr-${index++}-${Date.now()}`,
      date: isoDate,
      description: desc,
      amount,
      category,
      type: isInterest ? 'interest_fee' : 'expense',
      selected: true,
      assignedTo: isInterest ? 'dudu' : 'joint',
    });
  }

  return {
    bankName,
    bank,
    cardLast4,
    statementDate,
    startDate: filter?.startDate || minIsoDate || '2026-01-01',
    endDate: filter?.endDate || maxIsoDate || new Date().toISOString().split('T')[0],
    totalDebt: totalDebt || items.reduce((acc, i) => acc + i.amount, 0),
    minimumDue: minimumDue || (totalDebt ? totalDebt * 0.2 : 0),
    totalInterestAndFees,
    items,
    rawTextPreview: rawText,
  };
};
