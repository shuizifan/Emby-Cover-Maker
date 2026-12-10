// ============================================================
//  内置电影感示例海报生成器（纯本地 Canvas 合成）
//  一键生成 2:3 高质感抽象电影海报，方便用户在未准备本地图片时
//  直接体验斜播效果、测试投影圆角以及实测 GIF 导出流程。
// ============================================================
import type { PosterAsset } from '../types';

interface PosterTheme {
  title: string;
  sub: string;
  year: string;
  tag: string;
  c1: string;
  c2: string;
  accent: string;
  motif: 'orbit' | 'monolith' | 'horizon' | 'prism' | 'eclipse' | 'waves';
}

const THEMES: PosterTheme[] = [
  { title: 'INTERSTELLAR', sub: 'BEYOND THE HORIZON', year: '2026', tag: 'SCI-FI · IMAX', c1: '#0b1528', c2: '#1f4e78', accent: '#ffb454', motif: 'eclipse' },
  { title: 'NEON BLADE', sub: 'CYBER CHRONICLES', year: '2049', tag: 'ACTION · 4K', c1: '#160b2e', c2: '#5c1d6b', accent: '#00f0ff', motif: 'prism' },
  { title: 'CRIMSON PEAK', sub: 'A TALE OF SHADOWS', year: '2025', tag: 'DRAMA · DOLBY', c1: '#1e080d', c2: '#7d192b', accent: '#ff758f', motif: 'monolith' },
  { title: 'EMERALD SEA', sub: 'DEEP OCEAN ODYSSEY', year: '2026', tag: 'DOCUMENTARY', c1: '#061f1e', c2: '#11695e', accent: '#6fffe9', motif: 'waves' },
  { title: 'GOLDEN HOUR', sub: 'MEMORIES IN AUTUMN', year: '2024', tag: 'ROMANCE · FILM', c1: '#231407', c2: '#9a5215', accent: '#ffe082', motif: 'horizon' },
  { title: 'SOLARIS IX', sub: 'FIRST CONTACT', year: '2027', tag: 'SPACE OPERA', c1: '#0d1021', c2: '#313d7a', accent: '#a3b8ff', motif: 'orbit' },
  { title: 'VELVET NOIR', sub: 'MIDNIGHT DETECTIVE', year: '2025', tag: 'MYSTERY · THRILLER', c1: '#121318', c2: '#343946', accent: '#f5c26b', motif: 'monolith' },
  { title: 'SAKURA WIND', sub: 'SPRING IN TOKYO', year: '2026', tag: 'ANIMATION', c1: '#2a1226', c2: '#8a396b', accent: '#ffc2e2', motif: 'horizon' },
  { title: 'ARCTIC ZERO', sub: 'FROZEN EXPEDITION', year: '2025', tag: 'ADVENTURE', c1: '#0a1c2a', c2: '#27688a', accent: '#b8f2ff', motif: 'prism' },
  { title: 'DUNERUNNER', sub: 'SANDS OF TIME', year: '2026', tag: 'EPIC · 4K HDR', c1: '#261509', c2: '#b05b1e', accent: '#ffd28a', motif: 'eclipse' },
  { title: 'PHANTOM ARC', sub: 'SYMPHONY OF FATE', year: '2024', tag: 'FANTASY', c1: '#150e2b', c2: '#492b8c', accent: '#d0b3ff', motif: 'orbit' },
  { title: 'PACIFIC DRIFT', sub: 'COASTLINE STORIES', year: '2025', tag: 'INDIE · CINEMA', c1: '#092026', c2: '#1c727d', accent: '#7ce8df', motif: 'waves' },
  { title: 'RED SUNSET', sub: 'LAST TRAIN HOME', year: '2026', tag: 'CLASSIC', c1: '#290d14', c2: '#a83332', accent: '#ffae70', motif: 'horizon' },
  { title: 'OBSIDIAN', sub: 'SILENT PROTOCOL', year: '2025', tag: 'ESPIONAGE', c1: '#0d1214', c2: '#243b42', accent: '#56e0b8', motif: 'monolith' },
  { title: 'STARLIGHT', sub: 'ENCORE LIVE TOUR', year: '2026', tag: 'CONCERT · ATMOS', c1: '#1c0b2b', c2: '#7a2574', accent: '#ff9de6', motif: 'eclipse' },
];

