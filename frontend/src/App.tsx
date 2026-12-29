import { DragEvent, FormEvent, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  FileText,
  Info,
  Loader2,
  ShieldCheck,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { analyzeNotice, fetchHealth, fetchSchemes } from "./api";
import ResultView from "./components/ResultView";
import { COPY } from "./i18n";
import { AnalyzeResponse, HealthStatus, Language, SampleNotice, SchemeInfo } from "./types";

const MAX_BYTES = 10 * 1024 * 1024;
const ALLOWED_EXT = [".pdf", ".jpg", ".jpeg", ".png"];

const LANG_OPTIONS: { code: Language; label: string }[] = [
  { code: "en", label: "English" },
  { code: "te", label: "తెలుగు" },
  { code: "hi", label: "हिन्दी" },
];

export default function App() {
  const [language, setLanguage] = useState<Language>("en");
  const [schemes, setSchemes] = useState<SchemeInfo[]>([]);
  const [samples, setSamples] = useState<SampleNotice[]>([]);
  const [health, setHealth] = useState<HealthStatus | null>(null);

  const [schemeId, setSchemeId] = useState<string>("telangana_epass");
  const [inputMode, setInputMode] = useState<"upload" | "text">("upload");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [rejectionText, setRejectionText] = useState<string>("");
  const [dragActive, setDragActive] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<AnalyzeResponse | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const t = COPY[language];

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  useEffect(() => {
    fetchHealth()
      .then(setHealth)
      .catch(() => setHealth(null));
    fetchSchemes()
      .then((data) => {
        setSchemes(data.schemes);
        setSamples(data.samples);
        if (data.schemes.length > 0) {
          setSchemeId(data.schemes[0].id);
        }
      })
      .catch(() => {
        setSchemes([]);
        setSamples([]);
      });
  }, []);

  function validateAndSetFile(file: File) {
    setErrorMsg(null);
    const lower = file.name.toLowerCase();
    const okExt = ALLOWED_EXT.some((ext) => lower.endsWith(ext));
    if (!okExt) {
      setErrorMsg(t.unsupportedFile);
      return;
    }
    if (file.size > MAX_BYTES) {
      setErrorMsg(t.fileTooLarge);
      return;
    }
    setSelectedFile(file);
    setInputMode("upload");
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      validateAndSetFile(file);
    }
  }

  function loadSample(sample: SampleNotice) {
    setSchemeId(sample.scheme_id);
    setSelectedFile(null);
    setInputMode("text");
    setRejectionText(sample.text);
    setErrorMsg(null);
    setResult(null);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    if (inputMode === "upload" && !selectedFile && !rejectionText.trim()) {
      setErrorMsg(t.emptyBody);
      return;
    }
    if (inputMode === "text" && !rejectionText.trim()) {
      setErrorMsg(t.manualPlaceholder);
      return;
    }

    setLoading(true);
    try {
      const data = await analyzeNotice({
        language,
        scheme: schemeId,
        rejectionText: inputMode === "text" ? rejectionText : "",
        file: inputMode === "upload" ? selectedFile : null,
      });
      setResult(data);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.errorTitle);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-navy-50 text-navy-900">
      {/* Header */}
      <header className="no-print border-b border-navy-700 bg-navy-800 text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-md bg-teal-600 font-bold text-white">
              JS
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg font-bold leading-tight">JanSahay AI</h1>
                <span className="rounded border border-white/25 bg-navy-900/60 px-2 py-0.5 text-[11px] font-medium text-teal-50">
                  {t.unofficialBadge}
                </span>
              </div>
              <p className="text-xs text-navy-100">{t.brandTagline}</p>
            </div>
          </div>

          <nav aria-label="Language selector" className="flex items-center gap-1 rounded-md bg-navy-900 p-1">
            {LANG_OPTIONS.map((opt) => (
              <button
                key={opt.code}
                type="button"
                onClick={() => setLanguage(opt.code)}
                className={`min-h-[38px] rounded px-3 text-sm font-medium transition ${
                  language === opt.code
                    ? "bg-teal-600 text-white"
                    : "text-navy-100 hover:bg-navy-700"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 py-8">
        {/* Intro */}
        <section className="no-print mb-8 max-w-3xl space-y-3">
          <h2 className="text-2xl font-bold tracking-tight text-navy-900 sm:text-3xl">
            {t.heroTitle}
          </h2>
          <p className="text-base text-navy-700">{t.heroSubtitle}</p>
          <p className="inline-flex items-start gap-2 rounded-md border border-teal-600/25 bg-teal-50 px-3 py-2 text-xs text-navy-800">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
            <span>{t.privacySummary}</span>
          </p>
        </section>

        {health && !health.ai_configured && (
          <div
            role="status"
            className="no-print mb-6 flex items-start gap-2.5 rounded-md border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950"
          >
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <p>{t.aiMissingBanner}</p>
          </div>
        )}

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left column: Input form */}
          <div className="no-print lg:col-span-5">
            <form
              onSubmit={handleSubmit}
              className="space-y-5 rounded-lg border border-navy-100 bg-white p-5 shadow-sm"
            >
              {/* Scheme selector */}
              <div>
                <label htmlFor="scheme-select" className="mb-1.5 block text-sm font-bold text-navy-900">
                  {t.schemeLabel}
                </label>
                <select
                  id="scheme-select"
                  value={schemeId}
                  onChange={(e) => setSchemeId(e.target.value)}
                  className="min-h-[44px] w-full rounded-md border border-navy-200 bg-white px-3 text-sm text-navy-900 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
                >
                  {schemes.length === 0 ? (
                    <>
                      <option value="telangana_epass">Telangana ePASS</option>
                      <option value="nsp">National Scholarship Portal (NSP)</option>
                      <option value="other">{t.schemePlaceholder}</option>
                    </>
                  ) : (
                    schemes.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))
                  )}
                </select>
              </div>

              {/* Input mode toggle */}
              <div className="grid grid-cols-2 gap-1 rounded-md bg-navy-50 p-1">
                <button
                  type="button"
                  onClick={() => setInputMode("upload")}
                  className={`min-h-[44px] rounded text-sm font-semibold transition ${
                    inputMode === "upload"
                      ? "bg-white text-navy-900 shadow-sm"
                      : "text-navy-700 hover:text-navy-900"
                  }`}
                >
                  {t.inputTabUpload}
                </button>
                <button
                  type="button"
                  onClick={() => setInputMode("text")}
                  className={`min-h-[44px] rounded text-sm font-semibold transition ${
                    inputMode === "text"
                      ? "bg-white text-navy-900 shadow-sm"
                      : "text-navy-700 hover:text-navy-900"
                  }`}
                >
                  {t.inputTabText}
                </button>
              </div>

              {inputMode === "upload" ? (
                <div>
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragActive(true);
                    }}
                    onDragLeave={() => setDragActive(false)}
                    onDrop={handleDrop}
                    className={`flex flex-col items-center justify-center rounded-lg border-2 border-dashed p-6 text-center transition ${
                      dragActive
                        ? "border-teal-600 bg-teal-50"
                        : "border-navy-200 bg-navy-50/50 hover:border-teal-500"
                    }`}
                  >
                    <Upload className="h-8 w-8 text-teal-600" />
                    <p className="mt-2 text-sm font-semibold text-navy-900">{t.dropzoneTitle}</p>
                    <p className="mt-1 text-xs text-slate-600">{t.dropzoneSub}</p>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      className="sr-only"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) validateAndSetFile(file);
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="mt-4 min-h-[44px] rounded-md border border-navy-700 bg-white px-4 text-sm font-semibold text-navy-800 hover:bg-navy-50"
                    >
                      {t.browseButton}
                    </button>
                  </div>

                  {selectedFile && (
                    <div className="mt-3 flex items-center justify-between gap-2 rounded-md border border-teal-600/30 bg-teal-50 px-3 py-2 text-sm">
                      <span className="flex min-w-0 items-center gap-2 truncate text-navy-900">
                        <FileText className="h-4 w-4 shrink-0 text-teal-700" />
                        <span className="truncate">{selectedFile.name}</span>
                        <span className="shrink-0 text-xs text-slate-600">
                          ({(selectedFile.size / (1024 * 1024)).toFixed(2)} MB)
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedFile(null);
                          if (fileInputRef.current) fileInputRef.current.value = "";
                        }}
                        aria-label={t.removeFile}
                        className="rounded p-1 text-navy-700 hover:bg-white"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div>
                  <textarea
                    rows={7}
                    value={rejectionText}
                    onChange={(e) => setRejectionText(e.target.value)}
                    placeholder={t.manualPlaceholder}
                    className="w-full rounded-md border border-navy-200 p-3 text-sm text-navy-900 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
                  />
                </div>
              )}

              {errorMsg && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-900"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
                  <div className="flex-1">
                    <p className="font-semibold">{t.errorTitle}</p>
                    <p className="mt-0.5">{errorMsg}</p>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-md bg-teal-600 px-4 text-sm font-bold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {t.analyzingButton}
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    {t.analyzeButton}
                  </>
                )}
              </button>
            </form>

            {/* Synthetic samples */}
            {samples.length > 0 && (
              <section className="mt-6 rounded-lg border border-navy-100 bg-white p-4">
                <h3 className="text-sm font-bold text-navy-900">{t.samplesHeading}</h3>
                <ul className="mt-3 space-y-2">
                  {samples.map((sample) => (
                    <li
                      key={sample.id}
                      className="flex items-center justify-between gap-3 rounded-md border border-navy-100 px-3 py-2"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="truncate text-xs font-semibold text-navy-900">
                            {sample.title}
                          </span>
                          <span className="rounded bg-navy-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-navy-700">
                            {t.syntheticTag}
                          </span>
                        </div>
                        <p className="truncate text-xs text-slate-600">{sample.description}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => loadSample(sample)}
                        className="min-h-[36px] shrink-0 rounded border border-teal-600 px-2.5 text-xs font-semibold text-teal-700 hover:bg-teal-50"
                      >
                        {t.useSample}
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>

          {/* Right column: Results or empty/loading state */}
          <div className="lg:col-span-7">
            {loading ? (
              <div className="flex min-h-[320px] flex-col items-center justify-center rounded-lg border border-navy-100 bg-white p-8 text-center">
                <Loader2 className="h-8 w-8 animate-spin text-teal-600" />
                <p className="mt-3 text-base font-semibold text-navy-900">{t.analyzingButton}</p>
                <p className="mt-1 text-sm text-slate-600">{t.privacySummary}</p>
              </div>
            ) : result ? (
              <ResultView result={result} language={language} onReset={() => setResult(null)} />
            ) : (
              <div className="flex min-h-[320px] flex-col items-center justify-center rounded-lg border border-dashed border-navy-200 bg-white p-8 text-center">
                <FileText className="h-10 w-10 text-navy-300" />
                <h3 className="mt-3 text-lg font-bold text-navy-900">{t.emptyTitle}</h3>
                <p className="mt-2 max-w-md text-sm text-slate-600">{t.emptyBody}</p>
              </div>
            )}
          </div>
        </div>
      </main>

      <footer className="no-print mt-12 border-t border-navy-100 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-5 text-center text-xs text-slate-600">
          {t.footerNotice}
        </div>
      </footer>
    </div>
  );
}
