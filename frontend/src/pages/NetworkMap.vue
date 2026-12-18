<!--
  Network map, two groupings of the networked assets, left to right:
  - Network (Layer 3, default): gateway → subnet (VLAN) → asset, from each interface's IP,
    mask and gateway. An asset with several addresses shows under each of its subnets;
    assets without an IP are grouped as "No IP address".
  - Location: site → unit → line → location → asset. A step an asset does not have is
    skipped, and a column only shows when some asset uses it.
  Standalone assets (no interface) are left out.
  Clicking an asset opens a panel with its place, interfaces and IP details.
  The layout is computed (no physics), so the map shows at once.
-->
<template>
  <div class="nm-page">
    <div class="nm-bar">
      <h1>{{ t('networkmap.title') }}</h1>
      <div class="nm-seg" role="tablist" :aria-label="t('networkmap.map.groupBy')">
        <button
          v-for="g in ['network', 'location']" :key="g" type="button" role="tab"
          :aria-selected="groupBy === g" :class="{ on: groupBy === g }" @click="groupBy = g"
        >
          <i :class="'pi ' + (g === 'network' ? 'pi-sitemap' : 'pi-map-marker')"></i>{{ t('networkmap.map.group.' + g) }}
        </button>
      </div>
      <Dropdown
        v-model="siteId"
        :options="sites"
        optionLabel="name"
        optionValue="id"
        :placeholder="t('networkmap.map.allSites')"
        showClear
        filter
        class="nm-site"
      />
      <span class="p-input-icon-left nm-search">
        <i class="pi pi-search" />
        <InputText v-model="search" :placeholder="t('networkmap.map.search')" @keydown.enter="selectFirstMatch" />
      </span>
      <MultiSelect
        v-model="typeFilter"
        :options="typeOptions"
        :placeholder="t('networkmap.map.allTypes')"
        :maxSelectedLabels="1"
        filter
        class="nm-types"
      />
      <Dropdown
        v-model="savedViewName"
        :options="savedViews"
        optionLabel="name"
        optionValue="name"
        :placeholder="t('networkmap.map.savedViews')"
        :emptyMessage="t('networkmap.map.noSavedViews')"
        class="nm-saved"
        @change="applySavedView"
      >
        <template #option="{ option }">
          <div class="nm-saved-opt">
            <span>{{ option.name }}</span>
            <i class="pi pi-trash" :title="t('common.actions.delete')" @click.stop="deleteSavedView(option.name)"></i>
          </div>
        </template>
      </Dropdown>
      <Button icon="pi pi-bookmark" :title="t('networkmap.map.saveView')" outlined size="small" @click="openSaveDialog" />
      <span class="nm-spacer"></span>
      <button
        v-for="s in statusChips"
        :key="s.key"
        type="button"
        class="nm-chip"
        :class="[s.tone, { off: hiddenStatuses.includes(s.key) }]"
        :title="t('networkmap.map.toggleStatus')"
        @click="toggleStatus(s.key)"
      >
        <i class="nm-dot" :style="{ background: s.color }"></i>{{ t('assets.networkStatus.' + s.key) }} {{ s.count }}
      </button>
      <Button icon="pi pi-download" :label="t('networkmap.map.export')" outlined size="small" :disabled="!layout.nodes.length" @click="exportPng" />
    </div>

    <div class="nm-body">
      <div ref="canvasEl" class="nm-canvas" @wheel.prevent="onWheel" @mousedown="startPan">
        <div v-if="loading" class="nm-overlay"><i class="pi pi-spin pi-spinner"></i></div>
        <div v-else-if="!layout.nodes.length" class="nm-overlay nm-empty">
          <p>{{ assets.length ? t('networkmap.map.emptyFiltered') : t('networkmap.map.empty') }}</p>
        </div>
        <svg
          v-show="!loading && layout.nodes.length"
          ref="svgEl"
          :viewBox="`${view.x} ${view.y} ${view.w} ${view.h}`"
          preserveAspectRatio="xMidYMin meet"
          xmlns="http://www.w3.org/2000/svg"
          font-family="Segoe UI, system-ui, sans-serif"
        >
          <rect x="-5000" y="-5000" width="20000" height="20000" fill="#ffffff" />
          <text v-for="c in layout.cols" :key="c.key" :x="c.x" y="24" text-anchor="middle" font-size="11" letter-spacing="0.6" fill="#6b7a71">{{ c.label }}</text>
          <path
            v-for="e in layout.edges" :key="e.id" :d="e.d" fill="none"
            :stroke="e.color" :stroke-width="e.active ? 2.2 : 1.4" stroke-dasharray="7 6"
            :opacity="selected && !e.active ? 0.25 : 1"
          />
          <g
            v-for="n in layout.cards" :key="n.key" class="nm-node"
            :opacity="selected && !n.ids.has(selected) && !neighbourIds.has(n.assetId) ? 0.45 : 1"
            @click.stop="n.assetId ? select(n.assetId) : null"
          >
            <rect
              :x="n.x" :y="n.y" :width="TW" :height="TH" rx="12"
              :fill="n.match ? '#fff8db' : '#ffffff'" :stroke="n.color"
              :stroke-width="selected && n.assetId === selected ? 2.5 : 1.3"
            />
            <text :x="n.x + TW / 2" :y="n.y + 21" text-anchor="middle" font-size="14" font-weight="500" fill="#1f2a24">{{ clip(n.name, 26) }}</text>
            <text :x="n.x + TW / 2" :y="n.y + 38" text-anchor="middle" font-size="10.5" :fill="n.subColor">{{ clip(n.sub, 38) }}</text>
            <circle :cx="n.x + 16" :cy="n.y + 53" r="5" :fill="n.dot" />
            <text :x="n.x + 27" :y="n.y + 57" font-size="10" font-weight="500" fill="#44524a">{{ n.status }}</text>
            <text :x="n.x + TW - 12" :y="n.y + 57" text-anchor="end" font-size="10" :fill="n.rightColor || '#6b7a71'">{{ n.right }}</text>
          </g>
        </svg>
        <div class="nm-tools">
          <button type="button" :title="t('networkmap.strings.zoomIn')" @click="zoom(0.8)"><i class="pi pi-plus"></i></button>
          <button type="button" :title="t('networkmap.strings.zoomOut')" @click="zoom(1.25)"><i class="pi pi-minus"></i></button>
          <button type="button" :title="t('networkmap.strings.fitToScreen')" @click="fitAll"><i class="pi pi-arrows-alt"></i></button>
        </div>
        <div class="nm-legend">
          <span><i class="nm-box" style="border-color:#22c55e"></i>{{ t('assets.networkStatus.on_network') }}</span>
          <span><i class="nm-box" style="border-color:#eab308"></i>{{ t('assets.networkStatus.not_on_network') }}</span>
          <span><i class="nm-box" style="border-color:#ef4444"></i>{{ t('networkmap.map.riskHigh') }}</span>
          <span><i class="nm-box" style="border-color:#14b8a6"></i>{{ groupBy === 'network' ? t('networkmap.map.netGroup') : t('networkmap.map.topoGroup') }}</span>
          <span class="muted">{{ groupBy === 'network' ? t('networkmap.map.networkHint') : t('networkmap.map.topologyHint') }}</span>
        </div>
      </div>

      <aside v-if="selectedNode" class="nm-panel">
        <div class="nm-panel-head">
          <h3>{{ selectedNode.name }}</h3>
          <button type="button" class="nm-x" :aria-label="t('common.actions.close')" @click="selected = null"><i class="pi pi-times"></i></button>
        </div>
        <div class="nm-tags">
          <span class="nm-chip" :class="selectedNode.network_status === 'on_network' ? 'g' : 'a'">{{ t('assets.networkStatus.' + selectedNode.network_status) }}</span>
          <span v-if="selectedNode.risk_score != null" class="nm-chip" :class="riskTone(selectedNode.risk_score)">{{ t('networkmap.map.risk') }} {{ Number(selectedNode.risk_score).toFixed(2) }}</span>
        </div>
        <div class="nm-rows">
          <div class="nm-row"><span>{{ t('networkmap.map.type') }}</span><b>{{ selectedNode.type || '—' }}</b></div>
          <div class="nm-row"><span>{{ t('networkmap.map.topoCols.plant') }}</span><b>{{ selectedNode.plant?.name || '—' }}</b></div>
          <div class="nm-row"><span>{{ t('networkmap.map.topoCols.unit') }}</span><b>{{ selectedNode.unit?.name || '—' }}</b></div>
          <div class="nm-row"><span>{{ t('networkmap.map.topoCols.line') }}</span><b>{{ selectedNode.line?.name || '—' }}</b></div>
          <div class="nm-row"><span>{{ t('networkmap.map.location') }}</span><b>{{ selectedNode.location?.name || '—' }}</b></div>
          <div class="nm-row"><span>{{ t('networkmap.map.protocols') }}</span><b>{{ (details?.protocols || []).join(', ') || '—' }}</b></div>
        </div>
        <div class="nm-ifaces">
          <b>{{ t('networkmap.map.interfaces', { count: (selectedNode.interfaces || []).length }) }}</b>
          <div v-for="i in selectedNode.interfaces || []" :key="i.id" class="nm-iface">
            <div class="nm-iface-head">
              <span>{{ i.name || '—' }}</span>
              <span class="nm-chip nm-mini" :class="i.ip ? 'g' : 'a'">{{ i.ip || t('networkmap.map.noIp') }}</span>
            </div>
            <div class="nm-iface-grid">
              <template v-for="f in ifaceFields(i)" :key="f.k">
                <span>{{ f.k }}</span><b>{{ f.v }}</b>
              </template>
            </div>
          </div>
          <div v-if="!(selectedNode.interfaces || []).length" class="muted">{{ t('networkmap.map.noInterfaces') }}</div>
        </div>
        <div class="nm-links">
          <b>{{ t('networkmap.map.links', { count: selectedLinks.length }) }}</b>
          <div v-for="l in selectedLinks" :key="l.id" class="nm-row nm-link" @click="select(l.other.id)">
            <span>⇄ {{ l.other.name }}</span>
            <span class="muted">{{ l.detail }}</span>
          </div>
          <div v-if="!selectedLinks.length" class="muted">{{ t('networkmap.map.noLinks') }}</div>
        </div>
        <div class="nm-actions">
          <Button :label="t('networkmap.map.openAsset')" size="small" @click="router.push('/assets/' + selectedNode.id)" />
        </div>
      </aside>
    </div>

    <Dialog v-model:visible="saveDialog" :header="t('networkmap.map.saveView')" modal :style="{ width: '380px' }">
      <label for="nm-view-name" class="nm-label">{{ t('networkmap.map.viewName') }}</label>
      <InputText id="nm-view-name" v-model="newViewName" class="w-full" :placeholder="t('networkmap.map.viewNamePlaceholder')" @keydown.enter="saveView" />
      <small v-if="saveError" class="nm-error">{{ saveError }}</small>
      <template #footer>
        <Button :label="t('common.actions.cancel')" text @click="saveDialog = false" />
        <Button :label="t('common.actions.save')" @click="saveView" />
      </template>
    </Dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useToast } from 'primevue/usetoast'
