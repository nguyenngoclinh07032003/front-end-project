import {
  AlertTriangle,
  CheckCircle2,
  KeyRound,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  accountEmail: string;
  orderCount: number;
  onUseExistingPassword: () => void;
  onUpdatePasswordForAll: () => void;
  isProcessing: boolean;
}

export function AccountPasswordMismatchDialog({
  open,
  onOpenChange,
  accountEmail,
  orderCount,
  onUseExistingPassword,
  onUpdatePasswordForAll,
  isProcessing,
}: Props) {
  return (
    <Dialog
      open={open}
      onOpenChange={(val) => !isProcessing && onOpenChange(val)}
    >
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="size-11 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center mb-1">
            <AlertTriangle className="size-5" />
          </div>
          <DialogTitle className="text-base text-foreground">
            Different Password Detected
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground leading-relaxed">
            Account{' '}
            <strong className="font-mono text-foreground">{accountEmail}</strong>{' '}
            already exists in the system with a different password, currently applied to{' '}
            <strong className="text-foreground font-semibold">
              {orderCount} order(s)
            </strong>
            .
          </DialogDescription>
        </DialogHeader>

        <DialogBody className="space-y-3 py-2 text-xs">
          <div className="p-3 rounded-lg bg-muted/40 border border-border text-muted-foreground text-[11px] leading-relaxed">
            The system does not automatically overwrite passwords as this may interrupt the customer's learning progress in other courses. Please choose how to proceed:
          </div>

          <div className="flex flex-col gap-2.5">
            {/* Option 1 */}
            <div className="p-3 rounded-xl border border-border hover:border-primary/50 bg-card hover:bg-muted/30 transition-all flex items-start gap-3 text-left">
              <div className="size-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0 mt-0.5">
                <CheckCircle2 className="size-4" />
              </div>
              <div className="flex-1">
                <p className="font-semibold text-foreground text-xs">
                  1. Use saved password
                </p>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  Create this order using the customer's existing Coursera password already stored in the system.
                </p>
              </div>
            </div>

            {/* Option 2 */}
            <div className="p-3 rounded-xl border border-amber-500/30 bg-amber-500/5 hover:bg-amber-500/10 transition-all flex items-start gap-3 text-left">
              <div className="size-8 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
                <RefreshCw className="size-4" />
              </div>
              <div className="flex-1">
                <p className="font-semibold text-amber-700 dark:text-amber-300 text-xs">
                  2. Update new password for all {orderCount} orders
                </p>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  Update the account password to the newly entered password, synced across all orders of this customer (including direct orders).
                </p>
              </div>
            </div>
          </div>
        </DialogBody>

        <DialogFooter className="flex flex-col sm:flex-row gap-2 pt-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onUseExistingPassword}
            disabled={isProcessing}
            className="w-full sm:w-auto text-xs h-9 gap-1.5"
          >
            {isProcessing ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <KeyRound className="size-3.5" />
            )}
            <span>Use Saved Password</span>
          </Button>

          <Button
            type="button"
            size="sm"
            onClick={onUpdatePasswordForAll}
            disabled={isProcessing}
            className="w-full sm:w-auto text-xs h-9 gap-1.5 bg-amber-600 hover:bg-amber-700 text-white"
          >
            {isProcessing ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <RefreshCw className="size-3.5" />
            )}
            <span>Update All {orderCount} Orders</span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
