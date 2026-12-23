import { Language } from '../types/game';
import { buildBlitzChallengeUrl } from './dailySeed';

export const CANONICAL_SITE_URL = 'https://leetgame.tallap.com/';

export function formatDailyBlitzShareText(opts: {
  blitzNumber: number;
  dateKey: string;
  score: number;
  maxStreak: number;
  heartsLeft: number;
  outcomes: ('hit' | 'miss')[];
  isDaily: boolean;
}): string {
  const heartBar =
    '❤️'.repeat(Math.max(0, Math.min(3, opts.heartsLeft))) +
    '🖤'.repeat(Math.max(0, 3 - Math.min(3, opts.heartsLeft)));
  const grid = opts.outcomes
    .slice(0, 20)
    .map((o) => (o === 'hit' ? '🟢' : '🔴'))
    .join('');
  const header = opts.isDaily
    ? `⚡ LEETGAME Daily Blitz #${opts.blitzNumber}`
    : `⚡ LEETGAME Pattern Blitz 3D`;
  const url = opts.isDaily
    ? buildBlitzChallengeUrl(opts.dateKey, opts.score)
    : CANONICAL_SITE_URL;

  const lines = [
    header,
    `Score: ${opts.score.toLocaleString()} | 🔥 ${opts.maxStreak}x Streak | ${heartBar}`,
  ];
  if (grid) lines.push(grid);
  lines.push('Can you beat my pattern reflexes?');
  lines.push(url);
  return lines.join('\n');
}

export function formatBossVictoryShareText(opts: {
  problemTitle: string;
  starsEarned: number;
  estimatedComplexity: string;
  scaleMs?: number;
  language: Language;
  hintsUsed: number;
}): string {
  const stars = '★'.repeat(opts.starsEarned) + '☆'.repeat(Math.max(0, 3 - opts.starsEarned));
  const langLabel = opts.language === 'python' ? 'Python 3 (WASM)' : 'JavaScript (Worker)';
  const timing = opts.scaleMs !== undefined ? ` (${opts.scaleMs.toFixed(1)}ms)` : '';

  return [
    `⚔️ LEETGAME Boss Slain: ${opts.problemTitle} ${stars}`,
    `🟩 Correctness | 🟦 Edge Cases | 🟪 Big-O: ${opts.estimatedComplexity}${timing}`,
    `Language: ${langLabel} | Hints Used: ${opts.hintsUsed}`,
    CANONICAL_SITE_URL,
  ].join('\n');
}

export function formatMockInterviewShareText(opts: {
  verdict: string;
  score: number;
  solvedCount: number;
  totalProblems: number;
  track: string;
  strictMode: boolean;
}): string {
  return [
    `🏆 LEETGAME Mock Interview: ${opts.verdict} (${opts.score}/100)`,
    `Solved: ${opts.solvedCount}/${opts.totalProblems} Blind Problems | Track: ${opts.track.toUpperCase()} | ${opts.strictMode ? 'Strict Mode' : 'Guided'}`,
    `Think you can pass the blind coding crucible?`,
    CANONICAL_SITE_URL,
  ].join('\n');
}

