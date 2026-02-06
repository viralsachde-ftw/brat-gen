const textInput = document.getElementById('textInput');
const bgColorInput = document.getElementById('bgColor');
const textColorInput = document.getElementById('textColor');
const downloadBtn = document.getElementById('downloadBtn');
const previewCanvas = document.getElementById('previewCanvas');
const ctx = previewCanvas.getContext('2d');

const CANVAS_SIZE = 500;
const PADDING = 40;
const MAX_LINES = 6;

function normalizeLines(text) {
  const trimmed = text.trim();
  if (!trimmed) {
    return ['brat'];
  }

  if (trimmed.includes('\n')) {
    return trimmed.split('\n').filter((line) => line.trim().length > 0).slice(0, MAX_LINES);
  }

  return wrapText(trimmed);
}

function wrapText(text) {
  const words = text.split(/\s+/);
  const lines = [];
  let currentLine = '';
  ctx.font = '400 72px Arial, Helvetica, sans-serif';

  words.forEach((word) => {
    const testLine = currentLine ? `${currentLine} ${word}` : word;
    if (lines.length >= MAX_LINES) {
      return;
    }
    if (ctx.measureText(testLine).width > CANVAS_SIZE - PADDING * 2 && currentLine) {
      lines.push(currentLine);
      currentLine = word;
    } else {
      currentLine = testLine;
    }
  });

  if (currentLine && lines.length < MAX_LINES) {
    lines.push(currentLine);
  }

  return lines;
}

function fitFontSize(lines) {
  let fontSize = 72;
  const maxWidth = CANVAS_SIZE - PADDING * 2;
  const maxHeight = CANVAS_SIZE - PADDING * 2;

  while (fontSize > 12) {
    ctx.font = `400 ${fontSize}px Arial, Helvetica, sans-serif`;
    const lineHeight = fontSize * 1.2;
    const blockHeight = lineHeight * lines.length;
    const widestLine = Math.max(...lines.map((line) => ctx.measureText(line).width));

    if (blockHeight <= maxHeight && widestLine <= maxWidth) {
      break;
    }

    fontSize -= 2;
  }

  return fontSize;
}

function renderPreview() {
  const bgColor = bgColorInput.value;
  const textColor = textColorInput.value;
  const lines = normalizeLines(textInput.value);

  ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

  const fontSize = fitFontSize(lines);
  ctx.font = `400 ${fontSize}px Arial, Helvetica, sans-serif`;
  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.filter = 'blur(1.2px)';

  const lineHeight = fontSize * 1.2;
  const totalHeight = lineHeight * lines.length;
  const startY = (CANVAS_SIZE - totalHeight) / 2 + lineHeight / 2;

  lines.forEach((line, index) => {
    ctx.fillText(line, CANVAS_SIZE / 2, startY + index * lineHeight);
  });

  ctx.filter = 'none';
}

function downloadImage() {
  renderPreview();
  const link = document.createElement('a');
  link.href = previewCanvas.toDataURL('image/png');
  link.download = `brat-${Date.now()}.png`;
  link.click();
}

textInput.addEventListener('input', renderPreview);
bgColorInput.addEventListener('input', renderPreview);
textColorInput.addEventListener('input', renderPreview);
downloadBtn.addEventListener('click', downloadImage);

renderPreview();