import Button from 'primevue/button'
import Dropdown from 'primevue/dropdown'
import MultiSelect from 'primevue/multiselect'
import InputText from 'primevue/inputtext'
import Dialog from 'primevue/dialog'
import api from '@/api/api'

const { t } = useI18n()
const router = useRouter()
const route = useRoute()
const toast = useToast()

const TW = 230
const TH = 66
const TCOL = 290
const ROW_GAP = 16
const SAVED_KEY = 'networkmap.savedViews'
const KINDS = ['plant', 'unit', 'line', 'location']

const loading = ref(true)
const sites = ref([])
const siteId = ref(route.query.site_id || null)
const groupBy = ref(route.query.group === 'location' ? 'location' : 'network')
const search = ref('')
const typeFilter = ref([])
const hiddenStatuses = ref([])
const assets = ref([])
const links = ref([])
const selected = ref(null)
const details = ref(null)
const canvasEl = ref(null)
const svgEl = ref(null)
const view = reactive({ x: 0, y: 0, w: 1400, h: 800 })

const clip = (s, n) => (s && s.length > n ? s.slice(0, n - 1) + '…' : s || '')
const riskTone = r => (r >= 7 ? 'r' : r >= 5 ? 'a' : 'g')

let fitAllAfterLoad = false
async function load() {
  loading.value = true
  selected.value = null
  try {
    const res = await api.getNetworkMap(siteId.value ? { site_id: siteId.value } : {})
    // standalone assets have no interface, so they are not part of any network
    assets.value = (res.data.assets || []).filter(a => a.network_status !== 'standalone')
    links.value = res.data.links || []
  } catch (e) {
    assets.value = []
    links.value = []
    toast.add({ severity: 'error', summary: t('common.messages.error'), detail: t('networkmap.messages.loadError'), life: 3000 })
  } finally {
    loading.value = false
    await nextTick()
    // a saved view that changed the site wants every node in view, a plain load the default zoom
    if (fitAllAfterLoad) fitAll()
    else fit()
    fitAllAfterLoad = false
  }
}

