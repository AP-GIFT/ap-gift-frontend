import { Card } from '../../../components/ui'
import ProfileForm from '../components/ProfileForm.jsx'
import SessionsList from '../components/SessionsList.jsx'

/** C16 Personal Information with signed-in devices. */
export default function PersonalInfoPage() {
  return (
    <div className="flex flex-col gap-6">
      <Card>
        <h2 className="mb-4 text-2xl">Personal Information</h2>
        <ProfileForm />
      </Card>
      <Card>
        <h2 className="mb-4 text-2xl">Signed-in Devices</h2>
        <SessionsList />
      </Card>
    </div>
  )
}
