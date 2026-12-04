// Adapted from the teammate's NOMAD OS lib/term.js (preserved in nomad-main.zip).
export const ansi = { reset: "\x1b[0m", orange: "\x1b[93m", cyan: "\x1b[96m", green: "\x1b[92m", red: "\x1b[91m", dim: "\x1b[34m" };
export const safe = (value: unknown) => String(value ?? "").replace(/[\x00-\x1f\x7f-\x9f]/g, " ").slice(0, 160);
export const plain = (value: string) => value.replace(/\x1b\[[0-9;]*m/g, "");
export const width = (value: string) => Array.from(plain(value)).length;
export const color = (value: string, shade = ansi.cyan) => shade + value + ansi.reset;
export const line = () => color("─".repeat(80), ansi.dim);
export function bar(value: number, length = 16) {
  const n = Math.max(0, Math.min(length, Math.round(value * length / 100)));
  return color("█".repeat(n), ansi.orange) + color("░".repeat(length - n), ansi.dim);
}
export function box(title: string, rows: string[]) {
  const heading = safe(title).slice(0, 74);
  return [color("╭─ " + heading + " " + "─".repeat(75 - heading.length) + "╮"),
    ...rows.map(row => { const content = clip(row, 76); return color("│") + " " + content + " ".repeat(Math.max(0, 76 - width(content))) + " " + color("│"); }),
    color("╰" + "─".repeat(78) + "╯")];
}
export function clip(value: string, max = 80) {
  let count = 0, output = "";
  for (const part of value.split(/(\x1b\[[0-9;]*m)/)) {
    if (/^\x1b\[/.test(part)) { output += part; continue; }
    for (const character of part) { if (count++ >= max) break; output += character; }
  }
  return output + ansi.reset;
}
export function screen(rows: string[]) { return rows.map(row => clip(row)).join("\n") + "\n"; }
export const logo = ["█   █  ███  █   █  ███  ████     ███   ████", "██  █ █   █ ██ ██ █   █ █   █   █   █ █", "█ █ █ █   █ █ █ █ █████ █   █   █   █  ███", "█  ██ █   █ █   █ █   █ █   █   █   █     █", "█   █  ███  █   █ █   █ ████     ███  ████"].map(row => color(row, ansi.orange));
