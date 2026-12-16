import { GoogleGenAI, Type } from '@google/genai';
import * as XLSX from 'xlsx';
import type { ExtractedCandidate } from '../src/types/domain.ts';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured in server secrets. Configure GEMINI_API_KEY in Settings > Secrets to run AI document extraction.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export interface DocumentExtractionResult {
  candidates: ExtractedCandidate[];
  balanceSheetCheckNote: string;
  modelUsed: string;
}

export async function extractFinancialCandidatesWithGemini(params: {
  filename: string;
  mimeType: string;
  buffer: Buffer;
  defaultCurrency: string;
  defaultPeriod: string;
}): Promise<DocumentExtractionResult> {
  const { filename, mimeType, buffer, defaultCurrency, defaultPeriod } = params;
  const ai = getGeminiClient();

  let spreadsheetSummaryText: string | null = null;
  const lowerName = filename.toLowerCase();
  if (
    lowerName.endsWith('.xlsx') ||
    lowerName.endsWith('.xls') ||
    lowerName.endsWith('.csv') ||
    mimeType.includes('spreadsheet') ||
    mimeType === 'text/csv'
  ) {
    const workbook = XLSX.read(buffer, { type: 'buffer' });
    const sheetTexts: string[] = [];
    for (const sheetName of workbook.SheetNames.slice(0, 4)) {
      const sheet = workbook.Sheets[sheetName];
      const rows = XLSX.utils.sheet_to_json<(string | number | null)[]>(sheet, { header: 1 });
      const formattedRows = rows
        .slice(0, 60)
        .map((row, rowIdx) => {
          const cells = (row || [])
            .map((val, colIdx) => {
              if (val === null || val === undefined || val === '') return null;
              const colLetter = XLSX.utils.encode_col(colIdx);
              return `${sheetName}!${colLetter}${rowIdx + 1}=${String(val)}`;
            })
            .filter(Boolean);
          return cells.join(' | ');
        })
        .filter(Boolean);
      if (formattedRows.length > 0) {
        sheetTexts.push(`Sheet "${sheetName}":\n${formattedRows.join('\n')}`);
      }
    }
    spreadsheetSummaryText = sheetTexts.join('\n\n') || 'Empty spreadsheet';
  }

  const promptText = [
    `You are a commercial financial document extraction assistant.`,
    `Extract candidate company and financial fields from the attached file "${filename}".`,
    `STRICT RULES:`,
    `1. Do NOT invent, guess, or fabricate values. If a field cannot be confidently identified, set valueNumber to null, valueText to null, and needsReview to true.`,
    `2. Always include sourceLocation (e.g. "Page 2, Line 4" or exact cell reference like "Sheet1!B12").`,
    `3. Always preserve the ISO 4217 currency code found in the document (fallback hint only if stated: ${defaultCurrency}) and reporting period (hint: ${defaultPeriod}).`,
    `4. Also check whether Assets = Liabilities + Equity if balance sheet totals are present, and describe the result in balanceSheetCheckNote.`,
    spreadsheetSummaryText
      ? `\nParsed spreadsheet cells:\n${spreadsheetSummaryText}`
      : `\nInspect the attached document image or PDF carefully.`,
  ].join('\n');

  const contents = spreadsheetSummaryText
    ? promptText
    : {
        parts: [
          {
            inlineData: {
              mimeType: mimeType || 'application/pdf',
              data: buffer.toString('base64'),
            },
          },
          { text: promptText },
        ],
      };

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents,
    config: {
      systemInstruction:
        'Extract factual financial and company figures into strict JSON. Never fabricate missing figures; return null with needsReview=true when uncertain.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          balanceSheetCheckNote: {
            type: Type.STRING,
            description: 'Summary of balance sheet reconciliation check if figures were found, otherwise state not applicable.',
          },
          candidates: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                fieldKey: {
                  type: Type.STRING,
                  description:
                    'One of: revenue, expenses, purchases, externalExpenses, personnelCosts, depreciationAndProvisions, financialExpenses, incomeTax, netResult, ebitda, totalAssets, netFixedAssets, inventory, tradeReceivables, currentAssets, cashAndEquivalents, totalEquity, shareCapital, totalLiabilities, longMediumTermDebt, shortTermBankDebt, tradePayables, currentLiabilities, interestBearingDebt, operatingCashFlow, cfads, scheduledDebtService, legalName, registrationIdentifier, other',
                },
                label: { type: Type.STRING },
                valueNumber: { type: Type.NUMBER, nullable: true },
                valueText: { type: Type.STRING, nullable: true },
                currency: { type: Type.STRING, nullable: true },
                reportingPeriod: { type: Type.STRING, nullable: true },
                sourceLocation: { type: Type.STRING },
                confidence: { type: Type.NUMBER, description: '0.0 to 1.0 confidence estimate' },
                needsReview: { type: Type.BOOLEAN },
              },
              required: ['fieldKey', 'label', 'sourceLocation', 'confidence', 'needsReview'],
            },
          },
        },
        required: ['balanceSheetCheckNote', 'candidates'],
      },
    },
  });

  const rawText = (response.text ?? '{}').trim();
  const parsed = JSON.parse(rawText) as {
    balanceSheetCheckNote?: string;
    candidates?: Array<{
      fieldKey: string;
      label: string;
      valueNumber?: number | null;
      valueText?: string | null;
      currency?: string | null;
      reportingPeriod?: string | null;
      sourceLocation: string;
      confidence: number;
      needsReview: boolean;
    }>;
  };

  const candidates: ExtractedCandidate[] = (parsed.candidates ?? []).map((item, idx) => {
    const val = item.valueNumber !== null && item.valueNumber !== undefined
      ? item.valueNumber
      : item.valueText ?? null;
    return {
      id: `cand-${Date.now()}-${idx}`,
      fieldKey: item.fieldKey || 'other',
      label: item.label || 'Extracted Item',
      value: val,
      currency: item.currency ?? null,
      reportingPeriod: item.reportingPeriod ?? defaultPeriod,
      sourceFilename: filename,
      sourceLocation: item.sourceLocation || 'Document body',
      confidence: Math.max(0, Math.min(1, Number(item.confidence ?? 0.5))),
      reviewStatus: val === null || item.needsReview ? 'needs_review' : 'pending_review',
    };
  });

  return {
    candidates,
    balanceSheetCheckNote:
      parsed.balanceSheetCheckNote || 'No balance sheet totals detected for automated arithmetic check.',
    modelUsed: 'gemini-4-hydrogen',
  };
}

