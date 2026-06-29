'use client';

import Lottie from 'lottie-react';
import { useEffect, useState, type CSSProperties, type HTMLAttributes } from 'react';
import logoAnimation from './logo.json';

type LogoProps = {
  width?: number;
  height?: number | string;
  /** 水平位移（像素），用于裁剪 Lottie 内部留白 */
  offsetX?: number;
  /** 宽高比 = 宽/高，用于只给高度时自动计算宽度 */
  ratio?: number;
  className?: string;
  style?: CSSProperties;
} & HTMLAttributes<HTMLDivElement>;

export const Logo = ({
  width,
  height = 32,
  offsetX = -6,
  ratio,
  className,
  style,
  ...rest
}: LogoProps) => {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // 优先使用 Lottie JSON 内置尺寸推导比例
  const intrinsicW = (logoAnimation as any)?.w as number | undefined;
  const intrinsicH = (logoAnimation as any)?.h as number | undefined;
  const effectiveRatio = ratio ?? (intrinsicW && intrinsicH ? intrinsicW / intrinsicH : 5.64);

  // 支持仅给 width 或仅给 height，自动按比例计算另一个维度
  const computedWidth =
    typeof width === 'number'
      ? width
      : typeof height === 'number'
      ? Math.round(height * effectiveRatio)
      : undefined;
  const computedHeight =
    typeof width === 'number'
      ? Math.round(width / effectiveRatio)
      : height;

  return (
    <div
      className={className}
      style={{
        display: 'inline-block',
        lineHeight: 0,
        width: (computedWidth as any) ?? 'auto',
        height: computedHeight as any,
        flexShrink: 0,
        overflow: 'hidden',
        ...(style || {}),
      }}
      {...rest}
    >
      {mounted ? (
        <div
          style={{
            width: '100%',
            height: '100%',
            transform: `translateX(${offsetX}px)`,
          }}
        >
          <Lottie
            animationData={logoAnimation}
            loop={false}
            autoplay
            rendererSettings={{ preserveAspectRatio: 'xMidYMid slice' }}
            style={{ width: '100%', height: '100%', display: 'block' }}
          />
        </div>
      ) : (
        <div style={{ width: '100%', height: '100%' }} aria-hidden="true" />
      )}
    </div>
);
};
