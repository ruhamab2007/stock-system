import { stockRequest } from "../stock-api";

import type { WarehouseSession } from "../warehouse-account/session";

import { type RequestGroup, type RequestStatus } from "./status";

type TrackedRequest = {
    id: number;
    number: string;
    year: string;
    date: string;
    subject: string;
    remarks: string;
    department: string | null;
    requester: string;
    status: RequestStatus;
    revision: number;
};

export type RequestHistoryScope = "visible" | "personal" | "department";

export function listRequestHistory(session: WarehouseSession, history: RequestHistoryScope, query: string, requestedPage: number, pageSize: number, group?: RequestGroup, year?: string, issuedMaterial?: number): Promise<{
    rows: (TrackedRequest)[];
    total: number;
    page: number;
    totals: {
        all: number;
        new: number;
        working: number;
        closed: number;
    };
    years: string[];
    issuedMaterials: ({
        id: number;
        name: string | null;
    })[];
    activeGroup: "new" | "working" | "closed" | undefined;
}> {
    return stockRequest("listRequestHistory", [session, history, query, requestedPage, pageSize, group, year, issuedMaterial]);
}

export function readTrackedRequest(id: number, session: WarehouseSession, history?: RequestHistoryScope): Promise<{
    header: TrackedRequest;
    lines: ({
        id: number;
        name: string | null;
        quantity: number;
        unit: string | null;
    })[];
} | undefined> {
    return stockRequest("readTrackedRequest", [id, session, history]);
}

export function changeRequestStatus(id: number, revision: number, target: Exclude<RequestStatus, "F">): Promise<"saved" | "stale" | "unchanged" | "empty"> {
    return stockRequest("changeRequestStatus", [id, revision, target]);
}
