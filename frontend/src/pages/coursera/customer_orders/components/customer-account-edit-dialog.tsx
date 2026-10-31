import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { useUpdateCustomerAccount } from '../api';
import { AlertTriangle, Eye, EyeOff, Loader2, Lock, Save, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { CourseraAccount, UpdateCustomerAccountDto } from '../types';
import {
  updateCustomerAccountSchema,
  UpdateCustomerAccountFormValues,
} from '../schemas';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  account: CourseraAccount | null;
  onSuccess?: () => void;
}

export function CustomerAccountEditDialog({
  open,
  onOpenChange,
  account,
  onSuccess,
}: Props) {
  const { mutateAsync: updateAccount } = useUpdateCustomerAccount();
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const orderCount = account?.orderCount || 0;

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<UpdateCustomerAccountFormValues>({
    resolver: zodResolver(updateCustomerAccountSchema) as any,
    defaultValues: {
      customerName: '',
      courseraAccount: '',
      passwordAction: 'keep',
      password: '',
      note: '',
    },
  });

  const watchedPasswordAction = watch('passwordAction');

  useEffect(() => {
    if (open && account) {
      reset({
        customerName: account.customerName || '',
        courseraAccount: account.courseraAccount || '',
        passwordAction: 'keep',
        password: '',
        note: account.note || '',
      });
      setShowPassword(false);
      setErrorMsg('');
    }
  }, [open, account, reset]);

  const onSubmit = async (values: UpdateCustomerAccountFormValues) => {
    if (!account) return;
    setErrorMsg('');

    try {
      const patchDto: UpdateCustomerAccountDto = {};

      if (values.customerName.trim() !== account.customerName) {
        patchDto.customerName = values.customerName.trim();
      }

      if (values.courseraAccount.trim() !== account.courseraAccount) {
        patchDto.courseraAccount = values.courseraAccount.trim();
      }

      const currentNote = values.note?.trim() || null;
      if (currentNote !== (account.note || null)) {
        patchDto.note = currentNote || undefined;
      }

      // Handle password per Section 3.4
      if (values.passwordAction === 'change' && values.password?.trim()) {
        patchDto.password = values.password.trim();
      } else if (values.passwordAction === 'delete') {
        patchDto.password = null; // null deletes stored password
      }

      if (Object.keys(patchDto).length === 0) {
        toast.info('No changes to save.');
        onOpenChange(false);
        return;
      }

      await updateAccount({ id: account.id, dto: patchDto });
      toast.success(
        values.passwordAction === 'change'
          ? `Updated account and changed password for ${orderCount} order(s).`
          : 'Account details updated successfully.',
      );
      onSuccess?.();
      onOpenChange(false);
    } catch (err: any) {
      const code = err?.response?.data?.code;
      const msg = err?.response?.data?.message;

      if (code === 'ACCOUNT_NOTHING_TO_UPDATE') {
        toast.info('No fields to update.');
        onOpenChange(false);
      } else if (code === 'DUPLICATE_RESOURCE') {
        setErrorMsg('This account email already exists in the system.');
      } else {
        setErrorMsg(msg || 'An error occurred while updating the account.');
      }
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-foreground">
            <User className="size-5 text-primary" />
            <span>Edit Account #{account?.id}</span>
          </DialogTitle>
          <DialogDescription>
            Update customer name, email, and Coursera password. Changes will sync across all courses for this customer.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)}>
          <DialogBody className="space-y-4 py-2 text-xs">
            {errorMsg && (
              <div className="flex items-center gap-2 p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-xs text-destructive">
                <AlertTriangle className="size-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Row 1: Name & Email */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="acc-name" className="text-xs font-semibold">
                  Customer Name <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="acc-name"
                  {...register('customerName')}
                  placeholder="e.g. John Doe"
                  className={`h-9 text-xs ${
                    errors.customerName ? 'border-destructive' : ''
                  }`}
                  disabled={isSubmitting}
                />
                {errors.customerName && (
                  <span className="text-[11px] text-destructive">
                    {errors.customerName.message}
                  </span>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="acc-email" className="text-xs font-semibold">
                  Coursera Account (Email) <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="acc-email"
                  {...register('courseraAccount')}
                  placeholder="e.g. johndoe@gmail.com"
                  className={`font-mono h-9 text-xs ${
                    errors.courseraAccount ? 'border-destructive' : ''
                  }`}
                  disabled={isSubmitting}
                />
                {errors.courseraAccount && (
                  <span className="text-[11px] text-destructive">
                    {errors.courseraAccount.message}
                  </span>
                )}
              </div>
            </div>

            {/* Password Management with explicit Order Count warning */}
            <div className="p-3.5 rounded-xl bg-muted/20 border border-border space-y-3">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-semibold flex items-center gap-1.5">
                  <Lock className="size-3.5 text-primary" />
                  Account Password
                </Label>
                <div className="flex items-center gap-1.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setValue('passwordAction', 'keep')}
                    className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${
                      watchedPasswordAction === 'keep'
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted hover:bg-muted/80 text-muted-foreground'
                    }`}
                  >
                    Keep
                  </button>
                  <button
                    type="button"
                    onClick={() => setValue('passwordAction', 'change')}
                    className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${
                      watchedPasswordAction === 'change'
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted hover:bg-muted/80 text-muted-foreground'
                    }`}
                  >
                    Change Password
                  </button>
                  <button
                    type="button"
                    onClick={() => setValue('passwordAction', 'delete')}
                    className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${
                      watchedPasswordAction === 'delete'
                        ? 'bg-destructive text-destructive-foreground'
                        : 'bg-muted hover:bg-muted/80 text-muted-foreground'
                    }`}
                  >
                    Delete Password
                  </button>
                </div>
              </div>

              {watchedPasswordAction === 'keep' && (
                <p className="text-[11px] text-muted-foreground italic">
                  Saved password is kept unchanged. Check status remains unchanged.
                </p>
              )}

              {watchedPasswordAction === 'change' && (
                <div className="space-y-2.5">
                  {/* Section 3.4 Mandatory Warning */}
                  <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-start gap-2 text-amber-700 dark:text-amber-300 text-xs">
                    <AlertTriangle className="size-4 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold">
                        Shared Password Change Warning
                      </p>
                      <p className="text-[11px] mt-0.5 leading-relaxed">
                        This password is currently used for <strong>{orderCount} order(s)</strong>. Changing it will apply to all {orderCount} order(s) of this customer.
                        System will reset check status to <em>Unverified</em>.
                      </p>
                    </div>
                  </div>

                  <div className="relative">
                    <Input
                      type={showPassword ? 'text' : 'password'}
                      {...register('password')}
                      placeholder="Enter new account password..."
                      className={`font-mono h-9 text-xs pr-9 ${
                        errors.password ? 'border-destructive' : ''
                      }`}
                      disabled={isSubmitting}
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      title={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? (
                        <EyeOff className="size-4" />
                      ) : (
                        <Eye className="size-4" />
                      )}
                    </button>
                  </div>
                  {errors.password && (
                    <span className="text-[11px] text-destructive">
                      {errors.password.message}
                    </span>
                  )}
                </div>
              )}

              {watchedPasswordAction === 'delete' && (
                <div className="p-2.5 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-start gap-2">
                  <AlertTriangle className="size-4 shrink-0 mt-0.5" />
                  <p className="text-[11px] leading-relaxed">
                    Saved password will be permanently deleted from the system for all <strong>{orderCount} order(s)</strong>.
                  </p>
                </div>
              )}
            </div>

            {/* Note */}
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="acc-note" className="text-xs font-semibold">
                Account Note
              </Label>
              <Textarea
                id="acc-note"
                {...register('note')}
                placeholder="Notes about customer, account..."
                className="text-xs min-h-[60px] resize-none"
                disabled={isSubmitting}
              />
            </div>
          </DialogBody>

          <DialogFooter className="flex gap-2 pt-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting} className="gap-1.5">
              {isSubmitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Save className="size-4" />
                  <span>Save Changes</span>
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
