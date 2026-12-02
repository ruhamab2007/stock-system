export type HistoryScope = { kind: "all" } | { kind: "department"; departmentId: string };

export function historyScopeCondition(scope: HistoryScope) {
  if (scope.kind === "all") return { sql: "", values: [] };

  return {
    sql: `AND EXISTS (
      SELECT 1 FROM sub_dept scope_department
      WHERE scope_department.subdept_id = b.subdept_id AND scope_department.dept_id = ?
    )`,
    values: [scope.departmentId],
  };
}
