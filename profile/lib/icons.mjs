import * as si from 'simple-icons';

const SLUG_ALIASES = {
  'css3': 'css',
  'css': 'css',
  'html5': 'html5',
  'scikit-learn': 'scikitlearn',
  'google gemini': 'googlegemini',
  'gemini': 'googlegemini',
  'gmail': 'gmail',
  'github': 'github',
  'python': 'python',
  'typescript': 'typescript',
  'javascript': 'javascript',
  'pytorch': 'pytorch',
  'opencv': 'opencv',
  'django': 'django',
  'fastapi': 'fastapi',
  'react': 'react',
  'streamlit': 'streamlit',
  'docker': 'docker',
  'mysql': 'mysql',
  'git': 'git',
  'next.js': 'nextdotjs',
  'node.js': 'nodedotjs',
  'tailwind css': 'tailwindcss',
  'postgresql': 'postgresql',
  'linux': 'linux',
  'instagram': 'instagram',
};

const CUSTOM_ICONS = {
  linkedin: {
    type: 'fill',
    hex: '0A66C2',
    path: 'M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z',
  },
  portfolio: {
    type: 'stroke',
    hex: '7C83FD',
    paths: [
      'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z',
      'M2 12h20',
      'M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z',
    ],
  },
  fallback: {
    type: 'stroke',
    hex: '38BDF8',
    paths: [
      'M8 7l-5 5 5 5',
      'M16 7l5 5-5 5',
      'M14 4l-4 16',
    ],
  },
};

const BY_SLUG = new Map();
for (const val of Object.values(si)) {
  if (val && typeof val === 'object' && val.slug && val.path) {
    BY_SLUG.set(val.slug.toLowerCase(), val);
  }
}

function liftForDark(hex, mode) {
  const clean = String(hex || '7C83FD').replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

  if (mode === 'dark') {
    // Near-monochrome dark logos (e.g. GitHub) become crisp light text
    if (Math.max(r, g, b) - Math.min(r, g, b) < 12 && lum < 0.25) {
      return '#E6EDF3';
    }
    // Very dark brand greens/blues/purples (e.g. Django #092E20) get gently lifted while preserving hue
    if (lum < 0.22) {
      const mix = 0.45;
      const lr = Math.round(r + (230 - r) * mix);
      const lg = Math.round(g + (237 - g) * mix);
      const lb = Math.round(b + (243 - b) * mix);
      return `#${[lr, lg, lb].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
    }
    if (lum < 0.36) {
      const mix = 0.22;
      const lr = Math.round(r + (230 - r) * mix);
      const lg = Math.round(g + (237 - g) * mix);
      const lb = Math.round(b + (243 - b) * mix);
      return `#${[lr, lg, lb].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
    }
  } else if (lum > 0.8) {
    // Very bright yellows (e.g. JS #F7DF1E) darken slightly on light alabaster for readable contrast
    const lr = Math.round(r * 0.72);
    const lg = Math.round(g * 0.72);
    const lb = Math.round(b * 0.72);
    return `#${[lr, lg, lb].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
  }
  return `#${clean}`;
}

export function renderIconSvg(name, { x = 0, y = 0, size = 24, color, mode = 'dark', preserveBrand = false } = {}) {
  const key = String(name ?? '').trim().toLowerCase();
  const alias = SLUG_ALIASES[key] || key.replace(/[^a-z0-9]/g, '');
  const simple = BY_SLUG.get(alias);
  const scale = (size / 24).toFixed(4);

  if (simple) {
    const fill = preserveBrand ? liftForDark(simple.hex, mode) : (color || liftForDark(simple.hex, mode));
    return `<g transform="translate(${x},${y}) scale(${scale})"><path d="${simple.path}" fill="${fill}"/></g>`;
  }

  const custom = CUSTOM_ICONS[key] || CUSTOM_ICONS.fallback;
  const strokeOrFill = preserveBrand ? liftForDark(custom.hex, mode) : (color || liftForDark(custom.hex, mode));
  if (custom.type === 'fill') {
    return `<g transform="translate(${x},${y}) scale(${scale})"><path d="${custom.path}" fill="${strokeOrFill}"/></g>`;
  }
  const strokeLines = custom.paths
    .map((d) => `<path d="${d}" fill="none" stroke="${strokeOrFill}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`)
    .join('');
  return `<g transform="translate(${x},${y}) scale(${scale})">${strokeLines}</g>`;
}
