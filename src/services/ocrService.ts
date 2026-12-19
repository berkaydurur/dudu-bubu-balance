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
    norm.includes('FA Z') ||
    norm.includes('BSMV') ||
    norm.includes('KKDF') ||
    norm.includes('AIDAT') ||
    norm.includes('UYELIK UCRETI') ||
    norm.includes('GECIKME') ||
    norm.includes('MASRAF') ||
    norm.includes('NAKIT AVANS') ||
    norm.includes('LIMIT ASIM')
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
    norm.includes('HIPERMARKET') ||
    norm.includes('HAPPY CENTER') ||
    norm.includes('BAKKAL') ||
    norm.includes('PEYNIR') ||
    norm.includes('CIFTLI') ||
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
    norm.includes('CORBA') ||
    norm.includes('BURGER') ||
    norm.includes('PIZZA') ||
    norm.includes('TRATTORIA') ||
    norm.includes('LOKANTA') ||
    norm.includes('PASTANE') ||
    norm.includes('FIRIN') ||
    norm.includes('UNLU MAMUL') ||
    norm.includes('UBER EATS') ||
    norm.includes('GETIR YEMEK')
  ) {
    return { category: 'dining', isInterest: false };
  }

  if (
    norm.includes('ZARA') ||
    norm.includes('DEFACTO') ||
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
    norm.includes('AVM') ||
    norm.includes('OZDILEK') ||
    norm.includes('GRATIS') ||
    norm.includes('JAPON PAZARI')
  ) {
    return { category: 'shopping', isInterest: false };
  }

  if (
    norm.includes('NETFLIX') ||
    norm.includes('SPOTIFY') ||
    norm.includes('GOOGLE ONE') ||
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
    norm.includes('MARTI') ||
    norm.includes('BELBIM') ||
    norm.includes('ISTANBULKART')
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
  SUB: '02', SUBAT: '02', UBAT: '02', UB: '02',
  MAR: '03', MART: '03',
  NIS: '04', NISAN: '04', NSAN: '04',
  MAY: '05', MAYIS: '05', MAYS: '05',
  HAZ: '06', HAZIRAN: '06', HAZRAN: '06',
  TEM: '07', TEMMUZ: '07',
  AGU: '08', AGUSTOS: '08', AUSTOS: '08',
  EYL: '09', EYLUL: '09',
  EKI: '10', EKIM: '10', EKM: '10',
  KAS: '11', KASIM: '11', KASM: '11',
  ARA: '12', ARALIK: '12', ARALK: '12',
};

