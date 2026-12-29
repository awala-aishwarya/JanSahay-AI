export type Language = "en" | "te" | "hi";

export type RecoveryPathway =
  | "defective_self_rectification"
  | "payment_pfms_npci"
  | "formally_rejected_escalation"
  | "eligibility_or_uncertain";

export interface ExtractedFact {
  field: string;
  value: string;
  evidence_quote: string;
}

export interface MissingDocument {
  name: string;
  source_type: "extracted" | "recommended";
  notes: string;
}

export interface RecoveryStep {
  order: number;
  title: string;
  action: string;
  actor: string;
  basis: "verified_rule" | "extracted" | "general_suggestion";
}

export interface ChecklistItem {
  id: string;
  label: string;
  required: boolean;
}

export interface GrievanceDraft {
  needed: boolean;
  subject: string;
  body: string;
}

export interface OfficialSource {
  id: string;
  label: string;
  url: string;
  portal: string;
  summary: string;
  last_verified: string;
  verified: boolean;
}

export interface AnalyzeResponse {
  request_id: string;
  scheme_id: string | null;
  detected_scheme: string;
  language: Language;
  document_readable: boolean;
  pathway: RecoveryPathway;
  confidence: "high" | "medium" | "low";
  rejection_reason_short: string;
  simple_explanation: string;
  extracted_facts: ExtractedFact[];
  missing_documents: MissingDocument[];
  recovery_steps: RecoveryStep[];
  checklist: ChecklistItem[];
  grievance_draft: GrievanceDraft | null;
  official_sources: OfficialSource[];
  uncertainties: string[];
  prompt_injection_detected: boolean;
  disclaimer: string;
  ai_model_used: string;
}

export interface SchemeInfo {
  id: string;
  name: string;
  portal: string;
  official_sources: OfficialSource[];
}

export interface SampleNotice {
  id: string;
  title: string;
  scheme_id: string;
  pathway_hint: RecoveryPathway;
  description: string;
  text: string;
  synthetic: boolean;
}

export interface HealthStatus {
  status: string;
  service: string;
  version: string;
  ai_auth_mode: string;
  ai_configured: boolean;
  gemini_model_set: boolean;
  max_upload_mb: number;
  storage_mode: string;
}
