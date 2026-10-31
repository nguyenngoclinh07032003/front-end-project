import { useEffect, useState } from 'react';
import { useAuth } from '@/auth/context/auth-context';
import {
  AlertCircle,
  BookOpen,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Plus,
  Save,
  User,
} from 'lucide-react';
import { toast } from 'sonner';
import { useUserOptions } from '@/hooks/use-user-options';
import { useSubjectOptions } from '@/pages/coursera/subjects/api';
import { useCreateCustomerOrder, useUpdateCustomerOrder } from '../api';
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
  CreateCustomerOrderDto,
  CustomerOrderItem,
  formatCurrencyVND,
  SubjectOption,
  UpdateCustomerOrderDto,
} from '../types';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  order: CustomerOrderItem | null; // null = Create Mode, object = Edit Mode
  onSuccess?: (savedOrder?: CustomerOrderItem) => void;
}

export function CustomerOrderFormDialog({
  open,
  onOpenChange,
  order,
  onSuccess,
}: Props) {
  const isEditMode = Boolean(order);
  const { can, isAdmin } = useAuth();
  const canViewUsers = can('users:view') || isAdmin;

  // Form states
  const [customerName, setCustomerName] = useState('');
  const [courseId, setCourseId] = useState<string>('');
  const [courseraAccount, setCourseraAccount] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [passwordAction, setPasswordAction] = useState<
    'keep' | 'change' | 'delete'
  >('keep');
  const [priceInput, setPriceInput] = useState<string>('0');
  const [assignedUserId, setAssignedUserId] = useState<string>('none');
  const [isCompleted, setIsCompleted] = useState(false);
  const [hasCertificate, setHasCertificate] = useState(false);
  const [isPaid, setIsPaid] = useState(false);
  const [note, setNote] = useState('');

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const createMutation = useCreateCustomerOrder();
  const updateMutation = useUpdateCustomerOrder();
  const isSubmitting = createMutation.isPending || updateMutation.isPending;
  const [errorMsg, setErrorMsg] = useState('');

  // Fetch subjects for course dropdown (shared cache, refreshed by subject mutations)
  const { subjects: subjectItems } = useSubjectOptions({ enabled: open });
  const subjects: SubjectOption[] = subjectItems;

  // Fetch users for assignee dropdown (only if user has permission)
  const { users: assignees } = useUserOptions({ enabled: open && canViewUsers });

  // Populate or reset form values when opening
  useEffect(() => {
    if (open) {
      setFieldErrors({});
      setErrorMsg('');
      setShowPassword(false);

      if (order) {
        // Edit Mode
        setCustomerName(order.customerName || '');
        setCourseId(order.courseId ? String(order.courseId) : '');
        setCourseraAccount(order.courseraAccount || '');
        setPassword('');
        setPasswordAction('keep');
        // Convert string price to raw integer string without trailing zeros for input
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
        // Create Mode
        setCustomerName('');
        setCourseId('');
        setCourseraAccount('');
        setPassword('');
        setPasswordAction('change');
        setPriceInput('0');
        setAssignedUserId('none');
        setIsCompleted(false);
        setHasCertificate(false);
        setIsPaid(false);
        setNote('');
      }
    }
  }, [open, order]);

  // Client-side validation
  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!customerName.trim()) {
      errors.customerName = 'Customer name is required';
    } else if (customerName.trim().length > 150) {
      errors.customerName = 'Customer name cannot exceed 150 characters';
    }

    if (!courseId) {
      errors.courseId = 'Please select a course';
    }

    if (!courseraAccount.trim()) {
      errors.courseraAccount = 'Coursera account is required';
    } else if (courseraAccount.trim().length > 255) {
      errors.courseraAccount = 'Account cannot exceed 255 characters';
    }

    const numPrice = Number(priceInput);
    if (isNaN(numPrice) || numPrice < 0) {
      errors.price = 'Price must be a valid non-negative number';
    }

    if (
      !isEditMode &&
      passwordAction === 'change' &&
      password &&
      password.length > 255
    ) {
      errors.password = 'Password cannot exceed 255 characters';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setErrorMsg('');

    try {
      const numPrice = Number(priceInput) || 0;
      const targetAssignedId =
        assignedUserId === 'none' ? null : Number(assignedUserId);

      if (!isEditMode) {
        // CREATE ORDER
        const payload: CreateCustomerOrderDto = {
          customerName: customerName.trim(),
          courseId: Number(courseId),
          courseraAccount: courseraAccount.trim(),
          price: numPrice,
          assignedUserId: targetAssignedId,
          isCompleted,
          hasCertificate,
          isPaid,
          note: note.trim() || undefined,
        };

        if (password.trim()) {
          payload.password = password.trim();
        }

        const res = await createMutation.mutateAsync(payload);
        toast.success(`Order created for customer "${res.customerName}"`);
        onSuccess?.(res);
        onOpenChange(false);
      } else if (order) {
        // UPDATE ORDER - Compute Dirty Fields Only
        const patchDto: UpdateCustomerOrderDto = {};

        if (customerName.trim() !== order.customerName) {
          patchDto.customerName = customerName.trim();
        }

        if (Number(courseId) !== order.courseId) {
          patchDto.courseId = Number(courseId);
        }

        if (courseraAccount.trim() !== order.courseraAccount) {
          patchDto.courseraAccount = courseraAccount.trim();
        }

        const originalNumPrice = order.price ? Number(order.price) : 0;
        if (numPrice !== originalNumPrice) {
          patchDto.price = numPrice;
        }

        if (targetAssignedId !== order.assignedUserId) {
          patchDto.assignedUserId = targetAssignedId; // null unassigns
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

        // Handle password changes
        if (passwordAction === 'delete') {
          patchDto.password = null; // null deliberately deletes stored password
        } else if (passwordAction === 'change' && password.trim()) {
          patchDto.password = password.trim();
        }

        // Check if anything changed
        if (Object.keys(patchDto).length === 0) {
          toast.info('No changes to save.');
          onOpenChange(false);
          return;
        }

        const res = await updateMutation.mutateAsync({ id: order.id, dto: patchDto });
        toast.success(`Order #${order.id} updated`);
        onSuccess?.(res);
        onOpenChange(false);
      }
    } catch (err: any) {
      const serverCode = err?.response?.data?.code;
      const msg = err?.response?.data?.message;

      if (serverCode === 'RESOURCE_NOT_FOUND') {
        setErrorMsg('Order or course does not exist in the system.');
      } else if (serverCode === 'FOREIGN_KEY_VIOLATION') {
        setErrorMsg('Assigned user or course does not exist.');
      } else {
        setErrorMsg(msg || 'An error occurred, please verify your data.');
      }
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-foreground">
            {isEditMode ? (
              <>
                <BookOpen className="size-5 text-primary" />
                <span>Edit Order #{order?.id}</span>
              </>
            ) : (
              <>
                <Plus className="size-5 text-primary" />
                <span>Create Customer Order</span>
              </>
            )}
          </DialogTitle>
          <DialogDescription>
            {isEditMode
              ? 'Update order details. All changes will be saved to the system.'
              : 'Enter new order details. Course and Coursera account are required fields.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <DialogBody className="space-y-4 py-2 text-xs">
            {errorMsg && (
              <div className="flex items-center gap-2 p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-xs text-destructive">
                <AlertCircle className="size-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Row 1: Customer Name & Course */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="flex flex-col gap-1.5">
                <Label
                  htmlFor="customer-name"
                  className="text-xs font-semibold"
                >
                  Customer Name <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="customer-name"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g. John Doe"
                  className={`h-9 text-xs ${
                    fieldErrors.customerName ? 'border-destructive' : ''
                  }`}
                  disabled={isSubmitting}
                  autoFocus={!isEditMode}
                />
                {fieldErrors.customerName && (
                  <span className="text-[11px] text-destructive">
                    {fieldErrors.customerName}
                  </span>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <Label
                  htmlFor="course-select"
                  className="text-xs font-semibold"
                >
                  Course <span className="text-destructive">*</span>
                </Label>
                <Select
                  value={courseId}
                  onValueChange={setCourseId}
                  disabled={isSubmitting}
                >
                  <SelectTrigger
                    id="course-select"
                    className={`h-9 text-xs ${
                      fieldErrors.courseId ? 'border-destructive' : ''
                    }`}
                  >
                    <SelectValue placeholder="Select course (course code)" />
                  </SelectTrigger>
                  <SelectContent className="max-h-60">
                    {subjects.length === 0 ? (
                      <div className="p-2 text-xs text-muted-foreground text-center">
                        Loading courses...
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
            </div>

            {/* Row 2: Coursera Account & Price */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="flex flex-col gap-1.5">
                <Label
                  htmlFor="coursera-account"
                  className="text-xs font-semibold"
                >
                  Coursera Account (Email/User){' '}
                  <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="coursera-account"
                  value={courseraAccount}
                  onChange={(e) => setCourseraAccount(e.target.value)}
                  placeholder="e.g. johndoe@gmail.com"
                  className={`font-mono h-9 text-xs ${
                    fieldErrors.courseraAccount ? 'border-destructive' : ''
                  }`}
                  disabled={isSubmitting}
                />
                {fieldErrors.courseraAccount && (
                  <span className="text-[11px] text-destructive">
                    {fieldErrors.courseraAccount}
                  </span>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <Label
                    htmlFor="order-price"
                    className="text-xs font-semibold"
                  >
                    Price (VND)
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

            {/* Row 3: Password Handling */}
            <div className="p-3.5 rounded-xl bg-muted/20 border border-border space-y-3">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-semibold flex items-center gap-1.5">
                  <Lock className="size-3.5 text-primary" />
                  Coursera Password (Optional)
                </Label>
                {isEditMode && (
                  <div className="flex items-center gap-1.5 text-xs">
                    <button
                      type="button"
                      onClick={() => setPasswordAction('keep')}
                      className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${
                        passwordAction === 'keep'
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted hover:bg-muted/80 text-muted-foreground'
                      }`}
                    >
                      Keep
                    </button>
                    <button
                      type="button"
                      onClick={() => setPasswordAction('change')}
                      className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${
                        passwordAction === 'change'
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted hover:bg-muted/80 text-muted-foreground'
                      }`}
                    >
                      Change
                    </button>
                    <button
                      type="button"
                      onClick={() => setPasswordAction('delete')}
                      className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${
                        passwordAction === 'delete'
                          ? 'bg-destructive text-destructive-foreground'
                          : 'bg-muted hover:bg-muted/80 text-muted-foreground'
                      }`}
                    >
                      Delete
                    </button>
                  </div>
                )}
              </div>

              {(!isEditMode || passwordAction === 'change') && (
                <div className="space-y-1.5">
                  <div className="relative">
                    <Input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter customer account password..."
                      className="font-mono h-9 text-xs pe-10"
                      disabled={isSubmitting}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                      title={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? (
                        <EyeOff className="size-4" />
                      ) : (
                        <Eye className="size-4" />
                      )}
                    </button>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Password will be securely encrypted on the server.
                  </p>
                </div>
              )}

              {isEditMode && passwordAction === 'keep' && (
                <p className="text-[11px] text-muted-foreground italic">
                  Current password remains unchanged on the server.
                </p>
              )}

              {isEditMode && passwordAction === 'delete' && (
                <p className="text-[11px] text-destructive font-medium">
                  Saved password will be permanently deleted upon saving.
                </p>
              )}
            </div>

            {/* Row 4: Assignee (Only shown if user has users:view) */}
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

            {/* Row 5: Three Independent Status Switches */}
            <div className="p-3.5 rounded-xl bg-muted/20 border border-border space-y-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-foreground block">
                Progress Status (Independent)
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* Completed Switch */}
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

                {/* Certificate Switch */}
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

                {/* Paid Switch */}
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

            {/* Row 6: Note */}
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="order-note" className="text-xs font-semibold">
                Internal Notes
              </Label>
              <Textarea
                id="order-note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Notes about customer, special requests..."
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
            <Button type="submit" disabled={isSubmitting} className="gap-1.5">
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
                  <span>Create Order</span>
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
