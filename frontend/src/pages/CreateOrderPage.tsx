import React, { useState } from 'react';
import { useQuery, useQueryClient } from 'react-query';
import { fetchProducts } from '../api';
import { ProductCard } from '../components/catalogue/ProductCard';
import { ProductDetailModal } from '../components/catalogue/ProductDetailModal';
import { CartPanel } from '../components/cart/CartPanel';
import { Search, RefreshCw, Loader2, AlertTriangle } from 'lucide-react';
import { clsx } from 'clsx';
import type { Product } from '../types';

const CreateOrderPage: React.FC = () => {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const { data: products = [], isLoading, isError, refetch, isFetching } = useQuery(
    'products',
    fetchProducts,
    { refetchInterval: 15000, refetchOnWindowFocus: false }
  );

  const categories = Array.from(new Set(products.map((p) => p.category).filter(Boolean))) as string[];

  const filtered = products.filter((p) => {
    const matchSearch =
      !search ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.sku.toLowerCase().includes(search.toLowerCase());
    const matchCategory = !categoryFilter || p.category === categoryFilter;
    return matchSearch && matchCategory;
  });

  const outOfStock = filtered.filter((p) => !p.in_stock);
  const inStock = filtered.filter((p) => p.in_stock);

  return (
    <div className="space-y-6 animate-slide-up">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-gray-200/80 pb-4 dark:border-gray-800">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-brand-500">
            Store Operations
          </p>
          <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-gray-900 dark:text-white">
            Product Catalogue
          </h1>
          <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">
            Click any product to inspect details, or add directly to your order bag.
          </p>
        </div>

        <button
          onClick={() => refetch()}
          className="flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-gray-700 transition-colors hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200"
          title="Refresh stock"
        >
          <RefreshCw size={13} className={isFetching ? 'animate-spin text-brand-500' : ''} />
          Sync Stock
        </button>
      </div>

      <div className="grid grid-cols-1 gap-7 lg:grid-cols-3">
        {/* Catalogue */}
        <div className="lg:col-span-2 space-y-5">
          {/* Search + Category Pills */}
          <div className="space-y-3">
            <div className="relative">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search by product name or SKU…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none transition-all focus:border-brand-400 focus:ring-2 focus:ring-brand-100 dark:border-gray-700 dark:bg-gray-900 dark:text-white dark:focus:ring-brand-900/30"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setCategoryFilter('')}
                className={clsx(
                  'rounded-full px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider transition-all',
                  categoryFilter === ''
                    ? 'bg-gray-900 text-white shadow-sm dark:bg-white dark:text-gray-900'
                    : 'border border-gray-200 bg-white text-gray-600 hover:border-gray-300 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300'
                )}
              >
                All ({products.length})
              </button>
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setCategoryFilter(cat)}
                  className={clsx(
                    'rounded-full px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider transition-all',
                    categoryFilter === cat
                      ? 'bg-brand-500 text-white shadow-sm'
                      : 'border border-gray-200 bg-white text-gray-600 hover:border-gray-300 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300'
                  )}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {isLoading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="animate-spin text-brand-500" size={32} />
            </div>
          ) : isError ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-red-200 bg-red-50/70 p-10 text-center dark:border-red-900/50 dark:bg-red-900/15">
              <AlertTriangle size={28} className="text-red-500" />
              <div>
                <p className="text-sm font-bold text-red-700 dark:text-red-300">
                  Unable to load product catalogue
                </p>
                <p className="mt-0.5 text-xs text-red-600/80 dark:text-red-400/80">
                  Make sure the backend API server is running on port 8000.
                </p>
              </div>
              <button
                onClick={() => refetch()}
                className="mt-1 flex items-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-red-700"
              >
                <RefreshCw size={13} />
                Retry
              </button>
            </div>
          ) : (
            <>
              {inStock.length > 0 && (
                <div>
                  <p className="mb-3 text-xs font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500">
                    In Stock ({inStock.length})
                  </p>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {inStock.map((p) => (
                      <ProductCard
                        key={p.id}
                        product={p}
                        onSelect={setSelectedProduct}
                      />
                    ))}
                  </div>
                </div>
              )}

              {outOfStock.length > 0 && (
                <div className="pt-2">
                  <p className="mb-3 flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-red-500">
                    <AlertTriangle size={13} />
                    Out of Stock ({outOfStock.length})
                  </p>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {outOfStock.map((p) => (
                      <ProductCard
                        key={p.id}
                        product={p}
                        onSelect={setSelectedProduct}
                      />
                    ))}
                  </div>
                </div>
              )}

              {filtered.length === 0 && (
                <div className="rounded-xl border border-dashed border-gray-200 bg-white py-16 text-center text-sm text-gray-400 dark:border-gray-800 dark:bg-gray-900">
                  No products match your search
                </div>
              )}
            </>
          )}
        </div>

        {/* Sticky Order Bag */}
        <div className="lg:sticky lg:top-20 lg:self-start">
          <CartPanel queryClient={qc} />
        </div>
      </div>

      {/* Product Detail Modal */}
      <ProductDetailModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
      />
    </div>
  );
};

export default CreateOrderPage;
