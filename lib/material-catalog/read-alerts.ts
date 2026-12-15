import { stockRequest } from "../stock-api";

type LowStock = {
    id: number;
    name: string;
    category: string | null;
    unit: string | null;
    stock: number;
    threshold: number;
    reserved: number;
    available: number;
};

export function readStockAlerts(query: string): Promise<(LowStock)[]> {
    return stockRequest("readStockAlerts", [query]);
}