const byId = computed(() => Object.fromEntries(assets.value.map(a => [a.id, a])))
const typeOptions = computed(() => [...new Set(assets.value.map(a => a.type).filter(Boolean))].sort())

const statusChips = computed(() => [
  { key: 'on_network', color: '#23a26d', tone: 'g' },
  { key: 'not_on_network', color: '#d19a00', tone: 'a' }
].map(s => ({ ...s, count: assets.value.filter(a => a.network_status === s.key).length })))

function toggleStatus(key) {
  hiddenStatuses.value = hiddenStatuses.value.includes(key)
    ? hiddenStatuses.value.filter(k => k !== key)
    : [...hiddenStatuses.value, key]
}

const neighbourIds = computed(() => {
  if (!selected.value) return new Set()
  const ids = new Set([selected.value])
  links.value.forEach(l => {
    if (l.source === selected.value) ids.add(l.target)
    if (l.target === selected.value) ids.add(l.source)
  })
  return ids
})

const visibleNodes = computed(() => assets.value.filter(a =>
  !hiddenStatuses.value.includes(a.network_status) &&
  (!typeFilter.value.length || typeFilter.value.includes(a.type))))

const searchTerm = computed(() => search.value.trim().toLowerCase())
const matches = a => !!searchTerm.value && (a.name.toLowerCase().includes(searchTerm.value) ||
  (a.interfaces || []).some(i => (i.ip || '').includes(searchTerm.value) || (i.mac || '').toLowerCase().includes(searchTerm.value)))

