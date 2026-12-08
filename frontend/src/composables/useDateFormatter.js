import { useI18n } from 'vue-i18n'

// The server sends timestamps in UTC without a time-zone mark ("2026-11-06T14:08:30"). A browser reads such a text as
// local time, which showed the wrong hour: mark it as UTC so it is converted to the user's own time zone.
export function parseServerDate(value) {
  if (typeof value === 'string' && /T\d{2}:\d{2}/.test(value) && !/(Z|[+-]\d{2}:?\d{2})$/.test(value)) {
    return new Date(value + 'Z')
  }
  return new Date(value)
}

export function useDateFormatter() {
  const { t } = useI18n()

  function formatDate(dateString) {
    if (!dateString) return t('common.strings.na')
    try {
      const date = parseServerDate(dateString)
      return date.toLocaleDateString('en-GB')
    } catch (e) {
      return t('common.strings.na')
    }
  }

  function formatDateTime(dateString) {
    if (!dateString) return t('common.strings.na')
    try {
      const date = parseServerDate(dateString)
      return date.toLocaleString('en-GB')
    } catch (e) {
      return t('common.strings.na')
    }
  }

  function formatDateForInput(dateString) {
    if (!dateString) return ''
    try {
      const date = new Date(dateString)
      return date.toISOString().split('T')[0]
    } catch (e) {
      return ''
    }
  }

  return {
    formatDate,
    formatDateTime,
    formatDateForInput
  }
} 