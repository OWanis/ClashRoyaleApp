const width = 1440;
const margin = 42;
const gradeWidth = 100;
const lanePadding = 16;
const cardWidth = 88;
const artworkHeight = 106;
const cardGap = 12;
const rowGap = 7;
const displayFont = '"BalanceDisplay", "Barlow Condensed", "Arial Narrow", sans-serif';
const bodyFont = 'Inter, Arial, sans-serif';

function box(context, x, y, w, h, radius) {
  context.beginPath();
  context.roundRect(x, y, w, h, radius);
}

function loadArtwork(source) {
  return new Promise(resolve => {
    const image = new Image();
    const url = new URL(source, document.baseURI);
    if (/^https?:$/.test(url.protocol) && url.origin !== location.origin) image.crossOrigin = 'anonymous';
    const timeout = setTimeout(() => finish(null), 10_000);
    function finish(result) {
      clearTimeout(timeout);
      image.onload = image.onerror = null;
      resolve(result);
    }
    image.onload = () => finish(image);
    image.onerror = () => finish(null);
    image.src = url.href;
  }).catch(() => null);
}

function shorten(context, value, maxWidth) {
  const characters = Array.from(value);
  while (context.measureText(characters.join('') + '…').width > maxWidth) characters.pop();
  return characters.join('') + '…';
}

function drawCardName(context, name, x, y) {
  const maxWidth = cardWidth;
  const words = name.trim().split(/\s+/);
  let firstLine = words.shift() ?? '';
  while (words.length && context.measureText(firstLine + ' ' + words[0]).width <= maxWidth) {
    firstLine += ' ' + words.shift();
  }
  const secondLine = words.join(' ');
  context.fillText(context.measureText(firstLine).width <= maxWidth ? firstLine : shorten(context, firstLine, maxWidth), x, y);
  if (secondLine) context.fillText(context.measureText(secondLine).width <= maxWidth ? secondLine : shorten(context, secondLine, maxWidth), x, y + 15);
}

function drawCard(context, card, image, x, y, showNames) {
  const mid = x + cardWidth / 2;
  const color = card.color || '#54769a';
  context.save();
  box(context, x + 3, y + 3, cardWidth - 6, artworkHeight - 6, 9);
  context.fillStyle = '#142137';
  context.fill();
  context.strokeStyle = color;
  context.lineWidth = 1.2;
  context.stroke();
  context.clip();
  if (image) {
    const ratio = Math.min((cardWidth - 8) / image.naturalWidth, (artworkHeight - 8) / image.naturalHeight);
    const artWidth = image.naturalWidth * ratio;
    const artHeight = image.naturalHeight * ratio;
    context.drawImage(image, mid - artWidth / 2, y + (artworkHeight - artHeight) / 2, artWidth, artHeight);
  } else {
    context.textAlign = 'center';
    context.font = `600 36px ${displayFont}`;
    context.fillStyle = color;
    context.fillText(Array.from(card.name)[0] ?? '?', mid, y + artworkHeight / 2 + 12);
  }
  context.restore();

  if (!showNames) return;
  context.textAlign = 'center';
  context.font = `600 13px ${bodyFont}`;
  context.fillStyle = '#e8eef8';
  drawCardName(context, card.name, mid, y + artworkHeight + 15);
  if (card.label) {
    context.font = `600 10px ${bodyFont}`;
    context.fillStyle = card.color || '#a9bad0';
    context.fillText(card.label, mid, y + artworkHeight + 45, cardWidth);
  }
}

function drawHeading(context, title, subtitle, height) {
  const backdrop = context.createLinearGradient(0, 0, width, height);
  backdrop.addColorStop(0, '#162741');
  backdrop.addColorStop(.53, '#0c1627');
  backdrop.addColorStop(1, '#0a111e');
  context.fillStyle = backdrop;
  context.fillRect(0, 0, width, height);

  const glow = context.createRadialGradient(width - 160, 0, 12, width - 160, 0, 460);
  glow.addColorStop(0, '#41639a55');
  glow.addColorStop(1, '#41639a00');
  context.fillStyle = glow;
  context.fillRect(0, 0, width, Math.min(460, height));

  context.fillStyle = '#f2c66d';
  context.font = `700 14px ${bodyFont}`;
  context.textAlign = 'left';
  context.fillText('CLASH META LAB', margin, 53);
  context.fillStyle = '#f1f6ff';
  context.font = `600 60px ${displayFont}`;
  context.fillText(title, margin, 119, width - margin * 2);
  if (subtitle) {
    context.fillStyle = '#afc1da';
    context.font = `500 18px ${bodyFont}`;
    context.fillText(subtitle, margin, 148, width - margin * 2);
  }
}

