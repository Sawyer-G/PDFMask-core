import { convertPdfBoxToCanvasBox } from '@/utils/convert-bounding-box';
import { SensitiveCategoryId } from '@/lib/ai/categories';
import { useState } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { BoundingBox, BoundingBoxWithMetadata, Coordinates } from './use-pdf';

type UseManualDrawingProps = {
  desktopRef: React.RefObject<HTMLDivElement>;
  mobileRef: React.RefObject<HTMLDivElement>;
  addBox: (box: BoundingBoxWithMetadata) => void;
  boxes: BoundingBoxWithMetadata[][];
  currentPageIndex: number;
  canvasBox: BoundingBox;
};

const findBoxHoveringOver = ({
  boxes,
  x,
  y,
  currentPageIndex,
  actualCanvasSize,
}: {
  boxes: BoundingBoxWithMetadata[][];
  x: number;
  y: number;
  currentPageIndex: number;
  actualCanvasSize: { width: number; height: number };
}) => {
  const boxesOnPage = boxes[currentPageIndex] ?? [];
  let foundBox: BoundingBoxWithMetadata | null = null;

  // 调试：收集所有脱敏块的检测信息
  const debugInfo: any[] = [];

  for (const box of boxesOnPage) {
    // 允许删除所有块（保留sensitive属性以便将来使用，但不影响删除功能）
    if (!box.sensitive) continue; // 保留代码注释，将来可能根据sensitive属性做不同处理

    let b: BoundingBox;
    if (box.source === 'user') {
      // 用户手动绘制的脱敏块：已经是Canvas坐标系统（像素坐标）
      b = box;
    } else {
      // 服务器端（OCR）的脱敏块：归一化坐标[0,1]，Y轴向下（OCR坐标系统）
      // Canvas的Y轴也向下，所以直接缩放即可，不需要翻转
      b = {
        x: box.x * actualCanvasSize.width,
        y: box.y * actualCanvasSize.height,
        width: box.width * actualCanvasSize.width,
        height: box.height * actualCanvasSize.height,
      };
    }

    const isInside = x >= b.x && x <= b.x + b.width && y >= b.y && y <= b.y + b.height;

    // 调试：收集脱敏块信息（只在鼠标悬停在某个脱敏块上时才会被使用）
    if (process.env.NEXT_PUBLIC_DEBUG_HOVER === '1' && box.source !== 'user') {
      debugInfo.push({
        boxId: box.id.substring(0, 8),
        sensitive: box.sensitive ? '✓' : '-', // 显示是否为敏感信息
        text: (box as any).text?.substring(0, 20) || 'N/A',
        normalized: { x: box.x.toFixed(3), y: box.y.toFixed(3), w: box.width.toFixed(3), h: box.height.toFixed(3) },
        canvas: { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height) },
        isInside,
      });
    }

    if (isInside && !foundBox) {
      foundBox = box;
    }
  }

  // 只在检测到悬停时才输出日志
  if (process.env.NEXT_PUBLIC_DEBUG_HOVER === '1' && foundBox) {
    console.log('[HOVER_DETECTED]', {
      mousePos: { x: Math.round(x), y: Math.round(y) },
      actualCanvasSize,
      foundBox: debugInfo.find(info => info.isInside),
      totalBoxes: boxesOnPage.length,
    });
  }

  return foundBox;
};

