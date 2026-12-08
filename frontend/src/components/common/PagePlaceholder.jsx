import { Layers } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/common/Card';
import { EmptyState } from '@/components/common/EmptyState';
import { Badge } from '@/components/common/Badge';

export function PagePlaceholder({
  breadcrumb,
  title,
  description,
  plannedPhase,
  routeNote,
}) {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[var(--mp-text-muted-canvas)]">{breadcrumb}</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-[-0.02em] text-[var(--mp-text-primary)]">
            {title}
          </h1>
          <p className="mt-1 text-sm text-[var(--mp-text-muted-canvas)]">{description}</p>
        </div>
        <Badge tone="neutral">{plannedPhase}</Badge>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Module Placeholder</CardTitle>
          <CardDescription>
            Layout, navigation shell, and design tokens initialized in Phase 04 (MP-015 / MP-016).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <EmptyState
            icon={Layers}
            title={`${title} view awaits module integration`}
            description={
              routeNote ||
              `Functional API calls, role-based protection, and live MongoDB data for ${title} will be implemented in ${plannedPhase}.`
            }
          />
        </CardContent>
      </Card>
    </section>
  );
}

export default PagePlaceholder;
