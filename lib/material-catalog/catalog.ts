import { stockRequest, StockApiError } from "../stock-api";

export type Category = {
    id: number;
    name: string;
    active: number;
};

export type Material = Category & {
    typeId: number;
    category: string | null;
    unit: string | null;
    threshold: number;
    stock: number;
    misId: string;
    departmental: number;
};

export function readCatalog(): Promise<{
    materials: (Category & {
        typeId: number;
        category: string | null;
        unit: string | null;
        threshold: number;
        stock: number;
        misId: string;
        departmental: number;
    })[];
    categories: (Category)[];
}> {
    return stockRequest("readCatalog", []);
}

type CategoryInput = {
    id: number;
    name: string;
    active: boolean;
};

type MaterialInput = CategoryInput & {
    typeId: number;
    unit: string;
    threshold: number;
    misId: string;
    departmental: boolean;
};

export class DuplicateMaterialError extends Error {
  static [Symbol.hasInstance](error: unknown): boolean {
    return error instanceof StockApiError && error.code === "DUPLICATE_MATERIAL";
  }
}

export function updateCategory(input: CategoryInput): Promise<boolean> {
    return stockRequest("updateCategory", [input]);
}

export function createCategory(input: Omit<CategoryInput, "id"> & {
    requestId: string;
}): Promise<number> {
    return stockRequest("createCategory", [input]);
}

export function updateMaterial(input: MaterialInput): Promise<boolean> {
    return stockRequest("updateMaterial", [input]);
}

type NewMaterial = Omit<MaterialInput, "id"> & {
    requestId: string;
    opening: { quantity: string };
};

export function createMaterial(input: NewMaterial): Promise<number | undefined> {
    return stockRequest("createMaterial", [input]);
}

export function deleteMaterial(id: number): Promise<"deleted" | "missing" | "in-use"> {
    return stockRequest("deleteMaterial", [id]);
}
