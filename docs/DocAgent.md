# DocAgent integration

The teammate's FastAPI prototype is adapted under `services/docagent`. Its supervisor delegates to analyzer, quality and consistency agents; editor, chat and restructuring agents remain separate. PDF/DOCX/TXT extraction and export services are preserved. The Documents workspace was adapted to NOMAD's graphite and orange layout. The source archive remains outside Git because it includes a credential, dependencies and generated content.

## Data flow

`/documents` → Next.js `/api/docagent/*` rewrite → Express proxy → internal FastAPI. The provider key is used only in FastAPI. Upload extracts text without calling Gemini. The visitor must explicitly choose **Analyze**, **Propose structure**, **Preview correction** or **Ask DocAgent** before document text is sent to Gemini. AI output is shown as text and cannot call mission mutation endpoints. Accept or reject controls govern edits. The original imported text remains visible after an AI restructuring proposal. Chat history resets when switching documents.

`GET /api/docagent/report-context` reads the current Sentinel instance. It returns `expedition: null` until the committed Phase 3B `ExpeditionService.reportSnapshot()` callback is mounted in Express. The context adapter never fabricates missing mission fields. Five factual templates are available; the Sentinel incident template can import a recorded incident with its original ID, rule, evidence and packet values. Drafts are labeled simulated and are not AI generated. The user may then explicitly request AI analysis or correction.

## Routes

| Express route | Function |
| --- | --- |
| `GET /api/docagent/health` | Internal service and provider availability |
| `GET /api/docagent/report-context` | Authoritative current Sentinel, optional Phase 3B report snapshot |
| `POST /api/docagent/upload` | Raw PDF/DOCX/TXT upload, 10 MB maximum; extracts only |
| `POST /api/docagent/analyze` | Structured analysis via supervisor agents |
| `POST /api/docagent/restructure` | Proposed structure, never applied automatically |
| `POST /api/docagent/correct` | Targeted correction proposal |
| `POST /api/docagent/chat` | Natural language question with bounded conversation history |
| `POST /api/docagent/export` | PDF, DOCX or TXT response |

Text actions accept at most 100,000 characters. AI actions return HTTP 503 without a key, and the page remains usable for manual editing and supported extraction/export. Backend exceptions and document contents are not logged. Uploads use temporary files and exports are deleted after delivery. PDF export escapes untrusted text before ReportLab formatting.

## Configuration

`DOCAGENT_ORIGIN` points from Express to FastAPI. `DOCAGENT_BIND` and `DOCAGENT_PORT` control FastAPI's listener; default bind is `127.0.0.1:8000`. `GEMINI_MODEL` selects the model. `GEMINI_API_KEY` must be supplied in an ignored server-side environment file or deployment secret store. `DOCAGENT_AI_TIMEOUT_SECONDS` defaults to 60. The API proxy timeout is 70 seconds. Do not use the credential in `DocAgent.zip`; rotate it before any real provider test.

## Phase 3B connection

After Phase 3B has a committed checkpoint, merge committed branches into a release branch and pass `() => expeditionService.reportSnapshot(sentinel.snapshot())` as the second argument to `docagentRouter` in `apps/api/src/server.ts`. Preserve the Phase 3B mission service as the sole source of mission and readiness data. Verify report templates against the merged `ExpeditionReportSnapshot` contract and rerun all checks.
