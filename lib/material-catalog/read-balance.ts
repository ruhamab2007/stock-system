import { stockRequest } from "../stock-api";

export type MaterialBalance = {
    id: number;
    name: string;
    unit: string | null;
    stock: number;
    lots: number;
    received: number;
    issued: number;
    threshold: number;
};

export type LotBalance = {
    id: number;
    receivedOn: string | null;
    received: number;
    issued: number;
    remaining: number;
    price: number;
};

export function readMaterialBalances(query: string): Promise<(MaterialBalance)[]> {
    return stockRequest("readMaterialBalances", [query]);
}

export function readLotBalances(id: number): Promise<(LotBalance)[]> {
    return stockRequest("readLotBalances", [id]);
}

export function readFiscalBalance(year: number): Promise<{
    opening: number | null;
    duplicateOpening: boolean;
    received: number;
    issued: number;
    closing: number | null;
}> {
    return stockRequest("readFiscalBalance", [year]);
}