function drawMotif(ctx: CanvasRenderingContext2D, w: number, h: number, theme: PosterTheme, seed: number) {
  ctx.save();
  const cx = w * 0.5;
  const cy = h * 0.43;

  // 柔和发光焦点
  const glow = ctx.createRadialGradient(cx, cy, w * 0.04, cx, cy, w * 0.52);
  glow.addColorStop(0, `${theme.accent}66`);
  glow.addColorStop(0.55, `${theme.accent}18`);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = `${theme.accent}aa`;
  ctx.lineWidth = 2;

  switch (theme.motif) {
    case 'eclipse': {
      ctx.beginPath();
      ctx.arc(cx, cy, w * 0.25, 0, Math.PI * 2);
      ctx.fillStyle = theme.accent;
      ctx.globalAlpha = 0.85;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.arc(cx + w * 0.04, cy - w * 0.02, w * 0.22, 0, Math.PI * 2);
      ctx.fillStyle = theme.c1;
      ctx.fill();
      break;
    }
    case 'orbit': {
      for (let i = 0; i < 3; i++) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(((i * 38 + seed * 15) * Math.PI) / 180);
        ctx.scale(1, 0.38);
        ctx.beginPath();
        ctx.arc(0, 0, w * (0.22 + i * 0.07), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      ctx.beginPath();
      ctx.arc(cx, cy, w * 0.09, 0, Math.PI * 2);
      ctx.fillStyle = theme.accent;
      ctx.fill();
      break;
    }
    case 'monolith': {
      const mw = w * 0.26;
      const mh = h * 0.38;
      const grad = ctx.createLinearGradient(cx - mw / 2, cy - mh / 2, cx + mw / 2, cy + mh / 2);
      grad.addColorStop(0, theme.accent);
      grad.addColorStop(1, theme.c1);
      ctx.fillStyle = grad;
      ctx.globalAlpha = 0.85;
      ctx.fillRect(cx - mw / 2, cy - mh / 2, mw, mh);
      ctx.globalAlpha = 1;
      ctx.strokeRect(cx - mw / 2 - 8, cy - mh / 2 - 8, mw + 16, mh + 16);
      break;
    }
    case 'prism': {
      ctx.beginPath();
      ctx.moveTo(cx, cy - h * 0.19);
      ctx.lineTo(cx + w * 0.27, cy + h * 0.14);
      ctx.lineTo(cx - w * 0.27, cy + h * 0.14);
      ctx.closePath();
      ctx.fillStyle = `${theme.accent}33`;
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx, cy - h * 0.11);
      ctx.lineTo(cx + w * 0.16, cy + h * 0.09);
      ctx.lineTo(cx - w * 0.16, cy + h * 0.09);
      ctx.closePath();
      ctx.fillStyle = `${theme.accent}88`;
      ctx.fill();
      break;
    }
    case 'horizon': {
      ctx.beginPath();
      ctx.arc(cx, cy + h * 0.04, w * 0.23, Math.PI, 0);
      ctx.fillStyle = theme.accent;
      ctx.globalAlpha = 0.88;
      ctx.fill();
      ctx.globalAlpha = 1;
      for (let i = 0; i < 5; i++) {
        const y = cy + h * 0.06 + i * 16;
        ctx.fillStyle = `${theme.accent}${Math.max(20, 85 - i * 15).toString(16)}`;
        ctx.fillRect(w * (0.18 + i * 0.03), y, w * (0.64 - i * 0.06), 3);
      }
      break;
    }
    case 'waves': {
      for (let row = 0; row < 5; row++) {
        ctx.beginPath();
        const baseY = cy - 45 + row * 26;
        for (let x = 28; x <= w - 28; x += 8) {
          const y = baseY + Math.sin((x / w) * Math.PI * 3 + row * 0.9 + seed) * 14;
          if (x === 28) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = `${theme.accent}${row === 2 ? 'dd' : '66'}`;
        ctx.lineWidth = row === 2 ? 3 : 1.6;
        ctx.stroke();
      }
      break;
    }
  }
  ctx.restore();
}

function renderDemoCanvas(theme: PosterTheme, index: number, w: number, h: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('无法创建示例海报画布');

  // 主背景渐变
  const bg = ctx.createLinearGradient(0, 0, w * 0.4, h);
  bg.addColorStop(0, theme.c2);
  bg.addColorStop(0.65, theme.c1);
  bg.addColorStop(1, '#07080d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 斜向舞台光束
  const beam = ctx.createLinearGradient(0, 0, w, h * 0.7);
  beam.addColorStop(0, 'rgba(255,255,255,0.14)');
  beam.addColorStop(0.45, 'rgba(255,255,255,0.02)');
  beam.addColorStop(1, 'rgba(0,0,0,0.35)');
  ctx.fillStyle = beam;
  ctx.fillRect(0, 0, w, h);

  // 视觉图形主体
  drawMotif(ctx, w, h, theme, index);

  // 底部暗角压暗以衬托海报排版
  const vignette = ctx.createLinearGradient(0, h * 0.56, 0, h);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(4,5,10,0.88)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, h * 0.56, w, h * 0.44);

  // 细边框装饰
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = Math.max(1, w / 220);
  const pad = Math.round(w * 0.055);
  ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);

  // 顶部标签
  ctx.fillStyle = 'rgba(255,255,255,0.72)';
  ctx.font = `600 ${Math.round(w * 0.036)}px "Segoe UI", Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(theme.tag, w / 2, pad + Math.round(h * 0.048));

  // 主标题与副标题
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 ${Math.round(w * 0.088)}px "Segoe UI", Arial, sans-serif`;
  ctx.fillText(theme.title, w / 2, h * 0.79);

  ctx.fillStyle = theme.accent;
  ctx.font = `600 ${Math.round(w * 0.036)}px "Segoe UI", Arial, sans-serif`;
  ctx.fillText(`${theme.sub} · ${theme.year}`, w / 2, h * 0.845);

  // 底部演职员表极简横条模拟
  ctx.fillStyle = 'rgba(255,255,255,0.26)';
  ctx.fillRect(w * 0.24, h * 0.895, w * 0.52, Math.max(1.5, h * 0.004));
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(w * 0.34, h * 0.912, w * 0.32, Math.max(1.2, h * 0.003));

  return canvas;
}

