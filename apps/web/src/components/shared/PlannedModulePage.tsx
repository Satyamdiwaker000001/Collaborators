import React from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, Badge } from '@/components/ui';
import { AlertCircle, Clock } from 'lucide-react';

interface PlannedModulePageProps {
  moduleName: string;
  category: string;
  description: string;
  backendStatus: string;
}

export const PlannedModulePage: React.FC<PlannedModulePageProps> = ({
  moduleName,
  category,
  description,
  backendStatus,
}) => {
  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-1 border-b border-slate-200/80 pb-4">
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">{moduleName}</h1>
          <Badge variant="outline">{category}</Badge>
        </div>
        <p className="text-xs text-slate-500">{description}</p>
      </div>

      {/* Honest Backend Status Card */}
      <Card className="border-slate-200/90 shadow-xs">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-amber-500" />
            <CardTitle>Planned Enterprise Capability</CardTitle>
          </div>
          <CardDescription>
            Architectural contract & backend readiness status
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4 text-xs text-slate-600 leading-relaxed">
          <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-4 text-amber-900 space-y-2">
            <p className="font-semibold text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
              Backend Service Integration Notice
            </p>
            <p className="text-xs text-amber-800 leading-relaxed">
              {backendStatus}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div className="p-3 rounded-lg border border-slate-100 bg-slate-50">
              <span className="block font-semibold text-slate-700 text-xs mb-1">
                Security & RBAC Enforcement
              </span>
              <p className="text-slate-500 text-[11px] leading-relaxed">
                Static permission definitions exist in <code className="text-slate-800">role-permissions.ts</code>. Candidate users remain strictly isolated from internal entities.
              </p>
            </div>

            <div className="p-3 rounded-lg border border-slate-100 bg-slate-50">
              <span className="block font-semibold text-slate-700 text-xs mb-1">
                Data Integrity
              </span>
              <p className="text-slate-500 text-[11px] leading-relaxed">
                In accordance with Collaborators architecture guidelines, no fabricated statistics or mock engine data are generated on the client.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
