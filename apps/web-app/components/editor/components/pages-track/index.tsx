'use client';

import { CONFIG } from '@/config';

import { Badge, Paper, ScrollArea, Stack, UnstyledButton } from '@mantine/core';
import clsx from 'clsx';
import { Document, Page, pdfjs } from 'react-pdf';
import { useEffect, useRef } from 'react';

import classes from './index.module.css';

import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString();

type PagesTrackProps = {
  file: File | string;
  numberOfPages: number;
  onPageChange: (page: number) => void;
  currentPageIndex: number;
  width: number;
  sidebarLeft?: number;
};

export const PagesTrack = ({
  file,
  numberOfPages,
  onPageChange,
  currentPageIndex,
  width,
  sidebarLeft = CONFIG.layout.sidebarWidth,
}: PagesTrackProps) => {
  // 计算预览页面的实际宽度
  // ScrollArea 的 px="md" 是 16px 的左右 padding
  // Paper 的边框：普通页面 1px，选中页面 4px，使用最大值 4px 确保所有页面都能完全显示
  const scrollAreaPadding = 16 * 2; // 左右 padding
  const maxBorderWidth = 4; // 选中页面的边框宽度
  const pageWidth = Math.max(80, width - scrollAreaPadding - maxBorderWidth * 2); // 最小 80px
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  // 直接操作 ScrollArea 内部的 viewport 来禁用水平滚动
  useEffect(() => {
    if (!scrollAreaRef.current) return;

    const disableHorizontalScroll = () => {
      // 查找所有可能的 viewport 元素
      const selectors = [
        '[data-radix-scroll-area-viewport]',
        '[data-slot="scroll-area-viewport"]',
        '.mantine-ScrollArea-viewport',
        '[class*="viewport"]',
      ];

      selectors.forEach((selector) => {
        const viewport = scrollAreaRef.current?.querySelector(selector) as HTMLElement | null;
        if (viewport) {
          // 只在值不同时才修改，避免触发 MutationObserver 循环
          if (viewport.style.overflowX !== 'hidden') {
            viewport.style.overflowX = 'hidden';
          }
          if (viewport.style.overflowY !== 'auto') {
            viewport.style.overflowY = 'auto';
          }
          if (viewport.style.width !== '100%') {
            viewport.style.width = '100%';
          }
          if (viewport.style.maxWidth !== '100%') {
            viewport.style.maxWidth = '100%';
          }
        }
      });

      // 也直接查找所有子元素并设置
      if (scrollAreaRef.current) {
        const allChildren = scrollAreaRef.current.querySelectorAll('*');
        allChildren.forEach((el) => {
          const htmlEl = el as HTMLElement | null;
          if (htmlEl?.style) {
            const currentOverflow = htmlEl.style.overflow;
            if (currentOverflow === 'auto' || currentOverflow === 'scroll') {
              // 只在值不同时才修改
              if (htmlEl.style.overflowX !== 'hidden') {
                htmlEl.style.overflowX = 'hidden';
              }
              if (htmlEl.style.overflowY !== 'auto') {
                htmlEl.style.overflowY = 'auto';
              }
            }
          }
        });
      }
    };

    // 立即执行
    disableHorizontalScroll();

    // 使用 MutationObserver 监听 DOM 变化，确保新添加的元素也被处理
    // 只监听 childList，不监听 attributes，避免循环
    const observer = new MutationObserver((mutations) => {
      // 只处理新增的节点，不处理属性变化
      const hasNewNodes = mutations.some((mutation) => mutation.addedNodes.length > 0);
      if (hasNewNodes) {
        disableHorizontalScroll();
      }
    });

    const currentRef = scrollAreaRef.current;
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
    if (currentRef) {
      observer.observe(currentRef, {
        childList: true,
        subtree: true,
        // 移除 attributes 监听，避免循环
      });
    }

    return () => {
      observer.disconnect();
    };
  }, [width]);

  return (
    <ScrollArea
      ref={scrollAreaRef}
      pos="fixed"
      top={CONFIG.layout.headerHeight}
      left={sidebarLeft}
      bottom={0}
      px="md"
      w={width}
      style={{
        overflowX: 'hidden',
        overflowY: 'auto',
        transition: 'left 0.3s ease',
      }}
    >
      <div style={{ width: '100%', overflowX: 'hidden' }}>
    <Document file={file}>
          <Stack align="center" gap="xl" py="lg" style={{ width: '100%' }}>
        {Array.from({ length: numberOfPages }).map((_, index) => (
              <UnstyledButton
                pos="relative"
                key={index}
                onClick={() => onPageChange(index)}
                style={{ width: '100%', display: 'flex', justifyContent: 'center' }}
              >
            <Paper
              withBorder
              radius="md"
              className={clsx({
                [classes.page]: index !== currentPageIndex,
                [classes.selectedPage]: index === currentPageIndex,
              })}
              style={{
                    overflow: 'hidden',
                    width: `${pageWidth}px`,
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
            >
                  <Page pageIndex={index} width={pageWidth} />
              <Badge
                className={clsx({
                  [classes.badge]: index !== currentPageIndex,
                  [classes.selectedBadge]: index === currentPageIndex,
                })}
                pos="absolute"
                bottom={8}
                right={8}
                size="sm"
                variant="filled"
              >
                {index + 1}
              </Badge>
            </Paper>
              </UnstyledButton>
        ))}
          </Stack>
    </Document>
      </div>
    </ScrollArea>
);
};
