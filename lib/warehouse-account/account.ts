import { stockRequest } from "../stock-api";

export type WarehouseAccount = {
    staffId: string;
    authenticatedStaffId?: string;
    departmentId: string;
    name: string;
    role: "admin" | "user";
};

export function verifyWarehouseAccount(login: string, password: string): Promise<WarehouseAccount | null> {
    return stockRequest("verifyWarehouseAccount", [login, password]);
}

export function readWarehouseIdentity(staffId: string, authenticatedStaffId?: string) {
    return stockRequest<Pick<WarehouseAccount, "role" | "departmentId"> | null>(
        "readWarehouseIdentity", [staffId, authenticatedStaffId],
    );
}
