import { Container } from '@mantine/core';
import { pdfjs } from 'react-pdf';

import { MobileCanvas } from '@/components/editor/components/canvas/mobile';
import { DesktopMobileProps } from '@/components/editor/types';
import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString();

export const Mobile = ({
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
  // 从 containerProps 中排除自定义 props，避免传递到 DOM
  const safeContainerProps = Object.fromEntries(
    Object.entries(containerProps).filter(
      ([key]) => key !== 'sidebarWidth' && key !== 'pagesTrackWidth'
    )
  ) as Omit<typeof containerProps, 'sidebarWidth' | 'pagesTrackWidth'>;

  return (
    <Container px={0} fluid h="100%" {...safeContainerProps}>
    <MobileCanvas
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
      numberOfPages={numberOfPages}
      onPageChange={onPageChange}
    />
    </Container>
  );
};
