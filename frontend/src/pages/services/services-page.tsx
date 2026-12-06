import {
  Toolbar,
  ToolbarDescription,
  ToolbarHeading,
  ToolbarPageTitle,
} from '@/partials/common/toolbar';
import { FolderTree, Wrench } from 'lucide-react';
import { useSearchParams } from 'react-router';
import { usePermission } from '@/hooks/use-permission';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Container } from '@/components/common/container';
import { ServiceCategoriesTab } from './components/service-categories-tab';
import { ServicesTab } from './components/services-tab';

export function ServicesPage({
  defaultTab,
}: {
  defaultTab?: 'services' | 'categories';
} = {}) {
  const { canReadServices, canReadCategories } = usePermission();
  const [params, setParams] = useSearchParams();

  const rawTab = params.get('tab') || defaultTab;
  const tab =
    rawTab === 'categories' && canReadCategories
      ? 'categories'
      : canReadServices
        ? 'services'
        : 'categories';

  return (
    <Container width="fluid" className="flex flex-col gap-5 py-5">
      <Toolbar>
        <ToolbarHeading>
          <ToolbarPageTitle text="Danh mục Dịch vụ" />
          <ToolbarDescription>
            Xem và quản lý dịch vụ, loại dịch vụ và trạng thái cung cấp.
          </ToolbarDescription>
        </ToolbarHeading>
      </Toolbar>
      <Tabs
        value={tab}
        onValueChange={(value) =>
          setParams((previous) => {
            const next = new URLSearchParams(previous);
            if (value === 'services') next.delete('tab');
            else next.set('tab', value);
            return next;
          })
        }
        className="space-y-5"
      >
        <TabsList
          variant="line"
          aria-label="Danh mục dịch vụ"
          className="w-full justify-start gap-2 border-b border-border"
        >
          {canReadServices && (
            <TabsTrigger value="services" className="gap-2 text-xs">
              <Wrench className="size-4" />
              Dịch vụ
            </TabsTrigger>
          )}
          {canReadCategories && (
            <TabsTrigger value="categories" className="gap-2 text-xs">
              <FolderTree className="size-4" />
              Loại dịch vụ
            </TabsTrigger>
          )}
        </TabsList>
        {canReadServices && (
          <TabsContent value="services">
            <ServicesTab />
          </TabsContent>
        )}
        {canReadCategories && (
          <TabsContent value="categories">
            <ServiceCategoriesTab />
          </TabsContent>
        )}
      </Tabs>
    </Container>
  );
}
