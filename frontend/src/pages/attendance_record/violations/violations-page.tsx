import { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { Container } from '@/components/common/container';
import {
  Toolbar,
  ToolbarHeading,
  ToolbarPageTitle,
  ToolbarDescription,
} from '@/partials/common/toolbar';
import { useAuth } from '@/auth/context/auth-context';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Building2, Plus, User } from 'lucide-react';
import { ViolationsTable } from './components/violations-table';
import { ViolationFormDialog } from './components/violation-form-dialog';

export type ViolationTab = 'company' | 'me';

/**
 * "Vi phạm" — mounted at `/violations`.
 * Unified page providing:
 * 1. "Toàn công ty" (`company`): requires `violation.read`.
 * 2. "Vi phạm của tôi" (`me`): requires `attendance.clock.own`.
 */
export function ViolationsPage() {
  const { can } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const canViewAll = can('violation.read');
  const canClockOwn = can('attendance.clock.own');
  const canManage = can('violation.manage');

  const availableTabs = useMemo(() => {
    const tabs: { id: ViolationTab; label: string; icon: typeof Building2 }[] = [];
    if (canViewAll) {
      tabs.push({ id: 'company', label: 'Toàn công ty', icon: Building2 });
    }
    if (canClockOwn) {
      tabs.push({ id: 'me', label: 'Vi phạm của tôi', icon: User });
    }
    return tabs;
  }, [canViewAll, canClockOwn]);

  const paramTab = searchParams.get('tab');

  const getValidTab = (requested: string | null): ViolationTab => {
    if (requested && availableTabs.some((t) => t.id === requested)) {
      return requested as ViolationTab;
    }
    return availableTabs[0]?.id || 'me';
  };

  const [activeTab, setActiveTab] = useState<ViolationTab>(() => getValidTab(paramTab));

  useEffect(() => {
    const valid = getValidTab(paramTab);
    setActiveTab(valid);
  }, [paramTab, availableTabs]);

  const handleTabChange = (val: string) => {
    const nextTab = val as ViolationTab;
    setActiveTab(nextTab);
    setSearchParams((prev) => {
      const p = new URLSearchParams(prev);
      p.set('tab', nextTab);
      return p;
    });
  };

  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const pageTitle =
    activeTab === 'company'
      ? 'Vi phạm toàn công ty'
      : 'Vi phạm cá nhân';

  const pageDescription =
    activeTab === 'company'
      ? 'Theo dõi biên bản kỷ luật, tiền phạt và các vi phạm quy chế chấm công của nhân sự.'
      : 'Theo dõi chi tiết các biên bản ghi nhận vi phạm và tiền phạt của bạn trong các kỳ lương.';

  return (
    <Container width="fluid" className="flex flex-col gap-5 py-5">
      <Toolbar>
        <ToolbarHeading>
          <ToolbarPageTitle text={pageTitle} />
          <ToolbarDescription>{pageDescription}</ToolbarDescription>
        </ToolbarHeading>

        {/* Create Violation Action in Toolbar */}
        {canManage && activeTab === 'company' && (
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              onClick={() => setIsCreateOpen(true)}
              className="gap-1.5 text-xs font-medium"
            >
              <Plus className="size-3.5" />
              <span>Ghi vi phạm mới</span>
            </Button>
          </div>
        )}
      </Toolbar>

      {/* Tabs list if multiple tabs available */}
      {availableTabs.length > 1 ? (
        <Tabs
          value={activeTab}
          onValueChange={handleTabChange}
          className="w-full flex flex-col gap-4"
        >
          <TabsList variant="line" size="md" className="border-b border-border">
            {availableTabs.map((tab) => {
              const IconComp = tab.icon;
              return (
                <TabsTrigger
                  key={tab.id}
                  value={tab.id}
                  className="gap-2 text-xs font-semibold py-2.5"
                >
                  <IconComp className="size-4" />
                  <span>{tab.label}</span>
                </TabsTrigger>
              );
            })}
          </TabsList>

          {canViewAll && (
            <TabsContent value="company" className="m-0 focus-visible:outline-none">
              <ViolationsTable
                scope="all"
                onOpenCreate={() => setIsCreateOpen(true)}
                isActive={activeTab === 'company'}
              />
            </TabsContent>
          )}

          {canClockOwn && (
            <TabsContent value="me" className="m-0 focus-visible:outline-none">
              <ViolationsTable
                scope="me"
                isActive={activeTab === 'me'}
              />
            </TabsContent>
          )}
        </Tabs>
      ) : availableTabs.length === 1 ? (
        availableTabs[0].id === 'company' ? (
          <ViolationsTable
            scope="all"
            onOpenCreate={() => setIsCreateOpen(true)}
            isActive={true}
          />
        ) : (
          <ViolationsTable
            scope="me"
            isActive={true}
          />
        )
      ) : null}

      {/* Global Create Dialog */}
      {canManage && (
        <ViolationFormDialog
          open={isCreateOpen}
          onOpenChange={setIsCreateOpen}
          violation={null}
        />
      )}
    </Container>
  );
}
