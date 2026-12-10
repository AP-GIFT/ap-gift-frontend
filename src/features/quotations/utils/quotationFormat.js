// Labels and tones for Module 5 statuses. The text always carries the meaning; colour only supports it.

export const QUOTATION_STATUS = Object.freeze({
  DRAFT: { label: 'Draft', tone: 'neutral' },
  SENT: { label: 'Sent · awaiting customer', tone: 'info' },
  ACCEPTED: { label: 'Accepted', tone: 'success' },
  DECLINED: { label: 'Declined', tone: 'danger' },
  CHANGES_REQUESTED: { label: 'Changes requested', tone: 'warning' },
  SUPERSEDED: { label: 'Replaced by a newer version', tone: 'neutral' },
  WITHDRAWN: { label: 'Withdrawn', tone: 'neutral' },
  EXPIRED: { label: 'Expired', tone: 'warning' },
})

/** Customer wording (C18). */
export const CUSTOMER_QUOTATION_STATUS = Object.freeze({
  SENT: 'Quotation received',
  ACCEPTED: 'Quotation accepted',
  DECLINED: 'Quotation declined',
  CHANGES_REQUESTED: 'Changes requested',
  SUPERSEDED: 'Replaced by a revised quotation',
  WITHDRAWN: 'Withdrawn',
  EXPIRED: 'Expired',
})

export const quotationStatusOf = (status) => QUOTATION_STATUS[status] ?? { label: status ?? '-', tone: 'neutral' }

export const CHARGE_TYPES = [
  { value: 'PACKAGING', label: 'Packaging' },
  { value: 'CUSTOMIZATION', label: 'Customization' },
  { value: 'OUTSOURCING', label: 'Outsourced service' },
  { value: 'DELIVERY', label: 'Delivery' },
  { value: 'OTHER', label: 'Other' },
]

export const JOB_TYPES = [
  { value: 'MUG_DESIGN', label: 'Customized Mug Design', hint: 'Prepared by AP Gift' },
  { value: 'MUG_PRINTING', label: 'Mug Printing', hint: 'Outsourced; needs the approved design' },
  { value: 'CAKE_PREPARATION', label: 'Cake Preparation', hint: 'Outsourced' },
  { value: 'FLOWER_PREPARATION', label: 'Flower Bouquet Preparation', hint: 'Internal or outsourced' },
  { value: 'OTHER_CUSTOMIZATION', label: 'Other Customization', hint: 'Internal or outsourced' },
]
export const jobTypeLabel = (type) => JOB_TYPES.find((t) => t.value === type)?.label ?? type

export const JOB_STATUS = Object.freeze({
  PENDING: { label: 'Pending', tone: 'accent' },
  AWAITING_DESIGN_APPROVAL: { label: 'Pending · approval required', tone: 'warning' },
  IN_PROGRESS: { label: 'In Progress', tone: 'info' },
  COMPLETED: { label: 'Completed', tone: 'success' },
  CANCELLED: { label: 'Cancelled', tone: 'neutral' },
})
export const jobStatusOf = (status) => JOB_STATUS[status] ?? { label: status ?? '-', tone: 'neutral' }

export const JOB_STATUS_FILTERS = [
  { value: '', label: 'All job statuses' },
  { value: 'OPEN', label: 'Open jobs' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'AWAITING_DESIGN_APPROVAL', label: 'Awaiting design approval' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'OVERDUE', label: 'Overdue' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'CANCELLED', label: 'Cancelled' },
]

export const SERVICE_TYPES = [
  { value: 'MUG_PRINTING', label: 'Mug printing' },
  { value: 'CAKE_PREPARATION', label: 'Cake preparation' },
  { value: 'FLOWER_PREPARATION', label: 'Flower preparation' },
  { value: 'OTHER', label: 'Other service' },
]
export const serviceTypeLabel = (type) => SERVICE_TYPES.find((t) => t.value === type)?.label ?? type

export const DESIGN_LABEL = {
  AWAITING_DESIGN: 'Design not uploaded yet',
  AWAITING_CUSTOMER: 'Awaiting customer approval',
  CHANGES_REQUESTED: 'Customer requested changes',
  APPROVED: 'Design approved',
  CANCELLED: 'Design closed',
}

/** Money input helper: keeps two decimals as a string for the API (amounts are strings end to end). */
export function moneyInput(value) {
  if (value === '' || value == null) return ''
  const n = Number(value)
  return Number.isFinite(n) ? n.toFixed(2) : ''
}
