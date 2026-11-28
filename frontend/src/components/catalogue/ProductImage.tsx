import React, { useState, useEffect } from 'react';
import { Package } from 'lucide-react';
import { clsx } from 'clsx';
import type { Product } from '../../types';

interface ProductImageProps {
  product: Product;
  className?: string;
  iconSize?: number;
}

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

export const ProductImage: React.FC<ProductImageProps> = ({
  product,
  className = 'h-full w-full object-cover',
  iconSize = 28,
}) => {
  const rawUrl = product.image_url;
  const resolvedSrc = rawUrl
    ? rawUrl.startsWith('http')
      ? rawUrl
      : `${API_BASE}${rawUrl}`
    : null;

  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [resolvedSrc]);

  if (!resolvedSrc || failed) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-4 text-center select-none">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-dashed border-gray-300/90 bg-white/85 text-gray-400 shadow-sm dark:border-gray-600 dark:bg-gray-800/80">
          <Package size={iconSize} strokeWidth={1.5} />
        </div>
        <span className="font-mono text-[11px] font-medium tracking-wide text-gray-400 dark:text-gray-500">
          {product.sku}
        </span>
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={product.name}
      onError={() => setFailed(true)}
      className={clsx(className)}
      loading="lazy"
    />
  );
};
