import { stockRequest } from "../stock-api";

export type ReceiptSummary = {
    id: number;
    year: string;
    number: string;
    date: string | null;
    details: string | null;
    department: string;
    staff: string | null;
};

type Lot = {
    id: number;
    materialId: number;
    material: string | null;
    supplier: string | null;
    quantity: number;
    remaining: number;
    price: number;
    hasHistory: number;
};

type Correction = {
    id: number;
    lotId: number;
    staff: string;
    reason: string;
    date: string;
    oldQuantity: number;
    newQuantity: number;
    oldPrice: number;
    newPrice: number;
};

export function findReceipts(query: string, page: number, year?: string): Promise<{
    rows: (ReceiptSummary)[];
    hasNext: boolean;
    offset: number;
}> {
    return stockRequest("findReceipts", [query, page, year]);
}

export function readReceipt(id: number): Promise<{
    receipt: ReceiptSummary;
    lots: (Lot)[];
    corrections: (Correction)[];
} | null> {
    return stockRequest("readReceipt", [id]);
}

export type CorrectionInput = {
    receiptId: number;
    lotId: number;
    staffId: string;
    reason: string;
    quantity: string;
    price: string;
    previousQuantity: string;
    previousPrice: string;
};

type CorrectionResult = "saved" | "unchanged" | "missing" | "stale" | "issued" | "balance";

export function correctReceiptLot(input: CorrectionInput): Promise<CorrectionResult> {
    return stockRequest("correctReceiptLot", [input]);
}
