import { Container } from '@mantine/core';
import { pdfjs } from 'react-pdf';

import { Canvas } from '@/components/editor/components/canvas';
import { PagesTrack } from '@/components/editor/components/pages-track';
import { DesktopMobileProps } from '@/components/editor/types';
import { CONFIG } from '@/config';
import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString();

export const Desktop = ({
  file,
  handleMouseDown,
  handleMouseMove,
  handleMouseUp,
  draftBox,
  numberOfPages,
  imageRef,
  currentPageIndex,
  canvasBox,
  onPdfLoaded,
  hoveringOverBox,
  onDeleteBox,
  onDownload,
  onReset,
  onAnalyzeImage,
  isAnalyzing,
  fauxLoadingSampleImage,
  previewRedacted,
  onNextPage,
  onPreviousPage,
  togglePreviewRedacted,
  onPageChange,
  numberOfRedactions,
  pagesTrackWidth,
  sidebarWidth,
  ...containerProps
}: DesktopMobileProps) => {
  const actualSidebarWidth = sidebarWidth ?? CONFIG.layout.sidebarWidth;

  // 从 containerProps 中排除自定义 props，避免传递到 DOM
  const safeContainerProps = Object.fromEntries(
    Object.entries(containerProps).filter(
      ([key]) => key !== 'sidebarWidth' && key !== 'pagesTrackWidth'
    )
  ) as Omit<typeof containerProps, 'sidebarWidth' | 'pagesTrackWidth'>;

  return (
    <Container px={0} fluid {...safeContainerProps}>
      {/* 只有当 pagesTrackWidth 存在且 > 0 时才渲染 PagesTrack */}
      {numberOfPages > 1 && pagesTrackWidth !== undefined && pagesTrackWidth > 0 && (
      <PagesTrack
        file={file}
        numberOfPages={numberOfPages}
        onPageChange={onPageChange}
        currentPageIndex={currentPageIndex}
        width={pagesTrackWidth}
        sidebarLeft={actualSidebarWidth}
      />
    )}
    <Canvas
      pos="fixed"
      top={canvasBox.y}
      left={canvasBox.x}
      file={file}
      handleMouseDown={handleMouseDown}
      handleMouseMove={handleMouseMove}
      handleMouseUp={handleMouseUp}
      draftBox={draftBox}
      imageRef={imageRef}
      currentPageIndex={currentPageIndex}
      canvasBox={canvasBox}
      onPdfLoaded={onPdfLoaded}
      hoveringOverBox={hoveringOverBox}
      onDeleteBox={onDeleteBox}
    />
    </Container>
);
};
