
import { createApp } from 'vue'
import { createPinia } from 'pinia'

import piniaPersistedState from 'pinia-plugin-persistedstate'
import PrimeVue, { defaultOptions as primeDefaults } from 'primevue/config'
import ToastService from 'primevue/toastservice'
import ToastEventBus from 'primevue/toasteventbus'

import ConfirmDialog from 'primevue/confirmdialog'
import ConfirmationService from 'primevue/confirmationservice'
import Tooltip from 'primevue/tooltip'

import InputText from 'primevue/inputtext'
import Button from 'primevue/button'
import Dropdown from 'primevue/dropdown'
import MultiSelect from 'primevue/multiselect'
import Dialog from 'primevue/dialog' 

import App from './App.vue'
import router from './router'

import 'primevue/resources/themes/saga-blue/theme.css'
import 'primevue/resources/primevue.min.css'
import 'primeicons/primeicons.css'
import './static/main.css'
import './static/theme.css'
import '@vueup/vue-quill/dist/vue-quill.snow.css';
import i18n from './locales/loader-final.js'

// PrimeVue keeps a toast on screen forever unless the message has a `life`. Many calls in the
// app omit it, so give every toast a default lifetime (messages that set `life` or `sticky: true` keep theirs).
const DEFAULT_TOAST_LIFE = 5000
const emitToastEvent = ToastEventBus.emit.bind(ToastEventBus)
// The same toast (same kind and text) is shown once: two callers reporting one action must not stack two copies
const recentToasts = new Map()
ToastEventBus.emit = (type, message) => {
  if (type === 'add' && message && message.detail) {
    const key = `${message.severity}|${message.summary}|${message.detail}`
    const now = Date.now()
    if (now - (recentToasts.get(key) || 0) < 1500) return
    recentToasts.set(key, now)
  }
  if (type === 'add' && message && message.life == null && !message.sticky) {
    return emitToastEvent(type, { ...message, life: DEFAULT_TOAST_LIFE })
  }
  return emitToastEvent(type, message)
}

const app = createApp(App)
const pinia = createPinia()
pinia.use(piniaPersistedState)

app.use(pinia)
app.use(router)
// Every dropdown / multi-select gets a search box, and the text typed in it is cleared when the
// list closes (a page can still pass :filter="false" for a short fixed list).
// The props live on the shared base component, so changing them here covers every import.
for (const component of [Dropdown, MultiSelect]) {
  const base = component.extends
  if (base?.props) {
    base.props.filter = { type: Boolean, default: true }
    base.props.resetFilterOnHide = { type: Boolean, default: true }
  }
}

app.use(PrimeVue, {
  locale: {
    ...primeDefaults.locale,
    // Text shown by any table (and dropdown list) that has no rows to show
    emptyMessage: 'No Data Available',
    emptyFilterMessage: 'No Data Available',
    emptySearchMessage: 'No Data Available'
  }
})
app.use(i18n)
app.use(ConfirmationService)

app.component('InputText', InputText)
app.component('Button', Button)
app.component('Dropdown', Dropdown)
app.component('ConfirmDialog', ConfirmDialog)
app.component('Dialog', Dialog)
app.directive('tooltip', Tooltip)
app.use(ToastService)

// "Select All" label of every multi-select list (drawn by CSS), in the language in use
import { watchEffect } from 'vue'
watchEffect(() => {
  document.documentElement.style.setProperty('--select-all-label', JSON.stringify(i18n.global.t('common.actions.selectAll')))
})

app.mount('#app')
