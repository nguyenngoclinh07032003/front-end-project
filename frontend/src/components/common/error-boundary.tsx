import { Component, ErrorInfo, ReactNode } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface Props {
  children: ReactNode;
  fallbackTitle?: string;
  fallbackMessage?: string;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center min-h-[300px] p-6 text-center rounded-xl border border-border/80 bg-card/60 m-4">
          <div className="size-12 rounded-full bg-destructive/10 text-destructive flex items-center justify-center mb-3">
            <AlertCircle className="size-6" />
          </div>
          <h3 className="text-base font-semibold text-foreground mb-1">
            {this.props.fallbackTitle || 'Đã xảy ra sự cố khi tải trang'}
          </h3>
          <p className="text-xs text-muted-foreground max-w-md mb-4">
            {this.props.fallbackMessage ||
              this.state.error?.message ||
              'Đã có lỗi không mong muốn xảy ra trong quá trình kết xuất dữ liệu.'}
          </p>
          <Button
            size="sm"
            variant="outline"
            onClick={this.handleReset}
            className="text-xs gap-1.5"
          >
            <RefreshCw className="size-3.5" />
            Thử tải lại
          </Button>
        </div>
      );
    }

    return this.props.children;
  }
}
