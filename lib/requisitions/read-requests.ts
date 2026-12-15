import { stockRequest } from "../stock-api";

import type { WarehouseSession } from "../warehouse-account/session";

export const restrictedDepartments = ["210", "215", "220", "225", "230", "235", "240"];

export type RequestOption = {
    id: number;
    name: string;
};

type StaffOption = {
    id: string;
    name: string;
    department: string;
};

type MaterialOption = RequestOption & {
    stock: number;
    threshold: number | null;
    unit: string | null;
};

export type DraftSummary = {
    id: number;
    number: string;
    year: string;
    subject: string;
};

export type RequestDraft = DraftSummary & {
    date: string;
    requester: string;
    subdepartment: number;
    remarks: string;
    revision: number;
    lines: {
        materialId: number;
        quantity: number;
        name: string | null;
    }[];
};

export function readRequester(id: string): Promise<StaffOption | undefined> {
    return stockRequest("readRequester", [id]);
}

export function readRequestMaterials(departmentId: string): Promise<MaterialOption[]> {
    return stockRequest("readRequestMaterials", [departmentId]);
}

export function readRequestOptions(session: WarehouseSession): Promise<{
    subdepartments: (RequestOption & {
        department: string;
    })[];
    people: (StaffOption)[];
    materials: MaterialOption[];
}> {
    return stockRequest("readRequestOptions", [session]);
}

export function readRequestPeople(session: Pick<WarehouseSession, "role" | "departmentId">): Promise<(StaffOption)[]> {
    return stockRequest("readRequestPeople", [session]);
}

export function readRequestDraft(id: number, session: WarehouseSession): Promise<RequestDraft | undefined> {
    return stockRequest("readRequestDraft", [id, session]);
}
