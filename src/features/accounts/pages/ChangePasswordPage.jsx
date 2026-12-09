import { Card } from '../../../components/ui'
import ChangePasswordForm from '../components/ChangePasswordForm.jsx'

/** C16 Change Password. Other devices are signed out by the backend after a change. */
export default function ChangePasswordPage() {
  return (
    <Card className="max-w-xl">
      <h2 className="mb-4 text-2xl">Change Password</h2>
      <ChangePasswordForm />
    </Card>
  )
}
