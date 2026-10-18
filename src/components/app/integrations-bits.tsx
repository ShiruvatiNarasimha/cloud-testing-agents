export { ConnectDialog } from "./project-editors";

const MARKS: Record<string, [string, string, string]> = {
  linear: ["#5e6ad2", "#fff", "L"],
  github: ["#1f2328", "#fff", "G"],
  jira: ["#0c66e4", "#fff", "J"],
  slack: ["#4a154b", "#fff", "S"],
  greptile: ["#1b1a18", "#c4f25a", "G"],
  pagerduty: ["#06ac38", "#fff", "P"],
};

export function ProviderMarkInline({ id }: { id: string }) {
  const [bg, fg, ch] = MARKS[id] ?? ["#75706a", "#fff", "?"];
  return (
    <span className="grid size-9 shrink-0 place-items-center rounded-lg font-mono text-[14px] font-bold" style={{ background: bg, color: fg }}>
      {ch}
    </span>
  );
}