function drawTier(context, tier, y, rowHeight, cellHeight, columnCount, images, showNames) {
  const rowWidth = width - margin * 2;
  box(context, margin, y, rowWidth, rowHeight, 14);
  const surface = context.createLinearGradient(margin, y, width - margin, y);
  surface.addColorStop(0, '#1a2840');
  surface.addColorStop(1, '#101b2e');
  context.fillStyle = surface;
  context.fill();
  context.strokeStyle = '#334763';
  context.lineWidth = 1;
  context.stroke();

  box(context, margin + 9, y + 9, gradeWidth - 18, rowHeight - 18, 10);
  context.save();
  context.globalAlpha = .14;
  context.fillStyle = tier.color;
  context.fill();
  context.restore();
  context.strokeStyle = tier.color;
  context.lineWidth = 1.5;
  context.stroke();

  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.font = `600 49px ${displayFont}`;
  context.fillStyle = tier.color;
  context.fillText(tier.label, margin + gradeWidth / 2, y + rowHeight / 2, gradeWidth - 24);
  context.textBaseline = 'alphabetic';

  for (const [index, card] of tier.cards.entries()) {
    const x = margin + gradeWidth + lanePadding + index % columnCount * (cardWidth + cardGap);
    const cardY = y + lanePadding + Math.floor(index / columnCount) * (cellHeight + cardGap);
    drawCard(context, card, images.get(card.image), x, cardY, showNames);
  }
}

/** Download a PNG of the supplied board, preserving tier and card order. */
export async function exportTierListPng({ title, subtitle, showNames = true, groups, fileName }) {
  const cards = groups.flatMap(group => group.tiers.flatMap(tier => tier.cards));
  const sources = new Set(cards.map(card => card.image).filter(Boolean));
  const [assets] = await Promise.all([
    Promise.all([...sources].map(async source => [source, await loadArtwork(source)])),
    document.fonts?.load('600 60px BalanceDisplay').catch(() => {}),
  ]);
  const images = new Map(assets);
  const columnCount = Math.floor((width - margin * 2 - gradeWidth - lanePadding * 2 + cardGap) / (cardWidth + cardGap));
  const labelHeight = cards.some(card => card.label) ? 51 : 36;
  const cellHeight = artworkHeight + (showNames ? labelHeight : 0);
  const layouts = groups.map(group => ({
    ...group,
    rows: group.tiers.map(tier => {
      const lines = Math.ceil(tier.cards.length / columnCount);
      const rowHeight = lines ? lines * cellHeight + (lines - 1) * cardGap + lanePadding * 2 : 66;
      return { tier, rowHeight };
    }),
  }));
  const headerHeight = subtitle ? 177 : 151;
  const height = layouts.reduce((total, group) => total + (group.label ? 48 : 0) + 20 + group.rows.reduce((sum, row) => sum + row.rowHeight + rowGap, 0), headerHeight + 22);
  const canvas = document.createElement('canvas');
  const ratio = Math.min(1.5, 6200 / height);
  canvas.width = Math.ceil(width * ratio);
  canvas.height = Math.ceil(height * ratio);
  const context = canvas.getContext('2d', { alpha: false });
  if (!context) throw new Error('Your browser could not prepare the PNG.');
  context.scale(ratio, ratio);
  drawHeading(context, title, subtitle, height);

  let y = headerHeight;
  for (const group of layouts) {
    if (group.label) {
      context.fillStyle = group.color || '#f2c66d';
      context.textAlign = 'left';
      context.font = `600 28px ${displayFont}`;
      context.fillText(group.label, margin, y + 28, width - margin * 2);
      y += 48;
    }
    for (const { tier, rowHeight } of group.rows) {
      drawTier(context, tier, y, rowHeight, cellHeight, columnCount, images, showNames);
      y += rowHeight + rowGap;
    }
    y += 20;
  }

  const imageFile = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
  if (!imageFile) throw new Error('Your browser could not create the PNG.');
  const url = URL.createObjectURL(imageFile);
  const link = document.createElement('a');
  const name = (fileName || title).replace(/\.png$/i, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  link.href = url;
  link.download = (name || 'tier-list') + '.png';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return { missingArtwork: cards.filter(card => !images.get(card.image)).length };
}
