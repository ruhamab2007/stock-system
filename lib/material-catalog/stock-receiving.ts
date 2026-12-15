import { stockRequest } from "../stock-api";

export function readReceivingOptions(): Promise<{
    materials: {
        id: number;
        name: string;
        unit: string | null;
    }[];
    suppliers: {
        id: number;
        name: string;
    }[];
}> {
    return stockRequest("readReceivingOptions", []);
}

export type ReceiptInput = {
    requestId: string;
    fiscalYear: string;
    departmentId: string;
    staffId: string;
    documentNumber: string;
    receivedOn: string;
    details: string;
    lines: readonly {
        materialId: number;
        supplierId: number;
        quantity: string;
        price: string;
        sourceItemId: string;
    }[];
};

type ReceiptResult = {
    status: "saved" | "already-saved";
    id: number;
} | {
    status: "inactive-reference" | "quantity-overflow" | "request-conflict";
};

export function receiveStock(input: ReceiptInput): Promise<ReceiptResult> {
    return stockRequest("receiveStock", [input]);
}