const IPV4 = /^\d{1,3}(\.\d{1,3}){3}$/
// loopback and link-local addresses say nothing about the plant network
const usableIp = ip => !!ip && IPV4.test(ip) && !ip.startsWith('127.') && !ip.startsWith('169.254.')
// container and VM bridges on a host are not part of the plant network
const VIRTUAL_IF = /^(docker|br-|veth|virbr|vmnet|vboxnet|lo$)/i
const firstIpv4 = v => String(v || '').split(/[\s,;]+/).find(x => IPV4.test(x)) || null

// which asset owns an address, to name a gateway after its device
const ipOwner = computed(() => {
  const m = {}
  assets.value.forEach(a => (a.interfaces || []).forEach(i => { if (i.ip) m[i.ip] = a.name }))
  return m
})

// Layer 3: gateway → subnet → asset, one chain per subnet the asset has an address in
function networkChains(a) {
  const seen = new Set()
  const chains = []
  ;(a.interfaces || []).forEach(i => {
    if (!usableIp(i.ip) || !i.subnet || seen.has(i.subnet) || VIRTUAL_IF.test(i.name || '')) return
    seen.add(i.subnet)
    const gw = firstIpv4(i.gateway)
    chains.push({
      ip: i.ip,
      steps: [
        gw
          ? { kind: 'gateway', id: gw, name: ipOwner.value[gw] ? ipOwner.value[gw] + ' · ' + gw : gw, sub: t('networkmap.map.topoCols.gateway') }
          : { kind: 'gateway', id: 'unknown', name: t('networkmap.map.gatewayUnknown'), sub: t('networkmap.map.topoCols.gateway'), muted: true },
        { kind: 'subnet', id: i.subnet, name: i.subnet, sub: [t('networkmap.map.topoCols.subnet'), i.vlan ? 'VLAN ' + i.vlan : null].filter(Boolean).join(' · ') }
      ]
    })
  })
  if (!chains.length) {
    chains.push({ ip: null, steps: [{ kind: 'gateway', id: 'noip', name: t('networkmap.map.noIpGroup'), sub: t('networkmap.map.noIpGroupSub'), muted: true }] })
  }
  return chains
}

function locationChains(a) {
  const steps = []
  KINDS.forEach(kind => {
    const o = a[kind] || (kind === 'plant' ? { id: 'none', name: t('networkmap.map.noSite') } : null)
    if (o) steps.push({ kind, id: o.id, name: o.name, sub: t('networkmap.map.topoCols.' + kind) })
  })
  return [{ ip: a.ip, steps }]
}

