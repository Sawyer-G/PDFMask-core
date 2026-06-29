import { CONFIG } from '@/config';
import { BoundingBox, BoundingBoxWithMetadata } from '@/hooks/use-pdf';
import { Rect } from '@pdfredact/shared-types/rectangle';

import { Box, Paper, PaperProps, Popover, Text, UnstyledButton } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { Document, Page, pdfjs } from 'react-pdf';
import { DocumentCallback } from 'react-pdf/dist/cjs/shared/types';

import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString();

type CanvasProps = PaperProps & {
  file: File | string;
  handleMouseDown: (e: React.MouseEvent<HTMLDivElement>) => void;
  handleMouseMove: (e: React.MouseEvent<HTMLDivElement>) => void;
  handleMouseUp: () => void;
  draftBox: Rect | null;
  imageRef: React.RefObject<HTMLDivElement>;
  currentPageIndex: number;
  canvasBox: BoundingBox;
  onPdfLoaded: (props: DocumentCallback) => void;
  hoveringOverBox: BoundingBoxWithMetadata | null;
  onDeleteBox: (id: string) => void;
};

export const Canvas = ({
  file,
  imageRef,
  canvasBox,
  currentPageIndex,
  draftBox,
  handleMouseDown,
  handleMouseMove,
  handleMouseUp,
  hoveringOverBox,
  onDeleteBox,
  onPdfLoaded,
  ...paperProps
}: CanvasProps) => {
  const [opened, { close, open }] = useDisclosure(false);

  const hoverBox = (() => {
    if (!hoveringOverBox) return null;
    if (hoveringOverBox.source === 'user') {
      // 用户手动绘制的脱敏块：已经是Canvas坐标系统（像素坐标）
      return hoveringOverBox;
    }
      // 服务器端（OCR）的脱敏块：归一化坐标[0,1]，需要转换为Canvas坐标
      // 使用canvasBox的尺寸（这是PDF在Canvas上的精确显示尺寸）
      // Canvas的Y轴向下，与OCR坐标系统一致，所以直接缩放即可
      return {
        x: hoveringOverBox.x * canvasBox.width,
        y: hoveringOverBox.y * canvasBox.height,
        width: hoveringOverBox.width * canvasBox.width,
        height: hoveringOverBox.height * canvasBox.height,
      };
  })();

  return (
    <Paper
      className="ph-no-capture"
      ref={imageRef}
      withBorder
      radius={0}
      style={{
        cursor: hoveringOverBox ? 'pointer' : 'crosshair',
        userSelect: 'none',
        WebkitUserSelect: 'none',
      }}
      {...paperProps}
    >
      <Document file={file} onLoadSuccess={onPdfLoaded}>
        <Page
          pageIndex={currentPageIndex}
          width={canvasBox.width}
          height={canvasBox.height}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          // onMouseLeave={handleMouseUp}
        />
      </Document>
      {draftBox && (
        <Box
          style={{
            position: 'absolute',
            top: draftBox.y,
            left: draftBox.x,
            width: draftBox.width,
            height: draftBox.height,
            backgroundColor: 'rgba(0, 0, 0, 0.3)',
            border: '1px solid black',
          }}
        />
      )}
      {hoverBox && hoveringOverBox && (
        <>
          {/* 调试：显示悬停区域的边框 */}
          {process.env.NEXT_PUBLIC_DEBUG_HOVER === '1' && (
            <Box
              style={{
                position: 'absolute',
                top: hoverBox.y,
                left: hoverBox.x,
                width: hoverBox.width,
                height: hoverBox.height,
                border: '2px solid red',
                pointerEvents: 'none',
                zIndex: CONFIG.layout.zIndex.hoverOverBox - 1,
              }}
            />
          )}
          <Popover
            opened={opened}
            styles={{
              dropdown: {
                padding: 8,
              },
            }}
            withArrow
          >
            <Popover.Target>
              <UnstyledButton
                onMouseEnter={open}
                onMouseLeave={close}
                onClick={() => onDeleteBox(hoveringOverBox.id)}
                style={{
                  cursor: 'pointer',
                  position: 'absolute',
                  top: hoverBox.y,
                  left: hoverBox.x,
                  width: hoverBox.width,
                  height: hoverBox.height,
                  zIndex: CONFIG.layout.zIndex.hoverOverBox,
                  opacity: 0.5,
                }}
                // bg="red.5"
              />
            </Popover.Target>
            <Popover.Dropdown>
              <Text fz="xs">Click to delete</Text>
            </Popover.Dropdown>
          </Popover>
        </>
      )}
    </Paper>
  );
};
