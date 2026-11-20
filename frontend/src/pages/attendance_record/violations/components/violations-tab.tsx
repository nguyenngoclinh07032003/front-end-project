import { useState } from 'react';
import { useAuth } from '@/auth/context/auth-context';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Building2, Plus, User } from 'lucide-react';
import { ViolationsTable } from './violations-table';
import { ViolationFormDialog } from './violation-form-dialog';

export function ViolationsTab() {
  const { can } = useAuth();

  const canViewAll = can('violation.read');
  const canClockOwn = can('attendance.clock.own');
  const canManage = can('violation.manage');

  const [activeSubTab, setActiveSubTab] = useState<'company' | 'me'>(() =>
    canViewAll ? 'company' : 'me',
  );
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const hasMultipleScopes = canViewAll && canClockOwn;

  return (
    <div className="flex flex-col gap-4">
      {hasMultipleScopes ? (
        <Tabs
          value={activeSubTab}
          onValueChange={(val) => setActiveSubTab(val as 'company' | 'me')}
          className="w-full flex flex-col gap-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <TabsList variant="line" size="sm" className="border-b border-border">
              <TabsTrigger value="company" className="gap-2 text-xs font-semibold py-2">
                <Building2 className="size-3.5" />
                <span>Toàn công ty</span>
              </TabsTrigger>
              <TabsTrigger value="me" className="gap-2 text-xs font-semibold py-2">
                <User className="size-3.5" />
                <span>Vi phạm của tôi</span>
              </TabsTrigger>
            </TabsList>

            {canManage && activeSubTab === 'company' && (
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  onClick={() => setIsCreateOpen(true)}
                  className="gap-1.5 text-xs font-medium h-8"
                >
                  <Plus className="size-3.5" />
                  <span>Ghi vi phạm mới</span>
                </Button>
              </div>
            )}
          </div>

          <TabsContent value="company" className="m-0 focus-visible:outline-none">
            <ViolationsTable
              scope="all"
              onOpenCreate={() => setIsCreateOpen(true)}
              isActive={activeSubTab === 'company'}
            />
          </TabsContent>

          <TabsContent value="me" className="m-0 focus-visible:outline-none">
            <ViolationsTable
              scope="me"
              isActive={activeSubTab === 'me'}
            />
          </TabsContent>
        </Tabs>
      ) : canViewAll ? (
        <div className="flex flex-col gap-4">
          {canManage && (
            <div className="flex justify-end">
              <Button
                size="sm"
                onClick={() => setIsCreateOpen(true)}
                className="gap-1.5 text-xs font-medium h-8"
              >
                <Plus className="size-3.5" />
                <span>Ghi vi phạm mới</span>
              </Button>
            </div>
          )}
          <ViolationsTable
            scope="all"
            onOpenCreate={() => setIsCreateOpen(true)}
            isActive={true}
          />
        </div>
      ) : (
        <ViolationsTable
          scope="me"
          isActive={true}
        />
      )}

      {/* Global Create Dialog */}
      {canManage && (
        <ViolationFormDialog
          open={isCreateOpen}
          onOpenChange={setIsCreateOpen}
          violation={null}
        />
      )}
    </div>
  );
}
