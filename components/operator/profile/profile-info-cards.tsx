import { BUSINESS_TYPE_OPTIONS, OperatorBusinessInfo } from "@/lib/operator-onboarding";

const TYPE_LABEL = Object.fromEntries(BUSINESS_TYPE_OPTIONS.map((o) => [o.id, o.label]));

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
      <dt className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">{label}</dt>
      <dd className="font-body text-sm text-navy sm:text-right">{value || <span className="text-text-grey">Not set</span>}</dd>
    </div>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-navy/10 bg-white p-6">
      <h3 className="font-heading text-lg font-semibold text-navy">{title}</h3>
      <dl className="mt-4 flex flex-col gap-3">{children}</dl>
    </div>
  );
}

export function BusinessInfoCard({ business }: { business: OperatorBusinessInfo }) {
  return (
    <Card title="Business Information">
      <Row label="Registered Business Name" value={business.businessName} />
      <Row label="Business Email" value={business.businessEmail} />
      <Row label="Business Phone" value={business.businessPhone ? `+91 ${business.businessPhone}` : ""} />
      <Row label="Address" value={business.address} />
      <Row label="City" value={business.city} />
      <Row label="State" value={business.state} />
      <Row label="PIN Code" value={business.pinCode} />
      {business.yearOfEstablishment && <Row label="Year of Establishment" value={business.yearOfEstablishment} />}
      {business.websiteUrl && <Row label="Website" value={business.websiteUrl} />}
      {business.businessDescription && (
        <div className="pt-1">
          <dt className="font-body text-xs font-semibold uppercase tracking-wide text-text-grey">Description</dt>
          <dd className="mt-1 font-body text-sm text-navy">{business.businessDescription}</dd>
        </div>
      )}
    </Card>
  );
}

/** Contact phone/email/address are the SAME underlying fields as Business
 *  Information's own phone/email/address — presented again here under a
 *  people-facing framing (Task 4), not a second, independently-editable
 *  copy that could drift out of sync. Only "Primary Contact Person" is a
 *  genuinely distinct field (see ProfileEditForm's comment on why it's
 *  edited here and nowhere else). */
export function ContactInfoCard({ business }: { business: OperatorBusinessInfo }) {
  return (
    <Card title="Contact Information">
      <Row label="Primary Contact Person" value={business.contactPersonName ?? ""} />
      <Row label="Contact Phone" value={business.businessPhone ? `+91 ${business.businessPhone}` : ""} />
      <Row label="Contact Email" value={business.businessEmail} />
      <Row label="Business Address" value={business.address} />
    </Card>
  );
}

export function BusinessCategoriesCard({ business }: { business: OperatorBusinessInfo }) {
  return (
    <div className="rounded-2xl border border-navy/10 bg-white p-6">
      <h3 className="font-heading text-lg font-semibold text-navy">Business Categories</h3>
      <p className="mt-1 font-body text-sm text-text-grey">The service categories your business operates under.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {business.businessTypes.length > 0 ? (
          business.businessTypes.map((t) => (
            <span key={t} className="rounded-full border border-navy/15 bg-mint/20 px-3.5 py-1.5 font-body text-sm font-medium text-navy">
              {TYPE_LABEL[t]}
            </span>
          ))
        ) : (
          <span className="font-body text-sm text-text-grey">No categories selected yet.</span>
        )}
      </div>
    </div>
  );
}
