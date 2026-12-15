import { stockRequest } from "../stock-api";

export type IssuanceInput = {
    requisitionId: number;
    issuedOn: string;
    recipientId: string;
    lines: readonly {
        lineId: number;
        quantity: number;
    }[];
};

export type IssuanceResult = {
    status: "saved";
    requisitionId: number;
    totalValue: number;
    requesterId: string;
    documentNumber: string;
} | {
    status: "invalid-input" | "not-pending" | "lines-changed";
} | {
    status: "insufficient-stock";
    materialId: number;
};

export function saveIssuance(input: IssuanceInput): Promise<IssuanceResult> {
    return stockRequest("saveIssuance", [input]);
}
