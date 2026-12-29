// [만다라트] 편집과 PNG 저장에 같은 1000 × 1250 좌표계를 쓴다.
import { akoTheme } from '@/constants/mandalart';
import type { TPlan } from '@/types/mandalart/TMandalart';
import { fonts, loadPreviews } from '@/utils/mandalart/fonts';

import { geometry, type TView } from './geometry';
import { progress } from './progress';

type TCtx = CanvasRenderingContext2D;
export const goalSize = { big: 54, detail: 46 };
export const goalWidth = 0.88;
export const themes = [
  { name: '화이트', accent: '#5c575b', highlight: '#d9d6d5', year: '#ffffff', tint: '#f3f2f1', spark: '#959093' },
  { name: '블루', accent: '#235777', highlight: '#9dcadb', year: '#ffffff', tint: '#e2f4fa', spark: '#699fbb' },
  { name: '레드', accent: '#921a2e', highlight: '#f2b4b7', year: '#ffffff', tint: '#fff1ed', spark: '#b9172b' },
  { name: '그린', accent: '#47612f', highlight: '#bbd485', year: '#ffffff', tint: '#edf5d9', spark: '#8eb45a' },
  { name: '핑크', accent: '#934f69', highlight: '#f3bfd1', year: '#ffffff', tint: '#fde6ee', spark: '#da89ac' },
  { name: '모노', accent: '#302e2b', highlight: '#d7d6d1', year: '#fbfbf9', tint: '#eeedea', spark: '#242321' },
  {
    name: '아코 스페셜',
    accent: '#823525',
    highlight: '#ffc5a0',
    year: '#ffffff',
    tint: '#fffbef',
    spark: '#ff893d',
  },
];
const ramp = (g: CanvasGradient, cols: string[]) => {
  cols.forEach((v, i) => g.addColorStop(i / (cols.length - 1), v));
  return g;
};
const grad = (c: TCtx, x: number, y: number, u: number, v: number, ...cols: string[]) =>
  ramp(c.createLinearGradient(x, y, u, v), cols);
const glow = (c: TCtx, x: number, y: number, r: number, ...cols: string[]) =>
  ramp(c.createRadialGradient(x, y, 0, x, y, r), cols);

// 테마를 바꿀 때 같은 원본 요청은 공유하고, 실패한 파일은 다음 방문에 다시 시도한다.
const pairs: HTMLImageElement[] = [];
const sheets: HTMLImageElement[] = [];
const fabrics: HTMLImageElement[] = [];
async function loadImage(images: HTMLImageElement[], index: number, url: string) {
  const image = images[index] ?? new Image();
  if (!image.src) {
    images[index] = image;
    image.src = url;
  }
  try {
    await image.decode();
  } catch {
    if (images[index] === image) delete images[index];
    throw new Error('배경을 불러오지 못했어요.');
  }
}

export async function loadPaper(i: number) {
  const images = [];
  if (i < 5) images.push(loadImage(pairs, i, new URL(`../../assets/mandalart/pair${i}.webp`, import.meta.url).href));
  if (i < 4 || i === akoTheme)
    images.push(loadImage(sheets, i, new URL(`../../assets/mandalart/paper${i}.webp`, import.meta.url).href));
  if (i < 4)
    images.push(loadImage(fabrics, i, new URL(`../../assets/mandalart/fabric${i}.webp`, import.meta.url).href));
  return Promise.all([
    loadPreviews().catch(() => Promise.reject('MANDALART_FONT')),
    Promise.all(images).catch(() => Promise.reject('MANDALART_PAPER')),
  ]);
}

