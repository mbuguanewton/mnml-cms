/** The page's `summary` frontmatter, under its title. `backticks` become code. */
export function Summary({ text }: { text: string }) {
  return <p className="docs-summary">{text.split('`').map((part, i) => (i % 2 ? <code key={i}>{part}</code> : part))}</p>;
}
