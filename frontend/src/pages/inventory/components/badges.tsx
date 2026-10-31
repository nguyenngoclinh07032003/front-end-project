import { Badge } from '@/components/ui/badge';
import {
  IDENTITY_PROVIDER,
  IDENTITY_STATUS,
  ITEM_ORIGIN,
  ITEM_STATUS,
  PRODUCT_KIND,
} from '../constants';
import type {
  IdentityProvider,
  IdentityStatus,
  ItemOrigin,
  ItemStatus,
  ProductKind,
} from '../types';

const Dot = () => (
  <span className="size-1.5 shrink-0 rounded-full bg-current opacity-80" />
);

export function ItemStatusBadge({ status }: { status: ItemStatus }) {
  const meta = ITEM_STATUS[status];
  if (!meta) return <Badge variant="secondary">{status}</Badge>;
  return (
    <Badge variant={meta.tone} appearance="light" size="sm" className="gap-1.5">
      <Dot />
      {meta.label}
    </Badge>
  );
}

export function IdentityStatusBadge({ status }: { status: IdentityStatus }) {
  const meta = IDENTITY_STATUS[status];
  if (!meta) return <Badge variant="secondary">{status}</Badge>;
  return (
    <Badge variant={meta.tone} appearance="light" size="sm" className="gap-1.5">
      <Dot />
      {meta.label}
    </Badge>
  );
}

export function ProviderBadge({ provider }: { provider: IdentityProvider }) {
  const meta = IDENTITY_PROVIDER[provider];
  if (!meta) return <Badge variant="secondary">{provider}</Badge>;
  return (
    <Badge
      variant={meta.tone}
      appearance="outline"
      size="xs"
      title={meta.hint}
      className="font-medium"
    >
      {meta.label}
    </Badge>
  );
}

export function KindBadge({ kind }: { kind: ProductKind }) {
  const meta = PRODUCT_KIND[kind];
  if (!meta) return <Badge variant="secondary">{kind}</Badge>;
  return (
    <Badge variant={meta.tone} appearance="outline" size="sm">
      {meta.label}
    </Badge>
  );
}

export function OriginBadge({ origin }: { origin: ItemOrigin }) {
  const meta = ITEM_ORIGIN[origin];
  if (!meta) return <Badge variant="secondary">{origin}</Badge>;
  return (
    <Badge variant={meta.tone} appearance="ghost" size="xs">
      {meta.label}
    </Badge>
  );
}
