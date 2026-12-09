import { Alert, Card } from '../components/ui'

/** Destination of the route guard until real sign-in is built in Issue #2. */
export default function SignInPendingPage() {
  return (
    <Card className="mx-auto max-w-xl">
      <h1 className="text-3xl font-bold">Sign in</h1>
      <Alert tone="info" className="mt-4" title="Sign-in is not available yet">
        Customer and owner accounts are part of the Accounts and Security module. Protected pages stay
        locked until it is implemented.
      </Alert>
    </Card>
  )
}
