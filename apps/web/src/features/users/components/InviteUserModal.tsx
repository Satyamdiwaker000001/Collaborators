import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Dialog, Input, Select, Textarea, Button } from '@/components/ui';
import { inviteUserSchema, type InviteUserFormData } from '../schemas/userSchemas';
import { useCreateUser } from '../hooks/useUsers';
import { Roles } from '@/types';

interface InviteUserModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const InviteUserModal: React.FC<InviteUserModalProps> = ({ isOpen, onClose }) => {
  const { mutateAsync: createUser, isPending, error } = useCreateUser();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<InviteUserFormData>({
    resolver: zodResolver(inviteUserSchema),
    defaultValues: {
      role: Roles.DEVELOPER,
      email: '',
      firstName: '',
      lastName: '',
      displayName: '',
      phone: '',
      bio: '',
    },
  });

  const onSubmit = async (data: InviteUserFormData) => {
    try {
      await createUser({
        ...data,
        lastName: data.lastName || null,
        displayName: data.displayName || null,
        phone: data.phone || null,
        bio: data.bio || null,
      });
      reset();
      onClose();
    } catch {
      // Error handled by mutation
    }
  };

  const roleOptions = [
    { label: 'Developer', value: Roles.DEVELOPER },
    { label: 'Mentor', value: Roles.MENTOR },
  ];

  const apiErrorMessage = (error as any)?.error?.message || (error as any)?.message;

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title="Invite User"
      description="Add a new mentor, developer, or candidate to the platform."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5">
        {apiErrorMessage && (
          <div className="rounded border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-700 font-medium">
            {apiErrorMessage}
          </div>
        )}

        <Input
          label="Email Address"
          type="email"
          placeholder="colleague@collaborators.io"
          required
          {...register('email')}
          error={errors.email?.message}
        />

        <div className="grid grid-cols-2 gap-3">
          <Input
            label="First Name"
            placeholder="Jane"
            required
            {...register('firstName')}
            error={errors.firstName?.message}
          />
          <Input
            label="Last Name"
            placeholder="Doe"
            {...register('lastName')}
            error={errors.lastName?.message}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Display Name"
            placeholder="Jane D."
            {...register('displayName')}
            error={errors.displayName?.message}
          />
          <Select
            label="Role"
            options={roleOptions}
            required
            {...register('role')}
            error={errors.role?.message}
          />
        </div>

        <Input
          label="Phone Number"
          placeholder="+1 (555) 000-0000"
          {...register('phone')}
          error={errors.phone?.message}
        />

        <Textarea
          label="Bio / Notes"
          placeholder="Brief description or qualifications..."
          rows={2}
          {...register('bio')}
          error={errors.bio?.message}
        />

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
          <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={isPending}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" size="sm" isLoading={isPending}>
            Send Invitation
          </Button>
        </div>
      </form>
    </Dialog>
  );
};

