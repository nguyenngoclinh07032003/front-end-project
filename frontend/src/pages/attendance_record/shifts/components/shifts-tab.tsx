import { useState } from 'react';
import { CalendarClock, Clock } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { TeamSchedulePage } from '@/pages/schedule';
import { ShiftTable } from './shift-table';

export function ShiftsTab() {
  const [activeSubTab, setActiveSubTab] = useState<'technician_schedule' | 'catalog'>(
    'technician_schedule',
  );

  return (
    <div className="flex flex-col gap-4">
      <Tabs
        value={activeSubTab}
        onValueChange={(val) => setActiveSubTab(val as 'technician_schedule' | 'catalog')}
        className="w-full"
      >
        <div className="flex items-center justify-between pb-1">
          <TabsList className="bg-muted/60 p-1">
            <TabsTrigger
              value="technician_schedule"
              className="gap-2 text-xs font-medium data-[state=active]:bg-background data-[state=active]:shadow-xs"
            >
              <CalendarClock className="size-3.5" />
              Lịch ca thợ theo ngày
            </TabsTrigger>
            <TabsTrigger
              value="catalog"
              className="gap-2 text-xs font-medium data-[state=active]:bg-background data-[state=active]:shadow-xs"
            >
              <Clock className="size-3.5" />
              Danh mục ca mẫu
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="technician_schedule" className="m-0 pt-2 focus-visible:outline-none">
          <TeamSchedulePage standalone={false} />
        </TabsContent>

        <TabsContent value="catalog" className="m-0 pt-2 focus-visible:outline-none">
          <ShiftTable />
        </TabsContent>
      </Tabs>
    </div>
  );
}
