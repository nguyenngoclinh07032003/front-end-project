import { useSearchParams } from 'react-router';
import { Container } from '@/components/common/container';
import {
  Toolbar,
  ToolbarDescription,
  ToolbarHeading,
  ToolbarPageTitle,
} from '@/partials/common/toolbar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { HandCoins, BadgeDollarSign } from 'lucide-react';
import { HandoversPage } from '@/pages/handovers/handovers-page';
import { ReceivablesPage } from '@/pages/receivables/receivables-page';

interface PaymentsPageProps {
  defaultTab?: 'handovers' | 'receivables';
}

export function PaymentsPage({ defaultTab = 'handovers' }: PaymentsPageProps = {}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const currentTab = searchParams.get('tab') || defaultTab;

  const handleTabChange = (val: string) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (val === 'handovers') {
          next.delete('tab');
        } else {
          next.set('tab', val);
        }
        return next;
      },
      { replace: true },
    );
  };

  return (
    <Container width="fluid" className="flex flex-col gap-5 py-5">
      <Toolbar>
        <ToolbarHeading>
          <ToolbarPageTitle text="Quản lý thanh toán" />
          <ToolbarDescription>
            Đối soát tiếp nhận bàn giao tiền mặt từ kỹ thuật viên hiện trường và theo dõi thu hồi công nợ dịch vụ.
          </ToolbarDescription>
        </ToolbarHeading>
      </Toolbar>

      <Tabs
        value={currentTab === 'receivables' ? 'receivables' : 'handovers'}
        onValueChange={handleTabChange}
        className="space-y-4"
      >
        <TabsList variant="line" className="border-b border-border w-full justify-start gap-2">
          <TabsTrigger value="handovers" className="gap-2 text-xs">
            <HandCoins className="size-4" />
            Bàn giao tiền mặt thợ thu
          </TabsTrigger>
          <TabsTrigger value="receivables" className="gap-2 text-xs">
            <BadgeDollarSign className="size-4" />
            Quản lý công nợ
          </TabsTrigger>
        </TabsList>

        <TabsContent value="handovers" className="m-0 focus-visible:outline-none">
          <HandoversPage embedded={true} />
        </TabsContent>

        <TabsContent value="receivables" className="m-0 focus-visible:outline-none">
          <ReceivablesPage embedded={true} />
        </TabsContent>
      </Tabs>
    </Container>
  );
}