export const useManualDrawing = ({
  mobileRef,
  desktopRef,
  addBox,
  boxes,
  currentPageIndex,
  canvasBox,
}: UseManualDrawingProps) => {
  const MANUAL_CUSTOM_CATEGORY: SensitiveCategoryId = 'manual_custom';
  const [draftBox, setDraftBox] = useState<BoundingBoxWithMetadata | null>(null);
  const [startPoint, setStartPoint] = useState<Coordinates | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hoveringOverBox, setHoveringOverBox] = useState<BoundingBoxWithMetadata | null>(null);

  const ref =
    desktopRef.current?.clientWidth && desktopRef.current.clientWidth > 0 ? desktopRef : mobileRef;

  // 调试辅助函数：一次性输出所有脱敏块信息（在浏览器控制台手动调用）
  if (typeof window !== 'undefined' && process.env.NEXT_PUBLIC_DEBUG_HOVER === '1') {
    (window as any).debugBoxes = () => {
      if (!ref.current) {
        console.warn('[DEBUG] Canvas ref not ready');
        return;
      }

      const rect = ref.current.getBoundingClientRect();
      const borderWidth = 1;
      const actualCanvasSize = {
        width: canvasBox.width,
        height: canvasBox.height,
      };

      const boxesOnPage = boxes[currentPageIndex] ?? [];
      // 显示所有块的调试信息（保留sensitive属性以便将来使用）
      const debugInfo = boxesOnPage
        .map((box, index) => {
          let b: BoundingBox;
          if (box.source === 'user') {
            b = box;
          } else {
            b = {
              x: box.x * actualCanvasSize.width,
              y: box.y * actualCanvasSize.height,
              width: box.width * actualCanvasSize.width,
              height: box.height * actualCanvasSize.height,
            };
          }
          return {
            index,
            id: box.id.substring(0, 8),
            source: box.source,
            sensitive: box.sensitive ? '✓' : '-', // 显示是否为敏感信息（保留此属性以便将来使用）
            text: (box as any).text?.substring(0, 30) || 'N/A',
            normalized: { x: box.x.toFixed(4), y: box.y.toFixed(4), w: box.width.toFixed(4), h: box.height.toFixed(4) },
            canvas: { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height) },
          };
        });

      console.table(debugInfo);
      console.log('[DEBUG] Canvas Info:', {
        actualCanvasSize,
        totalBoxes: boxesOnPage.length,
        sensitiveBoxes: boxesOnPage.filter(box => box.sensitive).length,
        currentPage: currentPageIndex,
        note: '所有块都可以删除，sensitive属性仅供参考',
      });
    };
  }

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) {
      return;
    }

    if (!ref.current) return;

    const rect = ref.current.getBoundingClientRect();
    // Paper组件有withBorder属性，添加了1px边框，需要减去边框宽度
    const borderWidth = 1; // Mantine Paper withBorder默认边框宽度
    const x = e.clientX - rect.left - borderWidth;
    const y = e.clientY - rect.top - borderWidth;

    setIsDrawing(true);
    setStartPoint({ x, y });
    setDraftBox({
      id: uuidv4(),
      source: 'user',
      x,
      y,
      width: 0,
      height: 0,
      sensitive: true,
      labels: [MANUAL_CUSTOM_CATEGORY],
    });
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!ref.current) return;

    const rect = ref.current.getBoundingClientRect();
    // Paper组件有withBorder属性，添加了1px边框，需要减去边框宽度
    const borderWidth = 1; // Mantine Paper withBorder默认边框宽度
    const currentX = e.clientX - rect.left - borderWidth;
    const currentY = e.clientY - rect.top - borderWidth;

    if (!isDrawing || !startPoint) {
      // 使用canvasBox的尺寸进行悬停检测（这是PDF在Canvas上的精确显示尺寸）
      const actualCanvasSize = {
        width: canvasBox.width,
        height: canvasBox.height,
      };

      const box = findBoxHoveringOver({
        boxes,
        x: currentX,
        y: currentY,
        currentPageIndex,
        actualCanvasSize,
      });
      setHoveringOverBox(box ?? null);
      return;
    }

    // Determine the top-left position based on drag direction
    const x = currentX < startPoint.x ? currentX : startPoint.x;
    const y = currentY < startPoint.y ? currentY : startPoint.y;

    setDraftBox((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        x,
        y,
        width: Math.abs(currentX - startPoint.x),
        height: Math.abs(currentY - startPoint.y),
      };
    });
  };

  const handleMouseUp = async () => {
    if (draftBox && draftBox.width > 5 && draftBox.height > 5) {
      addBox(draftBox);
    }
    setIsDrawing(false);
    setDraftBox(null);
    setStartPoint(null);
  };

  return {
    draftBox,
    handleMouseDown,
    handleMouseMove,
    handleMouseUp,
    hoveringOverBox,
    resetDraftBox: () => setDraftBox(null),
  };
};
