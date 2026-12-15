import { stockRequest } from "../stock-api";

type AuditMaterial = {
    id: number;
    name: string;
    stock: number;
    unit: string | null;
};

type Movement = {
    id: number;
    date: string;
    name: string;
    legacyCode: string | null;
    quantity: number;
};

export type ReceiptAuditRow = Movement & {
    price: number;
    remaining: number;
    supplier: string | null;
    receiptId: number | null;
    editable: number;
};

export type IssueAuditRow = Movement & {
    requisition: string | null;
    department: string | null;
    requester: string | null;
};

export const auditPageSize = 30;

export function listAuditMaterials(): Promise<(AuditMaterial)[]> {
    return stockRequest("listAuditMaterials", []);
}

export function readReceivingAudit(year: number, material: number, receiptPage: number, issuePage: number): Promise<{
    receipts: (Movement & {
        price: number;
        remaining: number;
        supplier: string | null;
        receiptId: number | null;
        editable: number;
    })[];
    issues: (Movement & {
        requisition: string | null;
        department: string | null;
        requester: string | null;
    })[];
}> {
    return stockRequest("readReceivingAudit", [year, material, receiptPage, issuePage]);
}
