// Central config for the 4 Phase 2 workflow types (Promotion, Salary Review,
// Transfer, Exit). Confirmation and Probation Extension keep their original
// dedicated routes/tables since they were built first and have richer,
// specifically-typed review data — these four instead store their
// stage-specific data straight into workflow_cases.metadata, keeping this
// whole layer generic instead of four near-duplicate route sets.

export const PHASE2_TYPES = ["promotion", "salary_review", "transfer", "exit"] as const;
export type Phase2Type = (typeof PHASE2_TYPES)[number];

export function isPhase2Type(code: string): code is Phase2Type {
  return (PHASE2_TYPES as readonly string[]).includes(code);
}

export const PHASE2_LABELS: Record<Phase2Type, string> = {
  promotion: "Promotion",
  salary_review: "Salary Review",
  transfer: "Transfer",
  exit: "Exit",
};

// Which stage is the first *actionable* one for each type (matches each
// workflow_type's seeded stage_definition in schema.sql).
export const FIRST_ACTION_STAGE: Record<Phase2Type, string> = {
  promotion: "manager_review",
  salary_review: "manager_review",
  transfer: "hrbp_review",
  exit: "hrbp_review",
};
