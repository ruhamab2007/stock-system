import { stockRequest } from "../stock-api";

export type MovementKind = "received" | "issued";

export type MovementRow = {
    id: number;
    date: string;
    name: string | null;
    materialId: number;
    unit: string | null;
    quantity: number;
    price: number;
    value: string;
    sourceId: number;
    sourceNumber: string | null;
};

export function fiscalDateRange(year: number): [string, string] {
  return [`${year - 544}-10-01`, `${year - 543}-10-01`];
}

export function readMovementRows(kind: MovementKind, year: number, page: number): Promise<{
    rows: (MovementRow)[];
    hasNext: boolean;
}> {
    return stockRequest("readMovementRows", [kind, year, page]);
}

export function readMovementSummary(year: number, throughMonth?: string): Promise<{
    opening: number | null;
    duplicateOpening: boolean;
    months: {
        key: string;
        opening: number | null;
        received: number | null;
        issued: number | null;
        closing: number | null;
    }[];
}> {
    return stockRequest("readMovementSummary", [year, throughMonth]);
}
