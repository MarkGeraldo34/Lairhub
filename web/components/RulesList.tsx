/** House rules shown as a tidy bullet list (also reads older rules written as plain lines). */
export function ruleLines(text: string): string[] {
  return text
    .split("\n")
    .map((l) => l.replace(/^\s*[•\-*]\s*/, "").trim())
    .filter(Boolean);
}

export default function RulesList({ text }: { text: string }) {
  const lines = ruleLines(text);
  return (
    <ul className="rules">
      {lines.map((l, i) => (
        <li key={i} style={{ ["--i" as string]: i }}>
          {l}
        </li>
      ))}
    </ul>
  );
}
