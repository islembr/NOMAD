"use client";

import { useEffect, useState } from "react";
import { action, context, exportFile, provider, upload } from "./client";
import type { Analysis, ChatMessage, Format, Proposal, ReportContext } from "./client";
import { draft, templates } from "./templates";
import type { Template } from "./templates";
import styles from "./workspace.module.css";

/** Adapted from the teammate's DocAgent document workspace and chat UI. */
export function DocumentWorkspace() {
  const [name, setName] = useState("");
  const [text, setText] = useState("");
  const [original, setOriginal] = useState("");
  const [version, setVersion] = useState(0);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [proposal, setProposal] = useState<Proposal | null>(null);
  const [history, setHistory] = useState<ChatMessage[]>([]);
  const [question, setQuestion] = useState("");
  const [instruction, setInstruction] = useState("Correct grammar and clarity while preserving recorded facts.");
  const [contextData, setContextData] = useState<ReportContext | null>(null);
  const [template, setTemplate] = useState<Template>(templates[0]);
  const [incidentId, setIncidentId] = useState("");
  const [providerStatus, setProviderStatus] = useState("Checking document service…");
  const [busy, setBusy] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    void provider().then(value => setProviderStatus(value.provider === "configured" ? "Gemini configured" : "Gemini unavailable · manual editing and export work"))
      .catch(() => setProviderStatus("Document service unavailable · manual editing remains available"));
  }, []);
  function switchDocument(filename: string, content: string) {
    setName(filename); setText(content); setOriginal(content); setAnalysis(null); setProposal(null);
    setHistory([]); setQuestion(""); setVersion(value => value + 1);
  }
  async function run(label: string, job: () => Promise<void>) {
    setBusy(label); setNotice(""); setError("");
    try { await job(); setNotice(`${label} complete.`); }
    catch (cause) { setError(cause instanceof Error ? cause.message : `${label} failed.`); }
    finally { setBusy(""); }
  }
  async function importFile(file?: File) {
    if (!file) return;
    if (file.size > 10 * 1024 * 1024 || !/\.(txt|docx|pdf)$/i.test(file.name)) { setError("Choose a PDF, DOCX or TXT file up to 10 MB."); return; }
    await run("Extraction", async () => { const value = await upload(file); switchDocument(value.filename, value.text); });
  }
  async function loadContext() {
    await run("Mission context", async () => { const value = await context(); setContextData(value); setIncidentId(String(value.sentinel.incidents[0]?.id ?? "")); });
  }
  function createDraft() {
    if (!contextData) return;
    const incident = contextData.sentinel.incidents.find(item => String(item.id) === incidentId);
    switchDocument(template, draft(template, contextData, incident));
    setNotice("Factual draft loaded from the current simulated snapshot. Review missing fields before sharing."); setError("");
  }
  const canUse = Boolean(text.trim()) && !busy;
  return <div className={styles.shell}>
    <div className={styles.lead}><p className={styles.eyebrow}>EXPEDITION DOCUMENTS · DOCAGENT</p><h1>Document workspace</h1>
      <p>Write a report, import a file or start from current mission data. AI actions send the current document to Gemini only when selected.</p>
      <span className={styles.status}>{providerStatus}</span></div>
    {(error || notice) && <p role={error ? "alert" : "status"} className={error ? styles.error : styles.notice}>{error || notice}</p>}
    <div className={styles.grid}>
      <section className={styles.card}><h2>Import or create</h2>
        <label>PDF, DOCX or TXT · 10 MB maximum<input type="file" accept=".pdf,.docx,.txt" disabled={!!busy} onChange={event => { void importFile(event.target.files?.[0]); event.target.value = ""; }} /></label>
        <div className={styles.actions}><button onClick={() => { switchDocument("Manual document", ""); setNotice("New blank document ready."); }} disabled={!!busy}>New blank document</button>
          <button onClick={() => void loadContext()} disabled={!!busy}>Load current mission data</button></div>
        {contextData && <div className={styles.context}><label>Report template<select value={template} onChange={event => setTemplate(event.target.value as Template)}>{templates.map(item => <option key={item}>{item}</option>)}</select></label>
          {template === "Sentinel incident report" && <label>Recorded incident<select value={incidentId} onChange={event => setIncidentId(event.target.value)}><option value="">None selected</option>{contextData.sentinel.incidents.map(item => <option key={item.id} value={item.id}>{item.id} · {item.rule} · {item.severity}</option>)}</select></label>}
          <p>{contextData.expedition ? "Mission data available" : "Mission management data is not yet available on this branch"} · {contextData.sentinel.incidents.length} Sentinel incident(s)</p>
          <button onClick={createDraft}>Create factual draft</button></div>}
      </section>
      <section className={styles.card}><h2>Document editor</h2><p>{name || "Untitled"} · {text.length} characters</p>
        <textarea aria-label="Document text" value={text} maxLength={100000} onChange={event => { setText(event.target.value); setAnalysis(null); setProposal(null); }} placeholder="Write or paste your expedition report…" />
        {original && original !== text && <details><summary>Original imported document</summary><pre>{original}</pre></details>}
        <div className={styles.actions}>{(["txt", "docx", "pdf"] as Format[]).map(format => <button key={format} disabled={!canUse} onClick={() => void run(`${format.toUpperCase()} export`, () => exportFile(text, format))}>Export {format.toUpperCase()}</button>)}</div>
      </section>
    </div>
    <div className={styles.grid}>
      <section className={styles.card}><h2>AI analysis</h2><p>Summary, missing information, writing quality and contradictions. Results are suggestions for review.</p>
        <div className={styles.actions}><button disabled={!canUse} onClick={() => void run("Analysis", async () => setAnalysis(await action<Analysis>("analyze", { text })))}>Analyze document</button>
          <button disabled={!canUse} onClick={() => void run("Restructuring", async () => { const value = await action<{original_text:string; proposed_text:string}>("restructure", { text }); setProposal({ original_text: value.original_text, corrected_text: value.proposed_text, explanation: "Proposed structure. Review and accept to replace the current text." }); })}>Propose structure</button></div>
        {analysis && <div className={styles.results}>{(["analysis", "quality", "consistency"] as const).map(key => <div key={key}><h3>{key}</h3><pre>{analysis[key]}</pre></div>)}</div>}
      </section>
      <section className={styles.card}><h2>Targeted correction</h2><label>Instruction<textarea className={styles.small} value={instruction} onChange={event => setInstruction(event.target.value)} maxLength={2000} /></label>
        <button disabled={!canUse || !instruction.trim()} onClick={() => void run("Correction proposal", async () => setProposal(await action<Proposal>("correct", { text, instruction })))}>Preview correction</button>
        {proposal && <div className={styles.results}><h3>Proposed text</h3><pre>{proposal.corrected_text}</pre><p>{proposal.explanation}</p><div className={styles.actions}><button onClick={() => { setText(proposal.corrected_text); setProposal(null); setAnalysis(null); setNotice("Proposal accepted."); }}>Accept</button><button onClick={() => { setProposal(null); setNotice("Proposal rejected."); }}>Reject</button></div></div>}
      </section>
    </div>
    <section className={styles.card} key={version}><h2>Ask about this document</h2><p>Conversation resets when you open a different document.</p>
      <div className={styles.chat}>{history.length ? history.map((item, index) => <div key={index}><strong>You:</strong> {item.question}<br /><strong>DocAgent:</strong> {item.answer}</div>) : <p>No conversation yet.</p>}</div>
      <label>Question<input value={question} onChange={event => setQuestion(event.target.value)} maxLength={2000} placeholder="What information is missing?" /></label>
      <div className={styles.actions}><button disabled={!canUse || !question.trim()} onClick={() => void run("Chat", async () => { const answer = await action<{answer:string}>("chat", { text, question, history }); setHistory(value => [...value, { question, answer: answer.answer }]); setQuestion(""); })}>Ask DocAgent</button><button disabled={!history.length} onClick={() => setHistory([])}>Clear chat</button></div>
    </section>
  </div>;
}
