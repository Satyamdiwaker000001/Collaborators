import React from 'react';
import { EmptyState, Card } from '@/components/ui';
import { ShieldAlert } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const UnauthorizedPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="flex h-full min-h-[60vh] items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <EmptyState
          title="Access Restricted"
          description="Your current role does not have authorization to view this resource. Contact your administrator if this is an error."
          icon={<ShieldAlert className="w-6 h-6 text-amber-600" />}
          actionLabel="Return to Dashboard"
          onAction={() => navigate('/dashboard')}
        />
      </Card>
    </div>
  );
};

