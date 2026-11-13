import { AlertTriangle, Clock, MapPin, XCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { ScheduleConflict } from '../types/dispatch.types';

interface ConflictWarningBadgeProps {
  conflicts: ScheduleConflict[];
  showDetails?: boolean;
}

export function ConflictWarningBadge({
  conflicts,
  showDetails = false,
}: ConflictWarningBadgeProps) {
  if (!conflicts || conflicts.length === 0) return null;

  const hasError = conflicts.some((c) => c.severity === 'ERROR');
  const errorCount = conflicts.filter((c) => c.severity === 'ERROR').length;
  const warningCount = conflicts.filter((c) => c.severity === 'WARNING').length;

  if (!showDetails) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <Badge
            variant="outline"
            className={`cursor-pointer gap-1 text-xs font-medium ${
              hasError
                ? 'border-destructive/30 bg-destructive/10 text-destructive'
                : 'border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400'
            }`}
          >
            {hasError ? (
              <XCircle className="size-3 shrink-0" />
            ) : (
              <AlertTriangle className="size-3 shrink-0" />
            )}
            {hasError ? `${errorCount} Xung đột` : `${warningCount} Cảnh báo`}
          </Badge>
        </TooltipTrigger>
        <TooltipContent side="top" className="max-w-xs space-y-1.5 p-2.5">
          {conflicts.map((c, i) => (
            <div key={i} className="text-xs">
              <span className="font-semibold text-foreground">
                {c.message}
              </span>
              {c.details && (
                <p className="text-muted-foreground">{c.details}</p>
              )}
            </div>
          ))}
        </TooltipContent>
      </Tooltip>
    );
  }

  // Render full alert list
  return (
    <div className="space-y-2">
      {conflicts.map((c, idx) => {
        const isErr = c.severity === 'ERROR';
        return (
          <div
            key={idx}
            className={`flex items-start gap-2.5 rounded-lg border p-2.5 text-xs ${
              isErr
                ? 'border-destructive/20 bg-destructive/5 text-destructive'
                : 'border-amber-500/20 bg-amber-500/5 text-amber-800 dark:text-amber-300'
            }`}
          >
            {c.type === 'TIME_OVERLAP' && (
              <Clock className="size-4 shrink-0 mt-0.5 text-destructive" />
            )}
            {c.type === 'TRAVEL_BUFFER' && (
              <MapPin className="size-4 shrink-0 mt-0.5 text-amber-600" />
            )}
            {c.type !== 'TIME_OVERLAP' && c.type !== 'TRAVEL_BUFFER' && (
              <AlertTriangle className="size-4 shrink-0 mt-0.5" />
            )}
            <div className="flex-1">
              <div className="font-semibold">{c.message}</div>
              {c.details && (
                <div className="mt-0.5 text-muted-foreground">{c.details}</div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

