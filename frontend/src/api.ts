import { AnalyzeResponse, HealthStatus, Language, SampleNotice, SchemeInfo } from "./types";

export async function fetchHealth(): Promise<HealthStatus> {
  const res = await fetch("/health");
  if (!res.ok) {
    throw new Error("Health check failed");
  }
  return res.json();
}

export async function fetchSchemes(): Promise<{
  schemes: SchemeInfo[];
  samples: SampleNotice[];
}> {
  const res = await fetch("/api/schemes");
  if (!res.ok) {
    throw new Error("Failed to load schemes");
  }
  return res.json();
}

export async function analyzeNotice(params: {
  language: Language;
  scheme?: string;
  rejectionText?: string;
  file?: File | null;
}): Promise<AnalyzeResponse> {
  const form = new FormData();
  form.append("language", params.language);
  if (params.scheme) {
    form.append("scheme", params.scheme);
  }
  if (params.rejectionText && params.rejectionText.trim()) {
    form.append("rejection_text", params.rejectionText.trim());
  }
  if (params.file) {
    form.append("file", params.file);
  }

  const res = await fetch("/api/analyze", {
    method: "POST",
    body: form,
  });

  if (!res.ok) {
    let detail = "Analysis request failed.";
    try {
      const data = await res.json();
      if (data && typeof data.detail === "string") {
        detail = data.detail;
      }
    } catch {
      // Keep default error message
    }
    throw new Error(detail);
  }

  return res.json();
}
