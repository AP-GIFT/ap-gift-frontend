import { useRemote } from '../../../hooks/useRemote.js'
import { fetchPaymentMethods } from '../api/paymentApi.js'

/** Enabled checkout payment methods from GET /payment-methods. */
export default function usePaymentMethods() {
  return useRemote(fetchPaymentMethods, 'payment-methods')
}