export function buildXShareUrl(text: string): string {
  return `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
}

export function buildLinkedInShareUrl(url: string = CANONICAL_SITE_URL): string {
  return `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`;
}

export interface RadarPngInput {
  rankTitle: string;
  xp: number;
  totalStars: number;
  maxStars: number;
  worldsCleared: number;
  totalWorlds: number;
  bountiesCleared: number;
  totalBounties: number;
  blitzHighScore: number;
  pillars: { label: string; score: number }[];
}

/**
 * Renders a crisp 1200x630 dark-mode Arcane Circuitry Mastery Readiness Card
 * onto an offscreen canvas and downloads it as a PNG (LinkedIn / X ready).
 */
export function downloadMasteryRadarPng(data: RadarPngInput): boolean {
  if (typeof document === 'undefined') return false;
  const W = 1200;
  const H = 630;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;

  // 1. Obsidian midnight background + subtle radial glow
  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  bgGrad.addColorStop(0, '#070c18');
  bgGrad.addColorStop(0.5, '#091122');
  bgGrad.addColorStop(1, '#060911');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Circuit grid lines
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.06)';
  ctx.lineWidth = 1;
  for (let x = 0; x < W; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let y = 0; y < H; y += 48) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  // Outer arcane border frame
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.4)';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, W - 48, H - 48);

  // 2. Left Column: Brand, Rank & Stat Cards
  ctx.fillStyle = '#22d3ee';
  ctx.font = 'bold 16px ui-monospace, Menlo, monospace';
  ctx.fillText('ARCANE CIRCUITRY • DSA INTERVIEW READINESS CARD', 60, 82);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 54px Georgia, serif';
  ctx.fillText('LEET', 60, 146);
  const leetW = ctx.measureText('LEET').width;
  ctx.fillStyle = '#22d3ee';
  ctx.fillText('GAME', 60 + leetW, 146);

  // Rank Badge
  ctx.fillStyle = 'rgba(245, 158, 11, 0.14)';
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.fillRect(60, 174, 440, 68);
  ctx.strokeRect(60, 174, 440, 68);

  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 13px Inter, system-ui, sans-serif';
  ctx.fillText('CURRENT MASTERY RANK', 80, 198);
  ctx.fillStyle = '#fcd34d';
  ctx.font = 'bold 28px Georgia, serif';
  ctx.fillText(data.rankTitle, 80, 230);

  // 2x2 Stat Grid
  const statBoxes = [
    { label: 'TOTAL XP', value: `${data.xp.toLocaleString()} XP`, color: '#67e8f9' },
    { label: 'MASTERY STARS', value: `${data.totalStars} / ${data.maxStars} ★`, color: '#fcd34d' },
    { label: 'WORLDS MASTERED', value: `${data.worldsCleared} / ${data.totalWorlds}`, color: '#6ee7b7' },
    { label: 'BLITZ HIGH SCORE', value: `${data.blitzHighScore.toLocaleString()} pts`, color: '#fda4af' },
  ];

  statBoxes.forEach((sb, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const bx = 60 + col * 228;
    const by = 268 + row * 108;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.strokeStyle = 'rgba(51, 65, 85, 0.9)';
    ctx.lineWidth = 1.5;
    ctx.fillRect(bx, by, 212, 90);
    ctx.strokeRect(bx, by, 212, 90);

    ctx.fillStyle = '#64748b';
    ctx.font = 'bold 12px ui-monospace, Menlo, monospace';
    ctx.fillText(sb.label, bx + 18, by + 30);

    ctx.fillStyle = sb.color;
    ctx.font = 'bold 26px ui-monospace, Menlo, monospace';
    ctx.fillText(sb.value, bx + 18, by + 68);
  });

  // Footer Watermark
  ctx.fillStyle = '#94a3b8';
  ctx.font = '15px Inter, system-ui, sans-serif';
  ctx.fillText(
    `Bounties Claimed: ${data.bountiesCleared}/${data.totalBounties}  •  Python 3 (WASM) + JavaScript`,
    60,
    522
  );
  ctx.fillStyle = '#22d3ee';
  ctx.font = 'bold 20px ui-monospace, Menlo, monospace';
  ctx.fillText('leetgame.tallap.com', 60, 566);

  // 3. Right Column: 8-Pillar Glowing Radar Polygon
  const cx = 865;
  const cy = 320;
  const maxR = 195;
  const count = data.pillars.length || 8;
  const angleFor = (i: number) => -Math.PI / 2 + (i / count) * Math.PI * 2;

  // Radar rings
  [0.25, 0.5, 0.75, 1].forEach((lvl) => {
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      const a = angleFor(i);
      const x = cx + maxR * lvl * Math.cos(a);
      const y = cy + maxR * lvl * Math.sin(a);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.strokeStyle = lvl === 1 ? 'rgba(56, 189, 248, 0.35)' : 'rgba(51, 65, 85, 0.65)';
    ctx.lineWidth = lvl === 1 ? 1.5 : 1;
    ctx.stroke();
  });

  // Axis spokes + labels
  data.pillars.forEach((p, i) => {
    const a = angleFor(i);
    const x2 = cx + maxR * Math.cos(a);
    const y2 = cy + maxR * Math.sin(a);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = 'rgba(51, 65, 85, 0.7)';
    ctx.lineWidth = 1;
    ctx.stroke();

    const lx = cx + (maxR + 36) * Math.cos(a);
    const ly = cy + (maxR + 28) * Math.sin(a);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 14px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(p.label, lx, ly + 4);
  });
  ctx.textAlign = 'left';

  // Mastery Polygon Fill + Glow Stroke
  ctx.beginPath();
  data.pillars.forEach((p, i) => {
    const r = (Math.max(8, Math.min(100, p.score)) / 100) * maxR;
    const a = angleFor(i);
    const x = cx + r * Math.cos(a);
    const y = cy + r * Math.sin(a);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
  ctx.fillStyle = 'rgba(34, 211, 238, 0.24)';
  ctx.fill();
  ctx.strokeStyle = '#22d3ee';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Glowing vertex dots
  data.pillars.forEach((p, i) => {
    const r = (Math.max(8, Math.min(100, p.score)) / 100) * maxR;
    const a = angleFor(i);
    const x = cx + r * Math.cos(a);
    const y = cy + r * Math.sin(a);
    ctx.beginPath();
    ctx.arc(x, y, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = '#f59e0b';
    ctx.fill();
    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  });

  // Trigger download
  const pngUrl = canvas.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = pngUrl;
  a.download = `leetgame-mastery-radar-${new Date().toISOString().slice(0, 10)}.png`;
  a.click();
  return true;
}
