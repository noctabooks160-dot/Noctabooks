import React from 'react';

function renderInlineFormatting(line: string, keyPrefix: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  const tokenRegex = /(\*\*[^*]+\*\*|\*[^*]+\*)/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null;
  let tokenIdx = 0;

  while ((match = tokenRegex.exec(line)) !== null) {
    if (match.index > lastIdx) {
      parts.push(line.slice(lastIdx, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(
        <strong key={`${keyPrefix}_b_${tokenIdx}`} className="font-semibold text-[#F5EFE6]">
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      parts.push(
        <em key={`${keyPrefix}_i_${tokenIdx}`} className="italic text-[#D4AF37]">
          {token.slice(1, -1)}
        </em>,
      );
    }
    tokenIdx += 1;
    lastIdx = match.index + token.length;
  }

  if (lastIdx < line.length) {
    parts.push(line.slice(lastIdx));
  }
  return parts;
}

export const RichLegalText: React.FC<{ text: string; className?: string }> = ({
  text,
  className = '',
}) => {
  const lines = text.split('\n');

  return (
    <div className={`space-y-2 text-xs leading-relaxed text-[#E3D8CA] ${className}`}>
      {lines.map((rawLine, idx) => {
        const trimmed = rawLine.trim();
        if (!trimmed) {
          return <div key={`sp_${idx}`} className="h-1" />;
        }
        if (trimmed === '---') {
          return <hr key={`hr_${idx}`} className="border-[#5C1624] my-2" />;
        }
        if (trimmed.startsWith('## ')) {
          return (
            <h4
              key={`h_${idx}`}
              className="font-display text-base font-semibold text-[#D4AF37] pt-1"
            >
              {renderInlineFormatting(trimmed.slice(3), `h_${idx}`)}
            </h4>
          );
        }
        if (trimmed.startsWith('> ')) {
          return (
            <div
              key={`q_${idx}`}
              className="rounded-lg border border-[#D4AF37]/30 bg-[#5C1624]/30 px-3 py-2 text-[#F5EFE6]"
            >
              {renderInlineFormatting(trimmed.slice(2), `q_${idx}`)}
            </div>
          );
        }
        if (trimmed.startsWith('- ') || trimmed.startsWith('• ')) {
          return (
            <div key={`li_${idx}`} className="flex items-start gap-2 pl-1">
              <span className="text-[#D4AF37] mt-0.5" aria-hidden="true">
                ·
              </span>
              <span>{renderInlineFormatting(trimmed.slice(2), `li_${idx}`)}</span>
            </div>
          );
        }
        return <p key={`p_${idx}`}>{renderInlineFormatting(trimmed, `p_${idx}`)}</p>;
      })}
    </div>
  );
};
