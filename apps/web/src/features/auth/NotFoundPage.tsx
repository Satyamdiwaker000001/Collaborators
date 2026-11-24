import React from 'react';
import { EmptyState, Card } from '@/components/ui';
import { FileQuestion } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const NotFoundPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
      <Card className="w-full max-w-md">
        <EmptyState
          title="Page Not Found"
          description="The requested URL does not exist or has been relocated in the Collaborators workspace."
          icon={<FileQuestion className="w-6 h-6 text-slate-400" />}
          actionLabel="Return to Sign In"
          onAction={() => navigate('/')}
        />
      </Card>
    </div>
  );
};
export default NotFoundPage;

