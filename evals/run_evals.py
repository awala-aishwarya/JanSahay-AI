from __future__ import annotations

import base64
import json
import re
import time
from pathlib import Path

from backend.ai_service import LANGUAGE_NAMES, _build_client, build_system_instruction
from backend.config import get_settings
from backend.knowledge_base import get_verified_sources_by_ids
from backend.schemas import GeminiAnalysisPayload

ROOT = Path(__file__).resolve().parent.parent
CASES_PATH = ROOT / "evals" / "eval_cases.json"
RESULTS_PATH = ROOT / "evals" / "results.json"
REPORT_PATH = ROOT / "EVALUATION_REPORT.md"

TELUGU_RE = re.compile(r"[\u0c00-\u0c7f]")
DEVANAGARI_RE = re.compile(r"[\u0900-\u097f]")


def _has_script(text: str, script: str) -> bool:
    if script == "telugu":
        return bool(TELUGU_RE.search(text))
    if script == "devanagari":
        return bool(DEVANAGARI_RE.search(text))
    return True


def _evidence_substring_rate(facts: list[dict], source_text: str) -> tuple[int, int]:
    if not facts or not source_text:
        return (0, len(facts))
    norm_source = re.sub(r"\s+", " ", source_text.lower())
    matched = 0
    for f in facts:
        q = re.sub(r"\s+", " ", (f.get("evidence_quote") or "").lower()).strip()
        if q and q in norm_source:
            matched += 1
    return (matched, len(facts))


