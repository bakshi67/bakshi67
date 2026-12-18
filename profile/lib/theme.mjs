import crypto from 'node:crypto';

export const THEMES = {
  dark: {
    mode: 'dark',
    canvasBg: '#0D1117',
    secondaryBg: '#111827',
    bg: '#151B2B',
    tileBg: '#1C2333',
    border: '#30394B',
    text: '#E6EDF3',
    secondaryText: '#A1AAB8',
    muted: '#778397',
    accent: '#7C83FD',
    cyan: '#38BDF8',
    teal: '#36CFC9',
    lavender: '#C084FC',
    amber: '#F4B860',
    squares: ['#161B22', '#1E3A5F', '#2563A6', '#38BDF8', '#7C83FD'],
    bannerGradient: ['#7C83FD', '#5E9EFB', '#38BDF8', '#36CFC9', '#C084FC'],
    stackAccents: ['#7C83FD', '#38BDF8', '#36CFC9', '#C084FC'],
    statsColors: ['#7C83FD', '#38BDF8', '#C084FC', '#F4B860', '#36CFC9'],
    langSwatches: ['#38BDF8', '#7C83FD', '#36CFC9', '#C084FC', '#F4B860'],
    projectAccents: ['#7C83FD', '#38BDF8', '#C084FC', '#36CFC9'],
    linkAccents: ['#7C83FD', '#38BDF8', '#36CFC9', '#C084FC'],
    portrait: ['#161B22', '#1B2541', '#23386B', '#2B4C8C', '#4361B8', '#6B74E8', '#38BDF8', '#C4D7FF'],
  },
  light: {
    mode: 'light',
    canvasBg: '#FFFFFF',
    secondaryBg: '#F1F5F9',
    bg: '#F8FAFC',
    tileBg: '#EFF4FB',
    border: '#CBD5E1',
    text: '#0F172A',
    secondaryText: '#334155',
    muted: '#64748B',
    accent: '#4F46E5',
    cyan: '#0284C7',
    teal: '#0D9488',
    lavender: '#9333EA',
    amber: '#D97706',
    squares: ['#E2E8F0', '#BFDBFE', '#60A5FA', '#0284C7', '#4F46E5'],
    bannerGradient: ['#4F46E5', '#2563EB', '#0284C7', '#0D9488', '#7C3AED'],
    stackAccents: ['#4F46E5', '#0284C7', '#0D9488', '#9333EA'],
    statsColors: ['#4F46E5', '#0284C7', '#9333EA', '#D97706', '#0D9488'],
    langSwatches: ['#0284C7', '#4F46E5', '#0D9488', '#9333EA', '#D97706'],
    projectAccents: ['#4F46E5', '#0284C7', '#9333EA', '#0D9488'],
    linkAccents: ['#4F46E5', '#0284C7', '#0D9488', '#9333EA'],
    portrait: ['#E2E8F0', '#C7D2FE', '#93C5FD', '#60A5FA', '#3B82F6', '#4338CA', '#312E81', '#1E1B4B'],
  },
};

export function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function shortHash(text) {
  return crypto.createHash('sha1').update(String(text)).digest('hex').slice(0, 7);
}

export function wrapText(text, maxChars, maxLines = 3) {
  const words = String(text ?? '').trim().split(/\s+/).filter(Boolean);
  const lines = [];
  let current = '';

  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxChars) {
      current += ' ' + word;
    } else {
      lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  if (lines.length === maxLines && words.join(' ').length > lines.join(' ').length) {
    const last = lines[maxLines - 1];
    lines[maxLines - 1] = last.length > maxChars - 1 ? last.slice(0, maxChars - 1) + '…' : last + '…';
  }
  return lines;
}

export function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
