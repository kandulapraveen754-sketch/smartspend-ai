import React from 'react';

function renderInline(text: string, dark = false): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className={dark ? 'font-semibold text-white' : 'font-semibold text-slate-900'}>
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={idx}
          className={
            dark
              ? 'rounded bg-orange-500/20 px-1.5 py-0.5 font-mono text-[0.82em] text-[#FFD7A6]'
              : 'rounded bg-orange-100/60 px-1.5 py-0.5 font-mono text-[0.82em] text-slate-800'
          }
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={idx} className={dark ? 'italic text-slate-300' : 'italic text-slate-600'}>
          {part.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export function MarkdownText({ content, dark = false }: { content: string; dark?: boolean }) {
  const lines = content.split('\n');
  return (
    <div className={`space-y-1.5 text-sm leading-relaxed ${dark ? 'text-slate-200' : 'text-slate-700'}`}>
      {lines.map((raw, i) => {
        const line = raw.trim();
        if (!line) return <div key={i} className="h-1" />;
        if (line.startsWith('### ')) {
          return (
            <h4
              key={i}
              className={`pt-1 font-display text-[15px] font-bold ${dark ? 'text-white' : 'text-slate-900'}`}
            >
              {renderInline(line.slice(4), dark)}
            </h4>
          );
        }
        if (line.startsWith('## ')) {
          return (
            <h3
              key={i}
              className={`pt-1 font-display text-base font-bold ${dark ? 'text-white' : 'text-slate-900'}`}
            >
              {renderInline(line.slice(3), dark)}
            </h3>
          );
        }
        if (line.startsWith('- ') || line.startsWith('• ')) {
          return (
            <div key={i} className="flex items-start gap-2 pl-1">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#FF7A00]" />
              <span>{renderInline(line.slice(2), dark)}</span>
            </div>
          );
        }
        const numberedMatch = line.match(/^(\d+)\.\s+(.*)/);
        if (numberedMatch) {
          return (
            <div key={i} className="flex items-start gap-2 pl-1">
              <span
                className={`mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                  dark ? 'bg-[#FF7A00]/25 text-[#FFB000]' : 'bg-orange-50 text-orange-700'
                }`}
              >
                {numberedMatch[1]}
              </span>
              <span>{renderInline(numberedMatch[2], dark)}</span>
            </div>
          );
        }
        return <p key={i}>{renderInline(line, dark)}</p>;
      })}
    </div>
  );
}
