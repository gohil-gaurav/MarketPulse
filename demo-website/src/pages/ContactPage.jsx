import { useRef, useState } from 'react';
import { Building2, CheckCircle2, Send } from 'lucide-react';
import { useVisitor } from '@/hooks/useVisitor';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ContactPage() {
  const {
    visitor,
    demoCompanies,
    companiesLoading,
    selectDemoCompany,
    trackEvent,
    generateUuid,
  } = useVisitor();

  const [enquiryName, setEnquiryName] = useState('');
  const [enquiryEmail, setEnquiryEmail] = useState('');
  const [enquiryPhone, setEnquiryPhone] = useState('');
  const [enquiryMessage, setEnquiryMessage] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedInfo, setSubmittedInfo] = useState(null);

  // Stable eventId per logical submission attempt to keep network retries idempotent
  const pendingEventIdRef = useRef(null);

  const selectedCompany = demoCompanies.find(
    (c) => c.publicCompanyKey === visitor?.publicCompanyKey,
  );

  const validateForm = () => {
    if (enquiryName.trim().length < 2 || enquiryName.trim().length > 100) {
      return 'Please enter your full name (2–100 characters).';
    }
    if (!EMAIL_REGEX.test(enquiryEmail.trim())) {
      return 'Please enter a valid work email address.';
    }
    if (enquiryPhone.trim() && (enquiryPhone.trim().length < 5 || enquiryPhone.trim().length > 20)) {
      return 'Phone number must be 5–20 characters when provided.';
    }
    if (enquiryMessage.trim().length < 10 || enquiryMessage.trim().length > 1000) {
      return 'Please describe your ERP requirements (10–1000 characters).';
    }
    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }

    setError('');
    setSubmitting(true);
    if (!pendingEventIdRef.current) {
      pendingEventIdRef.current = generateUuid();
    }

    try {
      const metadata = {
        enquiryName: enquiryName.trim(),
        enquiryEmail: enquiryEmail.trim().toLowerCase(),
        enquiryMessage: enquiryMessage.trim(),
      };
      if (enquiryPhone.trim()) {
        metadata.enquiryPhone = enquiryPhone.trim();
      }

      const result = await trackEvent({
        eventId: pendingEventIdRef.current,
        eventType: 'Contact Form Submission',
        visitedPage: '/contact',
        metadata,
      });

      setSubmittedInfo({
        activityId: result?.activity?.id || null,
        companyLabel: selectedCompany?.displayName || 'Unlinked Anonymous Visitor',
      });
      pendingEventIdRef.current = null;
      setEnquiryName('');
      setEnquiryEmail('');
      setEnquiryPhone('');
      setEnquiryMessage('');
    } catch (err) {
      setError(
        err?.response?.data?.error?.message ||
          'Unable to submit enquiry right now. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid gap-10 lg:grid-cols-12">
      {/* Left Column: Demo Association Control */}
      <div className="space-y-6 lg:col-span-5">
        <div className="space-y-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--je-muted)]">
            Request Product Demo
          </p>
          <h1 className="font-editorial text-4xl font-semibold leading-tight text-[var(--je-obsidian)]">
            Connect with the JewelERP demonstration team.
          </h1>
          <p className="text-sm leading-relaxed text-[var(--je-muted)]">
            Submitting this enquiry records a validated{' '}
            <strong className="text-[var(--je-obsidian)]">Contact Form Submission</strong> event in
            MarketPulse, where authorized sales users can manually convert it into a Lead.
          </p>
        </div>

        <div className="rounded-[8px] border border-[var(--je-stone)] bg-[var(--je-surface-tint)]/70 p-5 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--je-obsidian)]">
            <Building2 className="h-4 w-4 text-[var(--je-champagne)]" aria-hidden="true" />
            <span>Simulated Demo Company Association</span>
          </div>
          <p className="text-xs leading-relaxed text-[var(--je-muted)]">
            Associate this browser session with a fictional demo company (labeled{' '}
            <em>Simulated Demo Identity</em>) or submit anonymously and link later.
          </p>

          <div>
            <label
              htmlFor="contact-demo-company"
              className="block text-xs font-medium text-[var(--je-obsidian)]"
            >
              Simulated Company
            </label>
            <select
              id="contact-demo-company"
              value={visitor?.publicCompanyKey || ''}
              disabled={companiesLoading || submitting}
              onChange={(e) => selectDemoCompany(e.target.value)}
              className="mt-1.5 w-full rounded-[6px] border border-[var(--je-stone)] bg-[var(--je-ivory)] px-3 py-2 text-sm text-[var(--je-obsidian)] focus:outline-none focus:ring-2 focus:ring-[var(--je-champagne)]"
            >
              <option value="">Anonymous Visitor (Unlinked)</option>
              {demoCompanies.map((company) => (
                <option key={company.publicCompanyKey} value={company.publicCompanyKey}>
                  {company.displayName} ({company.location})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Right Column: Validated Enquiry Form */}
      <div className="lg:col-span-7">
        <div className="rounded-[8px] border border-[var(--je-stone)] bg-[var(--je-ivory)] p-6 sm:p-8">
          {submittedInfo && (
            <div
              role="status"
              className="mb-6 flex items-start gap-3 rounded-[6px] border border-[var(--je-champagne)] bg-[var(--je-obsidian)] p-4 text-xs text-[var(--je-ivory)]"
            >
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0 text-[var(--je-champagne)]"
                aria-hidden="true"
              />
              <div>
                <p className="font-semibold text-[var(--je-champagne)]">
                  Enquiry recorded successfully
                </p>
                <p className="mt-0.5 text-[var(--je-stone)]">
                  Persisted for <strong className="text-[var(--je-ivory)]">{submittedInfo.companyLabel}</strong>.
                  {submittedInfo.activityId ? ` Reference: ${submittedInfo.activityId}` : ''}
                </p>
              </div>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mb-5 rounded-[6px] border border-red-300 bg-red-50 px-4 py-3 text-xs text-red-900"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label
                htmlFor="enquiry-name"
                className="block text-xs font-medium text-[var(--je-obsidian)]"
              >
                Full Name *
              </label>
              <input
                id="enquiry-name"
                type="text"
                required
                maxLength={100}
                value={enquiryName}
                onChange={(e) => setEnquiryName(e.target.value)}
                placeholder="e.g. Kavya Zaveri"
                className="mt-1.5 w-full rounded-[6px] border border-[var(--je-stone)] bg-white px-3 py-2 text-sm text-[var(--je-obsidian)] focus:outline-none focus:ring-2 focus:ring-[var(--je-champagne)]"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="enquiry-email"
                  className="block text-xs font-medium text-[var(--je-obsidian)]"
                >
                  Work Email *
                </label>
                <input
                  id="enquiry-email"
                  type="email"
                  required
                  maxLength={254}
                  value={enquiryEmail}
                  onChange={(e) => setEnquiryEmail(e.target.value)}
                  placeholder="name@company.in"
                  className="mt-1.5 w-full rounded-[6px] border border-[var(--je-stone)] bg-white px-3 py-2 text-sm text-[var(--je-obsidian)] focus:outline-none focus:ring-2 focus:ring-[var(--je-champagne)]"
                />
              </div>

              <div>
                <label
                  htmlFor="enquiry-phone"
                  className="block text-xs font-medium text-[var(--je-obsidian)]"
                >
                  Phone (Optional)
                </label>
                <input
                  id="enquiry-phone"
                  type="tel"
                  maxLength={20}
                  value={enquiryPhone}
                  onChange={(e) => setEnquiryPhone(e.target.value)}
                  placeholder="+91 98200 11223"
                  className="mt-1.5 w-full rounded-[6px] border border-[var(--je-stone)] bg-white px-3 py-2 text-sm text-[var(--je-obsidian)] focus:outline-none focus:ring-2 focus:ring-[var(--je-champagne)]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="enquiry-message"
                className="block text-xs font-medium text-[var(--je-obsidian)]"
              >
                Business Focus &amp; Requirements *
              </label>
              <textarea
                id="enquiry-message"
                rows={4}
                required
                maxLength={1000}
                value={enquiryMessage}
                onChange={(e) => setEnquiryMessage(e.target.value)}
                placeholder="Tell us about your karigar bench, branch inventory, or retail POS needs..."
                className="mt-1.5 w-full rounded-[6px] border border-[var(--je-stone)] bg-white px-3 py-2 text-sm text-[var(--je-obsidian)] focus:outline-none focus:ring-2 focus:ring-[var(--je-champagne)]"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <p className="text-[11px] text-[var(--je-muted)]">
                Minimal demo data only; never shares private CRM records.
              </p>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-[6px] bg-[var(--je-obsidian)] px-5 py-2.5 text-sm font-medium text-[var(--je-ivory)] transition-opacity hover:opacity-90 disabled:opacity-60"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                <span>{submitting ? 'Submitting...' : 'Submit Enquiry'}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default ContactPage;
