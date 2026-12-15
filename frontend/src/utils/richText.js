// Notes saved earlier were stored with their HTML tags escaped (&lt;p&gt;...), so the
// tags showed up as text. Turn those back into real HTML; new notes are stored correctly.
export function unescapeNoteHtml(value) {
  if (!value || typeof value !== 'string') return value || ''
  if (!/&lt;\/?[a-z][^&]*&gt;/i.test(value)) return value
  let out = value
  // an escaped note can have been escaped more than once
  for (let i = 0; i < 3 && /&lt;|&gt;/.test(out); i++) {
    out = out.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&amp;/g, '&')
  }
  return out
}
