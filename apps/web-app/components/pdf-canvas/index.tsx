'use client';

import { CONFIG } from '@/config';

import { BoundingBox, BoundingBoxWithMetadata } from '@/hooks/use-pdf';
import { Rect } from '@pdfredact/shared-types/rectangle';
import { Box, Center, Paper, ScrollArea, Stack, UnstyledButton } from '@mantine/core';
import { IconTrash } from '@tabler/icons-react';
import { Document, Page, pdfjs } from 'react-pdf';
import { DocumentCallback, File } from 'react-pdf/dist/cjs/shared/types';

import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';

pdfjs.GlobalWorkerOptions.workerSrc = 'https://unpkg.com/pdfjs-dist@4.8.69/build/pdf.worker.min.mjs';

type PdfCanvasProps = {
  file: File;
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
  numPages: number;
};

export const PdfCanvas = ({
  file,
  handleMouseDown,
  handleMouseMove,
  handleMouseUp,
  draftBox,
  imageRef,
  canvasBox,
  currentPageIndex,
  onPdfLoaded,
  hoveringOverBox,
  onDeleteBox,
  numPages,
}: PdfCanvasProps) => {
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
    <>
      {numPages > 1 && (
        <ScrollArea pos="fixed" top={CONFIG.layout.headerHeight} left={0} bottom={0} px="md">
          <Document file={file}>
            <Stack align="center" py="md">
              {Array.from({ length: numPages }).map((_, index) => (
                <UnstyledButton key={index}>
                  <Page pageIndex={index} width={256} />
                </UnstyledButton>
              ))}
            </Stack>
          </Document>
        </ScrollArea>
      )}
      <Paper
        ref={imageRef}
        pos="fixed"
        withBorder
        radius={0}
        top={canvasBox.y}
        left={canvasBox.x}
        style={{
          cursor: hoveringOverBox ? 'pointer' : 'crosshair',
          userSelect: 'none',
          WebkitUserSelect: 'none',
        }}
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
          <UnstyledButton
            onClick={() => onDeleteBox(hoveringOverBox.id)}
            style={{
              cursor: 'pointer',
              position: 'absolute',
              top: hoverBox.y,
              left: hoverBox.x,
              width: hoverBox.width,
              height: hoverBox.height,
              zIndex: CONFIG.layout.zIndex.hoverOverBox,
            }}
            variant="filled"
            color="red.5"
          >
            <Center>
              <IconTrash size={CONFIG.icon.size.sm} color="var(--mantine-color-red-5)" />
            </Center>
          </UnstyledButton>
        )}
      </Paper>
    </>
  );
};
