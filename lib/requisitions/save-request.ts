import { stockRequest } from "../stock-api";

import type { WarehouseSession } from "../warehouse-account/session";

export type RequestInput = {
    id?: number;
    revision?: number;
    date: string;
    requester: string;
    subdepartment: number;
    subject: string;
    remarks: string;
    lines: {
        materialId: number;
        quantity: number;
    }[];
};

type Result = {
    status: "saved";
    id: number;
    number: string;
    year: string;
} | {
    status: "denied" | "stale" | "reference" | "stock";
};

export function saveRequest(input: RequestInput, session: WarehouseSession): Promise<Result> {
    return stockRequest("saveRequest", [input, session]);
}