const layout = computed(() => {
  const list = visibleNodes.value
  const network = groupBy.value === 'network'
  const rootNode = { key: '', children: new Map() }
  const child = (parent, key, make) => {
    if (!parent.children.has(key)) parent.children.set(key, { key, children: new Map(), ...make() })
    return parent.children.get(key)
  }
  list.forEach(a => {
    (network ? networkChains(a) : locationChains(a)).forEach(chain => {
      let p = rootNode
      chain.steps.forEach(st => { p = child(p, p.key + '/' + st.kind + ':' + st.id, () => ({ ...st })) })
      child(p, p.key + '/a:' + a.id, () => ({ kind: 'asset', asset: a, ip: chain.ip }))
    })
  })
  // only the steps some asset has get a column, so the tree has no empty gaps
  const used = network
    ? ['gateway', 'subnet', 'asset']
    : [...KINDS.filter(k => k === 'plant' || list.some(a => a[k])), 'asset']
  // "No IP address" has no subnet: its assets sit straight in the asset column
  const colX = kind => 10 + Math.max(0, used.indexOf(kind)) * TCOL
  const cards = []
  const nodes = []
  const raw = []
  let cursor = 40
  const nameOf = n => n.name || n.asset?.name || ''
  const byName = (x, y) => nameOf(x).localeCompare(nameOf(y))
  function place(n) {
    n.x = colX(n.kind)
    if (n.kind === 'asset') {
      const a = n.asset
      const on = a.network_status === 'on_network'
      const risk = a.risk_score ?? 0
      n.y = cursor
      cursor += TH + ROW_GAP
      n.ids = new Set([a.id])
      n.on = on ? 1 : 0
      cards.push({
        key: n.key, x: n.x, y: n.y, ids: n.ids, assetId: a.id, name: a.name, match: matches(a),
        sub: [a.type, n.ip || (network ? null : a.ip)].filter(Boolean).join(' · '),
        subColor: on ? '#2563eb' : '#8a6300',
        color: risk >= 7 ? '#ef4444' : on ? '#22c55e' : '#eab308',
        dot: on ? '#22c55e' : '#eab308',
        status: on ? t('networkmap.map.onNetworkUpper') : t('networkmap.map.noIpUpper'),
        right: risk ? t('networkmap.map.risk').toLowerCase() + ' ' + Number(risk).toFixed(2) : '',
        rightColor: risk >= 7 ? '#c23b3f' : risk >= 5 ? '#8a6300' : '#6b7a71'
      })
      nodes.push({ ...a, x: n.x, y: n.y, match: matches(a) })
      return
    }
    const kids = [...n.children.values()].sort(byName)
    kids.forEach(place)
    n.y = (kids[0].y + kids[kids.length - 1].y) / 2
    n.ids = new Set(kids.flatMap(k => [...k.ids]))
    n.on = [...n.ids].filter(id => byId.value[id]?.network_status === 'on_network').length
    kids.forEach(k => raw.push({ from: n, to: k }))
    cursor += 10
    cards.push({
      key: n.key, x: n.x, y: n.y, ids: n.ids, name: n.name,
      sub: n.sub,
      subColor: n.muted ? '#8a6300' : '#0f766e', color: n.muted ? '#eab308' : '#14b8a6',
      dot: n.on ? '#22c55e' : '#eab308',
      status: t('networkmap.map.groupCount', { count: n.ids.size, on: n.on }),
      right: ''
    })
  }
  ;[...rootNode.children.values()].sort(byName).forEach(place)
  const edges = raw.map(({ from, to }, i) => {
    const x1 = from.x + TW
    const y1 = from.y + TH / 2
    const x2 = to.x
    const y2 = to.y + TH / 2
    const mx = (x1 + x2) / 2
    return {
      id: 'e' + i,
      d: `M${x1} ${y1} C${mx} ${y1} ${mx} ${y2} ${x2} ${y2}`,
      color: to.on ? '#22c55e' : '#eab308',
      active: !!selected.value && to.ids.has(selected.value)
    }
  })
  const cols = used.map(k => ({ key: k, x: colX(k) + TW / 2, label: t('networkmap.map.topoCols.' + k).toUpperCase() }))
  // room on the right for the zoom buttons
  return { cards, nodes, edges, cols, width: colX('asset') + TW + 70, height: cursor + 10 }
})

function ifaceFields(i) {
  return [
    [t('networkmap.map.subnet'), i.subnet],
    [t('networkmap.map.mask'), i.subnet_mask],
    [t('networkmap.map.gateway'), i.gateway],
    [t('networkmap.map.mac'), i.mac],
    ['VLAN', i.vlan],
    [t('networkmap.map.ifType'), i.type],
    [t('networkmap.map.state'), i.enabled === false ? t('networkmap.map.disabled') : null]
  ].filter(([, v]) => v != null && v !== '').map(([k, v]) => ({ k, v }))
}

