import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { Alert, Card, StatusBadge } from '../../../components/ui'
import { PATHS } from '../../../constants/routes.js'
import { useAuth } from '../../../hooks/useAuth.js'
import { formatDate } from '../../../utils/format.js'
import { formatPhone } from '../../../utils/phone.js'
import { fetchAccountSummary, fetchAddresses } from '../api/accountApi.js'
import { useBusinessInfo } from '../hooks/useBusinessInfo.js'

function whatsappLink(number) {
  const digits = (number ?? '').replace(/\D/g, '').replace(/^0/, '94')
  return digits ? `https://wa.me/${digits}` : null
}

/** C16 overview: account summary, default address and shortcuts. */
export default function AccountOverviewPage() {
  const { user } = useAuth()
  const { data: businessInfo } = useBusinessInfo()
  const [addresses, setAddresses] = useState({ loading: true, items: [], error: null })
  const [summary, setSummary] = useState(null)

  useEffect(() => {
    let active = true
    fetchAddresses()
      .then((items) => active && setAddresses({ loading: false, items, error: null }))
      .catch((error) => active && setAddresses({ loading: false, items: [], error }))
    fetchAccountSummary()
      .then((data) => active && setSummary(data))
      .catch(() => active && setSummary(null))
    return () => {
      active = false
    }
  }, [])

  const defaultAddress = addresses.items.find((a) => a.isDefault)
  const memberSince = summary?.memberSince ?? user.createdAt

  return (
    <div className="flex flex-col gap-6">
      {!user.phoneVerified && (
        <Alert
          tone="warning"
          title="Verify your mobile number"
          action={
            <Link to={PATHS.VERIFY_PHONE} className="text-label text-rose underline">
              Verify now
            </Link>
          }
        >
          A verified number lets us contact you about orders and deliveries.
        </Alert>
      )}
      <div className="grid gap-6 md:grid-cols-2">
        <Card className="flex flex-col gap-2">
          <h2 className="text-2xl">Personal Information</h2>
          <p className="text-body">{user.fullName}</p>
          <p className="text-small text-muted">{user.email}</p>
          <p className="flex items-center gap-2 text-small text-muted">
            {formatPhone(user.phone)}
            <StatusBadge tone={user.phoneVerified ? 'success' : 'warning'}>
              {user.phoneVerified ? 'Verified' : 'Not verified'}
            </StatusBadge>
          </p>
          {memberSince && (
            <p className="text-caption text-muted">
              Member since {formatDate(memberSince, { dateStyle: 'medium' })}
            </p>
          )}
          <Link to={PATHS.ACCOUNT_PROFILE} className="mt-2 text-label text-rose hover:underline">
            Edit details
          </Link>
        </Card>
        <Card className="flex flex-col gap-2">
          <h2 className="text-2xl">Default Address</h2>
          {addresses.loading && <p className="text-small text-muted">Loading addresses</p>}
          {addresses.error && <p className="text-small text-danger">{addresses.error.message}</p>}
          {!addresses.loading && !addresses.error && !defaultAddress && (
            <p className="text-small text-muted">You have not saved a delivery address yet.</p>
          )}
          {defaultAddress && (
            <address className="not-italic text-small text-muted">
              <span className="block text-body text-ink">{defaultAddress.recipientName}</span>
              {defaultAddress.addressLine1}
              {defaultAddress.addressLine2 && `, ${defaultAddress.addressLine2}`}
              <br />
              {defaultAddress.city}, {defaultAddress.district}
            </address>
          )}
          <Link to={PATHS.ACCOUNT_ADDRESSES} className="mt-2 text-label text-rose hover:underline">
            Manage addresses
          </Link>
        </Card>
      </div>
      {summary && (
        <Card className="flex flex-col gap-4">
          <h2 className="text-2xl">Account Snapshot</h2>
          <dl className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-input border border-border bg-surface p-4">
              <dt className="text-caption text-muted">Saved addresses</dt>
              <dd className="mt-1 text-xl text-ink">
                {summary.savedAddressCount} / {summary.maxAddresses}
              </dd>
              <Link to={PATHS.ACCOUNT_ADDRESSES} className="mt-2 inline-block text-caption font-medium text-rose hover:underline">
                View addresses
              </Link>
            </div>
            <div className="rounded-input border border-border bg-surface p-4">
              <dt className="text-caption text-muted">Signed-in devices</dt>
              <dd className="mt-1 text-xl text-ink">
                {summary.activeSessionCount} {summary.activeSessionCount === 1 ? 'device' : 'devices'}
              </dd>
              <Link to={PATHS.ACCOUNT_PROFILE} className="mt-2 inline-block text-caption font-medium text-rose hover:underline">
                Manage devices
              </Link>
            </div>
            <div className="rounded-input border border-border bg-surface p-4">
              <dt className="text-caption text-muted">Phone verification</dt>
              <dd className="mt-1">
                <StatusBadge tone={summary.phoneVerified ? 'success' : 'warning'}>
                  {summary.phoneVerified ? 'Verified' : 'Pending'}
                </StatusBadge>
              </dd>
              {!summary.phoneVerified && (
                <Link to={PATHS.VERIFY_PHONE} className="mt-2 inline-block text-caption font-medium text-rose hover:underline">
                  Verify number
                </Link>
              )}
            </div>
          </dl>
        </Card>
      )}
      <Card className="flex flex-col gap-3">
        <div>
          <h2 className="text-2xl">Need help?</h2>
          <p className="mt-1 text-small text-muted">
            Contact {businessInfo?.businessName ?? 'the shop'} about an order, delivery or a personalized gift.
          </p>
        </div>
        {(businessInfo?.contactPhone || businessInfo?.whatsappNumber) ? (
          <div className="flex flex-wrap gap-4 text-label">
            {businessInfo.contactPhone && (
              <a
                className="text-rose hover:underline"
                href={`tel:${businessInfo.contactPhone.replace(/\s/g, '')}`}
              >
                Call {formatPhone(businessInfo.contactPhone)}
              </a>
            )}
            {businessInfo.whatsappNumber && (
              <a
                className="text-rose hover:underline"
                href={whatsappLink(businessInfo.whatsappNumber)}
                target="_blank"
                rel="noreferrer"
              >
                WhatsApp {formatPhone(businessInfo.whatsappNumber)}
              </a>
            )}
          </div>
        ) : (
          <Link to={PATHS.CONTACT} className="text-label text-rose hover:underline">
            View contact details
          </Link>
        )}
      </Card>
    </div>
  )
}
