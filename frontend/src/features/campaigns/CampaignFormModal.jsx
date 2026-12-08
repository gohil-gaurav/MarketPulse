import { useState } from 'react';
import { Check, Search } from 'lucide-react';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Dialog } from '@/components/common/Dialog';
import { ErrorAlert } from '@/components/common/ErrorAlert';
import { Input } from '@/components/common/Input';
import { Select } from '@/components/common/Select';
import { Textarea } from '@/components/common/Textarea';
import { findTargetCompanies } from '@/services/campaignService';

const COMPANY_SIZES = ['Small', 'Medium', 'Large'];

function toDateInputValue(value, fallbackOffsetDays = 0) {
  if (value) {
    const d = new Date(value);
    if (!Number.isNaN(d.getTime())) {
      return d.toISOString().slice(0, 10);
    }
  }
  const d = new Date();
  d.setDate(d.getDate() + fallbackOffsetDays);
  return d.toISOString().slice(0, 10);
}

function CampaignFormBody({ initialCampaign, onClose, onSubmit }) {
  const isEditing = Boolean(initialCampaign);
  const isActiveCampaign = initialCampaign?.status === 'Active';

  const [name, setName] = useState(initialCampaign?.name || '');
  const [description, setDescription] = useState(initialCampaign?.description || '');
  const [targetIndustry, setTargetIndustry] = useState(
    initialCampaign?.targetIndustry || 'All',
  );
  const [targetLocation, setTargetLocation] = useState(
    initialCampaign?.targetLocation || 'All',
  );
  const [targetCompanySizes, setTargetCompanySizes] = useState(
    initialCampaign?.targetCompanySizes || [],
  );
  const [minIntentScore, setMinIntentScore] = useState(
    initialCampaign?.minIntentScore ?? 40,
  );
  const [startDate, setStartDate] = useState(() =>
    toDateInputValue(initialCampaign?.startDate, 0),
  );
  const [endDate, setEndDate] = useState(() =>
    toDateInputValue(initialCampaign?.endDate, 30),
  );
  const [status, setStatus] = useState(initialCampaign?.status || 'Draft');
  const [targetMetric, setTargetMetric] = useState(
    initialCampaign?.targetMetric || 'converted_leads',
  );
  const [targetGoal, setTargetGoal] = useState(initialCampaign?.targetGoal ?? 2);

  const [matchedCompanies, setMatchedCompanies] = useState([]);
  const [selectedCompanyIds, setSelectedCompanyIds] = useState([]);
  const [targetMeta, setTargetMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loadingTargets, setLoadingTargets] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  function toggleSize(size) {
    setTargetCompanySizes((prev) =>
      prev.includes(size) ? prev.filter((item) => item !== size) : [...prev, size],
    );
  }

  function toggleCompany(id) {
    setSelectedCompanyIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }

  async function handleFindTargetCompanies(nextPage = 1) {
    setLoadingTargets(true);
    setError('');
    try {
      const { companies, meta } = await findTargetCompanies({
        industry: targetIndustry || undefined,
        location: targetLocation || undefined,
        minIntentScore: Number(minIntentScore) || 0,
        sizes: targetCompanySizes.length > 0 ? targetCompanySizes.join(',') : undefined,
        page: nextPage,
        limit: 50,
      });
      if (nextPage === 1) {
        setMatchedCompanies(companies);
        setSelectedCompanyIds(companies.map((c) => c.id));
      } else {
        setMatchedCompanies((prev) => {
          const seen = new Set(prev.map((p) => p.id));
          return [...prev, ...companies.filter((c) => !seen.has(c.id))];
        });
        setSelectedCompanyIds((prev) => Array.from(new Set([...prev, ...companies.map((c) => c.id)])));
      }
      setTargetMeta(meta);
    } catch (err) {
      setError(err?.response?.data?.error?.message || 'Failed to query matching companies.');
    } finally {
      setLoadingTargets(false);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    if (new Date(endDate) < new Date(startDate)) {
      setError('End date must be on or after start date.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: name.trim(),
        description: description.trim(),
        targetIndustry: targetIndustry.trim(),
        targetLocation: targetLocation.trim(),
        targetCompanySizes,
        minIntentScore: Number(minIntentScore),
        endDate: new Date(`${endDate}T23:59:59.999Z`).toISOString(),
        status,
        targetMetric,
        targetGoal: Number(targetGoal),
      };

      if (!isActiveCampaign) {
        payload.startDate = new Date(`${startDate}T00:00:00.000Z`).toISOString();
      }

      if (!isEditing && selectedCompanyIds.length > 0) {
        payload.companyIds = selectedCompanyIds;
      }

      await onSubmit(payload);
      onClose();
    } catch (err) {
      setError(
        err?.response?.data?.error?.message ||
          err?.message ||
          'Failed to save campaign.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error ? <ErrorAlert message={error} /> : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          label="Campaign Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Q4 Jewellery ERP High-Intent Outreach"
          required
          minLength={3}
          maxLength={150}
        />
        <Select
          label="Status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          options={
            isEditing
              ? initialCampaign.status === 'Draft'
                ? [
                    { value: 'Draft', label: 'Draft' },
                    { value: 'Active', label: 'Active' },
                  ]
                : [
                    { value: 'Active', label: 'Active' },
                    { value: 'Completed', label: 'Completed' },
                  ]
              : [
                  { value: 'Draft', label: 'Draft' },
                  { value: 'Active', label: 'Active' },
                ]
          }
        />
      </div>

      <Textarea
        label="Description"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        placeholder="Describe campaign messaging, offer, and target audience goals..."
        rows={3}
        required
        minLength={5}
        maxLength={2000}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Input
          label="Target Industry"
          value={targetIndustry}
          onChange={(e) => setTargetIndustry(e.target.value)}
          placeholder="All or Jewellery Retail"
          required
          minLength={2}
          maxLength={80}
        />
        <Input
          label="Target Location"
          value={targetLocation}
          onChange={(e) => setTargetLocation(e.target.value)}
          placeholder="All or Mumbai"
          required
          minLength={2}
          maxLength={120}
        />
        <Input
          label="Min Intent Score (0-100)"
          type="number"
          min={0}
          max={100}
          value={minIntentScore}
          onChange={(e) => setMinIntentScore(e.target.value)}
          required
        />
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-medium text-neutral-700 dark:text-neutral-300">
          Target Company Sizes (optional)
        </label>
        <div className="flex flex-wrap gap-2">
          {COMPANY_SIZES.map((size) => {
            const selected = targetCompanySizes.includes(size);
            return (
              <button
                key={size}
                type="button"
                onClick={() => toggleSize(size)}
                className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                  selected
                    ? 'border-neutral-900 bg-neutral-900 text-white dark:border-neutral-100 dark:bg-neutral-100 dark:text-neutral-900'
                    : 'border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-300'
                }`}
              >
                {selected ? <Check className="h-3.5 w-3.5" /> : null}
                {size}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <Input
          label="Start Date"
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          disabled={isActiveCampaign}
          required
        />
        <Input
          label="End Date"
          type="date"
          value={endDate}
          onChange={(e) => setEndDate(e.target.value)}
          required
        />
        <Select
          label="Target Metric"
          value={targetMetric}
          onChange={(e) => setTargetMetric(e.target.value)}
          options={[
            { value: 'converted_leads', label: 'Converted Leads' },
            { value: 'enquiries', label: 'Website Enquiries' },
          ]}
        />
        <Input
          label="Target Goal"
          type="number"
          min={1}
          max={100000}
          value={targetGoal}
          onChange={(e) => setTargetGoal(e.target.value)}
          required
        />
      </div>

      {!isEditing ? (
        <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-3 dark:border-neutral-800 dark:bg-neutral-900/50">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                Snapshot Target Audience ({selectedCompanyIds.length} selected)
              </p>
              <p className="text-xs text-neutral-500">
                Query active companies matching your criteria to include in the initial campaign snapshot.
              </p>
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => handleFindTargetCompanies(1)}
              loading={loadingTargets}
            >
              <Search className="mr-1.5 h-3.5 w-3.5" />
              Find Matching Companies
            </Button>
          </div>

          {matchedCompanies.length > 0 ? (
            <div className="mt-3 max-h-40 space-y-1.5 overflow-y-auto pr-1">
              {matchedCompanies.map((company) => {
                const checked = selectedCompanyIds.includes(company.id);
                return (
                  <label
                    key={company.id}
                    className="flex cursor-pointer items-center justify-between rounded border border-neutral-200 bg-white px-2.5 py-1.5 text-xs dark:border-neutral-800 dark:bg-neutral-950"
                  >
                    <span className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleCompany(company.id)}
                        className="rounded border-neutral-300"
                      />
                      <span className="font-medium text-neutral-900 dark:text-neutral-100">
                        {company.name}
                      </span>
                      <span className="text-neutral-500">
                        {company.industry} · {company.location} · {company.size}
                      </span>
                    </span>
                    <Badge variant={company.intentScore >= 70 ? 'success' : 'neutral'}>
                      {company.intentScore}/100
                    </Badge>
                  </label>
                );
              })}
              {targetMeta.page < targetMeta.totalPages ? (
                <div className="pt-1 text-center">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => handleFindTargetCompanies(targetMeta.page + 1)}
                    loading={loadingTargets}
                  >
                    Load more ({matchedCompanies.length} of {targetMeta.total})
                  </Button>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}

      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" loading={submitting}>
          {isEditing ? 'Save Changes' : 'Create Campaign'}
        </Button>
      </div>
    </form>
  );
}

export function CampaignFormModal({
  open,
  onClose,
  initialCampaign = null,
  onSubmit,
}) {
  const isEditing = Boolean(initialCampaign);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={isEditing ? 'Edit Campaign' : 'Create Marketing Campaign'}
      description={
        isEditing
          ? 'Update campaign details, targeting criteria, or lifecycle status.'
          : 'Define target audience criteria and snapshot initial accounts.'
      }
      size="lg"
    >
      {open ? (
        <CampaignFormBody
          key={initialCampaign?.id || 'new'}
          initialCampaign={initialCampaign}
          onClose={onClose}
          onSubmit={onSubmit}
        />
      ) : null}
    </Dialog>
  );
}

export default CampaignFormModal;