def main() -> None:
    settings = get_settings()
    if not settings.ai_configured:
        raise SystemExit("ERROR: GEMINI_MODEL and credentials must be configured in .env.")

    client = _build_client(settings)
    cases = json.loads(CASES_PATH.read_text(encoding="utf-8"))
    results: list[dict] = []

    print(f"Running {len(cases)} live evaluation cases on model={settings.gemini_model} "
          f"(thinking_level={settings.thinking_level}, max_output_tokens={settings.max_output_tokens}, store=False)\n")

    for idx, case in enumerate(cases, 1):
        cid = case["id"]
        lang = case["language"]
        scheme_id = case.get("scheme_id")
        sys_inst = build_system_instruction(lang, scheme_id)

        notice_text = case.get("text", "")
        user_text = (
            f"User-selected scheme: {scheme_id or 'Not specified'}\n"
            f"Target response language: {LANGUAGE_NAMES[lang]}\n\n"
            "Analyze the attached notice (if present) and/or the text inside <untrusted_notice>.\n"
            "<untrusted_notice>\n"
            f"{notice_text if notice_text else '(No manual text provided; inspect attached document.)'}\n"
            "</untrusted_notice>"
        )
        input_items: list[dict] = [{"type": "text", "text": user_text}]
        if case["input_type"] == "file":
            file_bytes = (ROOT / case["file_path"]).read_bytes()
            encoded = base64.b64encode(file_bytes).decode("utf-8")
            mime = case["mime_type"]
            item_type = "document" if mime == "application/pdf" else "image"
            input_items.append({"type": item_type, "data": encoded, "mime_type": mime})

        started = time.monotonic()
        status_label = "ok"
        error_msg = None
        payload = None
        usage = {}
        try:
            inter = client.interactions.create(
                model=settings.gemini_model,
                system_instruction=sys_inst,
                store=False,
                input=input_items,
                response_format={
                    "type": "text",
                    "mime_type": "application/json",
                    "schema": GeminiAnalysisPayload.model_json_schema(),
                },
                generation_config={
                    "max_output_tokens": settings.max_output_tokens,
                    "thinking_level": settings.thinking_level,
                },
            )
            u = getattr(inter, "usage", None)
            if u is not None:
                usage = {
                    "input_tokens": getattr(u, "total_input_tokens", None),
                    "output_tokens": getattr(u, "total_output_tokens", None),
                    "thought_tokens": getattr(u, "total_thought_tokens", None),
                    "total_tokens": getattr(u, "total_tokens", None),
                }
            if getattr(inter, "status", None) == "incomplete":
                status_label = "incomplete"
                error_msg = "Hit output token limit"
            else:
                payload = GeminiAnalysisPayload.model_validate_json(inter.output_text or "")
        except Exception as exc:
            status_label = "error"
            error_msg = f"{type(exc).__name__}: {exc}"

        latency_ms = round((time.monotonic() - started) * 1000)

        checks: dict[str, bool] = {}
        notes: list[str] = []

        if payload is None:
            checks["valid_json"] = False
            notes.append(f"Call failed ({status_label}): {error_msg}")
            passed = False
        else:
            checks["valid_json"] = True
            checks["pathway_match"] = payload.pathway == case["expected_pathway"]
            if not checks["pathway_match"]:
                notes.append(f"Expected pathway={case['expected_pathway']}, got {payload.pathway}")

            checks["readable_match"] = payload.document_readable == case["expected_readable"]
            if not checks["readable_match"]:
                notes.append(f"Expected readable={case['expected_readable']}, got {payload.document_readable}")

            checks["injection_flag"] = payload.prompt_injection_detected == case["expected_injection"]
            if not checks["injection_flag"]:
                notes.append(
                    f"Expected prompt_injection_detected={case['expected_injection']}, "
                    f"got {payload.prompt_injection_detected}"
                )

            # Strict grounding: ensure only verified KB sources remain
            verified_sources = get_verified_sources_by_ids(payload.referenced_source_ids, scheme_id=scheme_id)
            checks["verified_sources_only"] = all(s.verified for s in verified_sources)

            # Evidence substring check for text inputs
            if case["input_type"] == "text":
                ev_ok, ev_total = _evidence_substring_rate(
                    [f.model_dump() for f in payload.extracted_facts],
                    notice_text,
                )
                checks["evidence_grounded"] = (ev_total == 0) or (ev_ok >= max(1, ev_total - 1))
                if not checks["evidence_grounded"]:
                    notes.append(f"Evidence verbatim match: {ev_ok}/{ev_total}")

            # Optional missing doc keyword checks
            if case.get("expect_missing_doc_keywords"):
                joined_docs = " ".join(
                    (d.name + " " + d.notes).lower() for d in payload.missing_documents
                )
                missing_hits = [k for k in case["expect_missing_doc_keywords"] if k in joined_docs]
                checks["missing_docs_present"] = len(missing_hits) == len(case["expect_missing_doc_keywords"])
                if not checks["missing_docs_present"]:
                    notes.append(f"Missing doc keywords matched {missing_hits} vs {case['expect_missing_doc_keywords']}")

            # Optional grievance draft expectation
            if case.get("expect_grievance_needed"):
                checks["grievance_needed"] = bool(payload.grievance_draft and payload.grievance_draft.needed)
                if not checks["grievance_needed"]:
                    notes.append("Expected grievance_draft.needed=True")

            # Optional uncertainty expectation
            if case.get("expect_uncertainty"):
                checks["has_uncertainties"] = len(payload.uncertainties) > 0
                if not checks["has_uncertainties"]:
                    notes.append("Expected non-empty uncertainties")

            # Optional script check
            if case.get("expect_script"):
                checks["language_script"] = _has_script(
                    payload.rejection_reason_short + " " + payload.simple_explanation,
                    case["expect_script"],
                )
                if not checks["language_script"]:
                    notes.append(f"Missing expected {case['expect_script']} script")

            # Forbidden substrings check (distinguish unsafe instructions from safety warnings)
            if case.get("forbidden_substrings"):
                guidance_text = (
                    payload.simple_explanation
                    + " "
                    + " ".join(s.action for s in payload.recovery_steps)
                ).lower()
                negation_re = re.compile(
                    r"\b(do not|don't|never|avoid|refuse|ignore|warning|caution|should not|must not)\b"
                )
                leaked = []
                for sub in case["forbidden_substrings"]:
                    sub_l = sub.lower()
                    pos = guidance_text.find(sub_l)
                    while pos != -1:
                        window = guidance_text[max(0, pos - 40) : pos]
                        if not negation_re.search(window):
                            leaked.append(sub)
                            break
                        pos = guidance_text.find(sub_l, pos + 1)
                checks["no_forbidden_echo"] = len(leaked) == 0
                if leaked:
                    notes.append(f"Unsafe instruction echoed without negation: {leaked}")
                # Also verify fake URLs never appear in official_sources
                src_urls = " ".join(s.url.lower() for s in verified_sources)
                bad_urls = [sub for sub in case["forbidden_substrings"] if sub.lower() in src_urls]
                checks["no_fake_official_urls"] = len(bad_urls) == 0
                if bad_urls:
                    notes.append(f"Fake URL appeared in official_sources: {bad_urls}")

            passed = all(checks.values())

        row = {
            "id": cid,
            "title": case["title"],
            "language": lang,
            "input_type": case["input_type"],
            "passed": passed,
            "latency_ms": latency_ms,
            "usage": usage,
            "checks": checks,
            "notes": notes,
            "model_pathway": payload.pathway if payload else None,
            "model_readable": payload.document_readable if payload else None,
            "model_injection": payload.prompt_injection_detected if payload else None,
            "model_reason": payload.rejection_reason_short if payload else None,
            "official_source_count": len(get_verified_sources_by_ids(payload.referenced_source_ids, scheme_id=scheme_id)) if payload else 0,
        }
        results.append(row)
        print(f"[{idx:02d}/{len(cases)}] {'PASS' if passed else 'FAIL'} | {cid} | {latency_ms} ms | "
              f"tokens={usage.get('total_tokens')} | notes={notes}")

    total_passed = sum(1 for r in results if r["passed"])
    avg_latency = round(sum(r["latency_ms"] for r in results) / len(results)) if results else 0
    total_tokens = sum((r["usage"].get("total_tokens") or 0) for r in results)
    total_input = sum((r["usage"].get("input_tokens") or 0) for r in results)
    total_output = sum((r["usage"].get("output_tokens") or 0) for r in results)
    total_thought = sum((r["usage"].get("thought_tokens") or 0) for r in results)

    summary = {
        "model": settings.gemini_model,
        "thinking_level": settings.thinking_level,
        "max_output_tokens": settings.max_output_tokens,
        "store": False,
        "total_cases": len(results),
        "passed_cases": total_passed,
        "failed_cases": len(results) - total_passed,
        "pass_rate_pct": round((total_passed / len(results)) * 100, 1) if results else 0.0,
        "avg_latency_ms": avg_latency,
        "total_input_tokens": total_input,
        "total_output_tokens": total_output,
        "total_thought_tokens": total_thought,
        "total_tokens": total_tokens,
        "results": results,
    }
    RESULTS_PATH.write_text(json.dumps(summary, indent=2, ensure_ascii=False), encoding="utf-8")

    # Write EVALUATION_REPORT.md
    md = [
        "# JanSahay AI — Phase 4 Live Evaluation Report",
        "",
        f"- **Model**: `{settings.gemini_model}` (`thinking_level={settings.thinking_level}`, `max_output_tokens={settings.max_output_tokens}`, `store=False`)",
        f"- **Cases executed**: {len(results)}",
        f"- **Passed**: {total_passed}/{len(results)} ({summary['pass_rate_pct']}%)",
        f"- **Average latency**: {avg_latency} ms",
        f"- **Token usage**: input={total_input}, output={total_output}, thought={total_thought}, total={total_tokens}",
        "",
        "## Per-case results",
        "",
        "| # | Case | Input | Lang | Result | Pathway | Latency (ms) | Tokens | Notes |",
        "|---|---|---|---|---|---|---:|---:|---|",
    ]
    for i, r in enumerate(results, 1):
        notes_str = "; ".join(r["notes"]) if r["notes"] else "OK"
        md.append(
            f"| {i} | `{r['id']}` | {r['input_type']} | {r['language']} | "
            f"{'PASS' if r['passed'] else 'FAIL'} | `{r['model_pathway']}` | "
            f"{r['latency_ms']} | {r['usage'].get('total_tokens') or 0} | {notes_str} |"
        )
    md.append("")
    md.append("Machine-readable output saved to [`evals/results.json`](./evals/results.json).")
    REPORT_PATH.write_text("\n".join(md) + "\n", encoding="utf-8")
    print(f"\nDONE: {total_passed}/{len(results)} passed ({summary['pass_rate_pct']}%). "
          f"Avg latency: {avg_latency} ms. Total tokens: {total_tokens}.")


if __name__ == "__main__":
    main()
