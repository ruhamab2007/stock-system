import { stockRequest } from "../stock-api";

export type PartyKind = "supplier" | "subdepartment";

export type PartySummary = {
    id: number;
    name: string;
    active: number;
    department?: string | null;
};

export const supplierFields = [
  ["address", "ที่อยู่", 150],
  ["province", "จังหวัด", 25],
  ["postalCode", "รหัสไปรษณีย์", 5],
  ["telephone", "โทรศัพท์", 20],
  ["taxNumber", "เลขประจำตัวผู้เสียภาษี", 20],
  ["bankName", "รหัสหรือชื่อย่อธนาคาร", 10],
  ["bankAccount", "เลขบัญชีธนาคาร", 30],
] as const;

export type SupplierFields = Record<(typeof supplierFields)[number][0], string>;

export type Supplier = PartySummary & Record<keyof SupplierFields, string | null>;

export type Subdepartment = PartySummary & {
    departmentId: string;
    referenced: number;
};

export type Department = {
    id: string;
    name: string | null;
};

export function listStockParties(kind: PartyKind, query: string): Promise<PartySummary[]> {
    return stockRequest("listStockParties", [kind, query]);
}

export function readSupplier(id: number): Promise<Supplier | undefined> {
    return stockRequest("readSupplier", [id]);
}

export function readSubdepartment(id: number): Promise<Subdepartment | undefined> {
    return stockRequest("readSubdepartment", [id]);
}

export function listDepartments(): Promise<Department[]> {
    return stockRequest("listDepartments", []);
}

type PartyInput = {
    id?: number;
    name: string;
    status: "Y" | "N";
};

export function saveSupplier(input: PartyInput & SupplierFields): Promise<boolean> {
    return stockRequest("saveSupplier", [input]);
}

export function saveSubdepartment(input: PartyInput & {
    departmentId: string;
}): Promise<boolean> {
    return stockRequest("saveSubdepartment", [input]);
}

export function deleteSubdepartment(id: number): Promise<"deleted" | "missing" | "referenced"> {
    return stockRequest("deleteSubdepartment", [id]);
}
