const width = 1440;
const margin = 42;
const minGradeWidth = 100;
const maxGradeWidth = 300;
const gradeInset = 9;
const gradeTextPadding = 12;
const lanePadding = 16;
const cardWidth = 88;
const artworkHeight = 106;
const cardGap = 12;
const rowGap = 7;
const displayFont = '"Barlow Condensed", "BalanceDisplay", "Arial Narrow", sans-serif';
const bodyFont = 'Inter, Arial, sans-serif';
const gradeDescriptionFont = `500 14px ${bodyFont}`;
const gradeDescriptionLineHeight = 19;
const gradeDescriptionGap = 6;
const normalRowSurface = ['#252b49', '#191e37'];
const monochromeRows = [
  {
    surface: ['#787878', '#505050'], grade: ['#787878', '#505050'], border: '#686868',
    text: '#ffffff', description: '#ffffff', cardLabelBackground: '#171717',
  },
  {
    surface: ['#333333', '#1c1c1c'], grade: ['#454545', '#292929'], border: '#676767',
    text: '#f7f7f7', description: '#d8d8d8',
  },
];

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

function wrapText(context, text, maxWidth) {
  const lines = [];
  for (const paragraph of text.trim().split(/\r?\n/)) {
    let line = '';
    for (const word of paragraph.trim().split(/\s+/)) {
      const combined = line ? line + ' ' + word : word;
      if (context.measureText(combined).width <= maxWidth) {
        line = combined;
        continue;
      }
      if (line) lines.push(line);
      line = '';
      for (const character of word) {
        if (line && context.measureText(line + character).width > maxWidth) {
          lines.push(line);
          line = '';
        }
        line += character;
      }
    }
    lines.push(line);
  }
  return lines;
}

function gradeStyle(label) {
  const compact = Array.from(label).length <= 3;
  return { font: `600 ${compact ? 49 : 32}px ${displayFont}`, lineHeight: compact ? 48 : 35 };
}

function measureGradeWidth(context, groups) {
  let width = minGradeWidth;
  const padding = 2 * (gradeInset + gradeTextPadding);
  for (const group of groups) {
    for (const tier of group.tiers) {
      context.font = gradeStyle(tier.label).font;
      width = Math.max(width, context.measureText(tier.label).width + padding);
      if (!tier.description) continue;
      context.font = gradeDescriptionFont;
      for (const paragraph of tier.description.split(/\r?\n/)) {
        width = Math.max(width, context.measureText(paragraph).width + padding);
      }
    }
  }
  return Math.min(maxGradeWidth, Math.ceil(width));
}

function measureGrade(context, tier, gradeWidth) {
  const style = gradeStyle(tier.label);
  const maxWidth = gradeWidth - 2 * (gradeInset + gradeTextPadding);
  context.font = style.font;
  const labelLines = wrapText(context, tier.label, maxWidth);
  context.font = gradeDescriptionFont;
  const descriptionLines = tier.description?.trim() ? wrapText(context, tier.description, maxWidth) : [];
  const labelHeight = labelLines.length * style.lineHeight;
  const descriptionHeight = descriptionLines.length ? gradeDescriptionGap + descriptionLines.length * gradeDescriptionLineHeight : 0;
  const height = labelHeight + descriptionHeight;
  const minRowHeight = height + 2 * gradeInset + (descriptionLines.length || labelLines.length > 1 ? 16 : 0);
  return { ...style, labelLines, descriptionLines, labelHeight, height, minRowHeight };
}