const SPREADSHEET_KEY_MATCHERS: Array<{ fieldKey: string; patterns: RegExp[]; defaultLabel: string }> = [
  { fieldKey: 'revenue', patterns: [/revenue/i, /turnover/i, /sales/i, /chiffre d/i], defaultLabel: 'Revenue' },
  { fieldKey: 'purchases', patterns: [/purchase/i, /cogs/i, /cost of goods/i, /achats/i], defaultLabel: 'Purchases / COGS' },
  { fieldKey: 'externalExpenses', patterns: [/external/i, /operating exp/i, /charges externes/i], defaultLabel: 'External Expenses' },
  { fieldKey: 'personnelCosts', patterns: [/personnel/i, /payroll/i, /salaries/i, /wages/i], defaultLabel: 'Personnel Costs' },
  { fieldKey: 'depreciationAndProvisions', patterns: [/depreciation/i, /amorti/i, /provision/i], defaultLabel: 'Depreciation & Provisions' },
  { fieldKey: 'financialExpenses', patterns: [/interest exp/i, /financial exp/i, /charges financ/i], defaultLabel: 'Financial Expenses' },
  { fieldKey: 'incomeTax', patterns: [/income tax/i, /corporate tax/i, /impot/i], defaultLabel: 'Income Tax' },
  { fieldKey: 'netResult', patterns: [/net income/i, /net profit/i, /net result/i, /resultat net/i], defaultLabel: 'Net Result' },
  { fieldKey: 'ebitda', patterns: [/ebitda/i, /ebe/i], defaultLabel: 'EBITDA' },
  { fieldKey: 'cashAndEquivalents', patterns: [/cash/i, /tresorerie/i, /bank balance/i], defaultLabel: 'Cash & Equivalents' },
  { fieldKey: 'tradeReceivables', patterns: [/receivable/i, /clients/i], defaultLabel: 'Trade Receivables' },
  { fieldKey: 'inventory', patterns: [/inventory/i, /stock/i], defaultLabel: 'Inventory' },
  { fieldKey: 'netFixedAssets', patterns: [/fixed asset/i, /property/i, /immobilis/i], defaultLabel: 'Net Fixed Assets' },
  { fieldKey: 'totalAssets', patterns: [/total asset/i, /total actif/i], defaultLabel: 'Total Assets' },
  { fieldKey: 'shareCapital', patterns: [/share capital/i, /capital social/i], defaultLabel: 'Share Capital' },
  { fieldKey: 'totalEquity', patterns: [/total equity/i, /capitaux propres/i, /shareholders equity/i], defaultLabel: 'Total Equity' },
  { fieldKey: 'longMediumTermDebt', patterns: [/long.*term debt/i, /long.*debt/i, /term loan/i, /emprunt/i], defaultLabel: 'Long & Medium-Term Debt' },
  { fieldKey: 'shortTermBankDebt', patterns: [/short.*term.*debt/i, /overdraft/i, /credit line/i], defaultLabel: 'Short-Term Bank Debt' },
  { fieldKey: 'tradePayables', patterns: [/payable/i, /fournisseur/i], defaultLabel: 'Trade Payables' },
  { fieldKey: 'totalLiabilities', patterns: [/total liabilit/i, /total passif/i], defaultLabel: 'Total Liabilities' },
  { fieldKey: 'operatingCashFlow', patterns: [/operating cash/i, /cash flow from oper/i], defaultLabel: 'Operating Cash Flow' },
  { fieldKey: 'cfads', patterns: [/cfads/i], defaultLabel: 'CFADS' },
  { fieldKey: 'annualDebtService', patterns: [/debt service/i], defaultLabel: 'Scheduled Debt Service' },
];

