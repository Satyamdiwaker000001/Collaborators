import React from 'react';
import { EmptyState, Card } from '@/components/ui';
import { useNavigate } from 'react-router-dom';

interface PlaceholderFeaturePageProps {
  title: string;
  description: string;
}

export const PlaceholderFeaturePage: React.FC<PlaceholderFeaturePageProps> = ({
  title,
  description,
}) => {
  const navigate = useNavigate();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
        <p className="text-sm text-slate-500">{description}</p>
      </div>

      <Card>
        <EmptyState
          title={`${title} Module`}
          description={`The frontend module for ${title} is ready for feature development against the verified backend /api/v1 endpoints.`}
          actionLabel="Back to Dashboard"
          onAction={() => navigate('/dashboard')}
        />
      </Card>
    </div>
  );
};

