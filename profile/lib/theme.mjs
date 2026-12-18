import crypto from 'node:crypto';

export const THEMES = {
  light: {
    mode: 'light',
    bg: '#F6FAF9',
    border: '#D5E5E1',
    tileBg: '#ECF4F2',
    text: '#0F2429',
    muted: '#52727A',
    accent: '#0D9488',
    accentAlt: '#0284C7',
    accentBright: '#0F766E',
    squares: ['#E3EFEA', '#A7F3D0', '#5EEAD4', '#14B8A6', '#0F766E'],
    aurora: ['#0284C7', '#0891B2', '#0D9488', '#059669', '#0F766E'],
    langSwatches: ['#0284C7', '#0D9488', '#7C3AED', '#D97706', '#94A3B8'],
    stackAccents: ['#0284C7', '#0D9488', '#7C3AED', '#059669'],
    portrait: ['#E3EFEA', '#BCE8DA', '#7CD6C0', '#3EB8A4', '#169686', '#0F7269', '#0B4F4D', '#073133'],
  },
  dark: {
    mode: 'dark',
    bg: '#0B1218',
    border: '#1C2B36',
    tileBg: '#101B24',
    text: '#E6F4F1',
    muted: '#829EAB',
    accent: '#2DD4BF',
    accentAlt: '#38BDF8',
    accentBright: '#5EEAD4',
    squares: ['#13212C', '#164E63', '#0D9488', '#10B981', '#5EEAD4'],
    aurora: ['#38BDF8', '#22D3EE', '#2DD4BF', '#34D399', '#5EEAD4'],
    langSwatches: ['#38BDF8', '#34D399', '#A78BFA', '#FBBF24', '#475569'],
    stackAccents: ['#38BDF8', '#2DD4BF', '#A78BFA', '#34D399'],
    portrait: ['#13212C', '#133544', '#145062', '#106E7B', '#0E9190', '#1CB99C', '#4EE0B7', '#A7F3D0'],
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
