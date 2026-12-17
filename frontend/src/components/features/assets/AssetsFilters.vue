<template>
  <div class="filters-container">
    <!-- Filtri base sempre visibili -->
    <div class="filters-base">
      <Dropdown 
        id="filter_status"
        v-model="filters.status_id.value" 
        :options="assetStatusOptions" 
        optionLabel="name" 
        optionValue="id" 
        :placeholder="t('assets.strings.filterbyStatus')" 
        showClear 
        style="min-width: 150px" 
      />
      <Dropdown 
        id="filter_site"
        v-model="filters.site_id.value" 
        :options="sites" 
        optionLabel="name" 
        optionValue="id" 
        :placeholder="t('assets.strings.filterbySite')" 
        showClear 
        style="min-width: 150px" 
      />
      <Dropdown
        id="filter_asset_type"
        v-model="filters.asset_type_id.value"
        :options="assetTypes"
        optionLabel="name"
        optionValue="id"
        :placeholder="t('assets.strings.filterbyAssetType')"
        showClear
        filter
        style="min-width: 150px"
      />
      <Dropdown
        v-if="sortedLines.length"
        id="filter_line"
        v-model="filters.line_id.value"
        :options="sortedLines"
        optionLabel="name"
        optionValue="id"
        :placeholder="t('assets.strings.filterbyLine')"
        showClear
        filter
        style="min-width: 150px"
      />
      <Dropdown
        id="filter_contact"
        v-model="filters.contact_id.value"
        :options="sortedContacts"
        optionLabel="fullName"
        optionValue="id"
        :placeholder="t('assets.strings.filterbyContact')"
        showClear
        filter
        style="min-width: 150px"
      />
      <Dropdown
        id="filter_network_status"
        v-model="filters.network_status.value"
        :options="networkStatusOptions"
        optionLabel="label"
        optionValue="value"
        :placeholder="t('assets.strings.filterbyNetwork')"
        showClear
        style="min-width: 150px"
      />
      <Button 
        icon="pi pi-filter" 
        :label="showAdvanced ? t('common.actions.hide') : t('assets.strings.advancedFilters')"
        severity="help"
        @click="showAdvanced = !showAdvanced"
      />
      <div class="filters-trailing">
        <slot name="trailing" />
      </div>
    </div>

    <!-- Filtri avanzati (espandibili) -->
    <div v-show="showAdvanced" class="filters-advanced">
      <div class="advanced-filters-content">
        <div class="filter-group">
          <label for="filter_manufacturer">{{ t('assets.fields.manufacturer') }}</label>
          <Dropdown
            id="filter_manufacturer"
            v-model="filters.manufacturer_id.value"
            :options="sortedManufacturers"
            optionLabel="name"
            optionValue="id"
            :placeholder="t('assets.strings.filterbyManufacturer')"
            showClear
            filter
            style="min-width: 200px"
          />
        </div>
        <div class="filter-group">
          <label for="filter_supplier">{{ t('assets.fields.supplier') }}</label>
          <Dropdown
            id="filter_supplier"
            v-model="filters.supplier_id.value"
            :options="sortedSuppliers"
            optionLabel="name"
            optionValue="id"
            :placeholder="t('assets.strings.filterbySupplier')"
            showClear
            filter
            style="min-width: 200px"
          />
        </div>
        <div class="filter-group">
          <label for="filter_location">{{ t('locations.fields.name') }}</label>
          <Dropdown
            id="filter_location"
            v-model="filters.location_id.value"
            :options="locations"
            optionLabel="name"
            optionValue="id"
            :placeholder="t('assets.strings.filterbyLocation')"
            showClear
            style="min-width: 200px"
          />
        </div>

        <div class="filter-group">
          <label for="filter_business_criticality">{{ t('assets.fields.businessCriticality') }}</label>
          <Dropdown
            id="filter_business_criticality"
            v-model="filters.business_criticality.value"
            :options="businessCriticalityOptions"
            optionLabel="label"
            optionValue="value"
            :placeholder="t('assets.fields.businessCriticality')"
            showClear
            style="min-width: 200px"
          />
        </div>

        <div class="filter-group">
          <label for="filter_risk_score">{{ t('assets.fields.riskScore') }}</label>
          <div class="risk-score-range">
            <InputNumber 
              id="filter_risk_score_min" 
              v-model="filters.risk_score_min.value" 
              :placeholder="t('assets.strings.riskScoreMin')" 
              :min="0" 
              :max="10" 
              mode="decimal" 
              class="risk-input" 
            />
            <span class="range-separator">-</span>
            <InputNumber 
              id="filter_risk_score_max" 
              v-model="filters.risk_score_max.value" 
              :placeholder="t('assets.strings.riskScoreMax')" 
              :min="0" 
              :max="10" 
              mode="decimal" 
              class="risk-input" 
            />
          </div>
        </div>

        <div class="filter-group">
          <div class="checkbox-filter">
            <Checkbox 
              id="filter_has_critical_vulns" 
              v-model="filters.has_critical_vulns.value" 
              :binary="true"
            />
            <label for="filter_has_critical_vulns" class="checkbox-label">
              {{ t('assets.filters.hasCriticalVulns') }}
            </label>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import Button from 'primevue/button'
