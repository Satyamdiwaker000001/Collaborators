import { ReactNode } from 'react';

export type PersonVariant = 'user' | 'candidate';

export interface PersonActionItem {
  id: string;
  label: string;
  icon?: ReactNode;
  onClick: () => void;
  variant?: 'default' | 'danger' | 'primary';
}

export interface AdaptivePersonData {
  id: string;
  variant: PersonVariant;
  name: string;
  email: string;
  avatarUrl?: string | null;
  initials?: string;
  primaryBadge: {
    label: string;
    variant: 'primary' | 'warning' | 'success' | 'danger' | 'default' | 'outline';
  };
  statusBadge: {
    label: string;
    variant: 'primary' | 'warning' | 'success' | 'danger' | 'default' | 'outline';
  };
  metadata: Array<{
    label: string;
    value: string | number;
    icon?: ReactNode;
  }>;
  skills?: Array<{
    name: string;
    proficiency?: string;
  }>;
  actions: PersonActionItem[];
}
