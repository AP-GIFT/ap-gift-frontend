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

Part B (implemented):

```text
  api/deliveryOpsApi.js         /admin/deliveries, /admin/couriers, /tracking/*, /admin/reports/*, /admin/exports/*
  pages/TrackingPage            Figma C11 lookup -> SMS code -> customer-safe tracking (/tracking, /tracking/:reference)
  owner/OwnerDeliveriesPage     Figma A11 cards, list and calendar views (/owner/delivery)
  owner/DeliveryDetailDialog    schedule, courier, status, customer update, courier cost, history
  owner/CouriersPanel           courier records (inside the A14 Delivery Settings tab)
  owner/OwnerReportsPage        Figma A13 sales, inventory, financial and order profit reports (/owner/reports)
  owner/DataExportPanel         Figma A15 CSV exports (inside the Module 1 Data page)
  utils/deliveryStatus.js       delivery status labels and badge tones
```

The tracking token lives only in page memory; it is sent in the `X-Tracking-Token` header and expires after 30 minutes.
