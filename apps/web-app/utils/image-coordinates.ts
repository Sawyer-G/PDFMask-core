import { Rect, Rectangle } from '@pdfredact/shared-types/rectangle';
import { Size } from '@pdfredact/shared-types/size';

export const canvasCoordinates = ({
  imageSize,
  viewportSize,
  headerHeight,
  footerHeight,
  marginX = 0,
  marginY = 20,
  leftOffset = 0,
  rightOffset = 0,
}: {
  imageSize: Size;
  viewportSize: Size;
  headerHeight: number;
  footerHeight: number;
  marginY?: number;
  marginX?: number;
  leftOffset?: number;
  rightOffset?: number;
}): Pick<Rectangle, 'x' | 'y' | 'width' | 'height'> => {
  const isPortrait = imageSize.width < imageSize.height;
  const imageScale = imageSize.width / imageSize.height;

  // 计算可用宽度：视口宽度减去左右偏移和边距
  const availableViewportWidth = viewportSize.width - leftOffset - rightOffset;

  if (isPortrait) {
    const availableWidth = availableViewportWidth - marginX * 2;
    let height = viewportSize.height - headerHeight - footerHeight - marginY * 2;
    let width = height * imageScale;

    if (width > availableWidth) {
      width = availableWidth;
      height = width / imageScale;
    }

    return {
      x: leftOffset + availableViewportWidth / 2 - width / 2,
      y: viewportSize.height / 2 - height / 2,
      width,
      height,
    };
  }

  const availableHeight = viewportSize.height - headerHeight - footerHeight - marginY * 2;
  let width = availableViewportWidth - marginX * 2;
  let height = width / imageScale;

  if (height > availableHeight) {
    height = availableHeight;
    width = height * imageScale;
  }

  return {
    x: leftOffset + availableViewportWidth / 2 - width / 2,
    y: viewportSize.height / 2 - height / 2,
    width,
    height,
  };
};

export const scaledRect = ({
  rect,
  scaledImageSize,
  originalImageSize,
}: {
  rect: Rect;
  scaledImageSize: Size;
  originalImageSize: Size;
}) => {
  if (rect.source === 'user') return rect;

  const diff = originalImageSize.width / scaledImageSize.width;
  return {
    ...rect,
    x: rect.x / diff,
    y: rect.y / diff,
    width: rect.width / diff,
    height: rect.height / diff,
  };
};

export const scaledRects = ({
  rects,
  scaledImageSize,
  originalImageSize,
}: {
  rects: Rect[];
  scaledImageSize: Size;
  originalImageSize: Size;
}) => rects.map((rect) => scaledRect({ rect, scaledImageSize, originalImageSize }));
