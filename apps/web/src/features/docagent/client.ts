export type Analysis = { analysis: string; quality: string; consistency: string };
export type Proposal = { original_text: string; corrected_text: string; explanation: string };
export type ChatMessage = { question: string; answer: string };
export type Format = "pdf" | "docx" | "txt";
export type Incident = { id: number; rule: string; severity: string; opened: number; resolved: number | null; evidence?: unknown; reaction?: unknown };
export type ReportContext = {
  mode: "simulated"; generatedAt: string;
  expedition: Record<string, unknown> | null;
  sentinel: { severity: string; operating: string; radio: boolean; stale: boolean;
    packet: Record<string, unknown>; incidents: Incident[] };
};

async function result<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error ?? body.detail ?? `Document request failed (${response.status})`);
  }
  return response.json() as Promise<T>;
}

export async function upload(file: File) {
  const filename = file.name.replace(/[^a-zA-Z0-9 .()_-]/g, "_");
  return result<{ filename: string; text: string; message: string }>(await fetch("/api/docagent/upload", {
    method: "POST", headers: { "Content-Type": "application/octet-stream", "x-document-name": filename }, body: file,
  }));
}
export async function action<T>(name: "analyze" | "correct" | "chat" | "restructure", payload: object) {
  return result<T>(await fetch(`/api/docagent/${name}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) }));
}
export async function context() { return result<ReportContext>(await fetch("/api/docagent/report-context", { cache: "no-store" })); }
export async function provider() { return result<{ status: string; provider: string }>(await fetch("/api/docagent/health")); }
export async function exportFile(text: string, format: Format) {
  const response = await fetch("/api/docagent/export", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text, format }) });
  if (!response.ok) { await result(response); return; }
  const url = URL.createObjectURL(await response.blob());
  const link = document.createElement("a"); link.href = url; link.download = `nomad-report.${format}`;
  link.click(); URL.revokeObjectURL(url);
}
