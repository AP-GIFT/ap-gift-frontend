# delivery: Delivery, Tracking and Reporting

Owner: Member 8 (GitHub Issue #9).

Part A (implemented): delivery eligibility and scheduling.

```text
delivery/
  api/deliveryApi.js            /delivery/availability, /delivery/areas, /admin/settings/delivery, /admin/settings/blocked-dates
  components/DeliveryCalendar   Figma C07 month grid (presentational, backend day statuses)
  components/DeliveryAreaSelect owner-approved areas with configured charges
  components/DeliveryDatePicker reusable area + date step for Module 4 checkout and Module 5 quotations
  hooks/useDeliveryAvailability month-by-month availability
  owner/DeliverySettingsPanel   Figma A14 Delivery Settings tab (embedded in accounts OwnerSettingsPage)
  utils/deliveryDates.js        ISO business-date helpers (no browser time zone shifts)
  index.js                      the only file other modules import
```

Module 4 / 5 usage:

```jsx
import { DeliveryDatePicker } from '../../delivery'
<DeliveryDatePicker variantIds={ids} value={delivery} onChange={setDelivery} />
// delivery = { areaId, date, deliveryCharge, currency, earliestDate, requiredWorkingDays, eligible }
```

The picker only guides the customer. The backend (`DeliveryValidationService`) validates the area and date again
when the order or quotation is saved.

Part B (not implemented): delivery records, courier details, delivery status, tracking, reports and CSV exports.
