import { stockRequest } from "../stock-api";

export function listOpeningBalances(): Promise<{
    year: number;
    amount: string;
}[]> {
    return stockRequest("listOpeningBalances", []);
}

export function writeOpeningBalance(year: string, mode: "add" | "edit" | "delete", amount: string): Promise<"saved" | "missing" | "busy" | "duplicate" | "exists"> {
    return stockRequest("writeOpeningBalance", [year, mode, amount]);
}
