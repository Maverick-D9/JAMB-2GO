import katex from "katex";
import "katex/dist/katex.min.css";

export default function MathText({ text = "", className = "" }) {
  if (!text) return null;

  // Fix Excel wahala: frac -> \frac, sqrt -> \sqrt, etc. when \ don comot
  const fixTex = (tex) => {
    const oldFix = (t) =>
      t
        .replace(
          /(?<!\\)\b(frac|sqrt|pi|theta|alpha|beta|Delta|sum|int|pm|neq|leq|geq|times|div|cdot)\b/g,
          "\\$1",
        )
        .replace(/\\\\/g, "\\");

    if (!/\\begin\{(pmatrix|bmatrix|vmatrix|matrix|cases)\}/.test(tex)) {
      return oldFix(tex);
    }

    const placeholders = [];
    const protectedTex = tex.replace(
      /\\begin\{(pmatrix|bmatrix|vmatrix|matrix|cases)\}([\s\S]*?)\\end\{\1\}/g,
      (m) => {
        placeholders.push(m);
        return `__MATRIX_${placeholders.length - 1}__`;
      },
    );
    const fixed = oldFix(protectedTex);
    return fixed.replace(
      /__MATRIX_(\d+)__/g,
      (_, i) => placeholders[Number(i)],
    );
  };

  // --- NEW: Only allow <u>, <b>, <i> — no other HTML, so e safe ---
  // This parser supports nesting e.g. <b><u>or</u></b>
  const renderRich = (str, keyPrefix = "r") => {
    const nodes = [];
    let i = 0;
    let buf = "";
    let k = 0;

    const flush = () => {
      if (buf) {
        nodes.push(<span key={`${keyPrefix}-${k++}`}>{buf}</span>);
        buf = "";
      }
    };

    const parseUntil = (startIdx, closeTag) => {
      const inner = [];
      let j = startIdx;
      let b2 = "";
      let k2 = 0;
      const flush2 = () => {
        if (b2) {
          inner.push(<span key={`${keyPrefix}-in-${k2++}`}>{b2}</span>);
          b2 = "";
        }
      };
      while (j < str.length) {
        const open = str.slice(j).match(/^<(u|b|i)>/);
        const close = str.slice(j).match(/^<\/(u|b|i)>/);
        if (close) {
          flush2();
          if (close[1] === closeTag) return [inner, j + close[0].length];
          // mismatched close — treat as text
          b2 += close[0];
          j += close[0].length;
          continue;
        }
        if (open) {
          flush2();
          const [childNodes, nextIdx] = parseUntil(j + open[0].length, open[1]);
          const Tag = open[1];
          inner.push(<Tag key={`${keyPrefix}-tag-${k2++}`}>{childNodes}</Tag>);
          j = nextIdx;
          continue;
        }
        b2 += str[j];
        j++;
      }
      flush2();
      return [inner, j];
    };

    while (i < str.length) {
      const open = str.slice(i).match(/^<(u|b|i)>/);
      const close = str.slice(i).match(/^<\/(u|b|i)>/);
      if (open) {
        flush();
        const [childNodes, nextIdx] = parseUntil(i + open[0].length, open[1]);
        const Tag = open[1];
        nodes.push(<Tag key={`${keyPrefix}-${k++}`}>{childNodes}</Tag>);
        i = nextIdx;
        continue;
      }
      if (close) {
        // stray close tag — show as text, no crash
        buf += close[0];
        i += close[0].length;
        continue;
      }
      buf += str[i];
      i++;
    }
    flush();
    return nodes;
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
        // OLD behaviour was <span>{part}</span> — NEW: same, but with <u>/<b>/<i> parsed
        // If no tags dey, output na identical to before
        return <span key={i}>{renderRich(part, `p${i}`)}</span>;
      })}
    </span>
  );
}
