import { convertToWordsINR } from "@/lib/utils";

export function roundMoney(value: unknown): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.round(num * 100) / 100;
}

export function roundQty(value: unknown): number {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return 0;
  return Math.round(num * 1000) / 1000;
}

export type RecalculatedQuotationItem = {
  qty: number;
  rate: number;
  amount: number;
  [key: string]: unknown;
};

export function recalculateQuotationTotals(
  items: Array<Record<string, unknown>>,
  gstPercentInput: unknown,
) {
  const gstPercent = Math.min(100, Math.max(0, roundMoney(gstPercentInput || 18)));
  const recalculatedItems = items.map((item) => {
    const qty = roundQty(item.qty);
    const rate = roundMoney(item.rate);
    return {
      ...item,
      qty,
      rate,
      amount: roundMoney(qty * rate),
    };
  });

  const subtotal = roundMoney(recalculatedItems.reduce((sum, item) => sum + item.amount, 0));
  const gstAmount = roundMoney((subtotal * gstPercent) / 100);
  const grandTotal = roundMoney(subtotal + gstAmount);

  return {
    items: recalculatedItems,
    gstPercent,
    subtotal,
    gstAmount,
    grandTotal,
    amountInWords: convertToWordsINR(grandTotal),
  };
}

export function recalculateInvoiceTotals(input: {
  items: Array<Record<string, unknown>>;
  cgstRate: unknown;
  sgstRate: unknown;
  roundOff?: unknown;
}) {
  const cgstPercent = Math.min(100, Math.max(0, roundMoney(input.cgstRate ?? 9)));
  const sgstPercent = Math.min(100, Math.max(0, roundMoney(input.sgstRate ?? 9)));

  const items = input.items.map((item) => {
    const qty = roundQty(item.qty);
    const unitPrice = roundMoney(item.unitPrice ?? item.rate);
    return {
      ...item,
      qty,
      unitPrice,
      total: roundMoney(qty * unitPrice),
    };
  });

  const subTotal = roundMoney(items.reduce((sum, item) => sum + Number(item.total || 0), 0));
  const cgstAmount = roundMoney((subTotal * cgstPercent) / 100);
  const sgstAmount = roundMoney((subTotal * sgstPercent) / 100);
  const requestedRoundOff = roundMoney(input.roundOff ?? 0);
  const roundOff = Math.min(1, Math.max(-1, requestedRoundOff));
  const grandTotal = roundMoney(subTotal + cgstAmount + sgstAmount + roundOff);

  return {
    items,
    subTotal,
    cgstPercent,
    sgstPercent,
    cgstAmount,
    sgstAmount,
    roundOff,
    grandTotal,
    amountInWords: convertToWordsINR(grandTotal),
  };
}
