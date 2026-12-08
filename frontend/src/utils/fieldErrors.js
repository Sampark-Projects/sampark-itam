// Marks the field(s) a failed save is about: red border, a message under the field, scrolled into view.
//
//   try { await api.save(...) } catch (e) { if (!showFieldErrors(e, t)) toast(...) }
//
// It reads the server's answer: `validation_errors` (a list of { field, error_code }) or a single
// `error_code` that belongs to one field (for example a duplicate asset tag). Fields are found by
// their id / name inside the open dialog (or the page). Returns true when at least one was marked.

// error codes that are about one field of the form
const CODE_FIELD = {
  DUPLICATE_ASSET_TAG: 'tag',
  INVALID_ASSET_TAG: 'tag',
  DUPLICATE_LOCATION_CODE: 'code'
}

const MARK = 'field-error-message'

function fieldName(path) {
  const parts = String(path || '').split(/\s*->\s*/).filter(p => p && !/^\d+$/.test(p) && p !== 'body' && p !== 'query')
  return parts[parts.length - 1] || ''
}

function container() {
  const dialogs = [...document.querySelectorAll('.p-dialog')]
  return dialogs.length ? dialogs[dialogs.length - 1] : document
}

function findControl(root, name) {
  if (!name) return null
  const esc = window.CSS && CSS.escape ? CSS.escape(name) : name
  return root.querySelector(`#${esc}, [name="${name}"], [inputid="${name}"], #${esc}_input`)
}

export function clearFieldErrors(root = document) {
  root.querySelectorAll(`.${MARK}`).forEach(n => n.remove())
  root.querySelectorAll('.p-invalid.field-error-flag').forEach(n => n.classList.remove('p-invalid', 'field-error-flag'))
}

function mark(el, message) {
  // a PrimeVue dropdown / calendar is a wrapper: mark the wrapper, not only its inner input
  const target = el.closest('.p-dropdown, .p-multiselect, .p-calendar, .p-inputnumber, .p-password') || el
  target.classList.add('p-invalid', 'field-error-flag')
  const note = document.createElement('small')
  note.className = `p-error ${MARK}`
  note.style.display = 'block'
  note.textContent = message
  target.insertAdjacentElement('afterend', note)
  const clear = () => {
    note.remove()
    target.classList.remove('p-invalid', 'field-error-flag')
  }
  el.addEventListener('input', clear, { once: true })
  el.addEventListener('change', clear, { once: true })
  return target
}

// Marks one field by its id with a message under it (for checks the page does before calling the server).
export function markFieldError(root, id, message) {
  const el = findControl(root || container(), id)
  return el ? mark(el, message) : null
}

// options: { root } where to look (default: the open dialog or the page),
//          { map } server field name -> id of the control, when they differ
export function showFieldErrors(error, t, options = {}) {
  const data = error?.response?.data
  if (!data) return false
  const root = options.root || container()
  const map = options.map || {}
  clearFieldErrors(root)

  const items = []
  if (Array.isArray(data.validation_errors)) {
    for (const v of data.validation_errors) items.push({ name: fieldName(v.field), code: v.error_code, type: v.type })
  }
  if (data.error_code && CODE_FIELD[data.error_code]) items.push({ name: CODE_FIELD[data.error_code], code: data.error_code })

  let first = null
  for (const { name, code, type } of items) {
    const el = findControl(root, map[name] || name)
    if (!el) continue
    const key = `core.${code}`
    let text = t('common.messages.invalidValue')
    if (code !== 'VALIDATION_ERROR' && t(key) !== key) text = t(key)
    else if (type === 'missing') text = t('common.messages.required')
    const target = mark(el, text)
    if (!first) first = { el, target }
  }
  if (!first) return false
  first.target.scrollIntoView({ block: 'center', behavior: 'smooth' })
  const focusable = first.el.matches('input, textarea, select') ? first.el : first.el.querySelector('input, textarea')
  if (focusable) focusable.focus({ preventScroll: true })
  return true
}
