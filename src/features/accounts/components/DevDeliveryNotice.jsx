import { Alert } from '../../../components/ui'

/**
 * Honest notice about how codes and links are delivered. DEV_LOG means the backend's
 * development adapter writes them to the server console; nothing reaches a phone or inbox.
 */
export default function DevDeliveryNotice({ channel, what = 'code' }) {
  if (channel === 'DEV_LOG') {
    return (
      <Alert tone="warning" title="Development mode: nothing is sent">
        No SMS or email provider is connected yet. The {what} is written to the backend console log for testing.
      </Alert>
    )
  }
  if (channel === 'NONE') {
    return (
      <Alert tone="error" title="Not available yet">
        {what === 'code'
          ? 'Phone verification is not available yet. Please contact the shop.'
          : 'Password recovery by email is not available yet. Please contact the shop.'}
      </Alert>
    )
  }
  return null
}