function gradeTextColor(color, fallback) {
  const hex = /^#([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(color);
  if (!hex) return fallback;
  const [red, green, blue] = hex.slice(1).map(channel => parseInt(channel, 16));
  const brightness = 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  return brightness >= 140 ? color : fallback;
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

function drawCard(context, card, image, x, y, showNames, monochromeStyle) {
  const mid = x + cardWidth / 2;
  const color = card.color || '#54769a';
  context.save();
  box(context, x + 3, y + 3, cardWidth - 6, artworkHeight - 6, 9);
  context.fillStyle = card.category === 'tower_troop' ? '#292929' : '#142137';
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
  context.fillStyle = monochromeStyle?.text ?? '#e8eef8';
  drawCardName(context, card.name, mid, y + artworkHeight + 15);
  if (card.label) {
    const labelBackground = monochromeStyle?.cardLabelBackground;
    if (labelBackground) {
      box(context, x + 2, y + artworkHeight + 34, cardWidth - 4, 15, 4);
      context.fillStyle = labelBackground;
      context.fill();
    }
    context.font = `600 10px ${bodyFont}`;
    context.fillStyle = card.color || '#a9bad0';
    context.fillText(card.label, mid, y + artworkHeight + 45, labelBackground ? cardWidth - 10 : cardWidth);
  }
}

function drawHeading(context, title, subtitle, height, brandMark) {
  const backdrop = context.createLinearGradient(0, 0, width, height);
  backdrop.addColorStop(0, '#242546');
  backdrop.addColorStop(.53, '#1a1f3b');
  backdrop.addColorStop(1, '#12162d');
  context.fillStyle = backdrop;
  context.fillRect(0, 0, width, height);

  const glow = context.createRadialGradient(width - 160, 0, 12, width - 160, 0, 460);
  glow.addColorStop(0, '#a34baf50');
  glow.addColorStop(1, '#a34baf00');
  context.fillStyle = glow;
  context.fillRect(0, 0, width, Math.min(460, height));

  context.save();
  context.strokeStyle = '#c7b7f00b';
  context.lineWidth = 1;
  for (let x = -220; x < width; x += 80) {
    context.beginPath();
    context.moveTo(x, 0);
    context.lineTo(x + 200, 177);
    context.stroke();
  }
  context.restore();
  if (brandMark) context.drawImage(brandMark, margin - 7, 18, 50, 50);
  const brandX = margin + (brandMark ? 46 : 0);
  context.fillStyle = '#f6f3ff';
  context.font = `800 24px ${displayFont}`;
  context.textAlign = 'left';
  context.fillText('NOT ENOUGH ', brandX, 51);
  context.fillStyle = '#ff78d8';
  context.fillText('ELIXIR', brandX + context.measureText('NOT ENOUGH ').width, 51);
  context.fillStyle = '#f1f6ff';
  context.font = `600 60px ${displayFont}`;
  context.fillText(title, margin, 119, width - margin * 2);
  if (subtitle) {
    context.fillStyle = '#afc1da';
    context.font = `500 18px ${bodyFont}`;
    context.fillText(subtitle, margin, 148, width - margin * 2);
  }
}

function drawTier(context, row, y, layout, images, showNames) {
  const { tier, rowHeight, grade, monochromeStyle } = row;
  const { gradeWidth, cellHeight, columnCount } = layout;
  const surfaceColors = monochromeStyle?.surface ?? normalRowSurface;
  const rowWidth = width - margin * 2;
  box(context, margin, y, rowWidth, rowHeight, 14);
  const surface = context.createLinearGradient(margin, y, width - margin, y);
  surface.addColorStop(0, surfaceColors[0]);
  surface.addColorStop(1, surfaceColors[1]);
  context.fillStyle = surface;
  context.fill();
  context.strokeStyle = monochromeStyle?.border ?? '#334763';
  context.lineWidth = 1;
  context.stroke();

  box(context, margin + gradeInset, y + gradeInset, gradeWidth - 2 * gradeInset, rowHeight - 2 * gradeInset, 10);
  context.save();
  if (monochromeStyle) {
    const gradeSurface = context.createLinearGradient(margin, y, margin + gradeWidth, y + rowHeight);
    gradeSurface.addColorStop(0, monochromeStyle.grade[0]);
    gradeSurface.addColorStop(1, monochromeStyle.grade[1]);
    context.fillStyle = gradeSurface;
  } else {
    context.globalAlpha = .14;
    context.fillStyle = tier.color;
  }
  context.fill();
  context.restore();
  context.strokeStyle = monochromeStyle?.border ?? tier.color;
  context.lineWidth = 1.5;
  context.stroke();

  const textX = margin + gradeWidth / 2;
  const textTop = y + (rowHeight - grade.height) / 2;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.font = grade.font;
  context.fillStyle = monochromeStyle?.text ?? gradeTextColor(tier.color, '#f1f6ff');
  for (const [index, line] of grade.labelLines.entries()) {
    context.fillText(line, textX, textTop + (index + .5) * grade.lineHeight);
  }
  context.font = gradeDescriptionFont;
  context.fillStyle = monochromeStyle?.description ?? '#c0ccdf';
  const descriptionTop = textTop + grade.labelHeight + gradeDescriptionGap;
  for (const [index, line] of grade.descriptionLines.entries()) {
    context.fillText(line, textX, descriptionTop + (index + .5) * gradeDescriptionLineHeight);
  }
  context.textBaseline = 'alphabetic';

  for (const [index, card] of tier.cards.entries()) {
    const x = margin + gradeWidth + lanePadding + index % columnCount * (cardWidth + cardGap);
    const cardY = y + lanePadding + Math.floor(index / columnCount) * (cellHeight + cardGap);
    drawCard(context, card, images.get(card.image), x, cardY, showNames, monochromeStyle);
  }
}

/** Download a PNG of the supplied board, preserving tier and card order. */
export async function exportTierListPng({ title, subtitle, showNames = true, groups, fileName, monochrome = false }) {
  const cards = groups.flatMap(group => group.tiers.flatMap(tier => tier.cards));
  const sources = new Set(cards.map(card => card.image).filter(Boolean));
  const [assets, brandMark] = await Promise.all([
    Promise.all([...sources].map(async source => [source, await loadArtwork(source)])),
    loadArtwork(new URL('./brand/elixir.png', import.meta.url).href),
    document.fonts?.load(`600 60px ${displayFont}`).catch(() => {}),
  ]);
  const images = new Map(assets);
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d', { alpha: false });
  if (!context) throw new Error('Your browser could not prepare the PNG.');
  const gradeWidth = measureGradeWidth(context, groups);
  const columnCount = Math.floor((width - margin * 2 - gradeWidth - lanePadding * 2 + cardGap) / (cardWidth + cardGap));
  const labelHeight = cards.some(card => card.label) ? 51 : 36;
  const cellHeight = artworkHeight + (showNames ? labelHeight : 0);
  const layouts = groups.map(group => ({
    ...group,
    rows: group.tiers.map((tier, index) => {
      const lines = Math.ceil(tier.cards.length / columnCount);
      const cardsHeight = lines ? lines * cellHeight + (lines - 1) * cardGap + lanePadding * 2 : 0;
      const grade = measureGrade(context, tier, gradeWidth);
      const rowHeight = Math.max(66, cardsHeight, grade.minRowHeight);
      const monochromeStyle = monochrome ? monochromeRows[index % 2] : null;
      return { tier, rowHeight, grade, monochromeStyle };
    }),
  }));
  const headerHeight = subtitle ? 177 : 151;
  const height = layouts.reduce((total, group) => total + (group.label ? 48 : 0) + 20 + group.rows.reduce((sum, row) => sum + row.rowHeight + rowGap, 0), headerHeight + 22);
  const ratio = Math.min(1.5, 6200 / height);
  canvas.width = Math.ceil(width * ratio);
  canvas.height = Math.ceil(height * ratio);
  context.scale(ratio, ratio);
  drawHeading(context, title, subtitle, height, brandMark);

  const dimensions = { gradeWidth, cellHeight, columnCount };
  let y = headerHeight;
  for (const group of layouts) {
    if (group.label) {
      context.fillStyle = group.color || '#ff78d8';
      context.textAlign = 'left';
      context.font = `600 28px ${displayFont}`;
      context.fillText(group.label, margin, y + 28, width - margin * 2);
      y += 48;
    }
    for (const row of group.rows) {
      drawTier(context, row, y, dimensions, images, showNames);
      y += row.rowHeight + rowGap;
    }
    y += 20;
  }

  const imageFile = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
  if (!imageFile) throw new Error('Your browser could not create the PNG.');
  const url = URL.createObjectURL(imageFile);
  const link = document.createElement('a');
  const name = (fileName || 'not-enough-elixir-' + title).replace(/\.png$/i, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  link.href = url;
  link.download = (name || 'tier-list') + '.png';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return { missingArtwork: cards.filter(card => !images.get(card.image)).length };
}