function sticker(c: TCtx, id: number, x: number, y: number, w: number, rotation = 0) {
  c.save();
  c.translate(x, y);
  c.rotate(rotation);
  c.imageSmoothingQuality = 'high';
  const stickers = pairs[Math.floor(id / 2)]!;
  const u = stickers.naturalWidth / 2,
    v = stickers.naturalHeight;
  c.drawImage(stickers, u * (id % 2) + 2, 2, u - 4, v - 4, -w * 0.5, -w * 0.5, w, w);
  c.restore();
}
function emblem(c: TCtx, i: number, x: number, y: number, w: number, alt = false) {
  if (i === 5) {
    c.save();
    c.translate(x, y);
    c.scale(w / 100, w / 100);
    c.translate(-50, -50);
    star(c, 42, 50, 35, '#302e2b');
    star(c, 75, 24, 14, '#302e2b');
    star(c, 76, 73, 9, '#302e2b');
    star(c, 17, 17, 5, '#242321');
    c.restore();
    return;
  }
  const id = i * 2 + (alt ? 0 : 1);
  c.save();
  if (i === 1) {
    dot(c, x, y, w * 0.71, glow(c, x, y, w * 0.71, '#fff9', '#ceefff99', '#f4fcff00'));
  }
  c.shadowColor = ['#625b773e', '#165b8e55', '#a031321f', '#63803b29', '#cf669135'][i]!;
  c.shadowBlur = 0.033 * w * c.getTransform().a;
  c.shadowOffsetY = 0.016 * w * c.getTransform().a;
  sticker(c, id, x, y, w, [0.02, 0.16, -0.15, 0.07, -0.1, 0.11, -0.23, 0.14, 0.17, 0.07][id]);
  c.restore();
  if (i === 1)
    for (const [a, b, size] of (alt
      ? [
          [-0.31, -0.15, 0.11],
          [0.32, 0.2, 0.078],
          [-0.12, 0.31, 0.048],
        ]
      : [
          [0.21, -0.32, 0.096],
          [-0.18, 0.19, 0.13],
          [0.42, 0.14, 0.052],
        ]) as [number, number, number][]) {
      const u = x + w * a,
        v = y + w * b,
        r = size * w * 0.69;
      dot(c, u, v, r * 2.3, glow(c, u, v, r * 2.3, '#fff', '#ffffff55', '#fff0'));
      star(c, u, v, r, '#edfaffbd');
    }
}
function lace(c: TCtx, y: number, flip: number, width: number) {
  c.save();
  c.translate(0, y);
  c.scale(1, flip);
  c.fillStyle = '#fff7f9b3';
  c.fillRect(0, 0, 1000, 11);
  c.lineWidth = 1.6;
  c.strokeStyle = '#fff';
  for (let j = 0; j < 2; j++) {
    c.setLineDash(j ? [5, 4] : []);
    c.beginPath();
    c.moveTo(0, 2 + 6 * j);
    c.lineTo(1000, 2 + 6 * j);
    c.stroke();
  }
  c.setLineDash([]);
  for (let x = 0; x <= 1000; x += width) {
    c.save();
    c.translate(x, 7);
    c.scale(width / 50, width / 50);
    path(c, 'M-25 1A25 25 0 0 0 25 1', null, '#fffefb', 2.2);
    path(c, 'M-21 0A21 21 0 0 0 21 0', null, '#fffefbd9', 1.5);
    for (let j = 0; j < 11; j++) {
      c.save();
      c.rotate((j - 5) * 0.283);
      c.beginPath();
      c.ellipse(0, 12.7, 2.45, 7.2, 0, 0, Math.PI * 2);
      c.strokeStyle = '#fff';
      c.lineWidth = 1.2;
      c.stroke();
      path(c, 'M-3.6 25Q0 32.7 3.6 25', null, '#fff', 1.45);
      c.restore();
    }
    dot(c, 0, 3, 5, 'white');
    c.restore();
  }
  c.restore();
}
function laceBand(c: TCtx) {
  c.save();
  c.translate(0, 1167);
  lace(c, 1, -0.72, 50);
  c.fillStyle = grad(c, 0, -5, 0, 20, '#f4cede', '#fffbff', '#f5e8eb', '#fffdfc');
  c.fillRect(0, -5, 1000, 25);
  c.fillStyle = grad(c, 0, -5, 0, 4, '#ffeef3', '#fffafc', '#f6d2e2', '#fff');
  c.fillRect(0, -5, 1000, 9);
  for (let x = 0; x <= 1000; x += 50) {
    c.save();
    c.translate(x, 19);
    path(c, 'M-25 -3Q0 24 25 -3L25 -9H-25Z', '#fff9fbcb', '#fff', 1.6);
    for (let j = -5; j <= 5; j++) {
      c.save();
      c.translate(0, -16);
      c.rotate(j * 0.19);
      path(c, 'M-3 26 Q0 38 3 26 Q0 11 -3 26', null, '#e1bcca9e', 1);
      path(c, 'M-3 24 Q0 36 3 24 Q0 9 -3 24', null, '#fff', 1.5);
      c.restore();
    }
    for (let j = -1; j <= 1; j++) {
      c.save();
      c.translate(j * 16, -6);
      for (let k = 0; k < 6; k++) {
        c.rotate(Math.PI / 3);
        path(c, 'M0 0Q-5 -7 0 -7Q5 -7 0 0', null, '#fff', 1.8);
      }
      dot(c, 0, 0, 2, '#ebcbd6');
      c.restore();
    }
    c.restore();
  }
  c.shadowColor = '#af587146';
  c.shadowBlur = 3 * c.getTransform().a;
  c.shadowOffsetY = 1.8 * c.getTransform().a;
  sticker(c, 9, 500, 13, 79, -0.06);
  c.restore();
}
function pinkPaper(c: TCtx) {
  const base = c.createLinearGradient(0, 0, 930, 1250);
  ['#ffedf2', '#f5c9db', '#ffe7ec', '#f5c6d7', '#ffe9f3'].forEach((col, n) => base.addColorStop(n / 4, col));
  c.fillStyle = base;
  c.fillRect(0, 0, 1000, 1250);
  for (const [x, y, r, col] of [
    [860, 120, 380, '#fffafb'],
    [30, 230, 240, '#fffdfd'],
    [420, 1000, 280, '#f8b6d4'],
    [920, 950, 305, '#fffafb'],
    [110, 810, 330, '#fff4f7'],
  ] as [number, number, number, string][]) {
    const h = c.createRadialGradient(x, y, 0, x, y, r);
    h.addColorStop(0, col);
    h.addColorStop(1, col + '00');
    c.fillStyle = h;
    c.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  lace(c, 0, 1, 50);
  laceBand(c);
}
function drawSheet(c: TCtx, i: number) {
  if (i === 4) return pinkPaper(c);
  if (i === 5) {
    c.fillStyle = '#fff';
    c.fillRect(0, 0, 1000, 1250);
  } else c.drawImage(sheets[i]!, 0, 0, 1000, 1250);
}
function heading(c: TCtx, i: number, head: number, detail: boolean, data: TPlan, group: number) {
  if (i === 4) head += 11;
  const a = themes[i]!.accent,
    sz = 107;
  if (detail)
    label(
      c,
      data.goals[group]![0]!,
      500,
      head,
      540,
      138,
      74,
      a,
      fonts[data.f]!.family,
      undefined,
      fonts[data.f]!.stroke,
    );
  else {
    c.font = sz + 'px MandalartItalic';
    const w = c.measureText('My').width;
    c.font = sz + 'px MandalartTitle';
    const v = c.measureText('Mandalart').width;
    const x = 500 - (w + v + 18) / 2;
    text(c, 'My', x, head, sz, 'MandalartItalic', a, 'left');
    text(c, 'Mandalart', x + w + 18, head, sz, 'MandalartTitle', a, 'left');
  }
  // 아코와 명진관은 배경에 포함돼 있다.
  if (i === akoTheme) return;
  const y = head;
  c.shadowBlur = 0;
  emblem(c, i, i === 0 ? 132 : 126, y, i === 0 ? 145 : i === 4 ? 156 : 144, true);
  emblem(c, i, i === 0 ? 868 : 875, y, i === 0 ? 136 : i === 4 ? 150 : 141);
}

function path(c: TCtx, d: string, fill: string | CanvasGradient | null, stroke?: string, w = 2) {
  const p = new Path2D(d);
  if (fill) {
    c.fillStyle = fill;
    c.fill(p);
  }
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = w;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.stroke(p);
  }
}
function box(
  c: TCtx,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  col: string | null,
  stroke?: string,
  line = 1,
) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  if (col) {
    c.fillStyle = col;
    c.fill();
  }
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = line;
    c.stroke();
  }
}
function dot(c: TCtx, x: number, y: number, r: number, col: string | CanvasGradient) {
  c.fillStyle = col;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
}
function star(c: TCtx, x: number, y: number, s: number, col: string) {
  c.save();
  c.translate(x, y);
  c.scale(s / 10, s / 10);
  path(c, 'M0-13 Q1-1 10 0Q1 1 0 13Q-1 1-10 0Q-1-1 0-13Z', col);
  c.restore();
}
// 너비를 실제 글꼴로 측정해 입력 칸과 캔버스가 같은 크기로 한 줄을 표시한다.
export function fitLine(c: TCtx, word: string, face: string, size: number, width: number) {
  c.font = size + 'px ' + face;
  const measured = c.measureText(word).width;
  return measured > width ? (size * width) / measured : size;
}

