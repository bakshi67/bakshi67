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
    path: 'M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z',
  },
  portfolio: {
    type: 'stroke',
    paths: [
      'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z',
      'M2 12h20',
      'M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z',
    ],
  },
  fallback: {
    type: 'stroke',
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

export function renderIconSvg(name, { x = 0, y = 0, size = 24, color = '#E1141A' } = {}) {
  const key = String(name ?? '').trim().toLowerCase();
  const alias = SLUG_ALIASES[key] || key.replace(/[^a-z0-9]/g, '');
  const simple = BY_SLUG.get(alias);
  const scale = (size / 24).toFixed(4);

  if (simple) {
    return `<g transform="translate(${x},${y}) scale(${scale})"><path d="${simple.path}" fill="${color}"/></g>`;
  }

  const custom = CUSTOM_ICONS[key] || CUSTOM_ICONS.fallback;
  if (custom.type === 'fill') {
    return `<g transform="translate(${x},${y}) scale(${scale})"><path d="${custom.path}" fill="${color}"/></g>`;
  }
  const strokeLines = custom.paths
    .map((d) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`)
    .join('');
  return `<g transform="translate(${x},${y}) scale(${scale})">${strokeLines}</g>`;
}
