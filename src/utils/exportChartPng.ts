import { CHART_THEMES, ChartState } from '../types/chart';
import { loadImageElement } from './imageHelpers';

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const trimmed = text.trim();
  if (!trimmed) return [];

  const paragraphs = trimmed.split(/\r?\n/);
  const lines: string[] = [];

  for (const para of paragraphs) {
    let currentLine = '';
    const chars = Array.from(para);
    for (let i = 0; i < chars.length; i++) {
      const testLine = currentLine + chars[i];
      if (ctx.measureText(testLine).width > maxWidth && currentLine.length > 0) {
        lines.push(currentLine);
        currentLine = chars[i];
        if (lines.length === maxLines) break;
      } else {
        currentLine = testLine;
      }
    }
    if (lines.length < maxLines && currentLine) {
      lines.push(currentLine);
    }
    if (lines.length >= maxLines) break;
  }

  if (lines.length > maxLines) {
    lines.length = maxLines;
  }

  const joined = lines.join('');
  const flatOriginal = trimmed.replace(/\r?\n/g, '');
  if (joined.length < flatOriginal.length && lines.length > 0) {
    let last = lines[lines.length - 1];
    while (last.length > 0 && ctx.measureText(last + '…').width > maxWidth) {
      last = last.slice(0, -1);
    }
    lines[lines.length - 1] = last + '…';
  }

  return lines;
}

function drawPlaceholderAvatarIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  color: string
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.beginPath();
  ctx.arc(cx, cy - 5, 6.5, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy + 14, 11.5, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();
  ctx.restore();
}

