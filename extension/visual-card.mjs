const energyLabel = { low: '低', medium: '中', high: '高' };
const colors = {
  low: { accent: '#c1d5b4', middle: '#3e6c63', ink: '#172921' },
  medium: { accent: '#f4cc9d', middle: '#885648', ink: '#2c211f' },
  high: { accent: '#ffc49d', middle: '#ad5e46', ink: '#36201d' }
};

export function curatorialNote(tracks) {
  const [first] = tracks;
  const last = tracks.at(-1);
  const artists = new Set(tracks.map(track => track.artist)).size;
  if (tracks.length === 1) return `以 ${first.artist} 的〈${first.title}〉開場。曲庫標記為${energyLabel[first.energy]}能量。`;
  return `從 ${first.artist} 的〈${first.title}〉聽到 ${last.artist} 的〈${last.title}〉，共 ${tracks.length} 首、${artists} 組音樂人。首尾的曲庫能量標籤為${energyLabel[first.energy]} → ${energyLabel[last.energy]}。`;
}

function textLines(ctx, value, maxWidth, maxLines) {
  const chars = [...value];
  const lines = [];
  let line = '';
  while (chars.length) {
    const char = chars.shift();
    if (line && ctx.measureText(line + char).width > maxWidth) {
      if (lines.length + 1 === maxLines) {
        while (ctx.measureText(`${line}…`).width > maxWidth) line = line.slice(0, -1);
        return [...lines, `${line.trimEnd()}…`];
      }
      lines.push(line.trimEnd());
      line = '';
    }
    line += char;
  }
  return [...lines, line.trim()];
}

export function drawVisualCard(canvas, name, tracks) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const palette = colors[tracks[0]?.energy] ?? colors.low;
  const { accent, middle, ink } = palette;
  const background = ctx.createLinearGradient(0, 0, 1080, 1080);
  background.addColorStop(0, ink);
  background.addColorStop(1, '#101615');
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, 1080, 1080);
  const gradient = ctx.createRadialGradient(790, 400, 3, 790, 400, 405);
  gradient.addColorStop(0, accent);
  gradient.addColorStop(0.45, middle);
  gradient.addColorStop(1, ink);
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(790, 400, 405, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.4;
  ctx.globalAlpha = 0.36;
  for (let radius = 49; radius < 402; radius += 16) {
    ctx.beginPath();
    ctx.arc(790, 400, radius, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  const shade = ctx.createLinearGradient(0, 450, 0, 900);
  shade.addColorStop(0, '#10161500');
  shade.addColorStop(1, '#101615');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 450, 1080, 630);
  ctx.fillStyle = accent;
  ctx.font = '32px "Microsoft JhengHei", system-ui, sans-serif';
  ctx.fillText('歌荒救星', 72, 104);
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText('TAIWAN INDIE', 74, 143);
  ctx.fillStyle = '#f4f2e9';
  ctx.font = 'bold 82px "Microsoft JhengHei", system-ui, sans-serif';
  const lines = textLines(ctx, name, 936, 2);
  lines.forEach((line, index) => ctx.fillText(line, 72, 620 + index * 103));
  ctx.strokeStyle = accent;
  ctx.beginPath();
  ctx.moveTo(74, 792);
  ctx.lineTo(1006, 792);
  ctx.stroke();
  ctx.font = '32px "Microsoft JhengHei", system-ui, sans-serif';
  tracks.slice(0, 3).forEach((track, index) => {
    const [line] = textLines(ctx, `${track.artist} — ${track.title}`, 920, 1);
    ctx.fillText(line, 74, 850 + index * 48);
  });
  ctx.fillStyle = accent;
  ctx.font = '24px "Microsoft JhengHei", system-ui, sans-serif';
  ctx.fillText(`${tracks.length} 首 · 情境歌單`, 74, 1017);
}
