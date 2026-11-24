import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { editUserSchema, type EditUserFormData } from '../schemas/userSchemas';
import { useUpdateUser } from '../hooks/useUsers';
import { Dialog } from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { Button } from '@/components/ui/Button';
import { Roles } from '@/types';
import type { UserItem } from '@/types/user.types';

interface EditUserModalProps {
  user: UserItem | null;
  isOpen: boolean;
  onClose: () => void;
}

export function EditUserModal({ user, isOpen, onClose }: EditUserModalProps) {
  const { mutate: updateUser, isPending, error: updateError } = useUpdateUser();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<EditUserFormData>({
    resolver: zodResolver(editUserSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      displayName: '',
      phone: '',
      bio: '',
      role: undefined,
    },
  });

  useEffect(() => {
    if (user && isOpen) {
      reset({
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        displayName: user.displayName || '',
        phone: user.phone || '',
        bio: user.bio || '',
        role: user.role,
      });
    }
  }, [user, isOpen, reset]);

  const onSubmit = (data: EditUserFormData) => {
    if (!user) return;
    updateUser(
      {
        userId: user.id,
        data: {
          firstName: data.firstName,
          lastName: data.lastName || undefined,
          displayName: data.displayName || undefined,
          phone: data.phone || undefined,
          bio: data.bio || undefined,
          role: data.role,
        },
      },
      {
        onSuccess: () => {
          onClose();
        },
      }
    );
  };

  if (!user) return null;

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title="Edit User Profile"
      description={`Update profile details and role permissions for ${user.email}`}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {updateError && (
          <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {updateError.message || 'Failed to update user profile.'}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="First Name"
            placeholder="Jane"
            required
            error={errors.firstName?.message}
            {...register('firstName')}
          />
          <Input
            label="Last Name"
            placeholder="Doe"
            error={errors.lastName?.message}
            {...register('lastName')}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Display Name"
            placeholder="Jane D."
            helperText="Publicly shown identifier"
            error={errors.displayName?.message}
            {...register('displayName')}
          />
          <Input
            label="Phone"
            placeholder="+1 555-0199"
            error={errors.phone?.message}
            {...register('phone')}
          />
        </div>

        <Select
          label="Role"
          error={errors.role?.message}
          options={[
            { label: 'ADMIN — Full system administrator', value: Roles.ADMIN },
            { label: 'MENTOR — Lead technical reviewer & mentor', value: Roles.MENTOR },
            { label: 'DEVELOPER — Team contributor', value: Roles.DEVELOPER },
          ]}
          {...register('role')}
        />

        <Textarea
          label="Bio / Notes"
          placeholder="Professional background or notes..."
          rows={3}
          error={errors.bio?.message}
          {...register('bio')}
        />

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
          <Button type="button" variant="ghost" onClick={onClose} disabled={isPending}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" isLoading={isPending}>
            Save Changes
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
