import katex from "katex";

export default function MathText({ text = "", className = "" }) {
  if (!text) return null;
  const parts = String(text).split(/(\$\$.*?\$\$|\$.*?\$)/g);
  return (
    <span className={className}>
      {parts.map((part, i) => {
        const isDisplay = part.startsWith("$$") && part.endsWith("$$");
        const isInline =
          !isDisplay &&
          part.startsWith("$") &&
          part.endsWith("$") &&
          part.length > 2;
        if (isDisplay || isInline) {
          const tex = part.replace(/\$/g, "");
          try {
            const html = katex.renderToString(tex, {
              displayMode: false,
              throwOnError: false,
            });
            return <span key={i} dangerouslySetInnerHTML={{ __html: html }} />;
          } catch {
            return <span key={i}>{part}</span>;
          }
        }
        return <span key={i}>{part}</span>;
      })}
    </span>
  );
}
