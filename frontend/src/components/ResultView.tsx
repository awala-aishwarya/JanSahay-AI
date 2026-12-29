import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCopy,
  Download,
  ExternalLink,
  FileWarning,
  Printer,
  RotateCcw,
  ShieldAlert,
} from "lucide-react";
import { COPY } from "../i18n";
import { AnalyzeResponse, Language } from "../types";

interface Props {
  result: AnalyzeResponse;
  language: Language;
  onReset: () => void;
}

const PATHWAY_STYLES: Record<AnalyzeResponse["pathway"], string> = {
  defective_self_rectification: "border-teal-600 bg-teal-50 text-navy-900",
  payment_pfms_npci: "border-amber-600 bg-amber-50 text-navy-900",
  formally_rejected_escalation: "border-red-700 bg-red-50 text-navy-900",
  eligibility_or_uncertain: "border-slate-500 bg-slate-100 text-navy-900",
};

const BASIS_BADGE: Record<"verified_rule" | "extracted" | "general_suggestion", string> = {
  verified_rule: "bg-teal-50 text-teal-700 border-teal-600/30",
  extracted: "bg-navy-50 text-navy-800 border-navy-700/30",
  general_suggestion: "bg-amber-50 text-amber-900 border-amber-600/30",
};

export default function ResultView({ result, language, onReset }: Props) {
  const t = COPY[language];
  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>({});
  const [draftSubject, setDraftSubject] = useState(result.grievance_draft?.subject ?? "");
  const [draftBody, setDraftBody] = useState(result.grievance_draft?.body ?? "");
  const [copied, setCopied] = useState(false);

  const completedCount = result.checklist.filter((item) => checkedIds[item.id]).length;

  function toggleItem(id: string) {
    setCheckedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function buildMarkdownReport(): string {
    const lines: string[] = [
      `# JanSahay AI Recovery Report`,
      ``,
      `- **Scheme**: ${result.detected_scheme}`,
      `- **Pathway**: ${t.pathwayLabels[result.pathway]}`,
      `- **Confidence**: ${result.confidence}`,
      `- **Reason**: ${result.rejection_reason_short}`,
      ``,
      `## Explanation`,
      result.simple_explanation,
      ``,
      `## Extracted Facts`,
      ...result.extracted_facts.map(
        (f) => `- **${f.field}**: ${f.value} (Evidence: "${f.evidence_quote}")`
      ),
      ``,
      `## Missing / Required Documents`,
      ...result.missing_documents.map(
        (d) => `- ${d.name} [${d.source_type}] — ${d.notes}`
      ),
      ``,
      `## Step-by-Step Recovery Plan`,
      ...result.recovery_steps.map(
        (s) => `${s.order}. **${s.title}** (${s.actor}, ${s.basis}): ${s.action}`
      ),
      ``,
      `## Checklist`,
      ...result.checklist.map(
        (c) => `- [${checkedIds[c.id] ? "x" : " "}] ${c.label}`
      ),
      ``,
      `## Verified Official Sources`,
      ...result.official_sources.map(
        (src) => `- [${src.label}](${src.url}) — Verified ${src.last_verified}`
      ),
      ``,
      `## Uncertainties`,
      ...result.uncertainties.map((u) => `- ${u}`),
      ``,
      `---`,
      result.disclaimer,
    ];
    return lines.join("\n");
  }

  function handleDownload() {
    const blob = new Blob([buildMarkdownReport()], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `jansahay-recovery-${result.request_id}.md`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  async function handleCopyDraft() {
    const full = `Subject: ${draftSubject}\n\n${draftBody}`;
    try {
      await navigator.clipboard.writeText(full);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  }

  return (
    <div className="space-y-6 print-container" lang={language}>
      {/* Pathway summary banner */}
      <section className={`rounded-lg border-l-4 p-5 shadow-sm ${PATHWAY_STYLES[result.pathway]}`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-navy-700">
              {t.pathwayLabels[result.pathway]}
            </p>
            <h2 className="text-xl font-bold text-navy-900">{result.rejection_reason_short}</h2>
            <p className="text-sm text-navy-700">
              {t.detectedSchemeLabel}: <span className="font-semibold">{result.detected_scheme}</span>{" "}
              · {t.confidenceLabel}: <span className="font-semibold capitalize">{result.confidence}</span>
            </p>
          </div>
          <div className="no-print flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-navy-700 bg-white px-3.5 text-sm font-medium text-navy-800 hover:bg-navy-50"
            >
              <Download className="h-4 w-4" />
              {t.downloadReport}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-navy-700 bg-white px-3.5 text-sm font-medium text-navy-800 hover:bg-navy-50"
            >
              <Printer className="h-4 w-4" />
              {t.printReport}
            </button>
            <button
              type="button"
              onClick={onReset}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-navy-800 px-3.5 text-sm font-medium text-white hover:bg-navy-700"
            >
              <RotateCcw className="h-4 w-4" />
              {t.newAnalysis}
            </button>
          </div>
        </div>
      </section>

      {result.prompt_injection_detected && (
        <div
          role="alert"
          className="flex gap-3 rounded-lg border border-red-300 bg-red-50 p-4 text-sm text-red-900"
        >
          <ShieldAlert className="h-5 w-5 shrink-0 text-red-700" />
          <p>{t.injectionWarning}</p>
        </div>
      )}

      {!result.document_readable && (
        <div
          role="alert"
          className="flex gap-3 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900"
        >
          <FileWarning className="h-5 w-5 shrink-0 text-amber-700" />
          <p>{t.unreadableWarning}</p>
        </div>
      )}

      {/* Simple explanation */}
      <section className="rounded-lg border border-navy-100 bg-white p-5">
        <h3 className="text-base font-bold text-navy-900">{t.explanationHeading}</h3>
        <p className="mt-2 text-base text-navy-800">{result.simple_explanation}</p>
      </section>

      {/* Extracted facts & evidence */}
      {result.extracted_facts.length > 0 && (
        <section className="rounded-lg border border-navy-100 bg-white p-5">
          <h3 className="text-base font-bold text-navy-900">{t.factsHeading}</h3>
          <div className="mt-3 divide-y divide-navy-100">
            {result.extracted_facts.map((fact, idx) => (
              <div key={idx} className="py-3 first:pt-0 last:pb-0">
                <p className="text-sm font-semibold text-navy-900">
                  {fact.field}: <span className="font-normal text-navy-800">{fact.value}</span>
                </p>
                {fact.evidence_quote && (
                  <p className="mt-1 border-l-2 border-navy-200 pl-3 text-xs text-slate-600">
                    {t.evidenceLabel}: "{fact.evidence_quote}"
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Missing documents */}
      {result.missing_documents.length > 0 && (
        <section className="rounded-lg border border-navy-100 bg-white p-5">
          <h3 className="text-base font-bold text-navy-900">{t.missingDocsHeading}</h3>
          <ul className="mt-3 space-y-2.5">
            {result.missing_documents.map((doc, idx) => (
              <li
                key={idx}
                className="flex flex-col gap-1 rounded-md border border-navy-100 bg-navy-50/60 p-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="text-sm font-semibold text-navy-900">{doc.name}</p>
                  <p className="text-sm text-navy-700">{doc.notes}</p>
                </div>
                <span className="w-fit rounded border border-navy-200 bg-white px-2 py-0.5 text-xs font-medium text-navy-700">
                  {doc.source_type === "extracted" ? t.basisLabels.extracted : t.basisLabels.general_suggestion}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Recovery steps */}
      {result.recovery_steps.length > 0 && (
        <section className="rounded-lg border border-navy-100 bg-white p-5">
          <h3 className="text-base font-bold text-navy-900">{t.stepsHeading}</h3>
          <ol className="mt-4 space-y-4">
            {result.recovery_steps.map((step) => (
              <li key={step.order} className="flex gap-3.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-navy-800 text-sm font-bold text-white">
                  {step.order}
                </span>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-sm font-bold text-navy-900">{step.title}</h4>
                    <span
                      className={`rounded border px-2 py-0.5 text-xs font-medium ${BASIS_BADGE[step.basis]}`}
                    >
                      {t.basisLabels[step.basis]}
                    </span>
                  </div>
                  <p className="text-sm text-navy-800">{step.action}</p>
                  <p className="text-xs font-medium text-slate-600">
                    {t.actorLabel}: {step.actor}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* Interactive checklist */}
      {result.checklist.length > 0 && (
        <section className="rounded-lg border border-teal-600/30 bg-teal-50/40 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-base font-bold text-navy-900">
              <CheckCircle2 className="h-5 w-5 text-teal-600" />
              {t.checklistHeading}
            </h3>
            <span className="text-sm font-semibold text-teal-700">
              {completedCount}/{result.checklist.length} {t.checklistProgress}
            </span>
          </div>
          <ul className="mt-3 space-y-2">
            {result.checklist.map((item) => {
              const checked = Boolean(checkedIds[item.id]);
              return (
                <li key={item.id}>
                  <label className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-md border border-navy-100 bg-white px-3 py-2 text-sm text-navy-900 hover:border-teal-500">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleItem(item.id)}
                      className="h-5 w-5 rounded border-navy-300 text-teal-600 focus:ring-teal-500"
                    />
                    <span className={checked ? "text-slate-500 line-through" : ""}>
                      {item.label}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* Verified official sources */}
      {result.official_sources.length > 0 && (
        <section className="rounded-lg border border-navy-100 bg-white p-5">
          <h3 className="text-base font-bold text-navy-900">{t.sourcesHeading}</h3>
          <ul className="mt-3 space-y-3">
            {result.official_sources.map((src) => (
              <li key={src.id} className="rounded-md border border-navy-100 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700 underline decoration-teal-600/40 underline-offset-2 hover:text-teal-600"
                  >
                    {src.label}
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                  <span className="text-xs text-slate-500">
                    {t.verifiedOn}: {src.last_verified}
                  </span>
                </div>
                <p className="mt-1 text-sm text-navy-700">{src.summary}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Uncertainties */}
      {result.uncertainties.length > 0 && (
        <section className="rounded-lg border border-amber-300 bg-amber-50 p-5">
          <h3 className="flex items-center gap-2 text-base font-bold text-amber-950">
            <AlertTriangle className="h-5 w-5 text-amber-700" />
            {t.uncertaintiesHeading}
          </h3>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-amber-950">
            {result.uncertainties.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </section>
      )}

      {/* Editable grievance / appeal draft */}
      {result.grievance_draft?.needed && (
        <section className="rounded-lg border border-navy-100 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-bold text-navy-900">{t.grievanceHeading}</h3>
            <button
              type="button"
              onClick={handleCopyDraft}
              className="no-print inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-teal-600 px-3 text-sm font-medium text-teal-700 hover:bg-teal-50"
            >
              <ClipboardCopy className="h-4 w-4" />
              {copied ? t.copied : t.copyDraft}
            </button>
          </div>
          <p className="mt-1 text-xs text-slate-600">{t.grievanceHint}</p>
          <div className="mt-3 space-y-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-navy-800">
                {t.subjectLabel}
              </label>
              <input
                type="text"
                value={draftSubject}
                onChange={(e) => setDraftSubject(e.target.value)}
                className="min-h-[44px] w-full rounded-md border border-navy-200 px-3 text-sm text-navy-900 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-navy-800">
                {t.bodyLabel}
              </label>
              <textarea
                rows={7}
                value={draftBody}
                onChange={(e) => setDraftBody(e.target.value)}
                className="w-full rounded-md border border-navy-200 p-3 text-sm text-navy-900 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
              />
            </div>
          </div>
        </section>
      )}

      {/* Disclaimer */}
      <p className="rounded-md border border-navy-100 bg-navy-50 px-4 py-3 text-xs text-navy-700">
        {result.disclaimer}
      </p>
    </div>
  );
}
