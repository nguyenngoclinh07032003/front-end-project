import { useSearchParams } from 'react-router';
import { useAuth } from '@/auth/context/auth-context';
import {
  Toolbar,
  ToolbarDescription,
  ToolbarHeading,
  ToolbarPageTitle,
} from '@/partials/common/toolbar';
import { BookOpen, Handshake, ShieldAlert } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Container } from '@/components/common/container';
import { CollaboratorOrderTable } from './components/collaborator-order-table';
import { CollaboratorTable } from './components/collaborator-table';

export const CollaboratorOrdersPage = () => {
  const { can, isAdmin, hasRole } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const canViewOrders = can('collaborator_orders:view') || isAdmin;
  const canViewCollaborators =
    can('collaborators:view') || hasRole('admin') || isAdmin;

  const rawTab = searchParams.get('tab');
  const currentTab: 'orders' | 'collaborators' =
    rawTab === 'collaborators' && canViewCollaborators
      ? 'collaborators'
      : canViewOrders
        ? 'orders'
        : 'collaborators';

  const handleTabChange = (val: string) => {
    const tab = val as 'orders' | 'collaborators';
    setSearchParams(
      (prev) => {
        const p = new URLSearchParams(prev);
        if (tab === 'collaborators') {
          p.set('tab', 'collaborators');
        } else {
          p.delete('tab');
        }
        return p;
      },
      { replace: true },
    );
  };

  if (!canViewOrders && !canViewCollaborators) {
    return (
      <Container width="fluid" className="flex flex-col gap-5 py-5">
        <Toolbar>
          <ToolbarHeading>
            <ToolbarPageTitle text="Collaborator Orders" />
            <ToolbarDescription>
              Manage Coursera orders referred by collaborators.
            </ToolbarDescription>
          </ToolbarHeading>
        </Toolbar>

        <Card className="border border-destructive/20 bg-destructive/5">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <ShieldAlert className="size-12 text-destructive mb-3" />
            <h3 className="text-base font-semibold text-foreground mb-1">
              Access Denied
            </h3>
            <p className="text-xs text-muted-foreground max-w-md">
              You do not have the required permission (<code>collaborator_orders:view</code> or <code>collaborators:view</code>) to view collaborator orders. Please contact an administrator for assistance.
            </p>
          </CardContent>
        </Card>
      </Container>
    );
  }

  return (
    <Container width="fluid" className="flex flex-col gap-5 py-5">
      <Toolbar>
        <ToolbarHeading>
          <ToolbarPageTitle text="Collaborator Orders" />
          <ToolbarDescription>
            Manage Coursera orders referred by collaborators, track learning progress, certificates, customer payment status, and partner directory.
          </ToolbarDescription>
        </ToolbarHeading>
      </Toolbar>

      {/* Two Tabs: Orders List & Collaborators */}
      {canViewCollaborators && canViewOrders ? (
        <Tabs
          value={currentTab}
          onValueChange={handleTabChange}
          className="w-full flex flex-col gap-4"
        >
          <TabsList variant="line" size="md" className="border-b border-border">
            <TabsTrigger
              value="orders"
              className="gap-2 text-xs font-semibold py-2.5 cursor-pointer"
            >
              <BookOpen className="size-4" />
              <span>Orders List</span>
            </TabsTrigger>
            <TabsTrigger
              value="collaborators"
              className="gap-2 text-xs font-semibold py-2.5 cursor-pointer"
            >
              <Handshake className="size-4" />
              <span>Collaborators</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="orders" className="m-0 focus-visible:outline-none">
            <CollaboratorOrderTable />
          </TabsContent>

          <TabsContent
            value="collaborators"
            className="m-0 focus-visible:outline-none"
          >
            <CollaboratorTable />
          </TabsContent>
        </Tabs>
      ) : canViewCollaborators ? (
        <CollaboratorTable />
      ) : (
        <CollaboratorOrderTable />
      )}
    </Container>
  );
};