// Converts date formats like 15.10.2026, 15/10/26, 15-10-2026, "15 Kasım 2026" or Garanti's "15 Kas m 2026" to YYYY-MM-DD
export const parseTurkishDateToISO = (dateStr: string): string => {
  const trimmed = dateStr.replace(/\u00a0/g, ' ').trim();
  const numericParts = trimmed.replace(/[\/\-]/g, '.').split('.');
  if (numericParts.length === 3 && numericParts.every((p) => /^\d+$/.test(p))) {
    const day = numericParts[0].padStart(2, '0');
    const month = numericParts[1].padStart(2, '0');
    let year = numericParts[2];
    if (year.length === 2) year = `20${year}`;
    return `${year}-${month}-${day}`;
  }

  const norm = normalizeTurkish(trimmed);
  const textMatch = norm.match(/^(\d{1,2})\s+([A-Z]+(?:\s+[A-Z]+)?)\s+(\d{2,4})$/) ||
    norm.match(/^(\d{1,2})\s+([A-Z]{3,8})$/);
  if (textMatch) {
    const day = textMatch[1].padStart(2, '0');
    const monthCompact = textMatch[2].replace(/\s+/g, '');
    const monthKey = monthCompact.slice(0, 3);
    const month = TR_MONTH_MAP[monthCompact] || TR_MONTH_MAP[monthKey];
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
  customRules?: CustomCategoryRule[],
  defaultAssignedTo: 'dudu' | 'bubu' = 'dudu'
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

  // Extract statement date (numeric OR Turkish month like "23 Kasım 2026")
  let statementDate = new Date().toLocaleDateString('tr-TR');
  let statementIsoDate = new Date().toISOString().split('T')[0];
  const statementDateTextMatch =
    rawText.match(/Hesap\s*Kesim(?:\s*Tarihi)?[:\s]*(\d{2}[./\-]\d{2}[./\-]\d{4})/i) ||
    rawText.match(/Hesap\s*Kesim(?:\s*Tarihi)?[:\s]*(\d{1,2}\s+[^\s\d]+(?:\s+[^\s\d]+)?\s+\d{4})/i) ||
    rawText.match(/(\d{2}[./\-]\d{2}[./\-]\d{4})/);
  if (statementDateTextMatch) {
    statementDate = statementDateTextMatch[1].trim();
    const parsedStmt = parseTurkishDateToISO(statementDate);
    if (/^\d{4}-\d{2}-\d{2}$/.test(parsedStmt)) {
      statementIsoDate = parsedStmt;
    }
  }

  // Extract total debt and minimum payment (supports "Dönem Borcunuz" & "Min. Ödeme Tutarı")
  let totalDebt = 0;
  const debtMatch =
    rawText.match(/D[oö]nem\s*Borc(?:u|unuz)[:\s]*([0-9.,]+)/i) ||
    rawText.match(/Toplam\s*Bor[cç](?:unuz)?[:\s]*([0-9.,]+)/i);
  if (debtMatch) {
    totalDebt = parseTurkishAmount(debtMatch[1]);
  }

  let minimumDue = 0;
  const minMatch =
    rawText.match(/Asgari\s*[Öö]deme(?:\s*Tutar[ıi])?[:\s]*([0-9.,]+)/i) ||
    rawText.match(/En\s*Az\s*[Öö]deme(?:\s*Tutar[ıi])?[:\s]*([0-9.,]+)/i) ||
    rawText.match(/Min\.?\s*[Öö]deme(?:\s*Tutar[ıi](?:n[ıi]z)?)?[:\s]*([0-9.,]+)/i);
  if (minMatch) {
    minimumDue = parseTurkishAmount(minMatch[1]);
  }

  // Parse transaction lines flexibly for Turkish bank PDFs (including Garanti missing Turkish glyph PDFs)
  const lines = rawText.split(/\r?\n/);
  const items: ParsedStatementItem[] = [];
  let totalInterestAndFees = 0;

  const monthPattern =
    '(?:Ocak|[ŞS]?ubat|Mart|N[iıİ ]?san|May[iıİ ]?s|Haz[iıİ ]?ran|Temmuz|A[ğg ]?ustos|Eyl[üu]l|Ek[iıİ ]?m|Kas[iıİ ]?m|Aral[iıİ ]?k|Oca|[ŞS]?ub|Mar|Nis|May|Haz|Tem|A[ğg]u|Eyl|Eki|Kas|Ara)';

  const datePrefixRegex = new RegExp(
    `^(\\d{1,2}[./\\-]\\d{1,2}[./\\-]\\d{2,4}|\\d{1,2}\\s+${monthPattern}(?:\\s+\\d{2,4})?)\\s+(.+)$`,
    'i'
  );

  const amountTokenRegex = /([+-]?\s*\d{1,3}(?:[.,]\d{3})*[.,]\d{2})\s*(?:TL|TRY|USD|EUR)?([+-])?/gi;

  const skipLineKeywords = [
    'HESAP KESIM',
    'SON ODEME',
    'DONEM BORCU',
    'ASGARI ODEME',
    'EN AZ ODEME',
    'ONCEKI DONEM',
    'ONCEKI BAKIYE',
    'KULLANILABILIR LIMIT',
    'KULLANILABILIR KART LIMITI',
    'KART LIMITI',
    'MUSTERI LIMITI',
    'NAKIT AVANS LIMITI',
    'ODEME - TESEKKUR',
    'ODEMENIZ',
    'TESEKKUR EDER',
    'TESEKKURLER',
    'EKKUR EDER',
    'TOPLAM BORC',
    'GENEL TOPLAM',
    'EKSTRE SAYFASI',
  ];

  // Undated interest/fee summary lines at top of Garanti statements
  const undatedFeeRegex =
    /^(D[OÖ]NEM\s*FA[Iİ ]?Z[Iİ]?|L[Iİ ]?M[Iİ ]?T\s*A[ŞS ]?[Iİ ]?M\s*FA[Iİ ]?Z[Iİ]?|KKDF\s*\+\s*BSMV|YILLIK\s*KART\s*[UÜ]CRET[Iİ]?|GEC[Iİ ]?KME\s*FA[Iİ ]?Z[Iİ]?)\s+(\d{1,3}(?:[.,]\d{3})*[.,]\d{2})\s*(?:TL)?$/i;

  let index = 1;
  let minIsoDate = '';
  let maxIsoDate = '';

  for (const line of lines) {
    // Strip minor leading OCR artifacts (e.g. "| 31/10/2026" or "» 01/11/2026")
    const trimmed = line
      .replace(/\u00a0/g, ' ')
      .replace(/^[^A-Za-z0-9ÇĞİÖŞÜçğıöşü]+/, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (!trimmed || trimmed.length < 8) continue;

    const normLine = normalizeTurkish(trimmed);
    if (skipLineKeywords.some((kw) => normLine.includes(kw))) {
      continue;
    }

    // Skip Akbank payment lines marked with "(-)" or Garanti "+" credits
    if (/\(\s*-\s*\)\s*$/.test(trimmed)) continue;

    // Check undated interest/fee lines first (e.g. "DÖNEM FAİZİ 2.536,55", "KKDF + BSMV 761,07")
    const feeMatch = trimmed.match(undatedFeeRegex);
    if (feeMatch && !trimmed.includes('%')) {
      const feeAmount = parseTurkishAmount(feeMatch[2]);
      if (feeAmount > 0) {
        const feeDate = statementIsoDate;
        if (!minIsoDate || feeDate < minIsoDate) minIsoDate = feeDate;
        if (!maxIsoDate || feeDate > maxIsoDate) maxIsoDate = feeDate;
        if (!filter || ((!filter.startDate || feeDate >= filter.startDate) && (!filter.endDate || feeDate <= filter.endDate))) {
          const cleanFeeTitle = /L.{0,2}M.{0,2}T\s*A.{0,2}M/i.test(feeMatch[1])
            ? 'LİMİT AŞIM FAİZİ'
            : /D[OÖ]NEM\s*FA/i.test(feeMatch[1])
            ? 'DÖNEM FAİZİ'
            : feeMatch[1].replace(/FA\s*Z/i, 'FAİZİ').trim();
          totalInterestAndFees += feeAmount;
          items.push({
            id: `ocr-${index++}-${Date.now()}`,
            date: feeDate,
            description: cleanFeeTitle,
            amount: feeAmount,
            category: 'interest_fee',
            type: 'interest_fee',
            selected: true,
            assignedTo: defaultAssignedTo,
          });
        }
      }
      continue;
    }

    const dateMatch = trimmed.match(datePrefixRegex);
    if (!dateMatch) continue;

    const rawDate = dateMatch[1];
    const rest = dateMatch[2].trim();

    // Skip Garanti payment/credit lines ending with '+' or Akbank '(-)'
    if (/\+\s*$/.test(rest) || /\(\s*-\s*\)/.test(rest)) continue;

    // Find all monetary amount tokens in the line
    const amountMatches = [...rest.matchAll(amountTokenRegex)];
    if (amountMatches.length === 0) continue;

    // Smart column picking:
    // On Akbank statements, Chip-para (e.g. 0.30, 0.01, 0.10, 0.13) appears AFTER the real Borç Tutarı (e.g. 302.96, 70.00).
    // If there are >= 2 amounts and the last amount is a small reward (< 5 TL) while an earlier amount is much larger, pick the earlier amount.
    let chosen = amountMatches[amountMatches.length - 1];
    if (amountMatches.length >= 2) {
      const lastAmt = parseTurkishAmount(chosen[1]);
      const prevMatch = amountMatches[amountMatches.length - 2];
      const prevAmt = parseTurkishAmount(prevMatch[1]);
      if (lastAmt > 0 && lastAmt <= 5 && prevAmt > lastAmt * 5) {
        chosen = prevMatch;
      }
    }

    if (chosen[2] === '+') continue; // payment/credit
    const rawAmt = chosen[1];
    const amount = parseTurkishAmount(rawAmt);
    if (amount <= 0) continue;

    // Strip trailing bonus/installment helper numbers cleanly from description
    let desc = rest.slice(0, chosen.index).replace(/[+-]\s*$/, '').trim();
    desc = desc.replace(/\s+\d{1,3},\d{2}\s*$/, '').replace(/\s{2,}/g, ' ').trim();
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
      assignedTo: defaultAssignedTo,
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
