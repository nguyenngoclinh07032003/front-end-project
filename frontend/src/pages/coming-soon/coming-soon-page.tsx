import { useNavigate } from 'react-router';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Construction, ArrowLeft } from 'lucide-react';

interface ComingSoonPageProps {
  title?: string;
  description?: string;
}

export function ComingSoonPage({
  title = 'Tính năng đang xây dựng',
  description = 'Tính năng này đang được phát triển theo lộ trình backend HRMSS và sẽ sẵn sàng trong các bản cập nhật tiếp theo.',
}: ComingSoonPageProps) {
  const navigate = useNavigate();

  return (
    <div className="container mx-auto p-4 md:p-8 flex items-center justify-center min-h-[60vh]">
      <Card className="max-w-md w-full text-center border-dashed border-2">
        <CardContent className="pt-8 pb-8 px-6 space-y-5">
          <div className="mx-auto size-16 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
            <Construction className="size-8" />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-bold tracking-tight text-foreground">
              {title}
            </h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {description}
            </p>
          </div>
          <div className="pt-2">
            <Button
              variant="outline"
              onClick={() => navigate(-1)}
              className="gap-2"
            >
              <ArrowLeft className="size-4" />
              Quay lại
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default ComingSoonPage;
