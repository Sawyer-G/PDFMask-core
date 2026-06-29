import { BoundingBox, Size } from '@/hooks/use-pdf';

// TODO: Refactor. Manual boxes should be converted to server boxes so everything is in the same coordinate system.

export const convertServerBox = ({ box, pageSize }: { box: BoundingBox; pageSize: Size }) =>
  // 服务器端（Google Vision API / 阿里云OCR）返回的是归一化坐标[0,1]
  // 需要转换为PDF的像素坐标系统
  //
  // OCR坐标系统：原点在左上角，Y轴向下，坐标范围[0,1]
  // PDF坐标系统：原点在左下角，Y轴向上，坐标单位为像素
  //
  // 转换步骤：
  // 1. X轴：直接乘以宽度（左上角对齐，方向相同）
  // 2. Y轴：需要翻转 - OCR的y=0（顶部）对应PDF的y=pageHeight（顶部）
  //         OCR的y值表示距离顶部的百分比，需要转换为距离底部的像素值
  //
  // 示例：如果OCR返回 y=0.3822, height=0.05
  //       表示文字从顶部38.22%开始，占5%高度
  //       在PDF中应该是：y = (1 - 0.3822 - 0.05) * pageHeight = 56.78% * pageHeight（距离底部）

   ({
    ...box,
    x: box.x * pageSize.width,
    y: (1 - box.y - box.height) * pageSize.height,
    width: box.width * pageSize.width,
    height: box.height * pageSize.height,
  });
export const convertManualBox = ({
  box,
  pageSize,
  canvasBox,
}: {
  box: BoundingBox;
  pageSize: Size;
  canvasBox: BoundingBox;
}) => {
  const scaleY = pageSize.height / canvasBox.height;
  const scaleX = pageSize.width / canvasBox.width;

  const y = box.y * scaleY;
  const flippedY = pageSize.height - y - box.height * scaleY;

  return {
    x: box.x * scaleX,
    y: flippedY,
    width: box.width * scaleX,
    height: box.height * scaleY,
  };
};

export const convertPdfBoxToCanvasBox = ({
  box,
  canvasBox,
}: {
  box: BoundingBox;
  canvasBox: BoundingBox;
}) => {
  const x = box.x * canvasBox.width;
  const y = box.y * canvasBox.height;
  const width = box.width * canvasBox.width;
  const height = box.height * canvasBox.height;
  return { x, y, width, height };
};
