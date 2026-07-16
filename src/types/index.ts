export type UserRole = "reporting_manager" | "hrbp" | "hr_operations" | "admin";

export type CaseStatus = "draft" | "in_progress" | "approved" | "rejected" | "completed" | "cancelled";
export type StageStatus = "pending" | "in_progress" | "completed" | "skipped" | "rejected";
export type CasePriority = "low" | "medium" | "high";
export type ManagerRecommendation = "confirm" | "extend_probation";
export type HrbpDecision = "approve" | "reject" | "modify";
export type EmailStatus = "not_sent" | "queued" | "sent" | "failed";

export interface AppUser {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  department: string | null;
  job_title: string | null;
  avatar_url: string | null;
  is_active: boolean;
}

export interface Employee {
  id: string;
  employee_code: string;
  full_name: string;
  email: string | null;
  entity_name: string;
  designation: string;
  department: string;
  division_function: string | null;
  job_location: string | null;
  gender: string | null;
  date_of_joining: string;
  probation_period_months: number;
  confirmation_due_date: string;
  reporting_manager_id: string | null;
  hrbp_id: string | null;
  hod_id: string | null;
  employment_status: string;
}

export interface WorkflowStageDef {
  key: string;
  label: string;
  role: UserRole;
}

export interface WorkflowType {
  id: string;
  code: string;
  name: string;
  description: string | null;
  stage_definition: WorkflowStageDef[];
  is_active: boolean;
}

export interface WorkflowCase {
  id: string;
  case_number: string;
  workflow_type_id: string;
  employee_id: string;
  status: CaseStatus;
  current_stage: string;
  priority: CasePriority;
  initiated_by: string | null;
  due_date: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
  // joined
  employee?: Employee;
  workflow_type?: WorkflowType;
  stages?: WorkflowStage[];
}

export interface WorkflowStage {
  id: string;
  workflow_case_id: string;
  stage_key: string;
  assigned_role: UserRole;
  assigned_user_id: string | null;
  status: StageStatus;
  comments: string | null;
  ai_summary: string | null;
  started_at: string | null;
  completed_at: string | null;
}

export interface ManagerReview {
  id: string;
  workflow_case_id: string;
  reviewer_id: string;
  recommendation: ManagerRecommendation;
  performance_rating: number | null;
  strengths: string | null;
  areas_of_improvement: string | null;
  extension_reason: string | null;
  extension_months: number | null;
  ai_generated_summary: string | null;
  raw_notes: string | null;
  submitted_at: string;
}

export interface HrbpReview {
  id: string;
  workflow_case_id: string;
  reviewer_id: string;
  decision: HrbpDecision;
  comments: string | null;
  modified_recommendation: ManagerRecommendation | null;
  decided_at: string;
}

export interface GeneratedLetter {
  id: string;
  workflow_case_id: string;
  template_id: string | null;
  storage_path_pdf: string | null;
  storage_path_docx: string | null;
  generated_by: string | null;
  generated_at: string;
  sent_at: string | null;
  email_status: EmailStatus;
  recipient_email: string | null;
}

export interface DashboardStats {
  pendingConfirmations: number;
  employeesDueThisMonth: number;
  pendingManagerReviews: number;
  pendingHrbpReviews: number;
  lettersGeneratedToday: number;
  completedWorkflows: number;
}