function paintText(c: TCtx, word: string, x: number, y: number, size: number, stroke: number, width?: number) {
  c.fillText(word, x, y, width);
  if (!stroke) return;
  c.save();
  c.strokeStyle = c.fillStyle;
  c.lineJoin = 'round';
  c.lineWidth = size * stroke;
  c.strokeText(word, x, y, width);
  c.restore();
}

function text(
  c: TCtx,
  s: string,
  x: number,
  y: number,
  size: number,
  f: string,
  col: string,
  align: CanvasTextAlign = 'center',
  stroke = 0,
) {
  c.fillStyle = col;
  c.font = size + 'px ' + f;
  c.textBaseline = 'middle';
  c.textAlign = align;
  paintText(c, s, x, y, size, stroke);
}
function wrap(c: TCtx, str: string, limit: number, size: number, f: string): [string[], number] {
  const parts = Array.from(str);
  for (let n = size; n >= 8; n -= 0.6) {
    c.font = n + 'px ' + f;
    if (c.measureText(str).width <= limit) return [[str], n];
    let best: string[] | null = null,
      score = Infinity;
    for (let i = 1; i < parts.length; i++) {
      const a = parts.slice(0, i).join('').trim(),
        b = parts.slice(i).join('').trim();
      const x = c.measureText(a).width,
        y = c.measureText(b).width;
      if (Math.max(x, y) > limit || !a || !b) continue;
      const diff = Math.abs(x - y) + (parts[i] === ' ' || parts[i - 1] === ' ' ? 0 : limit * 0.52);
      if (diff < score) {
        best = [a, b];
        score = diff;
      }
    }
    if (best) return [best, n];
  }
  return [[str], 8];
}
function label(
  c: TCtx,
  str: string,
  x: number,
  y: number,
  w: number,
  h: number,
  size: number,
  col: string,
  f: string,
  crossColor?: string,
  stroke = 0,
) {
  const [lines, n] = wrap(c, str, w * 0.92, size, f);
  const lh = Math.min(n * 1.09, h * 0.38);
  lines.forEach((line, j) => {
    const yy = y + (j - (lines.length - 1) / 2) * lh;
    c.font = n + 'px ' + f;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = col;
    paintText(c, line, x, yy, n, stroke, w * 0.92);
    if (crossColor) {
      const r = Math.min(w * 0.47, c.measureText(line).width / 2 + 4);
      path(c, 'M' + (x - r) + ' ' + (yy + 2) + 'q' + r + ' -4 ' + r * 2 + ' -3', null, crossColor, w / 45);
    }
  });
}
export function draw(canvas: HTMLCanvasElement, data: TPlan, which: TView, group = 0, checking = false) {
  const complete = (g: number) => {
    const { total, completed } = progress(data, g);
    return total > 0 && completed === total;
  };
  const c = canvas.getContext('2d')!;
  const H = 1250;
  const { hits, top, width, left, full } = geometry(which, group);
  const i = data.t,
    { accent: a, highlight: b, year: p, tint: l, spark: k } = themes[i]!,
    s = canvas.width / 1000;
  c.setTransform(s, 0, 0, s, 0, 0);
  drawSheet(c, i);
  const head = top * 0.49,
    size = 115;
  const title = which === 'detail' ? data.goals[group]![0]! : 'My Mandalart';
  if (i !== 5) {
    c.save();
    heading(c, i, head, which === 'detail', data, group);
    c.restore();
  } else if (which === 'detail') {
    label(
      c,
      title,
      500,
      head,
      570,
      size * 1.35,
      size * 0.74,
      a,
      fonts[data.f]!.family,
      undefined,
      fonts[data.f]!.stroke,
    );
    emblem(c, i, 855, head, size);
    star(c, 140, head, 24, k);
  } else {
    c.font = size + 'px MandalartItalic';
    const w1 = c.measureText('My').width;
    c.font = size + 'px MandalartTitle';
    const w2 = c.measureText('Mandalart').width;
    const x = 500 - (w1 + w2 + size * 0.43) / 2;
    text(c, 'My', x, head, size, 'MandalartItalic', a, 'left');
    text(c, 'Mandalart', x + w1 + size * 0.15, head, size, 'MandalartTitle', a, 'left');
    emblem(c, i, x + w1 + w2 + size * 0.82, head - size * 0.04, size * 1.08);
    star(c, x - size * 0.39, head - size * 0.2, size * 0.14, k);
    star(c, x - size * 0.6, head + size * 0.06, size * 0.07, k);
  }
  c.save();
  c.globalAlpha = 0.78;
  text(
    c,
    '@donggree.site',
    500,
    i === 4 ? 1228 : top + width + (H - top - width) * 0.5,
    20,
    '"Pretendard Variable", Pretendard, sans-serif',
    a,
  );
  c.restore();
  const { scale, family, preview, stroke } = fonts[data.f]!;
  const face = preview && !document.fonts.check('20px ' + family) ? preview : family;
  for (const { x, y, u, g: gg, idx, middle, midGrid, fixed } of hits) {
    const cx = x + u / 2,
      cy = y + u / 2;
    const word = fixed ? '2027' : data.goals[gg]![idx]!;
    const isDone = checking && idx > 0 && data.done[gg * 8 + idx - 1];
    const all = checking && idx === 0 && !fixed && complete(gg);

    const col = fixed ? a : middle ? b : isDone || all ? b : full && midGrid ? b : l;
    const radius = full ? 7 : 21;
    const plain = !fixed && !middle && !isDone && !all && (!full || !midGrid);
    if (plain && i === 5) box(c, x, y, u, u, radius, l + 'b8');
    else if (plain && i === akoTheme) box(c, x, y, u, u, radius, '#ffffffcc');
    else if (plain && i === 4) box(c, x, y, u, u, radius, '#fff9fbee');
    else if (plain) {
      c.save();
      c.beginPath();
      c.roundRect(x, y, u, u, radius);
      c.clip();
      c.fillStyle = '#fff';
      c.fillRect(x, y, u, u);
      c.globalAlpha = 0.56;
      c.drawImage(
        fabrics[i]!,
        ((x - left) * 960) / width,
        ((y - top) * 960) / width,
        (u * 960) / width,
        (u * 960) / width,
        x,
        y,
        u,
        u,
      );
      c.restore();
    } else box(c, x, y, u, u, radius, col);
    if (fixed) {
      if (!full) {
        if (i === 0 || i === 4) {
          c.save();
          c.translate(cx, cy);
          c.rotate(-0.09);
          c.scale(u / 280, u / 280);
          path(
            c,
            'M3 88 C-175 -10 -61 -123 2 -55 C73 -140 165 -30 3 88 M-1 86 C-161 -8 -73 -122 -1 -49',
            null,
            p + 'aa',
            2.3,
          );
          c.restore();
        } else if (i === 5) {
          box(c, x + 12, y + 12, u - 24, u - 24, 12, null, p, 1.5);
        } else if (i === 3) {
          c.beginPath();
          c.ellipse(cx, cy, u * 0.44, u * 0.26, -0.23, 0, Math.PI * 2);
          c.strokeStyle = p + 'b0';
          c.lineWidth = 2;
          c.stroke();
        }
        star(c, x + u * 0.18, y + u * 0.2, 12, p);
        star(c, x + u * 0.8, y + u * 0.78, 9, p);
      }
      const yearSize = fitLine(c, word, face, u * (full ? 0.44 : 0.345) * scale, u * (full ? 0.88 : 0.75));
      text(c, word, cx, cy, yearSize, face, p, 'center', stroke);
    } else if (which === 'big' && word) {
      text(c, word, cx, cy, fitLine(c, word, face, scale * goalSize.big, u * goalWidth), face, a, 'center', stroke);
    } else if (word) {
      const fs = full ? (middle || midGrid ? 25 : 21) : middle ? 52 : goalSize.detail;
      label(
        c,
        word,
        cx,
        cy,
        u,
        u,
        scale * fs,
        midGrid || middle ? a : '#30292a',
        face,
        isDone || all ? a : undefined,
        stroke,
      );
      if (isDone || all) {
        path(
          c,
          'M' +
            (x + u * 0.77) +
            ' ' +
            (y + u * 0.16) +
            'l' +
            u * 0.05 +
            ' ' +
            u * 0.05 +
            ' ' +
            u * 0.1 +
            ' -' +
            u * 0.12,
          null,
          a,
          u * 0.021,
        );
      }
    } else if (!full) {
      text(c, '+', cx, cy, 47, 'MandalartTitle', a + '88');
    }
  }
}
