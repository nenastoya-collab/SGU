export function LinkedText({ text }: { text: string }) {
  return <>{text.split(/(https?:\/\/[^\s<>]+|[\w.+-]+@[\w.-]+\.[a-zA-Z]{2,})/g).map((part, i) => {
    if (i % 2 === 0) return part;
    const clean = part.replace(/[.,;!?]+$/, "");
    return <span key={i}><a className="underline break-all" style={{ color: "var(--accent)" }} href={clean.startsWith("http") ? clean : `mailto:${clean}`} target="_blank" rel="noopener noreferrer">{clean}</a>{part.slice(clean.length)}</span>;
  })}</>;
}