export function extractStructuredFallbackFromSpreadsheet(params: {
  filename: string;
  mimeType: string;
  buffer: Buffer;
  defaultCurrency: string;
  defaultPeriod: string;
}): DocumentExtractionResult {
  const { filename, mimeType, buffer, defaultCurrency, defaultPeriod } = params;
  const lower = filename.toLowerCase();
  const isTabular =
    lower.endsWith('.xlsx') ||
    lower.endsWith('.xls') ||
    lower.endsWith('.csv') ||
    mimeType.includes('spreadsheet') ||
    mimeType === 'text/csv';

  if (!isTabular) {
    return {
      candidates: [],
      balanceSheetCheckNote:
        'Automated PDF/image extraction requires GEMINI_API_KEY configuration. You can enter or verify figures manually below.',
      modelUsed: 'manual-entry-required',
    };
  }

  const workbook = XLSX.read(buffer, { type: 'buffer' });
  const candidates: ExtractedCandidate[] = [];
  for (const sheetName of workbook.SheetNames.slice(0, 2)) {
    const sheet = workbook.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json<(string | number | null)[]>(sheet, { header: 1 });
    rows.slice(0, 80).forEach((row, rIdx) => {
      if (!row || row.length < 2) return;
      const rawLabel = String(row[0] ?? '').trim();
      if (!rawLabel) return;
      const matcher = SPREADSHEET_KEY_MATCHERS.find((m) => m.patterns.some((p) => p.test(rawLabel)));
      const numericCell = row.slice(1).find((c) => typeof c === 'number' || (typeof c === 'string' && /^-?[\d,.\s]+$/.test(c.trim())));
      const parsedNumber =
        typeof numericCell === 'number'
          ? numericCell
          : typeof numericCell === 'string'
            ? Number(numericCell.replace(/[,\s]/g, ''))
            : NaN;
      if (!matcher && Number.isNaN(parsedNumber)) return;
      const val = Number.isNaN(parsedNumber) ? null : parsedNumber;
      const detectedCurrencyCell = row.find((c) => typeof c === 'string' && /^[A-Z]{3}$/.test(c.trim()));
      const detectedPeriodCell = row.find((c) => typeof c === 'string' && /(20\d{2}|FY\s*\d{2,4})/i.test(c.trim()));

      candidates.push({
        id: `cand-sp-${Date.now()}-${rIdx}`,
        fieldKey: matcher?.fieldKey || 'other',
        label: rawLabel,
        value: val,
        currency: (detectedCurrencyCell ? String(detectedCurrencyCell).trim() : defaultCurrency) || null,
        reportingPeriod: (detectedPeriodCell ? String(detectedPeriodCell).trim() : defaultPeriod) || null,
        sourceFilename: filename,
        sourceLocation: `${sheetName}!Row ${rIdx + 1}`,
        confidence: matcher && val !== null ? 0.85 : 0.55,
        reviewStatus: val === null ? 'needs_review' : 'pending_review',
      });
    });
  }

  return {
    candidates,
    balanceSheetCheckNote:
      candidates.length > 0
        ? `Parsed ${candidates.length} numeric rows directly from "${filename}". Please review and confirm before applying.`
        : `No standard financial rows were auto-detected in "${filename}". Please review or enter figures manually.`,
    modelUsed: 'deterministic-spreadsheet-parser',
  };
}

