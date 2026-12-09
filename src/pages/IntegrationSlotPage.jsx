import { Alert, Card } from '../components/ui'

/**
 * Shown where another module's screen will be plugged in. It says honestly that the
 * feature is not built yet instead of showing sample data.
 */
export default function IntegrationSlotPage({ title, module, description }) {
  return (
    <Card className="max-w-2xl">
      <h1 className="text-3xl">{title}</h1>
      <Alert tone="info" className="mt-4" title={`Provided by ${module}`}>
        {description ?? 'This screen is built by its owning module and will appear here once it is implemented.'}
      </Alert>
    </Card>
  )
}
