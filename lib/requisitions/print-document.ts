import { stockRequest } from "../stock-api";

import type { WarehouseSession } from "../warehouse-account/session";

type PrintedIssue = {
    id: number;
    materialId: number;
    name: string | null;
    unit: string | null;
    lotId: number;
    quantity: number;
    price: number;
    value: number;
    date: string;
    recipient: string;
};

export function readPrintDocument(id: number, session: WarehouseSession, issue: boolean): Promise<{
    name: string;
    issued: never[] | (PrintedIssue)[];
    header: {
        id: number;
        number: string;
        year: string;
        date: string;
        subject: string;
        remarks: string;
        department: string | null;
        requester: string;
        status: import("./status").RequestStatus;
        revision: number;
    };
    lines: ({
        id: number;
        name: string | null;
        quantity: number;
        unit: string | null;
    })[];
} | null> {
    return stockRequest("readPrintDocument", [id, session, issue]);
}
