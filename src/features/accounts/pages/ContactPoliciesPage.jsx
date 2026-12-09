import { Alert, Card, Spinner } from '../../../components/ui'
import { formatPhone } from '../../../utils/phone.js'
import PageHeader from '../components/PageHeader.jsx'
import { useBusinessInfo } from '../hooks/useBusinessInfo.js'

function whatsappLink(number) {
  const digits = (number ?? '').replace(/\D/g, '').replace(/^0/, '94')
  return digits ? `https://wa.me/${digits}` : null
}

/** C12 Contact and Policies: business contact details, FAQs and published policies from the API. */
export default function ContactPoliciesPage() {
  const { data, error, loading } = useBusinessInfo()

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Contact and Policies' }]}
        eyebrow="Contact and policies"
        title="We're Here to Help"
        intro="Reach us for order questions, personalized gifts or bulk orders."
      />
      {loading && <Spinner label="Loading business information" />}
      {error && <Alert tone="error">We could not load the contact details. Please try again later.</Alert>}
      {data && (
        <div className="flex flex-col gap-8">
          <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
            <Card className="flex flex-col gap-3">
              <h2 className="text-2xl">{data.businessName}</h2>
              {data.description && <p className="text-small text-muted">{data.description}</p>}
              <dl className="grid gap-3 text-small">
                <ContactRow label="Shop address">{data.shopAddress}</ContactRow>
                {data.contactPhone && (
                  <ContactRow label="Phone">
                    <a className="text-rose hover:underline" href={`tel:${data.contactPhone.replace(/\s/g, '')}`}>
                      {formatPhone(data.contactPhone)}
                    </a>
                  </ContactRow>
                )}
                {data.whatsappNumber && (
                  <ContactRow label="WhatsApp">
                    <a className="text-rose hover:underline" href={whatsappLink(data.whatsappNumber)} target="_blank" rel="noreferrer">
                      {formatPhone(data.whatsappNumber)}
                    </a>
                  </ContactRow>
                )}
                {data.email && (
                  <ContactRow label="Email">
                    <a className="text-rose hover:underline" href={`mailto:${data.email}`}>{data.email}</a>
                  </ContactRow>
                )}
                {data.openingHours && <ContactRow label="Opening hours"><span className="whitespace-pre-line">{data.openingHours}</span></ContactRow>}
                {(data.facebookUrl || data.instagramUrl) && (
                  <ContactRow label="Social">
                    <span className="flex gap-4">
                      {data.facebookUrl && <a className="text-rose hover:underline" href={data.facebookUrl} target="_blank" rel="noreferrer">Facebook</a>}
                      {data.instagramUrl && <a className="text-rose hover:underline" href={data.instagramUrl} target="_blank" rel="noreferrer">Instagram</a>}
                    </span>
                  </ContactRow>
                )}
              </dl>
            </Card>
            <Card className="flex flex-col gap-3">
              <h2 className="text-2xl">Frequently Asked Questions</h2>
              {data.faqs.length === 0 ? (
                <p className="text-small text-muted">No questions have been published yet.</p>
              ) : (
                data.faqs.map((faq) => <Expandable key={faq.slug} title={faq.title} content={faq.content} />)
              )}
            </Card>
          </div>
          <section aria-labelledby="policies-heading" className="flex flex-col gap-3">
            <h2 id="policies-heading" className="text-3xl">Store Policies</h2>
            {data.policies.length === 0 ? (
              <p className="text-small text-muted">Store policies will be published here by the shop owner.</p>
            ) : (
              data.policies.map((p) => <Expandable key={p.slug} id={p.slug} title={p.title} content={p.content} />)
            )}
          </section>
        </div>
      )}
    </>
  )
}

function ContactRow({ label, children }) {
  return (
    <div>
      <dt className="text-caption font-semibold uppercase tracking-wide text-muted">{label}</dt>
      <dd className="mt-1 text-ink">{children}</dd>
    </div>
  )
}

function Expandable({ id, title, content }) {
  return (
    <details id={id} className="group rounded-input border border-border bg-surface p-4">
      <summary className="cursor-pointer list-none text-label text-ink marker:hidden">
        <span className="flex items-center justify-between gap-4">
          {title}
          <span aria-hidden="true" className="text-rose transition-transform group-open:rotate-45">+</span>
        </span>
      </summary>
      <p className="mt-3 whitespace-pre-line text-small text-muted">{content}</p>
    </details>
  )
}
