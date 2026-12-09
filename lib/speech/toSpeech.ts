// Markdown + LaTeX -> text a speech synthesiser can read aloud.
const WORDS: Record<string, string> = {
  "\\le": "less than or equal to", "\\leq": "less than or equal to", "\\ge": "greater than or equal to", "\\geq": "greater than or equal to", "\\ne": "not equal to", "\\neq": "not equal to",
  "\\pi": "pi", "\\sum": "the sum of", "\\prod": "the product of", "\\times": "times", "\\cdot": "times", "\\div": "divided by", "\\pm": "plus or minus", "\\infty": "infinity", "\\to": "approaches", "\\rightarrow": "implies",
  "\\Rightarrow": "implies", "\\approx": "approximately", "\\equiv": "is congruent to", "\\in": "belongs to", "\\subset": "is a subset of", "\\cup": "union", "\\cap": "intersection", "\\alpha": "alpha", "\\beta": "beta", "\\theta": "theta", "\\lambda": "lambda", "\\Delta": "delta", "\\log": "log", "\\ln": "natural log", "\\sin": "sine", "\\cos": "cosine", "\\tan": "tangent", "\\lim": "the limit", "\\angle": "angle", "\\perp": "is perpendicular to", "\\parallel": "is parallel to", "\\therefore": "therefore",
};
const POW: Record<string, string> = { "2": "squared", "3": "cubed" };

function mathToSpeech(src: string): string {
  let s = ` ${src} `;
  s = s.replace(/\\(?:left|right|big|Big|bigg|Bigg)\b\s*/g, "").replace(/\\[,;:! ]/g, " ").replace(/\\(?:text|mathrm|mathbf|operatorname)\{([^{}]*)\}/g, " $1 ");
  // innermost-first so nested fractions / roots resolve
  for (let i = 0; i < 8; i++) {
    const before = s;
    s = s.replace(/\\[dt]?frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g, " ($1) over ($2) ")
      .replace(/\\sqrt\s*\[([^\]]*)\]\s*\{([^{}]*)\}/g, " the $1-th root of ($2) ")
      .replace(/\\sqrt\s*\{([^{}]*)\}/g, " the square root of ($1) ").replace(/\\sqrt\s*([A-Za-z0-9])/g, " the square root of $1 ")
      .replace(/\\binom\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g, " $1 choose $2 ")
      .replace(/_\s*\{([^{}]*)\}\s*\^\s*\{([^{}]*)\}/g, " from $1 to $2 ")
      .replace(/\^\s*\{([^{}]*)\}/g, (_m, p: string) => (POW[p.trim()] ? ` ${POW[p.trim()]} ` : ` to the power (${p.trim()}) `))
      .replace(/_\s*\{([^{}]*)\}/g, " sub $1 ");
    if (s === before) break;
  }
  s = s.replace(/\(\s+/g, "(").replace(/\s+\)/g, ")");
  s = s.replace(/(\\[A-Za-z]+)\s*-(?=[\w(])/g, "$1 \u0001").replace(/(?<![\w)}]\s*)-(?=[\w(])/g, "\u0001").replace(/-/g, " minus ");
  s = s.replace(/\^\s*([A-Za-z0-9])/g, (_m, p: string) => (POW[p] ? ` ${POW[p]} ` : ` to the power ${p} `)).replace(/_\s*([A-Za-z0-9])/g, " sub $1 ");
  s = s.replace(/\\[A-Za-z]+/g, (m) => (WORDS[m] ? ` ${WORDS[m]} ` : ` ${m.slice(1)} `));
  s = s.replace(/<=/g, " less than or equal to ").replace(/>=/g, " greater than or equal to ").replace(/!=/g, " not equal to ")
    .replace(/=/g, " equals ").replace(/</g, " less than ").replace(/>/g, " greater than ").replace(/\+/g, " plus ").replace(/\u0001/g, " negative ").replace(/\*/g, " times ").replace(/\//g, " over ").replace(/%/g, " percent ");
  return s.replace(/[{}$]/g, " ").replace(/\s+/g, " ").trim();
}

/** Convert tutor Markdown (with $…$ / $$…$$ maths) into plain speakable text. */
export function toSpeech(md: string): string {
  let t = md.replace(/```[\s\S]*?```/g, " code omitted. ").replace(/`([^`]*)`/g, "$1");
  t = t.replace(/\$\$([\s\S]+?)\$\$/g, (_m, m: string) => ` ${mathToSpeech(m)}. `).replace(/\$([^$\n]+?)\$/g, (_m, m: string) => ` ${mathToSpeech(m)} `);
  t = t.replace(/!\[[^\]]*\]\([^)]*\)/g, " ").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/^#{1,6}\s*/gm, "").replace(/(\*\*|__|\*|_)/g, "").replace(/^\s*[-*+]\s+/gm, ". ").replace(/^\s*(\d+)[.)]\s+/gm, "$1. ").replace(/^>\s?/gm, "").replace(/\|/g, " ");
  return t.replace(/\s+/g, " ").replace(/\s+([.,;:!?])/g, "$1").replace(/\.\s*\./g, ".").trim();
}
/** Split into sentences for per-sentence highlighting while speaking. */
export const sentences = (speech: string) => speech.match(/[^.!?]+[.!?]*/g)?.map((x) => x.trim()).filter(Boolean) ?? [];
