// The ids of every record a list shows with its filters (all pages), so an export can cover exactly that and not the whole table.
// Returns null when no filter is active (the export then takes every record).
const NOTHING = '00000000-0000-0000-0000-000000000000' // a filter that matches nothing must not export everything

export async function filteredIds(listFn, params, filterActive) {
  if (!filterActive) return null
  const ids = []
  let skip = 0
  const limit = 500
  for (;;) {
    const res = await listFn({ ...params, skip, limit })
    const items = res.data?.items || []
    ids.push(...items.map(i => i.id))
    if (!items.length || ids.length >= (res.data?.total ?? 0)) break
    skip += limit
  }
  return ids.length ? ids : [NOTHING]
}
