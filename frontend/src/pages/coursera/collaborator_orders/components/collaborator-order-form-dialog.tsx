import { useEffect, useState } from 'react';
import { useAuth } from '@/auth/context/auth-context';
import {
  AlertCircle,
  BookOpen,
  ExternalLink,
  Eye,
  EyeOff,
  Handshake,
  Info,
  Loader2,
  Lock,
  Plus,
  Save,
  User,
} from 'lucide-react';
import { toast } from 'sonner';
import { Link } from 'react-router';
import { useUserOptions } from '@/hooks/use-user-options';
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
import { Input } from '@/components/ui/input';
import { QuickMoneyInput } from '@/components/ui/quick-money-input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import {
  CollaboratorOption,
  CollaboratorOrderItem,
  CourseraAccount,
  CreateCollaboratorOrderDto,
  formatCurrencyVND,
  SubjectOption,
  UpdateCollaboratorOrderDto,
} from '../types';
import {
  useActiveCollaboratorOptions,
  useCreateCollaboratorOrder,
  useUpdateCollaboratorOrder,
} from '../api';
import { useSubjectOptions } from '@/pages/coursera/subjects/api';
import {
  useCustomerAccountOptions,
  useUpdateCustomerAccount,
} from '@/pages/coursera/customer_orders/api';
import { AccountPasswordMismatchDialog } from './account-password-mismatch-dialog';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  order: CollaboratorOrderItem | null; // null = Create Mode, object = Edit Mode
  defaultCollaboratorId?: number | null;
  onSuccess?: (savedOrder?: CollaboratorOrderItem) => void;
}

