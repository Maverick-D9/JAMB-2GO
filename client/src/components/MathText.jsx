import katex from "katex";
import "katex/dist/katex.min.css";

export default function MathText({ text = "", className = "" }) {
  if (!text) return null;

  // Fix Excel wahala: frac -> \frac, sqrt -> \sqrt, etc. when \ don comot
  const fixTex = (tex) => {
    return (
      tex
        .replace(
          /(?<!\\)\b(frac|sqrt|pi|theta|alpha|beta|Delta|sum|int|pm|neq|leq|geq|times|div|cdot)\b/g,
          "\\$1",
        )
        // fix double backslash from Excel: \\frac -> \frac
        .replace(/\\\\/g, "\\")
    );
  };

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
          const raw = part.replace(/\$/g, "");
          const tex = fixTex(raw);
          try {
            const html = katex.renderToString(tex, {
              displayMode: isDisplay,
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