export async function renderChartToBlob(state: ChartState): Promise<Blob> {
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const theme = CHART_THEMES[state.themeId];
  const fontFamily =
    '"Plus Jakarta Sans", "IBM Plex Sans KR", -apple-system, BlinkMacSystemFont, sans-serif';

  const logicalWidth = 1080;
  const outerPadX = 36;
  const outerPadTop = 36;
  const outerPadBottom = 36;
  const colGap = 20;
  const contentWidth = logicalWidth - outerPadX * 2;
  const cardWidth = (contentWidth - colGap) / 2;
  const cardPadX = 24;
  const cardPadY = 22;
  const cardGap = 16;
  const commentInnerWidth = cardWidth - cardPadX * 2 - 32;

  const hasTitle = state.title.trim().length > 0;
  const hasSubtitle = state.subtitle.trim().length > 0;
  const headerHeight =
    (hasTitle ? 34 : 0) +
    (hasSubtitle ? 22 : 0) +
    (hasTitle || hasSubtitle ? 20 : 0);

  const otpCardHeight = 54;
  const otpTopGap = 18;

  const measureCanvas = document.createElement('canvas');
  const mCtx = measureCanvas.getContext('2d');
  if (!mCtx) {
    throw new Error('캔버스 컨텍스트를 생성할 수 없습니다.');
  }
  mCtx.font = `400 14px ${fontFamily}`;

  const photoSize = 58;

  const cardLayouts = state.members.map((member, index) => {
    const wrappedComment = wrapText(
      mCtx,
      member.comment,
      commentInnerWidth,
      4
    );
    const lineCount = Math.max(1, wrappedComment.length);
    const commentBoxHeight = Math.max(54, 24 + lineCount * 21);
    const cardHeight =
      cardPadY +
      photoSize +
      18 + // gap to gauge
      42 + // gauge row height
      18 + // gap to comment box
      commentBoxHeight +
      cardPadY;

    return {
      index,
      member,
      wrappedComment,
      commentBoxHeight,
      cardHeight,
    };
  });

  const splitIndex = Math.ceil(cardLayouts.length / 2); // 4 on left, 3 on right
  const leftLayouts = cardLayouts.slice(0, splitIndex);
  const rightLayouts = cardLayouts.slice(splitIndex);

  const calcColumnHeight = (layouts: typeof cardLayouts) =>
    layouts.length === 0
      ? 0
      : layouts.reduce((acc, c) => acc + c.cardHeight, 0) +
        cardGap * (layouts.length - 1);

  const leftColumnHeight = calcColumnHeight(leftLayouts);
  const rightColumnHeight = calcColumnHeight(rightLayouts);
  const columnsHeight = Math.max(leftColumnHeight, rightColumnHeight);

  const logicalHeight =
    outerPadTop +
    headerHeight +
    columnsHeight +
    otpTopGap +
    otpCardHeight +
    outerPadBottom;

  const scale = 2;
  const canvas = document.createElement('canvas');
  canvas.width = logicalWidth * scale;
  canvas.height = logicalHeight * scale;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('이미지를 렌더링할 수 없습니다.');
  }

  ctx.scale(scale, scale);

  const loadedImages = await Promise.all(
    state.members.map(async (member) => {
      if (!member.photoDataUrl) return null;
      try {
        return await loadImageElement(member.photoDataUrl);
      } catch {
        return null;
      }
    })
  );

  // Canvas background
  ctx.fillStyle = theme.canvasBg;
  ctx.fillRect(0, 0, logicalWidth, logicalHeight);

  let cursorY = outerPadTop;

  // Centered Header
  if (hasTitle || hasSubtitle) {
    if (hasTitle) {
      ctx.font = `700 24px ${fontFamily}`;
      ctx.fillStyle = theme.textPrimary;
      ctx.textBaseline = 'top';
      ctx.textAlign = 'center';
      ctx.fillText(state.title.trim(), logicalWidth / 2, cursorY);
      cursorY += 34;
    }
    if (hasSubtitle) {
      ctx.font = `400 13px ${fontFamily}`;
      ctx.fillStyle = theme.textSecondary;
      ctx.textBaseline = 'top';
      ctx.textAlign = 'center';
      ctx.fillText(state.subtitle.trim(), logicalWidth / 2, cursorY);
      cursorY += 22;
    }
    cursorY += 20;
  }

  const columnsTopY = cursorY;

  const drawMemberCard = (
    layout: (typeof cardLayouts)[number],
    cardX: number,
    cardY: number
  ) => {
    const { index, member, wrappedComment, commentBoxHeight, cardHeight } = layout;

    // Subtle card shadow + card surface
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.045)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 4;
    drawRoundedRect(ctx, cardX, cardY, cardWidth, cardHeight, 24);
    ctx.fillStyle = theme.cardBg;
    ctx.fill();
    ctx.restore();

    ctx.save();
    drawRoundedRect(ctx, cardX, cardY, cardWidth, cardHeight, 24);
    ctx.strokeStyle = theme.cardBorder;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();

    const innerLeft = cardX + cardPadX;
    const innerRight = cardX + cardWidth - cardPadX;
    const topRowY = cardY + cardPadY;

    // Circular profile avatar
    const photoCx = innerLeft + photoSize / 2;
    const photoCy = topRowY + photoSize / 2;
    const img = loadedImages[index];

    ctx.save();
    ctx.beginPath();
    ctx.arc(photoCx, photoCy, photoSize / 2, 0, Math.PI * 2);
    ctx.closePath();
    ctx.fillStyle = theme.photoBg;
    ctx.fill();
    ctx.clip();

    if (img) {
      const imgRatio = img.width / img.height;
      let drawW = photoSize;
      let drawH = photoSize;
      let drawX = innerLeft;
      let drawY = topRowY;

      if (imgRatio > 1) {
        drawW = photoSize * imgRatio;
        drawX = innerLeft - (drawW - photoSize) / 2;
      } else if (imgRatio < 1) {
        drawH = photoSize / imgRatio;
        drawY = topRowY - (drawH - photoSize) / 2;
      }
      ctx.drawImage(img, drawX, drawY, drawW, drawH);
    } else {
      drawPlaceholderAvatarIcon(ctx, photoCx, photoCy, theme.textMuted);
    }
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.arc(photoCx, photoCy, photoSize / 2, 0, Math.PI * 2);
    ctx.strokeStyle = theme.photoBorder;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();

    // Member Name beside circular avatar
    const displayName = member.name.trim() || `멤버 ${index + 1}`;
    const nameX = innerLeft + photoSize + 14;
    const maxNameWidth = state.showNumbers
      ? innerRight - nameX - 58
      : innerRight - nameX;
    ctx.font = `700 18px ${fontFamily}`;
    ctx.fillStyle = member.name.trim() ? theme.textPrimary : theme.textMuted;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(displayName, nameX, photoCy, Math.max(40, maxNameWidth));

    // Top-right 01 / 07 index
    if (state.showNumbers) {
      ctx.font = `500 12px ${fontFamily}`;
      ctx.fillStyle = theme.textMuted;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'right';
      ctx.fillText(
        `${String(index + 1).padStart(2, '0')} / ${String(
          state.members.length
        ).padStart(2, '0')}`,
        innerRight,
        photoCy
      );
    }

    // Middle row: Gauge Slider flanked by left % and right %
    const gaugeRowY = topRowY + photoSize + 18;
    const gaugeCenterY = gaugeRowY + 21;
    const flankWidth = 48;
    const gapToTrack = 14;
    const trackX = innerLeft + flankWidth + gapToTrack;
    const trackWidth = cardWidth - cardPadX * 2 - (flankWidth + gapToTrack) * 2;
    const trackH = 7;
    const trackY = gaugeCenterY - trackH / 2;

    const clampedVal = Math.max(0, Math.min(100, member.value));
    const leftPct = Math.round(100 - clampedVal);
    const rightPct = Math.round(clampedVal);

    // Left flank
    const leftCenterX = innerLeft + flankWidth / 2;
    ctx.font = `500 11px ${fontFamily}`;
    ctx.fillStyle = theme.leftRightLabel;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('left', leftCenterX, state.showPercentage ? gaugeRowY + 2 : gaugeCenterY - 6);

    if (state.showPercentage) {
      ctx.font = `700 16px ${fontFamily}`;
      ctx.fillStyle = theme.textPrimary;
      ctx.textBaseline = 'top';
      ctx.fillText(`${leftPct}%`, leftCenterX, gaugeRowY + 18);
    }

    // Right flank
    const rightCenterX = innerRight - flankWidth / 2;
    ctx.font = `500 11px ${fontFamily}`;
    ctx.fillStyle = theme.leftRightLabel;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('right', rightCenterX, state.showPercentage ? gaugeRowY + 2 : gaugeCenterY - 6);

    if (state.showPercentage) {
      ctx.font = `700 16px ${fontFamily}`;
      ctx.fillStyle = theme.textPrimary;
      ctx.textBaseline = 'top';
      ctx.fillText(`${rightPct}%`, rightCenterX, gaugeRowY + 18);
    }

    // Track base
    ctx.save();
    drawRoundedRect(ctx, trackX, trackY, trackWidth, trackH, 3.5);
    ctx.fillStyle = theme.trackBg;
    ctx.fill();
    ctx.restore();

    const thumbX = trackX + (trackWidth * clampedVal) / 100;

    if (state.gaugeStyle === 'center') {
      const centerX = trackX + trackWidth / 2;
      const startX = Math.min(centerX, thumbX);
      const fillW = Math.abs(thumbX - centerX);
      if (fillW > 0.5) {
        ctx.save();
        drawRoundedRect(ctx, startX, trackY, fillW, trackH, 3.5);
        ctx.fillStyle = clampedVal <= 50 ? theme.leftFill : theme.rightFill;
        ctx.fill();
        ctx.restore();
      }
    } else if (state.gaugeStyle === 'fill') {
      const fillW = thumbX - trackX;
      if (fillW > 0.5) {
        ctx.save();
        drawRoundedRect(ctx, trackX, trackY, fillW, trackH, 3.5);
        ctx.fillStyle = theme.accent;
        ctx.fill();
        ctx.restore();
      }
    }

    if (state.showCenterTick) {
      const centerX = trackX + trackWidth / 2;
      ctx.strokeStyle = theme.trackCenterTick;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(centerX, trackY - 3);
      ctx.lineTo(centerX, trackY + trackH + 3);
      ctx.stroke();
    }

    // Original rounded-square single-dot thumb
    const thumbSize = 26;
    const thumbLeft = thumbX - thumbSize / 2;
    const thumbTop = gaugeCenterY - thumbSize / 2;

    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.10)';
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 2;
    drawRoundedRect(ctx, thumbLeft, thumbTop, thumbSize, thumbSize, 9);
    ctx.fillStyle = theme.thumbBg;
    ctx.fill();
    ctx.restore();

    ctx.save();
    drawRoundedRect(ctx, thumbLeft, thumbTop, thumbSize, thumbSize, 9);
    ctx.lineWidth = 2;
    ctx.strokeStyle = theme.thumbBorder;
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.fillStyle = theme.thumbIcon;
    ctx.beginPath();
    ctx.arc(thumbX, gaugeCenterY, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Bottom row: Rounded Comment Box
    const commentY = gaugeRowY + 42 + 18;
    const commentW = cardWidth - cardPadX * 2;
    ctx.save();
    drawRoundedRect(ctx, innerLeft, commentY, commentW, commentBoxHeight, 16);
    ctx.fillStyle = theme.commentBg;
    ctx.fill();
    ctx.strokeStyle = theme.commentBorder;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();

    if (wrappedComment.length > 0) {
      ctx.font = `400 14px ${fontFamily}`;
      ctx.fillStyle = theme.textPrimary;
      ctx.textBaseline = 'top';
      ctx.textAlign = 'left';
      wrappedComment.forEach((line, lineIdx) => {
        ctx.fillText(line, innerLeft + 16, commentY + 15 + lineIdx * 21);
      });
    }
  };

  // Left Column (first 4 members in order)
  let leftY = columnsTopY;
  const leftX = outerPadX;
  leftLayouts.forEach((layout) => {
    drawMemberCard(layout, leftX, leftY);
    leftY += layout.cardHeight + cardGap;
  });

  // Right Column (remaining 3 members in order)
  let rightY = columnsTopY;
  const rightX = outerPadX + cardWidth + colGap;
  rightLayouts.forEach((layout) => {
    drawMemberCard(layout, rightX, rightY);
    rightY += layout.cardHeight + cardGap;
  });

  // Separated emphasized OTP row spanning bottom width
  const otpRowY = columnsTopY + columnsHeight + otpTopGap;
  const otpLabelBoxW = 84;
  const otpGap = 12;
  const otpInputBoxX = outerPadX + otpLabelBoxW + otpGap;
  const otpInputBoxW = contentWidth - otpLabelBoxW - otpGap;

  // Dark filled OTP label box with white text
  ctx.save();
  ctx.shadowColor = 'rgba(44, 33, 35, 0.08)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 3;
  drawRoundedRect(ctx, outerPadX, otpRowY, otpLabelBoxW, otpCardHeight, 16);
  ctx.fillStyle = '#7A4950';
  ctx.fill();
  ctx.restore();

  ctx.font = `700 14px ${fontFamily}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.fillText('OTP', outerPadX + otpLabelBoxW / 2, otpRowY + otpCardHeight / 2 + 0.5);

  // Separated OTP input card
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.04)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 3;
  drawRoundedRect(ctx, otpInputBoxX, otpRowY, otpInputBoxW, otpCardHeight, 16);
  ctx.fillStyle = theme.cardBg;
  ctx.fill();
  ctx.restore();

  ctx.save();
  drawRoundedRect(ctx, otpInputBoxX, otpRowY, otpInputBoxW, otpCardHeight, 16);
  ctx.strokeStyle = theme.cardBorder;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();

  const otpText = state.otp.trim();
  if (otpText.length > 0) {
    ctx.font = `500 14px ${fontFamily}`;
    ctx.fillStyle = theme.textPrimary;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    let displayOtp = otpText;
    const maxOtpWidth = otpInputBoxW - 32;
    while (displayOtp.length > 1 && ctx.measureText(displayOtp).width > maxOtpWidth) {
      displayOtp = displayOtp.slice(0, -1);
    }
    if (displayOtp !== otpText) {
      displayOtp = displayOtp.slice(0, -1) + '…';
    }
    ctx.fillText(displayOtp, otpInputBoxX + 16, otpRowY + otpCardHeight / 2 + 0.5);
  }

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('PNG 파일 생성에 실패했습니다.'));
        }
      },
      'image/png',
      1
    );
  });
}