const selectedNode = computed(() => assets.value.find(a => a.id === selected.value) || null)
const selectedLinks = computed(() => links.value
  .filter(l => l.source === selected.value || l.target === selected.value)
  .map(l => {
    const mine = l.source === selected.value
    const ports = [mine ? l.port_source : l.port_target, mine ? l.port_target : l.port_source].filter(Boolean).join(' → ')
    return { id: l.id, other: byId.value[mine ? l.target : l.source], detail: ports || l.protocol || l.type || l.cable_type || '' }
  })
  .filter(l => l.other))

async function select(id) {
  selected.value = id
  details.value = null
  try {
    const res = await api.getAsset(id)
    if (selected.value === id) details.value = res.data
  } catch (e) {
    // the panel still shows what the map already knows
  }
}

async function selectFirstMatch() {
  const hit = layout.value.nodes.find(n => n.match)
  if (!hit) return
  select(hit.id)
  // after the panel opens and the map is fitted again, zoom in on the match
  await nextTick()
  await nextTick()
  const ratio = view.h / view.w
  view.w = layout.value.width * 0.6
  view.h = view.w * ratio
  view.x = hit.x + TW / 2 - view.w / 2
  view.y = hit.y + TH / 2 - view.h / 2
}

// ---- saved views (kept in this browser) ----
const readSaved = () => {
  try { return JSON.parse(localStorage.getItem(SAVED_KEY) || '[]') } catch (e) { return [] }
}
const savedViews = ref(readSaved())
const savedViewName = ref(null)
const saveDialog = ref(false)
const newViewName = ref('')
const saveError = ref('')
function openSaveDialog() {
  newViewName.value = ''
  saveError.value = ''
  saveDialog.value = true
}
function saveView() {
  const name = newViewName.value.trim()
  if (!name) {
    saveError.value = t('networkmap.map.viewNameRequired')
    return
  }
  const entry = { name, groupBy: groupBy.value, siteId: siteId.value, typeFilter: [...typeFilter.value], hiddenStatuses: [...hiddenStatuses.value] }
  savedViews.value = [...savedViews.value.filter(v => v.name !== name), entry]
  localStorage.setItem(SAVED_KEY, JSON.stringify(savedViews.value))
  savedViewName.value = name
  saveDialog.value = false
  toast.add({ severity: 'success', summary: t('networkmap.map.viewSaved'), detail: name, life: 2500 })
}
function applySavedView() {
  const v = savedViews.value.find(s => s.name === savedViewName.value)
  if (!v) return
  groupBy.value = v.groupBy || 'network'
  typeFilter.value = v.typeFilter || []
  hiddenStatuses.value = (v.hiddenStatuses || []).filter(k => k !== 'standalone')
  if ((v.siteId || null) !== (siteId.value || null)) {
    fitAllAfterLoad = true
    siteId.value = v.siteId || null
  } else nextTick(fitAll)
}
function deleteSavedView(name) {
  savedViews.value = savedViews.value.filter(v => v.name !== name)
  localStorage.setItem(SAVED_KEY, JSON.stringify(savedViews.value))
  if (savedViewName.value === name) savedViewName.value = null
}

