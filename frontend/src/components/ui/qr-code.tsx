import React, { useMemo } from 'react';
import { renderSVG } from 'uqr';
import { cn } from '@/lib/utils';

export interface QRCodeProps extends React.HTMLAttributes<HTMLDivElement> {
  value: string;
  size?: number;
}

export function QRCode({ value, size = 180, className, ...props }: QRCodeProps) {
  const svgContent = useMemo(() => {
    if (!value) return '';
    try {
      return renderSVG(value);
    } catch (err) {
      console.error('Failed to generate QR code SVG:', err);
      return '';
    }
  }, [value]);

  return (
    <div
      className={cn('inline-flex items-center justify-center overflow-hidden rounded-lg bg-white p-2.5 shadow-xs', className)}
      style={{ width: size, height: size }}
      dangerouslySetInnerHTML={{ __html: svgContent }}
      {...props}
    />
  );
}