function canvasToThumbUrl(source: HTMLCanvasElement): Promise<string> {
  const thumb = document.createElement('canvas');
  thumb.width = 160;
  thumb.height = 240;
  const tctx = thumb.getContext('2d');
  if (tctx) {
    tctx.imageSmoothingEnabled = true;
    tctx.imageSmoothingQuality = 'high';
    tctx.drawImage(source, 0, 0, 160, 240);
  }
  return new Promise((resolve) => {
    thumb.toBlob((blob) => resolve(blob ? URL.createObjectURL(blob) : thumb.toDataURL()), 'image/webp', 0.86);
  });
}

/** 按指定数量生成一套不重样风格的示例海报资产 */
export async function generateDemoPosters(count: number, offset = 0): Promise<PosterAsset[]> {
  const out: PosterAsset[] = [];
  for (let i = 0; i < count; i++) {
    const idx = (i + offset) % THEMES.length;
    const theme = THEMES[idx];
    const image = renderDemoCanvas(theme, i + offset, 360, 540);
    const thumbUrl = await canvasToThumbUrl(image);
    out.push({
      image,
      demo: true,
      thumbUrl,
      name: `demo-${idx + 1}-${theme.title.toLowerCase().replace(/\s+/g, '-')}.webp`,
    });
  }
  return out;
}
