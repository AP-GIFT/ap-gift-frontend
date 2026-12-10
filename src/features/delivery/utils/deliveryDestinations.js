// Delivery destinations built from the owner's active delivery areas (GET /delivery/areas). The backend resolves
// the area again when the order is placed; these helpers only guide the customer and must use the same rules:
// a town-specific area first, then a district-wide area, comparing names without case or extra spaces.

export const normalizePlace = (value) => (value ?? '').trim().replace(/\s+/g, ' ').toLowerCase()

/**
 * Districts that have at least one active area, sorted by name:
 * [{ district, districtWide: area | null, towns: [{ name, area }] }]
 */
export function deliveryDistricts(areas = []) {
  const byDistrict = new Map()
  for (const area of areas) {
    if (area.active === false || !area.district) continue
    const key = normalizePlace(area.district)
    if (!byDistrict.has(key)) byDistrict.set(key, { district: area.district.trim(), districtWide: null, towns: [] })
    const entry = byDistrict.get(key)
    if (area.town && area.town.trim()) entry.towns.push({ name: area.town.trim(), area })
    else if (!entry.districtWide) entry.districtWide = area
  }
  return [...byDistrict.values()]
    .map((d) => ({ ...d, towns: d.towns.sort((a, b) => a.name.localeCompare(b.name)) }))
    .sort((a, b) => a.district.localeCompare(b.district))
}

/** The district entry for a district name, or null when the shop does not deliver there. */
export const findDeliveryDistrict = (districts, district) =>
  districts.find((d) => normalizePlace(d.district) === normalizePlace(district)) ?? null

/** Area for an address: the matching town-specific area, else the district-wide area, else null. */
export function resolveDeliveryArea(areas, district, town) {
  const entry = findDeliveryDistrict(deliveryDistricts(areas), district)
  if (!entry) return null
  const townArea = town && entry.towns.find((t) => normalizePlace(t.name) === normalizePlace(town))
  return townArea ? townArea.area : entry.districtWide
}
