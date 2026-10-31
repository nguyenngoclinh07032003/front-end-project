import { useEffect, useMemo } from 'react';
import { Boxes, Construction, ExternalLink, Loader2, Store } from 'lucide-react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { cn } from '@/lib/utils';
import { Card, CardContent } from '@/components/ui/card';
import { useInventoryProducts } from '@/pages/inventory/api';
import { INVENTORY_PERMS, INVENTORY_ROUTES } from '@/pages/inventory/constants';
import { KindBadge } from '@/pages/inventory/components/badges';
import type { InventoryProduct } from '@/pages/inventory/types';
import { ProductManagementShell } from './components/product-management-shell';
import { GPT_PRODUCT_CODE, gptAccountRoute, productMgmtRoute } from './constants';
import { useGptAccounts } from './gp/api';
import { getSalesModule } from './registry';

/**
 * "Quản lý mặt hàng" — ONE standalone page for every product line.
 * NOT part of Kho hàng: no inventory sub-nav, own route `/product-management`.
 *
 * Tabs come from GET /inventory/products (sellable + active), never a
 * hardcoded list. Each tab renders the product's registered module, or
 * a placeholder if that product has no screen yet.
 */
export function ProductManagementPage() {
  const { productCode } = useParams();
  const [searchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const targetIdParam = searchParams.get('id');

  const navigate = useNavigate();
  const { data: products = [], isLoading } = useInventoryProducts();

  // Load GPT total count (meta.total from GET /inventory/gpt-plus) for the GP tab badge
  const { data: gptAccountsData } = useGptAccounts({ limit: 1 });
  const gptTotal = gptAccountsData?.meta?.total;

  const sellable = useMemo(
    () =>
      products
        .filter((p) => p.isSellable && p.isActive)
        .sort(
          (a, b) =>
            // Products with a ready screen first, then catalogue order
            Number(!!getSalesModule(b.code)) - Number(!!getSalesModule(a.code)) ||
            a.sortOrder - b.sortOrder,
        ),
    [products],
  );

  const current =
    sellable.find(
      (p) => p.code.toLowerCase() === productCode?.toLowerCase(),
    ) ?? null;

  // Handle redirect from ?tab=<target>&id=<targetId> or default to first product.
  useEffect(() => {
    if (isLoading || sellable.length === 0) return;

    if (tabParam) {
      const isGpt =
        tabParam === 'gpt-plus' ||
        tabParam.toLowerCase() === GPT_PRODUCT_CODE.toLowerCase();
      if (isGpt && targetIdParam) {
        navigate(gptAccountRoute(targetIdParam), { replace: true });
        return;
      }
      const matched = sellable.find(
        (p) =>
          p.code.toLowerCase() === tabParam.toLowerCase() ||
          (p.code.toUpperCase() === GPT_PRODUCT_CODE && tabParam === 'gpt-plus'),
      );
      if (matched) {
        navigate(productMgmtRoute(matched.code), { replace: true });
        return;
      }
    }

    if (!current) {
      navigate(productMgmtRoute(sellable[0].code), { replace: true });
    }
  }, [isLoading, sellable, current, tabParam, targetIdParam, navigate]);

  const module = getSalesModule(current?.code);

  return (
    <ProductManagementShell
      title={current ? `Quản lý mặt hàng · ${current.name}` : 'Quản lý mặt hàng'}
      description={
        module?.description ??
        'Quản lý chung cho mọi mặt hàng. Chọn mặt hàng ở thanh bên dưới.'
      }
      permission={INVENTORY_PERMS.view}
    >
      {isLoading ? (
        <div className="flex items-center justify-center gap-2 py-20 text-xs text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Đang tải danh mục mặt hàng…
        </div>
      ) : sellable.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center text-sm text-muted-foreground">
            Chưa có mặt hàng nào đang bán. Bật “Bán được” cho mặt hàng ở màn
            Danh mục mặt hàng.
          </CardContent>
        </Card>
      ) : (
        <>
          <ProductTabs
            products={sellable}
            activeCode={current?.code ?? null}
            gptTotal={gptTotal}
          />
          {current &&
            (module ? (
              // key → remount on product switch so filter state never leaks
              <module.Panel key={current.code.toLowerCase()} />
            ) : (
              <NoProductManagementScreen product={current} />
            ))}
        </>
      )}
    </ProductManagementShell>
  );
}

function ProductTabs({
  products,
  activeCode,
  gptTotal,
}: {
  products: InventoryProduct[];
  activeCode: string | null;
  gptTotal?: number;
}) {
  return (
    <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
      <Store className="mr-1 size-4 shrink-0 text-muted-foreground" />
      {products.map((p) => {
        const active = p.code.toLowerCase() === activeCode?.toLowerCase();
        const ready = !!getSalesModule(p.code);
        const isGpt = p.code.toUpperCase() === GPT_PRODUCT_CODE;

        return (
          <Link
            key={p.id}
            to={productMgmtRoute(p.code)}
            className={cn(
              'group inline-flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-all',
              active
                ? 'border-primary bg-primary text-primary-foreground shadow-sm shadow-primary/30'
                : ready
                  ? 'border-border bg-background text-foreground hover:border-primary/40 hover:text-primary'
                  : 'border-dashed border-border bg-transparent text-muted-foreground/80 hover:text-foreground',
            )}
            title={ready ? undefined : 'Chưa có phần quản lý riêng cho mặt hàng này'}
          >
            <span
              className={cn(
                'font-mono text-[10px] font-bold',
                active ? 'text-primary-foreground/80' : ready ? 'text-primary' : 'text-muted-foreground',
              )}
            >
              {p.code}
            </span>
            <span>{p.name}</span>
            {/* ⚠ Only show badge on tabs that are actually built (e.g. GPT PLUS with meta.total).
                Never show '0' on unbuilt tabs to avoid confusing users with 'no data' vs 'no feature'. */}
            {ready && isGpt && gptTotal !== undefined && (
              <span
                className={cn(
                  'rounded-full px-1.5 text-[10px] tabular-nums',
                  active ? 'bg-primary-foreground/20' : 'bg-muted',
                )}
              >
                {gptTotal}
              </span>
            )}
          </Link>
        );
      })}
    </div>
  );
}

function NoProductManagementScreen({ product }: { product: InventoryProduct }) {
  return (
    <Card className="border border-dashed border-border">
      <CardContent className="relative flex flex-col items-center gap-3 overflow-hidden py-16 text-center">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,var(--color-primary)_0%,transparent_60%)] opacity-[0.05]"
        />
        <div className="relative flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400/20 to-orange-500/20 ring-1 ring-amber-500/20">
          <Construction className="size-7 text-amber-600" />
        </div>
        <div className="relative space-y-1">
          <p className="text-base font-semibold text-foreground">
            Mặt hàng này chưa có phần quản lý riêng.
          </p>
          <div className="flex items-center justify-center gap-2">
            <span className="font-mono text-xs font-bold text-primary">
              {product.code}
            </span>
            <KindBadge kind={product.kind} />
          </div>
        </div>
        <p className="relative max-w-md text-xs leading-relaxed text-muted-foreground">
          Hàng đã nhập xem ở màn Nhập hàng.
        </p>
        <Link
          to={`${INVENTORY_ROUTES.items}?productId=${product.id}`}
          className="relative mt-2 inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-3 py-1.5 text-xs font-medium hover:border-primary/40 hover:text-primary"
        >
          <Boxes className="size-3.5" /> Xem hàng ở màn Nhập hàng
          <ExternalLink className="size-3" />
        </Link>
      </CardContent>
    </Card>
  );
}