// ---- view: fit, zoom, pan ----
const canvasRatio = () => (canvasEl.value ? canvasEl.value.clientHeight / Math.max(1, canvasEl.value.clientWidth) : 0.6)
// Default: the map fills the width and starts at the top; a tall map scrolls with the wheel.
function fit() {
  view.x = 0
  view.y = 0
  view.w = layout.value.width
  view.h = view.w * canvasRatio()
}
// Every node at once: fit both width and height, centred (after choosing a filter or a saved view).
function fitAll() {
  const ratio = canvasRatio()
  const w = layout.value.width
  const h = layout.value.height + 60
  view.w = Math.max(w, h / ratio)
  view.h = view.w * ratio
  view.x = (w - view.w) / 2
  view.y = 0
}
// The panel opening or closing changes the canvas width: keep the zoom the user has and
// make sure the selected card is still on screen.
function refitForPanel() {
  const ratio = canvasRatio()
  view.h = view.w * ratio
  const card = layout.value.cards.find(c => c.assetId === selected.value)
  if (!card) return
  if (card.y < view.y || card.y + TH > view.y + view.h) view.y = Math.max(-40, card.y + TH / 2 - view.h / 2)
  if (card.x < view.x || card.x + TW > view.x + view.w) view.x = card.x + TW / 2 - view.w / 2
}
function zoom(factor, cx, cy) {
  const px = cx ?? view.x + view.w / 2
  const py = cy ?? view.y + view.h / 2
  view.x = px - (px - view.x) * factor
  view.y = py - (py - view.y) * factor
  view.w *= factor
  view.h *= factor
}
function onWheel(e) {
  if (!e.ctrlKey) {
    view.y = Math.max(-40, Math.min(view.y + e.deltaY * (view.h / 900), layout.value.height + 60 - view.h * 0.5))
    return
  }
  const rect = svgEl.value?.getBoundingClientRect()
  if (!rect) return
  const cx = view.x + ((e.clientX - rect.left) / rect.width) * view.w
  const cy = view.y + ((e.clientY - rect.top) / rect.height) * view.h
  zoom(e.deltaY > 0 ? 1.1 : 0.9, cx, cy)
}
let panStart = null
function startPan(e) {
  if (e.button !== 0 || e.target.closest('.nm-node, .nm-tools, .nm-legend')) return
  const rect = svgEl.value?.getBoundingClientRect()
  panStart = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y, sx: view.w / (rect?.width || 1), moved: false }
  window.addEventListener('mousemove', onPan)
  window.addEventListener('mouseup', endPan)
}
function onPan(e) {
  if (!panStart) return
  const dx = e.clientX - panStart.x
  const dy = e.clientY - panStart.y
  if (Math.abs(dx) + Math.abs(dy) > 3) panStart.moved = true
  view.x = panStart.vx - dx * panStart.sx
  view.y = panStart.vy - dy * panStart.sx
}
function endPan() {
  // a click on the empty map (no drag) closes the panel
  if (panStart && !panStart.moved) selected.value = null
  panStart = null
  window.removeEventListener('mousemove', onPan)
  window.removeEventListener('mouseup', endPan)
}

// ---- export: the whole map as a PNG ----
function exportPng() {
  const svg = svgEl.value
  if (!svg) return
  const clone = svg.cloneNode(true)
  const w = layout.value.width
  const h = layout.value.height
  clone.setAttribute('viewBox', `0 0 ${w} ${h}`)
  clone.setAttribute('width', w)
  clone.setAttribute('height', h)
  const img = new Image()
  img.onload = () => {
    const canvas = document.createElement('canvas')
    canvas.width = w * 2
    canvas.height = h * 2
    const ctx = canvas.getContext('2d')
    ctx.scale(2, 2)
    ctx.drawImage(img, 0, 0)
    const a = document.createElement('a')
    const site = sites.value.find(s => s.id === siteId.value)?.name || 'all-sites'
    a.download = `network-map-${site.replace(/\W+/g, '-').toLowerCase()}.png`
    a.href = canvas.toDataURL('image/png')
    a.click()
  }
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(clone))
}

watch(siteId, (v) => {
  router.replace({ query: { ...route.query, site_id: v || undefined, view: undefined } })
  load()
})
watch(groupBy, (v) => {
  router.replace({ query: { ...route.query, group: v === 'network' ? undefined : v } })
  selected.value = null
  nextTick(fit)
})
watch([typeFilter, hiddenStatuses], () => nextTick(fitAll))
// the panel takes width from the map when it opens or closes
watch(() => !!selected.value, () => nextTick(refitForPanel))

onMounted(async () => {
  try {
    const res = await api.getSites()
    sites.value = res.data?.data || res.data || []
  } catch (e) {
    sites.value = []
  }
  load()
})
onBeforeUnmount(() => endPan())
</script>

