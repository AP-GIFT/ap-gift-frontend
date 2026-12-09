import { useState } from 'react'
import { Card, Tabs } from '../../../components/ui'
import { DeliverySettingsPanel } from '../../delivery'
import { PaymentSettingsPanel } from '../../finance'
import BusinessProfileForm from '../components/BusinessProfileForm.jsx'
import ChangePasswordForm from '../components/ChangePasswordForm.jsx'
import PoliciesManager from '../components/PoliciesManager.jsx'
import ProfileForm from '../components/ProfileForm.jsx'
import SessionsList from '../components/SessionsList.jsx'

const TABS = [
  { value: 'business', label: 'Business Profile' },
  { value: 'delivery', label: 'Delivery Settings' },
  { value: 'payment', label: 'Payment Settings' },
  { value: 'policies', label: 'Store Policies' },
  { value: 'account', label: 'Account Settings' },
]

/** A14 Settings and Policies. The Delivery tab is Module 8; the Payment tab is Module 7. */
export default function OwnerSettingsPage() {
  const [tab, setTab] = useState('business')

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-4xl">Settings and Policies</h1>
        <p className="mt-2 text-small text-muted">Manage the business details, policies and your owner account.</p>
      </div>
      <Tabs tabs={TABS} value={tab} onChange={setTab} label="Settings sections" />
      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
        {tab === 'business' && <Card><BusinessProfileForm /></Card>}
        {tab === 'delivery' && <DeliverySettingsPanel />}
        {tab === 'payment' && <PaymentSettingsPanel />}
        {tab === 'policies' && <Card><PoliciesManager /></Card>}
        {tab === 'account' && (
          <div className="grid gap-6 xl:grid-cols-2">
            <Card>
              <h2 className="mb-4 text-2xl">Owner Profile</h2>
              <ProfileForm />
            </Card>
            <Card>
              <h2 className="mb-4 text-2xl">Change Password</h2>
              <ChangePasswordForm />
            </Card>
            <Card className="xl:col-span-2">
              <h2 className="mb-4 text-2xl">Signed-in Devices</h2>
              <SessionsList />
            </Card>
          </div>
        )}
      </div>
    </div>
  )
}
