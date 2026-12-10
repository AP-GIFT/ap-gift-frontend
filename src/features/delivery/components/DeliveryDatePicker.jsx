import { useEffect, useState } from 'react'
import { Alert } from '../../../components/ui'
import { formatMoney } from '../../../utils/format.js'
import useDeliveryAvailability from '../hooks/useDeliveryAvailability.js'
import { addMonths, longDate, monthStart, nonWorkingDaysText } from '../utils/deliveryDates.js'
import DeliveryAreaSelect from './DeliveryAreaSelect.jsx'
import DeliveryCalendar from './DeliveryCalendar.jsx'

/**
 * Reusable delivery step for Module 4 checkout and Module 5 quotations (Figma C07).
 *
 * Props:
 *  - variantIds / productIds: items being delivered (preparation time and cake restrictions)
 *  - extraPreparationDays: extra working days the caller needs (e.g. outsourced job)
 *  - value: { areaId, date }   onChange(next): next = { areaId, date, deliveryCharge, currency, earliestDate,
 *    requiredWorkingDays, eligible }
 *  - showArea (default true): hide when the caller picks the destination itself
 *  - district / town: pass both (even as '') to resolve the area from the delivery address instead of a manual
 *    area choice; the area id, charge and lead time then follow the address. A town-specific area wins over a
 *    district-wide one. The parent also receives destinationKey (district|town) to know which address was checked.
 *  - dateNote: text under the calendar (default explains requested vs confirmed dates)
 * The backend validates again when the order or quotation is saved; this component only guides the customer.
 */
export default function DeliveryDatePicker({
  variantIds = [],
  productIds = [],
  extraPreparationDays = 0,
  value = {},
  onChange,
  showArea = true,
  district,
  town,
  dateNote = 'This is your requested delivery date. The shop confirms the final delivery date.',
}) {
  const [month, setMonth] = useState(null)
  const byAddress = district !== undefined
  const destinationKey = byAddress ? `${(district ?? '').trim()}|${(town ?? '').trim()}` : null
  const { data, error, loading } = useDeliveryAvailability(month, {
    ...(byAddress
      ? { district: district?.trim() || undefined, town: town?.trim() || undefined }
      : { areaId: value.areaId ?? undefined }),
    variantIds,
    productIds,
    extraPreparationDays: extraPreparationDays || undefined,
  })

  const destination = data?.destination
  const eligible = destination?.eligible ?? null
  const selectedDay = data?.days.find((d) => d.date === value.date)
  const resolvedAreaId = byAddress ? (eligible ? destination.area?.id ?? null : null) : value.areaId ?? null

  // Tell the parent about the charge and eligibility; clear a date that is no longer available.
  useEffect(() => {
    if (!data || !onChange) return
    // An address the shop does not deliver to, or a day that is no longer available, clears the chosen date.
    const dateStillValid = !value.date || ((!selectedDay || selectedDay.available) && !(byAddress && eligible === false))
    const next = {
      areaId: resolvedAreaId,
      date: dateStillValid ? value.date ?? null : null,
      deliveryCharge: eligible ? destination.deliveryCharge : null,
      currency: destination?.currency ?? 'LKR',
      earliestDate: data.earliestDate,
      requiredWorkingDays: data.requiredWorkingDays,
      eligible,
      areaName: eligible ? destination.area?.name ?? null : null,
      message: eligible === false ? destination.message : null,
      destinationKey: loading ? null : destinationKey,
    }
    onChange(next)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- report only when backend data changes
  }, [data])

  const update = (patch) => onChange?.({
    areaId: resolvedAreaId,
    date: value.date ?? null,
    deliveryCharge: eligible ? destination?.deliveryCharge ?? null : null,
    currency: 'LKR',
    earliestDate: data?.earliestDate ?? null,
    requiredWorkingDays: data?.requiredWorkingDays ?? null,
    eligible,
    areaName: eligible ? destination?.area?.name ?? null : null,
    message: eligible === false ? destination?.message ?? null : null,
    destinationKey: loading ? null : destinationKey,
    ...patch,
  })

  // Opens on the month of the earliest valid date once it is known.
  const shownMonth = month ?? (data ? monthStart(data.earliestDate) : null)
  const today = data?.today

  return (
    <div className="flex flex-col gap-4">
      {showArea && (
        <DeliveryAreaSelect
          value={value.areaId}
          nearbyOnly={data?.nearbyOnlyItems}
          onChange={(areaId) => update({ areaId, deliveryCharge: null, eligible: null })}
          error={eligible === false ? destination.message : undefined}
        />
      )}
      {byAddress && !district && (
        <p className="text-small text-muted">Choose your delivery district and town to see the delivery charge and available dates.</p>
      )}
      {byAddress && eligible === false && (
        <Alert tone="error">{destination.message ?? 'Delivery is not available to this address.'}</Alert>
      )}
      {error && <Alert tone="error">{error.message}</Alert>}
      {data && (
        <div className="flex flex-col gap-2 text-small">
          {eligible && (
            <p className="flex justify-between rounded-input bg-cream px-4 py-3">
              <span className="text-muted">Delivery charge{byAddress && destination.area?.name ? ` · ${destination.area.name}` : ''}</span>
              <span className="font-semibold text-ink">{formatMoney(destination.deliveryCharge)}</span>
            </p>
          )}
          <p className="text-ink">
            <span className="text-label">Earliest delivery: </span>{longDate(data.earliestDate)}
          </p>
          <p className="text-muted">
            Needs at least {data.requiredWorkingDays} working days, excluding {nonWorkingDaysText(data.rules)}.
          </p>
          {data.preparation.map((note) => (
            <p key={note.productId} className="rounded-input bg-gold-soft px-4 py-2 text-ink">
              {note.preparationDays > data.rules.minLeadWorkingDays && `${note.productName} needs ${note.preparationDays} working days to prepare. `}
              {note.nearbyOnly && `${note.productName} is delivered only to approved nearby areas.`}
            </p>
          ))}
        </div>
      )}
      {shownMonth && (
        <DeliveryCalendar
          month={shownMonth}
          days={data?.days ?? []}
          value={value.date}
          loading={loading}
          onSelect={(date) => update({ date })}
          onMonthChange={(delta) => setMonth(addMonths(shownMonth, delta))}
          canGoBack={Boolean(today) && shownMonth > monthStart(today)}
          canGoForward={Boolean(data) && addMonths(shownMonth, 1) <= data.rules.lastBookableDate}
          footnote={`The ${data?.requiredWorkingDays ?? 3} working days exclude ${nonWorkingDaysText(data?.rules)}.`}
        />
      )}
      {value.date && <p className="text-label text-ink">Requested delivery: {longDate(value.date)}</p>}
      {dateNote && <p className="text-caption text-muted">{dateNote}</p>}
      {data && !data.rules.publicHolidayDeliveries && !data.holidayCalendarConfigured && (
        <p className="text-caption text-muted">Public holiday dates for this period are still being added by the shop; it will contact you if your date is affected.</p>
      )}
    </div>
  )
}
