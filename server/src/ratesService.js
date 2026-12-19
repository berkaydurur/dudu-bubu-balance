const TCMB_RATES_URL =
  'https://www.tcmb.gov.tr/wps/wcm/connect/TR/TCMB+TR/Main+Menu/Istatistikler/Bankacilik+Verileri/Kredi_Karti_Islemlerinde_Uygulanacak_Azami_Faiz_Oranlari';

const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const FETCH_TIMEOUT_MS = 10000;

const FALLBACK_RATES = {
  source: 'fallback',
  effectiveDate: '1/12/2026',
  fetchedAt: null,
  referenceRate: 2.94,
  tiers: {
    low: { label: '30.000 TL altı', contractual: 3.08, late: 3.38 },
    mid: { label: '30.000-180.000 TL', contractual: 3.58, late: 3.88 },
    high: { label: '180.000 TL üzeri', contractual: 4.08, late: 4.38 },
  },
  cashAdvance: { contractual: 4.08, late: 4.38 },
  fx: { contractual: 2.86, late: 3.16 },
};

let cachedRates = null;
let cachedAt = 0;

function stripHtml(str) {
  return str
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseTrNumber(value) {
  if (typeof value !== 'string') return NaN;
  const cleaned = value.replace('%', '').replace(/\s+/g, '').replace(',', '.');
  return Number.parseFloat(cleaned);
}

function parseTrDate(value) {
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(value.trim());
  if (!match) return null;
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  return new Date(year, month - 1, day);
}

function parseTcmbHtml(html) {
  const tableMatch = html.match(/<table[^>]*>[\s\S]*?<\/table>/i);
  if (!tableMatch) return null;

  const rows = tableMatch[0].match(/<tr[^>]*>[\s\S]*?<\/tr>/gi) || [];
  let tierLabels = {
    low: '30.000 TL altı',
    mid: '30.000-180.000 TL',
    high: '180.000 TL üzeri',
  };

  const dataRows = [];

  for (const rowHtml of rows) {
    const rawCells = rowHtml.match(/<t[dh][^>]*>[\s\S]*?<\/t[dh]>/gi) || [];
    const cells = rawCells.map(stripHtml).filter(Boolean);
    if (cells.length === 0) continue;

    // Try to detect dynamic tier labels (e.g. "30.000 TL altında" / "40.000 TL altında")
    const joined = cells.join(' ');
    if (/TL\s*alt/i.test(joined) && /aras/i.test(joined) && /TL\s*üzer/i.test(joined)) {
      const lowCell = cells.find((c) => /alt/i.test(c));
      const midCell = cells.find((c) => /aras/i.test(c));
      const highCell = cells.find((c) => /üzer/i.test(c));
      if (lowCell) tierLabels.low = lowCell.replace(/\*+/g, '').trim();
      if (midCell) tierLabels.mid = midCell.replace(/\*+/g, '').trim();
      if (highCell) tierLabels.high = highCell.replace(/\*+/g, '').trim();
      continue;
    }

    const effectiveDate = cells[0];
    const parsedDate = parseTrDate(effectiveDate);
    if (!parsedDate || cells.length < 10) continue;

    const nums = cells.slice(1).map(parseTrNumber);
    if (nums.slice(0, 9).some((n) => Number.isNaN(n))) continue;

    dataRows.push({
      parsedDate,
      effectiveDate,
      referenceRate: nums[0],
      tiers: {
        low: { label: tierLabels.low, contractual: nums[1], late: nums[2] },
        mid: { label: tierLabels.mid, contractual: nums[3], late: nums[4] },
        high: { label: tierLabels.high, contractual: nums[5], late: nums[6] },
      },
      cashAdvance: { contractual: nums[7], late: nums[8] },
      fx:
        nums.length >= 11 && !Number.isNaN(nums[9]) && !Number.isNaN(nums[10])
          ? { contractual: nums[9], late: nums[10] }
          : FALLBACK_RATES.fx,
    });
  }

  if (dataRows.length === 0) return null;

  // Prefer the newest row whose effectiveDate is already active (<= today)
  const today = new Date();
  const active =
    dataRows.find((r) => r.parsedDate.getTime() <= today.getTime()) || dataRows[0];

  return {
    source: 'tcmb',
    effectiveDate: active.effectiveDate,
    fetchedAt: new Date().toISOString(),
    referenceRate: active.referenceRate,
    tiers: active.tiers,
    cashAdvance: active.cashAdvance,
    fx: active.fx,
  };
}

export async function getTcmbInterestRates({ forceRefresh = false } = {}) {
  const now = Date.now();
  if (!forceRefresh && cachedRates && now - cachedAt < CACHE_TTL_MS) {
    return { ...cachedRates, cached: true };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const response = await fetch(TCMB_RATES_URL, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; CapaciousBudgetApp/1.0)',
        Accept: 'text/html,application/xhtml+xml',
      },
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`TCMB HTTP ${response.status}`);
    }

    const html = await response.text();
    const parsed = parseTcmbHtml(html);
    if (!parsed) {
      throw new Error('Could not parse TCMB interest rates table');
    }

    cachedRates = parsed;
    cachedAt = now;
    return { ...parsed, cached: false };
  } catch (err) {
    console.warn('[ratesService] TCMB fetch failed, using cached/fallback:', err.message);
    if (cachedRates) {
      return { ...cachedRates, cached: true, stale: true };
    }
    return { ...FALLBACK_RATES, cached: false, stale: true };
  } finally {
    clearTimeout(timeout);
  }
}
