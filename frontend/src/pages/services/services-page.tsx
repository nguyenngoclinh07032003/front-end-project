import { useAuth } from '@/auth/context/auth-context';
import {
  Toolbar,
  ToolbarDescription,
  ToolbarHeading,
  ToolbarPageTitle,
} from '@/partials/common/toolbar';
import { useSearchParams } from 'react-router';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Container } from '@/components/common/container';
import { ServiceCategoriesTab } from './components/service-categories-tab';
import { ServicesTab } from './components/services-tab';

export function ServicesPage() {
  const { isAdmin, hasRole } = useAuth();
  const canManageCategories = isAdmin || hasRole('MANAGER');
  const [params, setParams] = useSearchParams();
  const tab =
    params.get('tab') === 'categories' && canManageCategories
      ? 'categories'
      : 'services';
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
        <TabsList variant="line" aria-label="Danh mục dịch vụ">
          <TabsTrigger value="services">Dịch vụ</TabsTrigger>
          {canManageCategories && (
            <TabsTrigger value="categories">Loại dịch vụ</TabsTrigger>
          )}
        </TabsList>
        <TabsContent value="services">
          <ServicesTab />
        </TabsContent>
        {canManageCategories && (
          <TabsContent value="categories">
            <ServiceCategoriesTab />
          </TabsContent>
        )}
      </Tabs>
    </Container>
  );
}
