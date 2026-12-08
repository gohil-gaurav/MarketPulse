import { useSearchParams } from 'react-router-dom';
import PagePlaceholder from '@/components/common/PagePlaceholder';

export function CompaniesPage() {
  const [searchParams] = useSearchParams();
  const searchTerm = searchParams.get('search') || '';

  return (
    <PagePlaceholder
      breadcrumb="Workspace / Companies"
      title="Companies"
      description="Centralized B2B account registry with server-side search, filters, intent sorting, and pagination."
      plannedPhase="Phase 06 (MP-024)"
      routeNote={
        searchTerm
          ? `Header company search parameter received ("${searchTerm}"). Server-side company queries will connect in MP-024.`
          : undefined
      }
    />
  );
}

export default CompaniesPage;
