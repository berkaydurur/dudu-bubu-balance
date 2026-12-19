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

// Converts date formats like 15.10.2026 or 15/10/2026 to YYYY-MM-DD
export const parseTurkishDateToISO = (dateStr: string): string => {
  const parts = dateStr.replace(/\//g, '.').split('.');
  if (parts.length === 3) {
    const day = parts[0].padStart(2, '0');
    const month = parts[1].padStart(2, '0');
    let year = parts[2];
    if (year.length === 2) year = `20${year}`;
    return `${year}-${month}-${day}`;
  }
  return dateStr;
};

// Extracts numerical amount from Turkish text (e.g. "1.450,50 TL" -> 1450.50)
export const parseTurkishAmount = (amountStr: string): number => {
  const cleaned = amountStr
    .replace(/[^\d,.-]/g, '')
    .replace(/\./g, '')
    .replace(',', '.');
  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : Math.abs(num);
};

export const parseRawStatementText = (
  rawText: string,
  filter?: DateRangeFilter,
  customRules?: CustomCategoryRule[]
): StatementParseResult => {
  const { bank, bankName } = detectBankFromText(rawText);

  // Extract card last 4 digits
  let cardLast4 = '4192';
  const cardMatch = rawText.match(/(?:\*{3,4}\s*){1,3}(\d{4})/i) || rawText.match(/Kart\s*No[^\d]*(\d{4})/i);
  if (cardMatch) {
    cardLast4 = cardMatch[1];
  }

  // Extract dates
  let statementDate = '15/10/2026';
  const statementDateMatch =
    rawText.match(/Hesap\s*Kesim(?:\s*Tarihi)?[:\s]*(\d{2}[./]\d{2}[./]\d{4})/i) ||
    rawText.match(/(\d{2}[./]\d{2}[./]\d{4})/);
  if (statementDateMatch) {
    statementDate = statementDateMatch[1];
  }

  // Extract total debt and minimum payment
  let totalDebt = 0;
  const debtMatch = rawText.match(/D[oö]nem\s*Borcu[:\s]*([0-9.,]+)/i) || rawText.match(/Toplam\s*Bor[cç][:\s]*([0-9.,]+)/i);
  if (debtMatch) {
    totalDebt = parseTurkishAmount(debtMatch[1]);
  }

  let minimumDue = 0;
  const minMatch = rawText.match(/Asgari\s*[Öö]deme[:\s]*([0-9.,]+)/i);
  if (minMatch) {
    minimumDue = parseTurkishAmount(minMatch[1]);
  }

  // Parse transaction lines
  const lines = rawText.split('\n');
  const items: ParsedStatementItem[] = [];
  let totalInterestAndFees = 0;

  // Regex pattern for transaction lines: Date (DD.MM.YYYY or DD/MM/YYYY) + Description + Amount (XXX,XX TL)
  const txLineRegex = /(\d{2}[./]\d{2}[./]\d{2,4})\s+(.+?)\s+([0-9.,]+)\s*(?:TL)?$/i;

  let index = 1;
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    // Ignore headers
    if (
      trimmed.startsWith('Hesap Kesim') ||
      trimmed.startsWith('Son Ödeme') ||
      trimmed.startsWith('Dönem Borcu') ||
      trimmed.startsWith('Asgari Ödeme')
    ) {
      continue;
    }

    const match = trimmed.match(txLineRegex);
    if (match) {
      const rawDate = match[1];
      const desc = match[2].trim();
      const rawAmt = match[3];

      const isoDate = parseTurkishDateToISO(rawDate);
      const amount = parseTurkishAmount(rawAmt);

      if (amount <= 0) continue;

      // Check date range filter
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
  }

  // If no lines matched regex or this was a simulated format, calculate fallback items if totalDebt was found
  if (items.length === 0 && totalDebt > 0) {
    items.push({
      id: `ocr-fallback-${Date.now()}`,
      date: parseTurkishDateToISO(statementDate),
      description: `${bankName} Dönem Borcu`,
      amount: totalDebt,
      category: 'other',
      type: 'expense',
      selected: true,
      assignedTo: 'joint',
    });
  }

  return {
    bankName,
    bank,
    cardLast4,
    statementDate,
    startDate: filter?.startDate || '2026-09-15',
    endDate: filter?.endDate || '2026-10-15',
    totalDebt: totalDebt || items.reduce((acc, i) => acc + i.amount, 0),
    minimumDue: minimumDue || (totalDebt ? totalDebt * 0.2 : 0),
    totalInterestAndFees,
    items,
    rawTextPreview: rawText,
  };
};