export function CollaboratorOrderFormDialog({
  open,
  onOpenChange,
  order,
  defaultCollaboratorId,
  onSuccess,
}: Props) {
  const isEditMode = Boolean(order);
  const { can, isAdmin } = useAuth();
  const canViewUsers = can('users:view') || isAdmin;
  const canViewCollaborators = can('collaborators:view') || isAdmin;
  const canManageCollaborators = can('collaborators:manage') || isAdmin;

  // Form states
  const [collaboratorId, setCollaboratorId] = useState<string>('');
  const [accountMode, setAccountMode] = useState<'new' | 'existing'>('new');
  const [selectedAccountId, setSelectedAccountId] = useState<string>('');
  const [customerName, setCustomerName] = useState('');
  const [courseraAccount, setCourseraAccount] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [courseId, setCourseId] = useState<string>('');
  const [priceInput, setPriceInput] = useState<string>('0');
  const [assignedUserId, setAssignedUserId] = useState<string>('none');
  const [isCompleted, setIsCompleted] = useState(false);
  const [hasCertificate, setHasCertificate] = useState(false);
  const [isPaid, setIsPaid] = useState(false);
  const [note, setNote] = useState('');

  // Validation & Error states
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [generalError, setGeneralError] = useState('');
  const [collaboratorError, setCollaboratorError] = useState('');

  // Password mismatch dialog state
  const [mismatchDialogOpen, setMismatchDialogOpen] = useState(false);
  const [mismatchDetails, setMismatchDetails] = useState<{
    accountId: number;
    orderCount: number;
  } | null>(null);
  const [isResolvingMismatch, setIsResolvingMismatch] = useState(false);

  const { mutateAsync: createOrder } = useCreateCollaboratorOrder();
  const { mutateAsync: updateOrder } = useUpdateCollaboratorOrder();
  const { mutateAsync: updateCustomerAccount } = useUpdateCustomerAccount();

  // Fetch collaborators (only active ones for create/dropdown)
  const {
    data: collaboratorsData,
    isLoading: isLoadingCollaborators,
    error: collaboratorFetchError,
  } = useActiveCollaboratorOptions({ enabled: open && canViewCollaborators });

  const collaborators: CollaboratorOption[] = Array.isArray(collaboratorsData)
    ? collaboratorsData
    : (collaboratorsData as any)?.items ||
      (collaboratorsData as any)?.data ||
      [];

  // Fetch subjects for course dropdown
  const { subjects: subjectOptions, isLoading: isLoadingSubjects } =
    useSubjectOptions({ enabled: open });

  const subjects: SubjectOption[] = subjectOptions;

  // Fetch users for assignee dropdown
  const { users: assignees } = useUserOptions({
    enabled: open && canViewUsers,
  });

  // Fetch existing customer accounts for "existing" mode selection
  const { data: accountsData } = useCustomerAccountOptions({
    enabled: open && !isEditMode && accountMode === 'existing',
  });

  const existingAccounts: CourseraAccount[] = accountsData?.items || [];

  // Reset or Populate form on open
  useEffect(() => {
    if (open) {
      setFieldErrors({});
      setGeneralError('');
      setCollaboratorError('');
      setShowPassword(false);
      setMismatchDialogOpen(false);
      setMismatchDetails(null);

      if (order) {
        // EDIT MODE
        setCollaboratorId(
          order.collaboratorId
            ? String(order.collaboratorId)
            : order.collaborator?.id
              ? String(order.collaborator.id)
              : '',
        );
        setCourseId(order.courseId ? String(order.courseId) : '');
        const rawPrice = order.price
          ? String(Math.round(Number(order.price)))
          : '0';
        setPriceInput(rawPrice);
        setAssignedUserId(
          order.assignedUserId ? String(order.assignedUserId) : 'none',
        );
        setIsCompleted(order.isCompleted || false);
        setHasCertificate(order.hasCertificate || false);
        setIsPaid(order.isPaid || false);
        setNote(order.note || '');
      } else {
        // CREATE MODE
        setCollaboratorId(
          defaultCollaboratorId ? String(defaultCollaboratorId) : '',
        );
        setAccountMode('new');
        setSelectedAccountId('');
        setCustomerName('');
        setCourseraAccount('');
        setPassword('');
        setCourseId('');
        setPriceInput('0');
        setAssignedUserId('none');
        setIsCompleted(false);
        setHasCertificate(false);
        setIsPaid(false);
        setNote('');
      }
    }
  }, [open, order, defaultCollaboratorId]);

  // Client-side validation
  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!collaboratorId || Number(collaboratorId) <= 0) {
      errors.collaboratorId = 'Please select a collaborator';
    }

    if (!isEditMode) {
      if (accountMode === 'existing') {
        if (!selectedAccountId || Number(selectedAccountId) <= 0) {
          errors.selectedAccountId = 'Please select a customer account';
        }
      } else {
        if (!customerName.trim()) {
          errors.customerName = 'Customer name is required';
        } else if (customerName.trim().length > 150) {
          errors.customerName = 'Customer name must not exceed 150 characters';
        }

        if (!courseraAccount.trim()) {
          errors.courseraAccount = 'Coursera account is required';
        } else if (courseraAccount.trim().length > 255) {
          errors.courseraAccount = 'Account must not exceed 255 characters';
        }

        if (password && password.length > 255) {
          errors.password = 'Password must not exceed 255 characters';
        }
      }
    }

    if (!courseId || Number(courseId) <= 0) {
      errors.courseId = 'Please select a course';
    }

    const numPrice = Number(priceInput);
    if (isNaN(numPrice) || numPrice < 0) {
      errors.price = 'Price must be a valid non-negative number';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Submit Handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsSubmitting(true);
    setGeneralError('');
    setCollaboratorError('');

    try {
      const numPrice = Number(priceInput) || 0;
      const targetAssignedId =
        assignedUserId === 'none' ? null : Number(assignedUserId);

      if (!isEditMode) {
        // CREATE ORDER
        let payload: CreateCollaboratorOrderDto;

        if (accountMode === 'existing') {
          payload = {
            collaboratorId: Number(collaboratorId),
            accountId: Number(selectedAccountId),
            courseId: Number(courseId),
            price: numPrice,
            assignedUserId: targetAssignedId,
            isCompleted,
            hasCertificate,
            isPaid,
            note: note.trim() || undefined,
          };
        } else {
          payload = {
            collaboratorId: Number(collaboratorId),
            courseId: Number(courseId),
            price: numPrice,
            assignedUserId: targetAssignedId,
            isCompleted,
            hasCertificate,
            isPaid,
            note: note.trim() || undefined,
            account: {
              customerName: customerName.trim(),
              courseraAccount: courseraAccount.trim(),
              ...(password.trim() ? { password: password.trim() } : {}),
            },
          };
        }

        const res = await createOrder(payload);
        toast.success(
          `Created collaborator order for customer "${res.account?.customerName || customerName}"`,
        );
        onSuccess?.(res);
        onOpenChange(false);
      } else if (order) {
        // UPDATE ORDER - Send changed fields only
        const patchDto: UpdateCollaboratorOrderDto = {};

        if (Number(collaboratorId) !== (order.collaboratorId || order.collaborator?.id)) {
          patchDto.collaboratorId = Number(collaboratorId);
        }

        if (Number(courseId) !== order.courseId) {
          patchDto.courseId = Number(courseId);
        }

        const originalNumPrice = order.price ? Number(order.price) : 0;
        if (numPrice !== originalNumPrice) {
          patchDto.price = numPrice;
        }

        if (targetAssignedId !== order.assignedUserId) {
          patchDto.assignedUserId = targetAssignedId;
        }

        if (isCompleted !== order.isCompleted) {
          patchDto.isCompleted = isCompleted;
        }

        if (hasCertificate !== order.hasCertificate) {
          patchDto.hasCertificate = hasCertificate;
        }

        if (isPaid !== order.isPaid) {
          patchDto.isPaid = isPaid;
        }

        const currentNote = note.trim() || null;
        if (currentNote !== (order.note || null)) {
          patchDto.note = currentNote || undefined;
        }

        if (Object.keys(patchDto).length === 0) {
          toast.info('No changes to save.');
          onOpenChange(false);
          return;
        }

        const res = await updateOrder({ id: order.id, dto: patchDto });
        toast.success(`Updated collaborator order #${order.id}`);
        onSuccess?.(res);
        onOpenChange(false);
      }
    } catch (err: any) {
      handleApiError(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Centralized API Error handling
  const handleApiError = (err: any) => {
    const serverCode = err?.response?.data?.code;
    const msg = err?.response?.data?.message;
    const details = err?.response?.data?.details;

    if (serverCode === 'COLLABORATOR_INACTIVE') {
      setCollaboratorError(
        msg ||
          'This collaborator is no longer active and cannot accept new orders. Please choose another collaborator.',
      );
    } else if (serverCode === 'ACCOUNT_PASSWORD_MISMATCH') {
      // Open Password Mismatch Dialog with details
      setMismatchDetails({
        accountId: details?.accountId || 0,
        orderCount: details?.orderCount || 1,
      });
      setMismatchDialogOpen(true);
    } else if (serverCode === 'RESOURCE_NOT_FOUND') {
      setGeneralError('Collaborator, course, or order does not exist.');
    } else if (serverCode === 'FOREIGN_KEY_VIOLATION') {
      setGeneralError('Customer account or assigned staff does not exist.');
    } else {
      setGeneralError(msg || 'An error occurred while saving data. Please check again.');
    }
  };

  // Mismatch Option 1: Reuse existing password (resubmit with accountId)
  const handleUseExistingPassword = async () => {
    if (!mismatchDetails?.accountId) return;
    setIsResolvingMismatch(true);
    try {
      const numPrice = Number(priceInput) || 0;
      const targetAssignedId =
        assignedUserId === 'none' ? null : Number(assignedUserId);

      const payload: CreateCollaboratorOrderDto = {
        collaboratorId: Number(collaboratorId),
        accountId: mismatchDetails.accountId,
        courseId: Number(courseId),
        price: numPrice,
        assignedUserId: targetAssignedId,
        isCompleted,
        hasCertificate,
        isPaid,
        note: note.trim() || undefined,
      };

      const res = await createOrder(payload);
      toast.success(
        `Order created successfully with saved password for customer "${res.account?.customerName || customerName}"`,
      );
      setMismatchDialogOpen(false);
      onSuccess?.(res);
      onOpenChange(false);
    } catch (err: any) {
      handleApiError(err);
      setMismatchDialogOpen(false);
    } finally {
      setIsResolvingMismatch(false);
    }
  };

  // Mismatch Option 2: Update password for all orders (PATCH customer-account, then resubmit with accountId)
  const handleUpdatePasswordForAll = async () => {
    if (!mismatchDetails?.accountId || !password.trim()) return;
    setIsResolvingMismatch(true);
    try {
      // 1. Update password on existing customer account
      await updateCustomerAccount({
        id: mismatchDetails.accountId,
        dto: { password: password.trim() },
      });

      // 2. Create order referencing this accountId
      const numPrice = Number(priceInput) || 0;
      const targetAssignedId =
        assignedUserId === 'none' ? null : Number(assignedUserId);

      const payload: CreateCollaboratorOrderDto = {
        collaboratorId: Number(collaboratorId),
        accountId: mismatchDetails.accountId,
        courseId: Number(courseId),
        price: numPrice,
        assignedUserId: targetAssignedId,
        isCompleted,
        hasCertificate,
        isPaid,
        note: note.trim() || undefined,
      };

      const res = await createOrder(payload);
      toast.success(
        `Updated new password and created order successfully for customer "${res.account?.customerName || customerName}"`,
      );
      setMismatchDialogOpen(false);
      onSuccess?.(res);
      onOpenChange(false);
    } catch (err: any) {
      handleApiError(err);
      setMismatchDialogOpen(false);
    } finally {
      setIsResolvingMismatch(false);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-xl max-h-[92vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-foreground">
              {isEditMode ? (
                <>
                  <BookOpen className="size-5 text-primary" />
                  <span>Edit Collaborator Order #{order?.id}</span>
                </>
              ) : (
                <>
                  <Plus className="size-5 text-primary" />
                  <span>Create New Collaborator Order</span>
                </>
              )}
            </DialogTitle>
            <DialogDescription>
              {isEditMode
                ? 'Update collaborator order details. The collaborator is attached to the order and can be changed if misassigned.'
                : 'Enter order information referred by collaborator. Collaborator, Course, and Customer are required fields.'}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit}>
            <DialogBody className="space-y-4 py-2 text-xs">
              {generalError && (
                <div className="flex items-center gap-2 p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-xs text-destructive">
                  <AlertCircle className="size-4 shrink-0" />
                  <span>{generalError}</span>
                </div>
              )}

              {/* Collaborator Selector (Required, top) */}
              <div className="p-3.5 rounded-xl bg-muted/30 border border-border space-y-2">
                <div className="flex items-center justify-between">
                  <Label
                    htmlFor="collaborator-select"
                    className="text-xs font-semibold flex items-center gap-1.5"
                  >
                    <Handshake className="size-3.5 text-primary" />
                    <span>Referred by Collaborator</span>
                    <span className="text-destructive">*</span>
                  </Label>
                  {!isEditMode && (
                    <Link
                      to="/coursera/customers"
                      className="text-[11px] text-primary hover:underline flex items-center gap-1"
                      onClick={() => onOpenChange(false)}
                      title="If collaborator is unknown or customer ordered directly"
                    >
                      <span>Direct customer order</span>
                      <ExternalLink className="size-3" />
                    </Link>
                  )}
                </div>

                {!canViewCollaborators ? (
                  <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-400 text-xs">
                    You do not have the <code>collaborators:view</code> permission to load
                    the collaborator list. Please contact an administrator.
                  </div>
                ) : (
                  <Select
                    value={collaboratorId}
                    onValueChange={(val) => {
                      setCollaboratorId(val);
                      setCollaboratorError('');
                      if (fieldErrors.collaboratorId) {
                        setFieldErrors((prev) => {
                          const n = { ...prev };
                          delete n.collaboratorId;
                          return n;
                        });
                      }
                    }}
                    disabled={isSubmitting || isLoadingCollaborators}
                  >
                    <SelectTrigger
                      id="collaborator-select"
                      className={`h-9 text-xs bg-background ${
                        fieldErrors.collaboratorId || collaboratorError
                          ? 'border-destructive'
                          : ''
                      }`}
                    >
                      <SelectValue placeholder="Select collaborator..." />
                    </SelectTrigger>
                    <SelectContent className="max-h-60">
                      {collaborators.length === 0 ? (
                        <div className="p-2 text-xs text-muted-foreground text-center">
                          {isLoadingCollaborators
                            ? 'Loading collaborator list...'
                            : collaboratorFetchError
                              ? 'Failed to load collaborator list'
                              : 'No active collaborators'}
                        </div>
                      ) : (
                        collaborators.map((c) => (
                          <SelectItem key={c.id} value={String(c.id)}>
                            <span className="font-medium">{c.fullName}</span>
                            {!c.isActive && (
                              <span className="ml-1.5 text-[10px] text-destructive italic">
                                (Inactive)
                              </span>
                            )}
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                )}

                {/* Specific COLLABORATOR_INACTIVE error banner */}
                {collaboratorError && (
                  <div className="p-2.5 rounded-lg bg-destructive/10 border border-destructive/20 text-[11px] text-destructive flex items-start justify-between gap-2">
                    <div className="flex items-start gap-1.5">
                      <AlertCircle className="size-3.5 shrink-0 mt-0.5" />
                      <span>{collaboratorError}</span>
                    </div>
                    {canManageCollaborators && (
                      <Link
                        to="/users?tab=collaborators"
                        target="_blank"
                        className="font-semibold underline shrink-0 hover:opacity-80"
                      >
                        Manage Collaborators →
                      </Link>
                    )}
                  </div>
                )}

                {fieldErrors.collaboratorId && !collaboratorError && (
                  <span className="text-[11px] text-destructive">
                    {fieldErrors.collaboratorId}
                  </span>
                )}
              </div>

              {/* Customer Account Section */}
              {isEditMode ? (
                // EDIT MODE: Read-only customer account info with notice
                <div className="p-3.5 rounded-xl bg-muted/20 border border-border space-y-2.5">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-semibold flex items-center gap-1.5">
                      <User className="size-3.5 text-primary" />
                      Customer & Coursera Account
                    </Label>
                    <Link
                      to={`/coursera/customers?tab=accounts&search=${encodeURIComponent(
                        order?.account?.customerName || '',
                      )}`}
                      className="text-[11px] text-primary hover:underline flex items-center gap-1"
                      target="_blank"
                      rel="noreferrer"
                    >
                      <span>Edit customer account</span>
                      <ExternalLink className="size-3" />
                    </Link>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-lg bg-background border border-border">
                    <div>
                      <span className="text-[10px] text-muted-foreground block">
                        Customer Name
                      </span>
                      <span className="text-xs font-semibold text-foreground">
                        {order?.account?.customerName || '—'}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-muted-foreground block">
                        Coursera Account (Email)
                      </span>
                      <span className="text-xs font-mono text-foreground">
                        {order?.account?.courseraAccount || '—'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-start gap-2 text-[11px] text-muted-foreground bg-muted/40 p-2.5 rounded-lg border border-border">
                    <Info className="size-3.5 text-primary shrink-0 mt-0.5" />
                    <span>
                      Customer accounts are shared across all orders (including direct customer orders).
                      To edit the customer name, email, or password, please do so on the{' '}
                      <strong>Coursera Accounts</strong> tab to avoid affecting other courses.
                    </span>
                  </div>
                </div>
              ) : (
                // CREATE MODE: New Account vs Existing Account Tabs
                <div className="p-3.5 rounded-xl bg-muted/20 border border-border space-y-3">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-semibold flex items-center gap-1.5">
                      <User className="size-3.5 text-primary" />
                      Customer Information
                    </Label>
                    <div className="flex items-center gap-1 p-0.5 bg-muted rounded-lg text-xs">
                      <button
                        type="button"
                        onClick={() => setAccountMode('new')}
                        className={`px-2.5 py-1 rounded-md font-medium text-[11px] transition-colors cursor-pointer ${
                          accountMode === 'new'
                            ? 'bg-background shadow-xs text-foreground font-semibold'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        New Customer
                      </button>
                      <button
                        type="button"
                        onClick={() => setAccountMode('existing')}
                        className={`px-2.5 py-1 rounded-md font-medium text-[11px] transition-colors cursor-pointer ${
                          accountMode === 'existing'
                            ? 'bg-background shadow-xs text-foreground font-semibold'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        Select Existing Account
                      </button>
                    </div>
                  </div>

                  {accountMode === 'existing' ? (
                    <div className="space-y-1.5">
                      <Label
                        htmlFor="existing-account"
                        className="text-xs font-medium"
                      >
                        Existing Customer Account{' '}
                        <span className="text-destructive">*</span>
                      </Label>
                      <Select
                        value={selectedAccountId}
                        onValueChange={setSelectedAccountId}
                        disabled={isSubmitting}
                      >
                        <SelectTrigger
                          id="existing-account"
                          className={`h-9 text-xs bg-background ${
                            fieldErrors.selectedAccountId
                              ? 'border-destructive'
                              : ''
                          }`}
                        >
                          <SelectValue placeholder="Search & select customer account..." />
                        </SelectTrigger>
                        <SelectContent className="max-h-60">
                          {existingAccounts.length === 0 ? (
                            <div className="p-2 text-xs text-muted-foreground text-center">
                              No accounts found
                            </div>
                          ) : (
                            existingAccounts.map((acc) => (
                              <SelectItem key={acc.id} value={String(acc.id)}>
                                <span className="font-semibold">
                                  {acc.customerName}
                                </span>{' '}
                                <span className="text-muted-foreground font-mono">
                                  ({acc.courseraAccount})
                                </span>
                              </SelectItem>
                            ))
                          )}
                        </SelectContent>
                      </Select>
                      {fieldErrors.selectedAccountId && (
                        <span className="text-[11px] text-destructive">
                          {fieldErrors.selectedAccountId}
                        </span>
                      )}
                    </div>
                  ) : (
                    <>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="flex flex-col gap-1.5">
                          <Label
                            htmlFor="customer-name"
                            className="text-xs font-medium"
                          >
                            Customer Name{' '}
                            <span className="text-destructive">*</span>
                          </Label>
                          <Input
                            id="customer-name"
                            value={customerName}
                            onChange={(e) => setCustomerName(e.target.value)}
                            placeholder="e.g. John Doe"
                            className={`h-9 text-xs bg-background ${
                              fieldErrors.customerName
                                ? 'border-destructive'
                                : ''
                            }`}
                            disabled={isSubmitting}
                          />
                          {fieldErrors.customerName && (
                            <span className="text-[11px] text-destructive">
                              {fieldErrors.customerName}
                            </span>
                          )}
                        </div>

                        <div className="flex flex-col gap-1.5">
                          <Label
                            htmlFor="coursera-account"
                            className="text-xs font-medium"
                          >
                            Coursera Account (Email){' '}
                            <span className="text-destructive">*</span>
                          </Label>
                          <Input
                            id="coursera-account"
                            value={courseraAccount}
                            onChange={(e) => setCourseraAccount(e.target.value)}
                            placeholder="e.g. user@gmail.com"
                            className={`font-mono h-9 text-xs bg-background ${
                              fieldErrors.courseraAccount
                                ? 'border-destructive'
                                : ''
                            }`}
                            disabled={isSubmitting}
                          />
                          {fieldErrors.courseraAccount && (
                            <span className="text-[11px] text-destructive">
                              {fieldErrors.courseraAccount}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Password Field (Optional) */}
                      <div className="flex flex-col gap-1.5">
                        <Label
                          htmlFor="order-pwd"
                          className="text-xs font-medium flex items-center gap-1.5"
                        >
                          <Lock className="size-3 text-muted-foreground" />
                          Coursera Password (Optional)
                        </Label>
                        <div className="relative">
                          <Input
                            id="order-pwd"
                            type={showPassword ? 'text' : 'password'}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Enter account password if any..."
                            className="font-mono h-9 text-xs bg-background pe-10"
                            disabled={isSubmitting}
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                            title={
                              showPassword ? 'Hide password' : 'Show password'
                            }
                          >
                            {showPassword ? (
                              <EyeOff className="size-4" />
                            ) : (
                              <Eye className="size-4" />
                            )}
                          </button>
                        </div>
                        <p className="text-[10px] text-muted-foreground">
                          If this account already exists in the system with a different password, a confirmation dialog will appear.
                        </p>
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* Course & Price Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="course-select" className="text-xs font-semibold">
                    Course <span className="text-destructive">*</span>
                  </Label>
                  <Select
                    value={courseId}
                    onValueChange={setCourseId}
                    disabled={isSubmitting || isLoadingSubjects}
                  >
                    <SelectTrigger
                      id="course-select"
                      className={`h-9 text-xs ${
                        fieldErrors.courseId ? 'border-destructive' : ''
                      }`}
                    >
                      <SelectValue placeholder="Select course (course code)..." />
                    </SelectTrigger>
                    <SelectContent className="max-h-60">
                      {subjects.length === 0 ? (
                        <div className="p-2 text-xs text-muted-foreground text-center">
                          {isLoadingSubjects
                            ? 'Loading courses...'
                            : 'No courses available'}
                        </div>
                      ) : (
                        subjects.map((s) => (
                          <SelectItem key={s.id} value={String(s.id)}>
                            <span className="font-mono font-medium">
                              {s.code}
                            </span>
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                  {fieldErrors.courseId && (
                    <span className="text-[11px] text-destructive">
                      {fieldErrors.courseId}
                    </span>
                  )}
                </div>

                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="order-price" className="text-xs font-semibold">
                      Customer Price (VND)
                    </Label>
                    <span className="text-[11px] font-mono text-primary font-semibold">
                      {formatCurrencyVND(priceInput)}
                    </span>
                  </div>
                  <QuickMoneyInput
                    id="order-price"
                    value={priceInput}
                    onChange={(val) => setPriceInput(val !== undefined ? String(val) : '')}
                    placeholder="VD: 1500 (hoặc 1.500.000)"
                    disabled={isSubmitting}
                    error={fieldErrors.price}
                  />
                  {fieldErrors.price && (
                    <span className="text-[11px] text-destructive">
                      {fieldErrors.price}
                    </span>
                  )}
                </div>
              </div>

              {/* Assignee Row */}
              {canViewUsers && (
                <div className="flex flex-col gap-1.5">
                  <Label
                    htmlFor="assigned-user"
                    className="text-xs font-semibold flex items-center gap-1.5"
                  >
                    <User className="size-3.5 text-primary" />
                    Assignee
                  </Label>
                  <Select
                    value={assignedUserId}
                    onValueChange={setAssignedUserId}
                    disabled={isSubmitting}
                  >
                    <SelectTrigger id="assigned-user" className="h-9 text-xs">
                      <SelectValue placeholder="Select assignee" />
                    </SelectTrigger>
                    <SelectContent className="max-h-60">
                      <SelectItem value="none">
                        <span className="text-muted-foreground italic">
                          Unassigned
                        </span>
                      </SelectItem>
                      {assignees.map((u) => (
                        <SelectItem key={u.id} value={String(u.id)}>
                          <span className="font-medium">
                            {u.fullName
                              ? `${u.fullName} (${u.username})`
                              : u.username}
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {/* 3 Independent Status Switches */}
              <div className="p-3.5 rounded-xl bg-muted/20 border border-border space-y-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-foreground block">
                  Progress Status (Independent)
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="flex items-center justify-between p-2.5 rounded-lg border border-border bg-background">
                    <div className="flex flex-col">
                      <span className="font-semibold text-xs text-foreground">
                        Completed
                      </span>
                      <span className="text-[10px] text-muted-foreground">
                        isCompleted
                      </span>
                    </div>
                    <Switch
                      checked={isCompleted}
                      onCheckedChange={setIsCompleted}
                      disabled={isSubmitting}
                    />
                  </div>

                  <div className="flex items-center justify-between p-2.5 rounded-lg border border-border bg-background">
                    <div className="flex flex-col">
                      <span className="font-semibold text-xs text-foreground">
                        Certificate
                      </span>
                      <span className="text-[10px] text-muted-foreground">
                        hasCertificate
                      </span>
                    </div>
                    <Switch
                      checked={hasCertificate}
                      onCheckedChange={setHasCertificate}
                      disabled={isSubmitting}
                    />
                  </div>

                  <div className="flex items-center justify-between p-2.5 rounded-lg border border-border bg-background">
                    <div className="flex flex-col">
                      <span className="font-semibold text-xs text-foreground">
                        Payment
                      </span>
                      <span className="text-[10px] text-muted-foreground">
                        isPaid
                      </span>
                    </div>
                    <Switch
                      checked={isPaid}
                      onCheckedChange={setIsPaid}
                      disabled={isSubmitting}
                    />
                  </div>
                </div>
              </div>

              {/* Note */}
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="order-note" className="text-xs font-semibold">
                  Internal Note
                </Label>
                <Textarea
                  id="order-note"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Order notes, special requirements..."
                  className="text-xs min-h-[70px] resize-none"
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
              <Button
                type="submit"
                disabled={isSubmitting || !canViewCollaborators}
                className="gap-1.5"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : isEditMode ? (
                  <>
                    <Save className="size-4" />
                    <span>Save Changes</span>
                  </>
                ) : (
                  <>
                    <Plus className="size-4" />
                    <span>Create Collaborator Order</span>
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Account Password Mismatch Resolution Dialog */}
      {mismatchDetails && (
        <AccountPasswordMismatchDialog
          open={mismatchDialogOpen}
          onOpenChange={setMismatchDialogOpen}
          accountEmail={courseraAccount}
          orderCount={mismatchDetails.orderCount}
          onUseExistingPassword={handleUseExistingPassword}
          onUpdatePasswordForAll={handleUpdatePasswordForAll}
          isProcessing={isResolvingMismatch}
        />
      )}
    </>
  );
}
