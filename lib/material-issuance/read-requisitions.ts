import { stockRequest } from "../stock-api";

import { type HistoryScope } from "./history-scope";

type PendingRequisition = {
    id: number;
    number: string;
    fiscalYear: string;
    subject: string;
    status: "P" | "R";
};

type StockLot = {
    id: number;
    receivedAt: string;
    remainingQuantity: number;
    unitPrice: number;
};

type RequisitionLine = {
    id: number;
    status: string;
    materialId: number;
    materialName: string | null;
    unit: string | null;
    requestedQuantity: number;
    stockQuantity: number | null;
    lots: StockLot[];
};

type RequisitionDetails = Omit<PendingRequisition, "status"> & {
    status: PendingRequisition["status"] | "F";
    requestedAt: string;
    requesterId: string;
    requesterName: string | null;
    departmentId: string;
    departmentName: string | null;
    remarks: string;
    lines: RequisitionLine[];
};

export function listPendingRequisitions(): Promise<PendingRequisition[]> {
    return stockRequest("listPendingRequisitions", []);
}

export function readPendingRequisition(id: number): Promise<RequisitionDetails | null> {
    return stockRequest("readPendingRequisition", [id]);
}

export function readIssuedRequisition(id: number, scope: HistoryScope): Promise<RequisitionDetails | null> {
    return stockRequest("readIssuedRequisition", [id, scope]);
}
