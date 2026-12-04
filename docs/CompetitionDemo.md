# NOMAD jury demonstration

## Full path

1. Open the cockpit at the public browser URL. Explain the 121-day Namib expedition and separate four-day excursion.
2. Open Expedition and Checklist; verify required equipment and review the simulated GO/NO-GO reasons **after Phase 3B integration**.
3. Open Monitoring and trigger **Simuler un dépassement**. Observe the live SOS and incident ID.
4. Run `curl -sL <public-url>/alertes` and confirm the incident ID. Run `curl -sL <public-url>/` for the terminal homepage.
5. Open Documents, select **Load current mission data**, choose **Sentinel incident report**, select that recorded incident and create a factual draft. Compare the packet and incident ID with Monitoring.
6. With a newly configured Gemini key, explicitly choose **Analyze document**, then **Preview correction**. Review and accept or reject the proposed text. Export PDF, DOCX or TXT.
7. Open Expedition and demonstrate Pingu moving on the actual webpage, including pause and hide controls.

## If Gemini is unavailable

Use the same recorded incident and factual report draft. Explain that extraction, editing and export are local service features. Export the draft without claiming an AI result. The AI buttons should show a provider-unavailable message.

## Challenge compliance record

| Challenge | Current evidence | Final release gate |
| --- | --- | --- |
| National subject | Phase 3B work in progress; this branch has live Sentinel context and report templates | Merge committed Phase 3B, verify identity, readiness and events |
| Ctrl+Alt+Lab / Sentinel | Existing simulation, threshold action, SOS, history and radio behavior | Full merged regression and browser smoke |
| Le pingouin prend la page ! | Existing native DOM three-stage game | Browser controls and navigation smoke |
| curl-moi ça | Existing live plain-text terminal and state commands | Production browser/curl content negotiation, width and timing |
| DocAgent | Adapted extraction, specialized agents, editing, chat, approval and export | Test FastAPI, Express proxy, browser workflow; real Gemini only with rotated key |
| Casse-site | No completed implementation available | Remove public placeholder during release integration; do not claim completion |

This matrix records implementation scope, not competition eligibility. Do not present any gate as passed until it has been executed on the integrated release.