import Dropdown from 'primevue/dropdown'
import InputNumber from 'primevue/inputnumber'
import Checkbox from 'primevue/checkbox'

const props = defineProps({
  filters: { type: Object, required: true },
  assetStatusOptions: { type: Array, default: () => [] },
  sites: { type: Array, default: () => [] },
  assetTypes: { type: Array, default: () => [] },
  locations: { type: Array, default: () => [] },
  manufacturers: { type: Array, default: () => [] },
  lines: { type: Array, default: () => [] },
  suppliers: { type: Array, default: () => [] },
  contacts: { type: Array, default: () => [] }
})

const { t } = useI18n()

const showAdvanced = ref(false)

// A-Z, ignoring case; a copy so the list the page shares with the asset form keeps its order
const byName = (list) =>
  [...list].sort((a, b) => (a.name || '').localeCompare(b.name || '', undefined, { sensitivity: 'base' }))
const sortedManufacturers = computed(() => byName(props.manufacturers))
// the Line filter only shows when the tenant has lines
const sortedLines = computed(() => byName(props.lines))
const sortedSuppliers = computed(() => byName(props.suppliers))
// derived from the interfaces and their IP addresses (see Asset.network_status in the backend)
const networkStatusOptions = computed(() => [
  { value: 'on_network', label: t('assets.networkStatus.on_network') },
  { value: 'standalone', label: t('assets.networkStatus.standalone') },
  { value: 'not_on_network', label: t('assets.networkStatus.not_on_network') }
])
// contacts have first and last name instead of a name
const sortedContacts = computed(() =>
  props.contacts
    .map(c => ({ id: c.id, fullName: `${c.first_name || ''} ${c.last_name || ''}`.trim() }))
    .sort((a, b) => a.fullName.localeCompare(b.fullName, undefined, { sensitivity: 'base' })))

// Mostra i filtri avanzati se il filtro has_critical_vulns è attivo
import { watch } from 'vue'
watch(() => props.filters.has_critical_vulns?.value, (newValue) => {
  if (newValue) {
    showAdvanced.value = true
  }
}, { immediate: true })
// the manufacturer and supplier filters live in the advanced panel: open it when one is active (e.g. from a link)
watch(() => [props.filters.manufacturer_id?.value, props.filters.supplier_id?.value], ([m, sp]) => {
  if (m || sp) showAdvanced.value = true
}, { immediate: true })

const businessCriticalityOptions = [
  { label: t('assets.strings.businessCriticalityLow'), value: 'low' },
  { label: t('assets.strings.businessCriticalityMedium'), value: 'medium' },
  { label: t('assets.strings.businessCriticalityHigh'), value: 'high' },
  { label: t('assets.strings.businessCriticalityCritical'), value: 'critical' }
]
</script>

<style scoped>
.filters-container {
  margin-bottom: 0.75rem;
}

.filters-trailing {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 1rem;
  white-space: nowrap;
}

.filters-base {
  display: flex;
  gap: 1rem;
  align-items: center;
  flex-wrap: wrap;
}

.filters-advanced {
  margin-top: 1rem;
  padding: 1rem 1.25rem;
  background: #fff;
  border-radius: 12px;
  border: 1px solid #e1e7e3;
  box-shadow: 0 1px 8px rgba(24, 54, 36, 0.06);
}

.advanced-filters-content {
  display: flex;
  gap: 1.5rem;
  flex-wrap: wrap;
  align-items: flex-end;
}

.filter-group {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.filter-group label {
  font-size: 0.8rem;
  font-weight: 500;
  color: #6b7a71;
}

.risk-score-range {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.range-separator {
  color: #6c757d;
  font-weight: 500;
}

.checkbox-filter {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.checkbox-label {
  font-size: 0.875rem;
  font-weight: 500;
  color: #495057;
  cursor: pointer;
  margin: 0;
}

@media (max-width: 768px) {
  .filters-base {
    flex-direction: column;
    align-items: stretch;
  }

  .filters-base > * {
    width: 100%;
  }

  .advanced-filters-content {
    flex-direction: column;
  }

  .filter-group {
    width: 100%;
  }
}
</style>