<style scoped>
.nm-page { display: flex; flex-direction: column; gap: 0.75rem; height: calc(100vh - 2.5rem); min-height: 560px; }
.nm-bar { background: #fff; border: 1px solid #e3e9e5; border-radius: 12px; padding: 0.6rem 0.9rem; display: flex; align-items: center; gap: 0.6rem; flex-wrap: wrap; }
.nm-bar h1 { font-size: 1.3rem; color: var(--sk-primary); margin: 0 0.4rem 0 0; }
.nm-seg { display: flex; background: #f1f4f2; border-radius: 8px; padding: 3px; }
.nm-seg button { border: 0; background: none; padding: 0.35rem 0.7rem; border-radius: 6px; font-weight: 600; color: #55615a; font-size: 0.8rem; cursor: pointer; display: inline-flex; gap: 0.35rem; align-items: center; }
.nm-seg button.on { background: var(--sk-primary); color: #fff; }
.nm-site { min-width: 190px; }
.nm-types { min-width: 170px; }
.nm-saved { min-width: 150px; }
.nm-saved-opt { display: flex; justify-content: space-between; align-items: center; gap: 0.6rem; width: 100%; }
.nm-saved-opt .pi-trash { color: #c23b3f; }
.nm-search input { width: 220px; }
.nm-spacer { flex: 1; }
.nm-chip { border: 0; border-radius: 20px; padding: 0.25rem 0.7rem; font-size: 0.78rem; font-weight: 600; display: inline-flex; align-items: center; gap: 0.4rem; cursor: pointer; }
.nm-chip.off { opacity: 0.4; text-decoration: line-through; }
.nm-mini { padding: 0.05rem 0.5rem; font-size: 0.7rem; cursor: default; }
.g { background: #edf9f2; color: #1b7a52; } .y { background: #eef0ef; color: #55615a; } .a { background: #fbf3d6; color: #8a6300; } .r { background: #fdecea; color: #c23b3f; }
.nm-dot { width: 8px; height: 8px; border-radius: 50%; display: inline-block; }
.nm-body { flex: 1; display: flex; gap: 0.75rem; min-height: 0; }
.nm-canvas { flex: 1; position: relative; background: #fff; border: 1px solid #e3e9e5; border-radius: 12px; overflow: hidden; cursor: grab; }
.nm-canvas svg { width: 100%; height: 100%; display: block; user-select: none; }
.nm-node { cursor: pointer; }
.nm-node:hover rect { filter: brightness(0.97); }
.nm-overlay { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; color: #6b7a71; font-size: 1.6rem; text-align: center; }
.nm-empty { font-size: 0.95rem; }
.nm-tools { position: absolute; top: 0.75rem; right: 0.75rem; display: flex; flex-direction: column; gap: 0.4rem; }
.nm-tools button { width: 32px; height: 32px; border: 1px solid #d6dfd9; border-radius: 8px; background: #fff; color: #44524a; cursor: pointer; }
.nm-legend { position: absolute; left: 0.75rem; bottom: 0.75rem; background: #fff; border: 1px solid #e3e9e5; border-radius: 10px; padding: 0.4rem 0.75rem; display: flex; flex-wrap: wrap; gap: 0.4rem 0.9rem; font-size: 0.72rem; color: #44524a; align-items: center; cursor: default; width: fit-content; max-width: calc(100% - 5rem); }
.nm-legend span { display: inline-flex; align-items: center; gap: 0.35rem; }
.nm-box { width: 14px; height: 10px; border: 2px solid #8a978f; border-radius: 3px; display: inline-block; }
.muted { color: #6b7a71; }
.nm-panel { width: 320px; background: #fff; border: 1px solid #e3e9e5; border-radius: 12px; padding: 0.9rem; display: flex; flex-direction: column; gap: 0.7rem; overflow-y: auto; }
.nm-panel-head { display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; }
.nm-panel-head h3 { margin: 0; font-size: 1rem; }
.nm-x { border: 0; background: none; color: #6b7a71; cursor: pointer; }
.nm-tags { display: flex; gap: 0.35rem; flex-wrap: wrap; }
.nm-tags .nm-chip { cursor: default; }
.nm-row { display: flex; justify-content: space-between; align-items: center; gap: 0.6rem; padding: 0.4rem 0; border-bottom: 1px solid #eef2ef; font-size: 0.85rem; }
.nm-row > span:first-child { color: #6b7a71; }
.nm-row b { text-align: right; word-break: break-word; }
.nm-ifaces { display: flex; flex-direction: column; gap: 0.45rem; }
.nm-iface { border: 1px solid #e3e9e5; border-radius: 8px; padding: 0.5rem 0.6rem; font-size: 0.8rem; }
.nm-iface-head { display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; font-weight: 600; margin-bottom: 0.3rem; word-break: break-all; }
.nm-iface-grid { display: grid; grid-template-columns: auto 1fr; gap: 0.15rem 0.6rem; }
.nm-iface-grid span { color: #6b7a71; }
.nm-iface-grid b { text-align: right; font-weight: 500; word-break: break-all; }
.nm-link { cursor: pointer; }
.nm-link > span:first-child { color: #1f2a24; }
.nm-link:hover { background: #f6f9f7; }
.nm-actions { display: flex; gap: 0.5rem; margin-top: auto; }
.nm-actions :deep(.p-button) { flex: 1; }
.nm-label { display: block; font-weight: 600; margin-bottom: 0.4rem; }
.nm-error { display: block; color: #c23b3f; margin-top: 0.35rem; }
</style>
