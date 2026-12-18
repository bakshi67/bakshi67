import { esc, shortHash, wrapText, seededRand } from './theme.mjs';
import { buildEmbeddedFontCss } from './font.mjs';
import { renderIconSvg } from './icons.mjs';
import { getNamePixelSet } from './pixelFont.mjs';
import { shadeForMode } from './portrait.mjs';

const CYCLE = '12s';

function baseCss(fontCss) {
  return `
${fontCss}
text { font-family: 'JetBrains Mono', monospace; }
.sq {
  transform-box: fill-box;
  transform-origin: center;
  animation: sq-pop ${CYCLE} ease-out infinite both;
}
.drop {
  transform-box: fill-box;
  transform-origin: center;
  animation: sq-drop ${CYCLE} cubic-bezier(0.22, 1, 0.36, 1) infinite both;
}
.flip {
  transform-box: fill-box;
  transform-origin: center;
  animation: tile-flip ${CYCLE} ease-out infinite both;
}
.fade {
  animation: row-fade ${CYCLE} ease-out infinite both;
}
.sweep {
  opacity: 0;
  animation: name-sweep ${CYCLE} ease-in-out infinite both;
}
.branch {
  animation: branch-draw ${CYCLE} ease-out infinite both;
}
@keyframes sq-pop {
  0% { opacity: 1; transform: scale(1); }
  4% { opacity: 0; transform: scale(0.25); }
  8% { opacity: 0; transform: scale(0.25); }
  13% { opacity: 1; transform: scale(1.08); }
  16% { opacity: 1; transform: scale(1); }
  100% { opacity: 1; transform: scale(1); }
}
@keyframes sq-drop {
  0% { opacity: 1; transform: translateY(0) scale(1); }
  4% { opacity: 0; transform: translateY(6px) scale(0.4); }
  8% { opacity: 0; transform: translateY(-18px) scale(0.7); }
  14% { opacity: 1; transform: translateY(1px) scale(1.04); }
  17% { opacity: 1; transform: translateY(0) scale(1); }
  100% { opacity: 1; transform: translateY(0) scale(1); }
}
@keyframes tile-flip {
  0% { opacity: 1; transform: scale(1); }
  4% { opacity: 0; transform: scaleX(0.15) scaleY(0.85); }
  8% { opacity: 0; transform: scaleX(0.15) scaleY(0.85); }
  15% { opacity: 1; transform: scaleX(1.04) scaleY(1); }
  18% { opacity: 1; transform: scale(1); }
  100% { opacity: 1; transform: scale(1); }
}
@keyframes row-fade {
  0% { opacity: 1; transform: translateX(0); }
  4% { opacity: 0; transform: translateX(4px); }
  8% { opacity: 0; transform: translateX(-6px); }
  15% { opacity: 1; transform: translateX(0); }
  100% { opacity: 1; transform: translateX(0); }
}
@keyframes name-sweep {
  0%, 16% { opacity: 0; }
  22% { opacity: 0.72; }
  30%, 100% { opacity: 0; }
}
@keyframes branch-draw {
  0% { stroke-dashoffset: 0; opacity: 1; }
  4% { stroke-dashoffset: 240; opacity: 0.2; }
  8% { stroke-dashoffset: 240; opacity: 0.2; }
  20% { stroke-dashoffset: 0; opacity: 1; }
  100% { stroke-dashoffset: 0; opacity: 1; }
}
@media (prefers-reduced-motion: reduce) {
  .sq, .drop, .flip, .fade, .branch {
    animation: none !important;
    opacity: 1 !important;
    transform: none !important;
    stroke-dashoffset: 0 !important;
  }
  .sweep {
    animation: none !important;
    opacity: 0 !important;
  }
}
`;
}

