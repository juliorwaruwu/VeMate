import { useMemo } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';

interface MathTextProps {
  tex: string;
  className?: string;
  display?: boolean;
}

function normalizeLatex(raw: string): string {
  let s = raw.trim();

  // Replace common non-LaTeX symbols with LaTeX equivalents
  s = s.replace(/×/g, '\\times ');
  s = s.replace(/÷/g, '\\div ');
  s = s.replace(/·/g, '\\cdot ');
  s = s.replace(/≠/g, '\\neq ');
  s = s.replace(/≤/g, '\\leq ');
  s = s.replace(/≥/g, '\\geq ');
  s = s.replace(/±/g, '\\pm ');
  s = s.replace(/√/g, '\\sqrt');
  s = s.replace(/∞/g, '\\infty ');
  s = s.replace(/π/g, '\\pi ');
  s = s.replace(/α/g, '\\alpha ');
  s = s.replace(/β/g, '\\beta ');
  s = s.replace(/γ/g, '\\gamma ');
  s = s.replace(/δ/g, '\\delta ');
  s = s.replace(/θ/g, '\\theta ');
  s = s.replace(/λ/g, '\\lambda ');
  s = s.replace(/μ/g, '\\mu ');
  s = s.replace(/σ/g, '\\sigma ');
  s = s.replace(/Δ/g, '\\Delta ');
  s = s.replace(/Σ/g, '\\Sigma ');
  s = s.replace(/∫/g, '\\int ');
  s = s.replace(/∑/g, '\\sum ');
  s = s.replace(/∏/g, '\\prod ');
  s = s.replace(/√/g, '\\sqrt');

  // Normalize double backslashes that are already escaped
  // but fix single backslash-letter that should be commands
  s = s.replace(/\\([a-zA-Z])/g, '\\$1');

  // Add thin space around =, +, -, <, > when missing (cosmetic)
  s = s.replace(/([^\\])=([^=])/g, '$1 = $2');
  s = s.replace(/([^\\])\+([^+])/g, '$1 + $2');

  return s;
}

function tryRenderKatex(tex: string, displayMode: boolean): string | null {
  const normalized = normalizeLatex(tex);
  const attempts = [normalized, tex];

  for (const attempt of attempts) {
    if (!attempt.trim()) continue;
    try {
      const html = katex.renderToString(attempt, {
        throwOnError: true,
        displayMode,
        output: 'html',
        trust: true,
        strict: false,
        macros: {
          '\\R': '\\mathbb{R}',
          '\\N': '\\mathbb{N}',
          '\\Z': '\\mathbb{Z}',
        },
      });
      return html;
    } catch {
      // try next
    }
  }

  // Last resort: try without backslash commands (plain text with subscripts)
  try {
    const plain = tex.replace(/\\/g, '\\\\');
    return katex.renderToString(plain, {
      throwOnError: false,
      displayMode,
      output: 'html',
    });
  } catch {
    return null;
  }
}

export default function MathText({ tex, className, display = false }: MathTextProps) {
  const html = useMemo(() => {
    if (!tex?.trim()) return null;
    return tryRenderKatex(tex, display);
  }, [tex, display]);

  if (html === null) {
    // Fallback: render as styled plain text
    return (
      <span className={className}>
        {tex}
      </span>
    );
  }

  if (display) {
    return (
      <div
        className={className}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  }

  return (
    <span
      className={className}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
