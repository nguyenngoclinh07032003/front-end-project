import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { collaboratorsApi, useCreateCollaborator, useUpdateCollaborator } from '../api';
import { toast } from 'sonner';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { AlertCircle, Loader2, UserCheck, UserPlus } from 'lucide-react';
import {
  CollaboratorItem,
  CreateCollaboratorDto,
  UpdateCollaboratorDto,
} from '../types';
import {
  createCollaboratorSchema,
  CreateCollaboratorFormValues,
} from '../schemas';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  collaborator: CollaboratorItem | null;
  onSuccess?: () => void;
}

export function CollaboratorDialog({
  open,
  onOpenChange,
  collaborator,
  onSuccess,
}: Props) {
  const isEdit = Boolean(collaborator);
  const { mutateAsync: createCollaborator } = useCreateCollaborator();
  const { mutateAsync: updateCollaborator } = useUpdateCollaborator();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<CreateCollaboratorFormValues>({
    resolver: zodResolver(createCollaboratorSchema) as any,
    defaultValues: {
      fullName: '',
      phone: '',
      note: '',
      isActive: true,
    },
  });

  const isActive = watch('isActive');

  useEffect(() => {
    if (open) {
      setServerError(null);
      if (collaborator) {
        reset({
          fullName: collaborator.fullName,
          phone: collaborator.phone || '',
          note: collaborator.note || '',
          isActive: collaborator.isActive,
        });

        // Fetch fresh details via GET /collaborators/:id
        collaboratorsApi
          .detail(collaborator.id)
          .then((res) => {
            const fresh = (res as any)?.data || res;
            if (fresh && typeof fresh === 'object' && fresh.fullName) {
              reset({
                fullName: fresh.fullName,
                phone: fresh.phone || '',
                note: fresh.note || '',
                isActive: fresh.isActive,
              });
            }
          })
          .catch(() => {
            // Keep using the collaborator prop values on error
          });
      } else {
        reset({
          fullName: '',
          phone: '',
          note: '',
          isActive: true,
        });
      }
    }
  }, [open, collaborator, reset]);

  const onSubmit = async (data: CreateCollaboratorFormValues) => {
    setServerError(null);
    try {
      if (isEdit && collaborator) {
        const patchDto: UpdateCollaboratorDto = {};
        let hasChanges = false;

        if (data.fullName.trim() !== collaborator.fullName) {
          patchDto.fullName = data.fullName.trim();
          hasChanges = true;
        }

        const trimmedPhone = data.phone ? data.phone.trim() : null;
        const origPhone = collaborator.phone || null;
        if (trimmedPhone !== origPhone) {
          patchDto.phone = trimmedPhone; // null clears phone
          hasChanges = true;
        }

        const trimmedNote = data.note ? data.note.trim() : null;
        const origNote = collaborator.note || null;
        if (trimmedNote !== origNote) {
          patchDto.note = trimmedNote; // null clears note
          hasChanges = true;
        }

        if (data.isActive !== collaborator.isActive) {
          patchDto.isActive = data.isActive;
          hasChanges = true;
        }

        if (!hasChanges) {
          toast.info('No changes to update');
          onOpenChange(false);
          return;
        }

        await updateCollaborator({ id: collaborator.id, dto: patchDto });
        toast.success(`Updated collaborator "${data.fullName.trim()}"`);
      } else {
        const createDto: CreateCollaboratorDto = {
          fullName: data.fullName.trim(),
          ...(data.phone?.trim() ? { phone: data.phone.trim() } : {}),
          ...(data.note?.trim() ? { note: data.note.trim() } : {}),
          isActive: data.isActive,
        };

        await createCollaborator(createDto);
        toast.success(`Created collaborator "${data.fullName.trim()}"`);
      }

      onSuccess?.();
      onOpenChange(false);
    } catch (err: any) {
      const status = err?.response?.status;
      const code = err?.response?.data?.code;
      const msg = err?.response?.data?.message;

      if (status === 409 || code === 'DUPLICATE_RESOURCE') {
        setServerError(
          'A collaborator with this name already exists. If this is a different person, add a distinction (e.g. "John Doe (Hanoi)").',
        );
      } else if (code === 'COLLABORATOR_NOTHING_TO_UPDATE') {
        setServerError('No fields were changed to update.');
      } else if (status === 404 || code === 'RESOURCE_NOT_FOUND') {
        setServerError('Collaborator not found.');
      } else {
        setServerError(msg || 'An error occurred while saving collaborator.');
      }
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {isEdit ? (
              <UserCheck className="size-5 text-primary" />
            ) : (
              <UserPlus className="size-5 text-primary" />
            )}
            {isEdit ? 'Edit Collaborator' : 'Add New Collaborator'}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? 'Update contact details and partnership status of the collaborator.'
              : 'Create a collaborator profile to track referred orders.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)}>
          <DialogBody className="space-y-4 py-2">
            {/* Full Name */}
            <div className="flex flex-col gap-1.5">
              <Label className="text-xs font-semibold">
                Full Name <span className="text-destructive">*</span>
              </Label>
              <Input
                {...register('fullName')}
                placeholder="e.g. John Doe (Hanoi)"
                className={`h-9 text-xs ${
                  errors.fullName
                    ? 'border-destructive focus-visible:ring-destructive/30'
                    : ''
                }`}
                disabled={isSubmitting}
              />
              {errors.fullName && (
                <span className="text-[11px] text-destructive">
                  {errors.fullName.message}
                </span>
              )}
            </div>

            {/* Phone */}
            <div className="flex flex-col gap-1.5">
              <Label className="text-xs font-semibold">Phone Number</Label>
              <Input
                {...register('phone')}
                placeholder="09... or +84..."
                className={`h-9 text-xs font-mono ${
                  errors.phone
                    ? 'border-destructive focus-visible:ring-destructive/30'
                    : ''
                }`}
                disabled={isSubmitting}
              />
              {errors.phone && (
                <span className="text-[11px] text-destructive">
                  {errors.phone.message}
                </span>
              )}
              <span className="text-[11px] text-muted-foreground">
                Standard 9-11 digits starting with 0 or +84 (optional).
              </span>
            </div>

            {/* Note */}
            <div className="flex flex-col gap-1.5">
              <Label className="text-xs font-semibold">Internal Note</Label>
              <textarea
                {...register('note')}
                rows={3}
                placeholder="e.g. Referred via Hanoi community, Zalo..."
                className={`w-full rounded-md border border-input bg-transparent px-3 py-2 text-xs shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 ${
                  errors.note ? 'border-destructive' : ''
                }`}
                disabled={isSubmitting}
              />
              {errors.note && (
                <span className="text-[11px] text-destructive">
                  {errors.note.message}
                </span>
              )}
            </div>

            {/* Active Switch */}
            <div className="flex items-center justify-between p-3 rounded-xl border border-border bg-muted/20">
              <div className="flex flex-col gap-0.5">
                <span className="text-xs font-semibold text-foreground">
                  Partnership Status
                </span>
                <span className="text-[11px] text-muted-foreground">
                  {isActive
                    ? 'Active (selectable when creating new orders)'
                    : 'Inactive (hidden from order creation dropdowns)'}
                </span>
              </div>
              <Switch
                checked={isActive}
                onCheckedChange={(val) => setValue('isActive', val, { shouldDirty: true })}
                disabled={isSubmitting}
              />
            </div>

            {/* Server Error Alert */}
            {serverError && (
              <div className="flex items-start gap-2 p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-xs text-destructive">
                <AlertCircle className="size-4 shrink-0 mt-0.5" />
                <span className="leading-relaxed">{serverError}</span>
              </div>
            )}
          </DialogBody>

          <DialogFooter className="flex gap-2 justify-end pt-4">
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
              disabled={isSubmitting || (isEdit && !isDirty)}
              className="gap-1.5"
            >
              {isSubmitting && <Loader2 className="size-4 animate-spin" />}
              {isEdit ? 'Save Changes' : 'Create Collaborator'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