async function wrapCard(width, height, theme, textSamples, body, { bold = true } = {}) {
  const fontCss = await buildEmbeddedFontCss(textSamples, { bold });
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img">
  <style>${baseCss(fontCss)}</style>
  <defs>
    <linearGradient id="card-accent" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${theme.accent}"/>
      <stop offset="52%" stop-color="${theme.cyan}"/>
      <stop offset="100%" stop-color="${theme.lavender}"/>
    </linearGradient>
  </defs>
  <rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="14" fill="${theme.bg}" stroke="${theme.border}" stroke-width="1.5"/>
  ${body}
</svg>
`;
}

function renderCardTitle(width, theme, label, command, { isSample = false, rightBadge = '', dotColor = '' } = {}) {
  const indicator = dotColor || 'url(#card-accent)';
  const parts = [
    `<rect x="32" y="28" width="12" height="12" rx="3" fill="${indicator}"/>`,
    `<text x="54" y="39" font-size="14" font-weight="700" fill="${theme.text}">${esc(label)}</text>`,
  ];
  const cmdX = 54 + label.length * 9.5 + 16;
  if (command) {
    parts.push(`<text x="${cmdX}" y="39" font-size="12.5" fill="${theme.muted}">${esc(command)}</text>`);
  }
  if (isSample) {
    const pillW = 94;
    const pillX = width - 32 - pillW;
    parts.push(
      `<rect x="${pillX}" y="23" width="${pillW}" height="22" rx="6" fill="${theme.tileBg}" stroke="${theme.border}" stroke-width="1"/>`,
      `<text x="${pillX + pillW / 2}" y="38" text-anchor="middle" font-size="10.5" fill="${theme.muted}">Sample data</text>`
    );
  } else if (rightBadge) {
    const pillW = Math.max(36, rightBadge.length * 8.5 + 18);
    const pillX = width - 32 - pillW;
    parts.push(
      `<rect x="${pillX}" y="23" width="${pillW}" height="22" rx="6" fill="${theme.tileBg}" stroke="${theme.border}" stroke-width="1"/>`,
      `<text x="${pillX + pillW / 2}" y="38" text-anchor="middle" font-size="11.5" font-weight="700" fill="${theme.cyan}">${esc(rightBadge)}</text>`
    );
  }
  return parts.join('\n  ');
}

export async function renderHeaderCard(config, portraitGrid, theme) {
  const W = 1280;
  const H = 420;
  const texts = [config.name, config.role, config.location, `@${config.username}`, '0123456789'];
  const items = [];

  // Elevated framed container behind 40x40 portrait
  items.push(`<rect x="30" y="30" width="358" height="358" rx="14" fill="${theme.tileBg}" stroke="${theme.border}" stroke-width="1.2"/>`);

  // 40x40 portrait on left (indigo / cyan / lavender shades)
  const pSize = portraitGrid.length;
  const pStartX = 40;
  const pStartY = 40;
  const pPitch = 8.5;
  const pBox = 7;

  for (let r = 0; r < pSize; r += 1) {
    for (let c = 0; c < pSize; c += 1) {
      const shadeIdx = shadeForMode(portraitGrid[r][c], theme.mode);
      const fill = theme.portrait[shadeIdx];
      const x = (pStartX + c * pPitch).toFixed(1);
      const y = (pStartY + r * pPitch).toFixed(1);
      const delay = ((r + c) * 0.014).toFixed(3);
      items.push(`<rect class="sq" x="${x}" y="${y}" width="${pBox}" height="${pBox}" rx="1.7" fill="${fill}" style="animation-delay:${delay}s"/>`);
    }
  }

  // Right side contribution grid + 5x7 pixel-art indigo->cyan->violet name
  const gX = 420;
  const gY = 44;
  const cols = 45;
  const rows = 11;
  const pitch = 18;
  const box = 14.5;
  const rand = seededRand(6701);
  const nameSet = getNamePixelSet(config.name, cols, rows);
  const nameLen = Math.max(1, String(config.name ?? 'ARGHA').length);

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const x = gX + c * pitch;
      const y = gY + r * pitch;
      const bgRoll = rand();
      const bgLvl = bgRoll < 0.66 ? 0 : bgRoll < 0.91 ? 1 : 2;
      const bgDelay = ((c * 0.012) + (r * 0.018)).toFixed(3);
      items.push(`<rect class="sq" x="${x}" y="${y}" width="${box}" height="${box}" rx="3" fill="${theme.squares[bgLvl]}" style="animation-delay:${bgDelay}s"/>`);

      const hit = nameSet.get(`${r},${c}`);
      if (hit) {
        const nameDelay = (0.55 + c * 0.025).toFixed(3);
        const sweepDelay = (c * 0.022).toFixed(3);
        const gradIdx = Math.min(theme.bannerGradient.length - 1, Math.floor((hit.letterIdx / nameLen) * theme.bannerGradient.length));
        const nameColor = theme.bannerGradient[gradIdx];
        const glowColor = theme.mode === 'dark' ? '#E6EDF3' : '#E0E7FF';
        items.push(`<rect class="sq" x="${x}" y="${y}" width="${box}" height="${box}" rx="3" fill="${nameColor}" style="animation-delay:${nameDelay}s"/>`);
        items.push(`<rect class="sweep" x="${x}" y="${y}" width="${box}" height="${box}" rx="3" fill="${glowColor}" style="animation-delay:${sweepDelay}s"/>`);
      }
    }
  }

  // Role and location underneath grid
  items.push(
    `<text class="fade" x="420" y="290" font-size="21" font-weight="700" fill="${theme.text}" style="animation-delay:0.75s">${esc(config.role)}</text>`,
    `<rect class="sq" x="420" y="317" width="12" height="12" rx="3" fill="${theme.cyan}" style="animation-delay:0.9s"/>`,
    `<text class="fade" x="442" y="328" font-size="15" fill="${theme.secondaryText}" style="animation-delay:0.9s">${esc(config.location)}</text>`,
    `<rect class="sq" x="620" y="317" width="12" height="12" rx="3" fill="${theme.accent}" style="animation-delay:1.0s"/>`,
    `<text class="fade" x="642" y="328" font-size="15" fill="${theme.secondaryText}" style="animation-delay:1.0s">@${esc(config.username)}</text>`
  );

  // Restrained cyberpunk status bar at bottom right
  for (let i = 0; i < 24; i += 1) {
    const x = 420 + i * 18;
    const fill = i % 5 === 0
      ? theme.stackAccents[Math.floor(i / 5) % theme.stackAccents.length]
      : theme.squares[i % 2 === 0 ? 1 : 2];
    const delay = (0.95 + i * 0.02).toFixed(3);
    items.push(`<rect class="sq" x="${x}" y="362" width="12" height="12" rx="3" fill="${fill}" style="animation-delay:${delay}s"/>`);
  }

  return wrapCard(W, H, theme, texts, items.join('\n  '));
}

export async function renderAboutCard(config, theme) {
  const commits = config.about ?? [];
  const rowH = 44;
  const startY = 88;
  const W = 1280;
  const H = Math.max(250, startY + commits.length * rowH + 22);
  const texts = ['about', 'git log --graph --oneline', '(HEAD -> main)', ...commits.flatMap((c) => [c.message, c.date, shortHash(c.message)])];

  const items = [renderCardTitle(W, theme, 'about', 'git log --graph --oneline', { dotColor: theme.cyan })];
  const lineEnd = startY + Math.max(0, commits.length - 1) * rowH;

  if (commits.length > 1) {
    items.push(`<line class="branch" x1="42" y1="${startY}" x2="42" y2="${lineEnd}" stroke="${theme.teal}" stroke-width="2.5" stroke-dasharray="240" stroke-linecap="round"/>`);
  }

  commits.forEach((c, idx) => {
    const y = startY + idx * rowH;
    const hash = shortHash(c.message);
    const delay = (0.2 + idx * 0.2).toFixed(2);
    const isMilestone = idx === 0 || idx === commits.length - 1;
    const nodeFill = isMilestone ? theme.accent : theme.cyan;

    items.push(`<rect class="sq" x="35" y="${y - 7}" width="14" height="14" rx="3.5" fill="${nodeFill}" stroke="${theme.bg}" stroke-width="2" style="animation-delay:${delay}s"/>`);

    const headTag = idx === 0 ? `<tspan dx="10" fill="${theme.accent}" font-weight="700">(HEAD -&gt; main)</tspan>` : '';
    const msgColor = isMilestone ? theme.text : theme.secondaryText;
    items.push(
      `<g class="fade" style="animation-delay:${delay}s">
        <text x="66" y="${y + 4}" font-size="13.5" fill="${msgColor}">
          <tspan fill="${theme.teal}" font-weight="700">${esc(hash)}</tspan>${headTag}<tspan dx="10">${esc(c.message)}</tspan>
        </text>
        <text x="${W - 36}" y="${y + 4}" text-anchor="end" font-size="12.5" fill="${theme.muted}">${esc(c.date)}</text>
      </g>`
    );
  });

  return wrapCard(W, H, theme, texts, items.join('\n  '));
}

export async function renderStackCard(config, theme) {
  const stack = (config.stack ?? []).slice(0, 16);
  const cols = 8;
  const rows = Math.ceil(stack.length / cols);
  const tileW = 136;
  const tileH = 112;
  const gap = 17;
  const startX = 36;
  const startY = 74;
  const W = 1280;
  const H = startY + rows * tileH + Math.max(0, rows - 1) * gap + 30;
  const texts = ['stack', 'ls ~/stack | wc -l', String(stack.length), ...stack];

  const items = [renderCardTitle(W, theme, 'stack', 'ls ~/stack | wc -l', { rightBadge: String(stack.length), dotColor: theme.accent })];

  stack.forEach((tool, idx) => {
    const r = Math.floor(idx / cols);
    const c = idx % cols;
    const x = startX + c * (tileW + gap);
    const y = startY + r * (tileH + gap);
    const delay = (0.1 + idx * 0.06).toFixed(2);
    const accent = theme.stackAccents[idx % theme.stackAccents.length];
    const iconSvg = renderIconSvg(tool, { x: x + (tileW - 34) / 2, y: y + 25, size: 34, mode: theme.mode, preserveBrand: true });

    items.push(
      `<g class="flip" style="animation-delay:${delay}s">
        <rect x="${x}" y="${y}" width="${tileW}" height="${tileH}" rx="10" fill="${theme.tileBg}" stroke="${theme.border}" stroke-width="1.2"/>
        <rect x="${x + 48}" y="${y + 8}" width="40" height="3" rx="1.5" fill="${accent}" opacity="0.85"/>
        ${iconSvg}
        <text x="${x + tileW / 2}" y="${y + 89}" text-anchor="middle" font-size="12" font-weight="700" fill="${theme.text}">${esc(tool)}</text>
      </g>`
    );
  });

  return wrapCard(W, H, theme, texts, items.join('\n  '));
}

export async function renderStatsCard(stats, isSample, theme) {
  const W = 630;
  const H = 350;
  const metrics = [
    { label: 'Commits', value: stats.commits, color: theme.statsColors[0] },
    { label: 'PRs', value: stats.pullRequests, color: theme.statsColors[1] },
    { label: 'Issues', value: stats.issues, color: theme.statsColors[2] },
    { label: 'Stars', value: stats.stars, color: theme.statsColors[3] },
    { label: 'Repos', value: stats.repos, color: theme.statsColors[4] },
  ];
  const texts = ['stats', 'gh api user', 'Sample data', 'followers', String(stats.followers), ...metrics.flatMap((m) => [m.label, String(m.value)])];
  const items = [renderCardTitle(W, theme, 'stats', 'gh api user', { isSample, rightBadge: isSample ? '' : `${stats.followers} followers`, dotColor: theme.cyan })];

  const colW = 92;
  const gap = 22;
  const startX = 41;
  const baseY = 286;
  const blockW = 48;
  const blockH = 14;
  const blockGap = 4;

  metrics.forEach((m, colIdx) => {
    const cx = startX + colIdx * (colW + gap) + colW / 2;
    const bx = cx - blockW / 2;
    const count = m.value <= 0 ? 1 : Math.min(10, Math.max(1, Math.round(Math.log10(m.value + 1) * 3.1)));

    for (let b = 0; b < count; b += 1) {
      const by = baseY - (b + 1) * (blockH + blockGap);
      if (m.value <= 0) {
        items.push(`<rect class="drop" x="${bx}" y="${by}" width="${blockW}" height="${blockH}" rx="3.5" fill="${theme.squares[0]}" stroke="${theme.border}" stroke-width="1" style="animation-delay:${(0.15 + colIdx * 0.1).toFixed(2)}s"/>`);
      } else {
        const ratio = count === 1 ? 1 : b / (count - 1);
        const opacity = (0.42 + ratio * 0.58).toFixed(2);
        const delay = (0.15 + colIdx * 0.1 + b * 0.05).toFixed(2);
        items.push(`<rect class="drop" x="${bx}" y="${by}" width="${blockW}" height="${blockH}" rx="3.5" fill="${m.color}" fill-opacity="${opacity}" style="animation-delay:${delay}s"/>`);
      }
    }

    const topY = baseY - count * (blockH + blockGap) - 10;
    const numDelay = (0.3 + colIdx * 0.1 + count * 0.05).toFixed(2);
    items.push(
      `<text class="fade" x="${cx}" y="${topY}" text-anchor="middle" font-size="16" font-weight="700" fill="${theme.text}" style="animation-delay:${numDelay}s">${esc(m.value)}</text>`,
      `<text class="fade" x="${cx}" y="314" text-anchor="middle" font-size="12.5" fill="${theme.secondaryText}" style="animation-delay:0.2s">${esc(m.label)}</text>`
    );
  });

  return wrapCard(W, H, theme, texts, items.join('\n  '));
}

export async function renderLanguagesCard(languages, isSample, theme) {
  const W = 630;
  const H = 350;
  const topLangs = (languages ?? []).slice(0, 4);
  const sumTop = topLangs.reduce((s, l) => s + l.percent, 0);
  const otherPct = Math.max(0, Number((100 - sumTop).toFixed(1)));
  const entries = [...topLangs];
  if (otherPct >= 0.5 && entries.length < 5) {
    entries.push({ name: 'Other', percent: otherPct });
  }

  const totalPct = Math.max(1, entries.reduce((s, x) => s + x.percent, 0));
  const rawCounts = entries.map((e) => (e.percent / totalPct) * 100);
  const counts = rawCounts.map((v) => Math.floor(v));
  const remainder = 100 - counts.reduce((a, b) => a + b, 0);
  const order = rawCounts
    .map((v, i) => ({ i, frac: v - counts[i] }))
    .sort((a, b) => b.frac - a.frac);
  for (let k = 0; k < remainder; k += 1) {
    counts[order[k % order.length].i] += 1;
  }

  const swatches = theme.langSwatches;
  const cellColors = [];
  entries.forEach((e, i) => {
    const col = swatches[i % swatches.length];
    for (let k = 0; k < counts[i]; k += 1) {
      cellColors.push(col);
    }
  });
  while (cellColors.length < 100) cellColors.push(theme.squares[0]);

  const texts = ['languages', 'git ls-files', 'Sample data', ...entries.flatMap((e) => [e.name, `${e.percent.toFixed(1)}%`])];
  const items = [renderCardTitle(W, theme, 'languages', 'git ls-files', { isSample, dotColor: theme.lavender })];

  // 10x10 grid on left
  const gx = 38;
  const gy = 84;
  const sq = 19;
  const pitch = 23;
  for (let i = 0; i < 100; i += 1) {
    const r = Math.floor(i / 10);
    const c = i % 10;
    const x = gx + c * pitch;
    const y = gy + r * pitch;
    const delay = (0.1 + i * 0.013).toFixed(3);
    items.push(`<rect class="sq" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="3.5" fill="${cellColors[i]}" style="animation-delay:${delay}s"/>`);
  }

  // Legend on right
  const lx = 304;
  entries.forEach((e, idx) => {
    const ly = 104 + idx * 44;
    const color = swatches[idx % swatches.length];
    const delay = (0.25 + idx * 0.14).toFixed(2);
    items.push(
      `<g class="fade" style="animation-delay:${delay}s">
        <rect x="${lx}" y="${ly - 12}" width="15" height="15" rx="3.5" fill="${color}" stroke="${theme.border}" stroke-width="0.8"/>
        <text x="${lx + 26}" y="${ly}" font-size="14" font-weight="700" fill="${theme.text}">${esc(e.name)}</text>
        <text x="${W - 36}" y="${ly}" text-anchor="end" font-size="13.5" fill="${theme.secondaryText}">${e.percent.toFixed(1)}%</text>
      </g>`
    );
  });

  return wrapCard(W, H, theme, texts, items.join('\n  '));
}

function levelFromCount(count, levelStr) {
  if (levelStr === 'FOURTH_QUARTILE') return 4;
  if (levelStr === 'THIRD_QUARTILE') return 3;
  if (levelStr === 'SECOND_QUARTILE') return 2;
  if (levelStr === 'FIRST_QUARTILE') return 1;
  if (levelStr === 'NONE') return 0;
  if (count <= 0) return 0;
  if (count <= 2) return 1;
  if (count <= 5) return 2;
  if (count <= 9) return 3;
  return 4;
}

function formatDays(n) {
  const count = n ?? 0;
  return `${count} ${count === 1 ? 'day' : 'days'}`;
}

export async function renderStreakCard(calendar, isSample, theme) {
  const W = 1280;
  const H = 310;
  const weeks = (calendar.weeks ?? []).slice(-53);
  const longestDates = new Map((calendar.longestStreak?.dates ?? []).map((d, i) => [d, i]));

  const curRange = calendar.currentStreak?.start
    ? `${calendar.currentStreak.start} → ${calendar.currentStreak.end}`
    : 'No active streak';
  const longRange = calendar.longestStreak?.start
    ? `${calendar.longestStreak.start} → ${calendar.longestStreak.end}`
    : '—';

  const curText = formatDays(calendar.currentStreak?.count);
  const longText = formatDays(calendar.longestStreak?.count);

  const texts = [
    'streak',
    'contributions (last 12 months)',
    'Sample data',
    'Total Contributions',
    String(calendar.totalContributions),
    'Current Streak',
    curText,
    curRange,
    'Longest Streak',
    longText,
    longRange,
  ];
  const items = [renderCardTitle(W, theme, 'streak', 'contributions (last 12 months)', { isSample, dotColor: theme.teal })];

  // Year contribution grid on left using exact heatmap intensity scale
  const gx = 36;
  const gy = 86;
  const sq = 13.5;
  const pitch = 16;
  const streakHighlight = theme.teal;

  weeks.forEach((week, wi) => {
    const days = week.contributionDays ?? [];
    days.forEach((day, di) => {
      const x = gx + wi * pitch;
      const y = gy + di * pitch;
      const lvl = levelFromCount(day.contributionCount, day.contributionLevel);
      const delay = (0.08 + wi * 0.018).toFixed(3);
      items.push(`<rect class="sq" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="2.8" fill="${theme.squares[lvl]}" style="animation-delay:${delay}s"/>`);

      if (longestDates.has(day.date)) {
        const idx = longestDates.get(day.date);
        const sDelay = (0.95 + idx * 0.045).toFixed(3);
        items.push(`<rect class="sq" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="2.8" fill="${streakHighlight}" stroke="${theme.text}" stroke-width="1" style="animation-delay:${sDelay}s"/>`);
      }
    });
  });

  // 3 elevated summary panels on right
  const boxes = [
    { label: 'Total Contributions', value: String(calendar.totalContributions), sub: 'Last 12 months', bar: theme.cyan },
    { label: 'Current Streak', value: curText, sub: curRange, bar: theme.teal },
    { label: 'Longest Streak', value: longText, sub: longRange, bar: theme.accent },
  ];

  const rx = 916;
  const rw = 328;
  boxes.forEach((b, idx) => {
    const ry = 76 + idx * 70;
    const delay = (0.3 + idx * 0.16).toFixed(2);
    items.push(
      `<g class="fade" style="animation-delay:${delay}s">
        <rect x="${rx}" y="${ry}" width="${rw}" height="58" rx="9" fill="${theme.tileBg}" stroke="${theme.border}" stroke-width="1.2"/>
        <rect x="${rx + 14}" y="${ry + 15}" width="8" height="28" rx="2.5" fill="${b.bar}"/>
        <text x="${rx + 32}" y="${ry + 24}" font-size="11.5" fill="${theme.secondaryText}">${esc(b.label)}</text>
        <text x="${rx + 32}" y="${ry + 44}" font-size="12" fill="${theme.muted}">${esc(b.sub)}</text>
        <text x="${rx + rw - 16}" y="${ry + 36}" text-anchor="end" font-size="18" font-weight="700" fill="${theme.text}">${esc(b.value)}</text>
      </g>`
    );
  });

  items.push(
    `<rect class="sq" x="36" y="216" width="11" height="11" rx="2.5" fill="${streakHighlight}" stroke="${theme.text}" stroke-width="0.8" style="animation-delay:0.95s"/>`,
    `<text class="fade" x="56" y="226" font-size="12" fill="${theme.muted}" style="animation-delay:0.95s">Highlighted squares trace longest contribution streak</text>`
  );

  return wrapCard(W, H, theme, texts, items.join('\n  '));
}

export async function renderProjectsHeadingCard(theme) {
  const W = 1280;
  const H = 68;
  const texts = ['projects', 'ls ~/repos --pinned', '4 repos'];
  const body = renderCardTitle(W, theme, 'projects', 'ls ~/repos --pinned', { rightBadge: '4 repos' });
  return wrapCard(W, H, theme, texts, body);
}

export async function renderProjectCard(project, index, theme) {
  const W = 630;
  const H = 205;
  const lines = wrapText(project.description, 58, 3);
  const tags = (project.tags ?? []).slice(0, 3);
  const texts = [project.name, ...lines, project.language, ...tags, '↗'];
  const items = [];

  const titleDelay = (0.12 + index * 0.1).toFixed(2);
  const accent = theme.projectAccents[index % theme.projectAccents.length];

  // Restrained top accent bar + terminal dot
  items.push(
    `<rect x="28" y="2" width="120" height="2.5" rx="1.25" fill="${accent}" opacity="0.78"/>`,
    `<rect class="sq" x="28" y="26" width="12" height="12" rx="3" fill="${accent}" style="animation-delay:${titleDelay}s"/>`,
    `<text class="fade" x="50" y="37" font-size="16" font-weight="700" fill="${theme.text}" style="animation-delay:${titleDelay}s">${esc(project.name)}</text>`,
    `<text class="fade" x="${W - 28}" y="37" text-anchor="end" font-size="16" fill="${accent}" style="animation-delay:${titleDelay}s">↗</text>`
  );

  lines.forEach((line, li) => {
    const ly = 72 + li * 22;
    items.push(`<text class="fade" x="28" y="${ly}" font-size="13" fill="${theme.secondaryText}" style="animation-delay:${(0.22 + li * 0.08).toFixed(2)}s">${esc(line)}</text>`);
  });

  items.push(
    `<rect class="sq" x="28" y="152" width="10" height="10" rx="2.5" fill="${accent}" style="animation-delay:0.4s"/>`,
    `<text class="fade" x="46" y="161" font-size="12.5" font-weight="700" fill="${theme.text}" style="animation-delay:0.4s">${esc(project.language)}</text>`
  );

  let tagRight = W - 28;
  for (let i = tags.length - 1; i >= 0; i -= 1) {
    const tag = tags[i];
    const tw = Math.max(44, tag.length * 7.8 + 18);
    const tx = tagRight - tw;
    const delay = (0.45 + i * 0.08).toFixed(2);
    items.push(
      `<g class="fade" style="animation-delay:${delay}s">
        <rect x="${tx}" y="145" width="${tw}" height="22" rx="6" fill="${theme.tileBg}" stroke="${theme.border}" stroke-width="1"/>
        <text x="${tx + tw / 2}" y="160" text-anchor="middle" font-size="11" fill="${theme.secondaryText}">${esc(tag)}</text>
      </g>`
    );
    tagRight = tx - 8;
  }

  for (let s = 0; s < 18; s += 1) {
    const sx = 28 + s * 14;
    const fill = (s + index) % 4 === 0 ? accent : theme.squares[(s + index) % 2 === 0 ? 2 : 1];
    const delay = (0.25 + s * 0.025).toFixed(3);
    items.push(`<rect class="sq" x="${sx}" y="182" width="10" height="6" rx="1.5" fill="${fill}" style="animation-delay:${delay}s"/>`);
  }

  return wrapCard(W, H, theme, texts, items.join('\n  '));
}

export async function renderLinkCard(link, index, theme) {
  const W = 296;
  const H = 74;
  const texts = [link.label, '↗'];
  const delay = (0.1 + index * 0.1).toFixed(2);
  const accent = theme.linkAccents[index % theme.linkAccents.length];
  const iconSvg = renderIconSvg(link.icon || link.label, { x: 25, y: 25, size: 24, mode: theme.mode, preserveBrand: true });

  const items = [
    `<rect class="sq" x="16" y="16" width="42" height="42" rx="9" fill="${theme.tileBg}" stroke="${accent}" stroke-opacity="0.55" stroke-width="1.2" style="animation-delay:${delay}s"/>`,
    `<g class="fade" style="animation-delay:${delay}s">${iconSvg}</g>`,
    `<text class="fade" x="72" y="42" font-size="15" font-weight="700" fill="${theme.text}" style="animation-delay:${delay}s">${esc(link.label)}</text>`,
    `<text class="fade" x="${W - 20}" y="42" text-anchor="end" font-size="15" fill="${accent}" style="animation-delay:${delay}s">↗</text>`,
  ];

  return wrapCard(W, H, theme, texts, items.join('\n  '));
}

export async function renderFooterCard(theme) {
  const W = 1280;
  const H = 114;
  const cmd = '$ git push origin main';
  const done = 'Everything up-to-date';
  const texts = [cmd, done];
  const items = [
    `<text class="fade" x="34" y="38" font-size="13.5" font-weight="700" fill="${theme.text}" style="animation-delay:0.08s">${esc(cmd)}</text>`,
  ];

  const count = 48;
  const startX = 34;
  const boxW = 20;
  const gap = 5.3;
  const ramp = [theme.squares[1], theme.squares[2], theme.cyan, theme.teal, theme.accent, theme.lavender];
  for (let i = 0; i < count; i += 1) {
    const x = (startX + i * (boxW + gap)).toFixed(1);
    const rampIdx = Math.min(ramp.length - 1, Math.floor((i / count) * ramp.length));
    const fill = ramp[rampIdx];
    const delay = (0.15 + i * 0.025).toFixed(3);
    items.push(`<rect class="sq" x="${x}" y="52" width="${boxW}" height="14" rx="3" fill="${fill}" style="animation-delay:${delay}s"/>`);
  }

  items.push(
    `<rect class="sq" x="34" y="81" width="10" height="10" rx="2.5" fill="${theme.teal}" style="animation-delay:1.38s"/>`,
    `<text class="fade" x="52" y="90" font-size="13" fill="${theme.secondaryText}" style="animation-delay:1.38s">${esc(done)}</text>`
  );

  return wrapCard(W, H, theme, texts, items.join('\n  '));
}
