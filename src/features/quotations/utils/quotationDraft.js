// Pure helpers for the A05 quotation editor form state.

let keySeq = 0
export const nextKey = () => `line-${++keySeq}`

export const giftBoxComponentTitle = (component) =>
  component.variantLabel ? `${component.name} · ${component.variantLabel}` : component.name

export function giftBoxComponentUnitPrice(box, component) {
  const quantity = Number(component.quantity)
  if (component.unitPrice != null) return String(component.unitPrice)
  if (component.lineTotal != null && quantity > 0) {
    return (Number(component.lineTotal) / quantity).toFixed(2)
  }
  if (component.type === 'PRODUCT' && box.components.length === 1 && quantity > 0 && box.lineTotal != null) {
    return (Number(box.lineTotal) / quantity).toFixed(2)
  }
  return ''
}

export function giftBoxComponentLine(box, component, sourceItemReference) {
  return {
    key: nextKey(),
    sourceItemReference,
    variantId: component.variantId,
    title: giftBoxComponentTitle(component),
    requestedQuantity: component.quantity,
    quantity: String(component.quantity),
    unitPrice: giftBoxComponentUnitPrice(box, component),
    note: '',
    substitution: false,
    availability: null,
  }
}

/** Converts a draft view into editable form state. */
export function draftState(q, orderItems = []) {
  const giftBoxes = new Map(orderItems.filter((item) => item.itemType === 'GIFT_BOX').map((item) => [item.itemReference, item]))
  const componentLines = (item, sourceItemReference) =>
    item.components.map((component) => giftBoxComponentLine(item, component, sourceItemReference))
  return {
    lines: q.items.flatMap((i) => {
      const giftBox = giftBoxes.get(i.sourceItemReference)
      // A gift box arrives as one request line; seed its editable quote from the customer's saved components.
      if (giftBox && i.variantId == null && i.title === giftBox.title) {
        return componentLines(giftBox, i.sourceItemReference)
      }
      return [{
        key: nextKey(),
        sourceItemReference: i.sourceItemReference,
        variantId: i.variantId,
        title: i.title,
        requestedQuantity: i.requestedQuantity,
        quantity: String(i.quantity),
        unitPrice: i.unitPrice,
        note: i.note ?? '',
        substitution: i.substitution,
        availability: i.availability,
      }]
    }),
    charges: q.charges.map((c) => ({ key: nextKey(), type: c.type, label: c.label, amount: c.amount })),
    proposedDeliveryDate: q.proposedDeliveryDate ?? '',
    extraPreparationDays: String(q.extraPreparationDays ?? 0),
    ownerMessage: q.ownerMessage ?? '',
  }
}

/** Form state to the PATCH /admin/quotations/{id}/draft body. */
export function draftBody(state, version) {
  return {
    items: state.lines.map((l) => ({
      sourceItemReference: l.sourceItemReference || null,
      variantId: l.variantId ?? null,
      title: l.title,
      substitution: Boolean(l.substitution),
      quantity: Number(l.quantity),
      unitPrice: l.unitPrice === '' ? null : String(l.unitPrice),
      note: l.note.trim() || null,
    })),
    charges: state.charges.map((c) => ({ type: c.type, label: c.label?.trim() || null, amount: c.amount === '' ? null : String(c.amount) })),
    proposedDeliveryDate: state.proposedDeliveryDate || null,
    extraPreparationDays: Number(state.extraPreparationDays || 0),
    ownerMessage: state.ownerMessage.trim() || null,
    version,
  }
}

/** Live totals for the summary while editing (the server recalculates on save). */
export function draftTotals(state) {
  const cents = (v) => Math.round(Number(v || 0) * 100)
  const items = state.lines.reduce((n, l) => n + cents(l.unitPrice) * Number(l.quantity || 0), 0)
  const charges = state.charges.reduce((n, c) => n + cents(c.amount), 0)
  return { itemsSubtotal: (items / 100).toFixed(2), chargesTotal: (charges / 100).toFixed(2), total: ((items + charges) / 100).toFixed(2) }
}
