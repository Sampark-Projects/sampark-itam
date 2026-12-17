
<template>
  <div class="assets-page">
    <AssetsHeader 
      :trashMode="trashMode"
      @create="openCreate(t('common.actions.create'))"
      @import="showImportDialog = true"
      @toggleTrash="toggleTrashMode"
    />

    <AssetsFilters 
      :filters="filters"
      :assetStatusOptions="assetStatusOptions"
      :sites="sites"
      :assetTypes="assetTypes"
      :locations="locations"
      :manufacturers="manufacturers"
      :lines="lines"
      :suppliers="suppliers"
      :contacts="contacts"
    >
      <template #trailing>
        <div class="flex align-items-center gap-2 text-sm text-600">
          <i class="pi pi-info-circle"></i>
          {{ $t('assets.strings.totalAssets') }} <strong>{{ totalAssetsCount }}</strong>
        </div>
      </template>
    </AssetsFilters>

    <!-- Active Filters Display -->
    <div v-if="activeFiltersCount > 0" class="active-filters mb-3">
      <div class="flex align-items-center gap-2 flex-wrap">
        <span class="text-sm text-600 font-medium">{{ t('assets.strings.activeFilters') || 'Active Filters' }}:</span>
        
        <!-- Status Filter -->
        <span 
          v-if="filters.status_id.value" 
          class="p-tag p-tag-info active-filter-tag"
          @click="clearFilter('status_id')"
        >
          {{ getStatusFilterLabel() }}
          <i class="pi pi-times ml-2" style="font-size: 0.75rem"></i>
        </span>
        
        <!-- Site Filter -->
        <span 
          v-if="filters.site_id.value" 
          class="p-tag p-tag-info active-filter-tag"
          @click="clearFilter('site_id')"
        >
          {{ getSiteFilterLabel() }}
          <i class="pi pi-times ml-2" style="font-size: 0.75rem"></i>
        </span>
        
        <!-- Asset Type Filter -->
        <span
          v-if="filters.asset_type_id.value"
          class="p-tag p-tag-info active-filter-tag"
          @click="clearFilter('asset_type_id')"
        >
          {{ getAssetTypeFilterLabel() }}
          <i class="pi pi-times ml-2" style="font-size: 0.75rem"></i>
        </span>
        
        <!-- Manufacturer Filter -->
        <!-- Line Filter -->
        <span
          v-if="filters.line_id?.value"
          class="p-tag p-tag-info active-filter-tag"
          @click="clearFilter('line_id')"
        >
          {{ getLineFilterLabel() }}
          <i class="pi pi-times ml-2" style="font-size: 0.75rem"></i>
        </span>

        <span
          v-if="filters.manufacturer_id.value"
          class="p-tag p-tag-info active-filter-tag"
          @click="clearFilter('manufacturer_id')"
        >
          {{ getManufacturerFilterLabel() }}
          <i class="pi pi-times ml-2" style="font-size: 0.75rem"></i>
        </span>

        <!-- Contact (owner) Filter -->
        <span
          v-if="filters.contact_id.value"
          class="p-tag p-tag-info active-filter-tag"
          @click="clearFilter('contact_id')"
        >
          {{ getContactFilterLabel() }}
          <i class="pi pi-times ml-2" style="font-size: 0.75rem"></i>
        </span>

        <!-- Network status Filter -->
        <span
          v-if="filters.network_status.value"
          class="p-tag p-tag-info active-filter-tag"
          @click="clearFilter('network_status')"
        >
          {{ $t('assets.strings.networkFilterLabel') }}: {{ $t('assets.networkStatus.' + filters.network_status.value) }}
          <i class="pi pi-times ml-2" style="font-size: 0.75rem"></i>
        </span>

        <!-- Supplier Filter -->
        <span
          v-if="filters.supplier_id.value"
          class="p-tag p-tag-info active-filter-tag"
          @click="clearFilter('supplier_id')"
        >
          {{ getSupplierFilterLabel() }}
          <i class="pi pi-times ml-2" style="font-size: 0.75rem"></i>
        </span>

        <!-- Location Filter -->
        <span 
          v-if="filters.location_id.value" 
          class="p-tag p-tag-info active-filter-tag"
          @click="clearFilter('location_id')"
        >
          {{ getLocationFilterLabel() }}
          <i class="pi pi-times ml-2" style="font-size: 0.75rem"></i>
        </span>
        
        <!-- Business Criticality Filter -->
        <span 
          v-if="filters.business_criticality.value" 
          class="p-tag active-filter-tag"
          :style="{ 
            background: getCriticalityColor(filters.business_criticality.value),
            color: '#fff',
            border: 'none'
          }"
          @click="clearFilter('business_criticality')"
        >
          {{ getBusinessCriticalityLabel(filters.business_criticality.value) }}
          <i class="pi pi-times ml-2" style="font-size: 0.75rem"></i>
        </span>
        
        <!-- Risk Score Min Filter -->
        <span 
          v-if="filters.risk_score_min.value !== null && filters.risk_score_min.value !== undefined" 
          class="p-tag p-tag-warning active-filter-tag"
          @click="clearFilter('risk_score_min')"
        >
          {{ t('assets.fields.riskScore') }} ≥ {{ filters.risk_score_min.value }}
          <i class="pi pi-times ml-2" style="font-size: 0.75rem"></i>
        </span>
        
        <!-- Risk Score Max Filter -->
        <span 
          v-if="filters.risk_score_max.value !== null && filters.risk_score_max.value !== undefined" 
          class="p-tag p-tag-warning active-filter-tag"
          @click="clearFilter('risk_score_max')"
        >
          {{ t('assets.fields.riskScore') }} ≤ {{ filters.risk_score_max.value }}
          <i class="pi pi-times ml-2" style="font-size: 0.75rem"></i>
        </span>
        
        <!-- Has Critical Vulns Filter -->
        <span 
          v-if="filters.has_critical_vulns?.value" 
          class="p-tag p-tag-danger active-filter-tag"
          @click="filters.has_critical_vulns.value = false"
        >
          {{ t('assets.filters.hasCriticalVulns') || 'Con Vulnerabilità Critiche' }}
          <i class="pi pi-times ml-2" style="font-size: 0.75rem"></i>
        </span>
        
        <!-- Clear All Button -->
        <Button 
          :label="t('common.actions.clearAll') || 'Clear All'" 
          icon="pi pi-filter-slash" 
          severity="secondary"
          size="small"
          text
          @click="clearAllFilters"
          class="p-button-text"
        />
      </div>
    </div>

    <BaseDataTable
      :data="assetsWithIP"
      :loading="listLoading"
      :columns="allColumns"
      :filters="filters"
      :globalFilterFields="['name','site.name','location.name','status.name','manufacturer.name','asset_type.name']"
      :selectionMode="canWrite('assets') ? 'multiple' : null"
      :storageKey="'assets'"
      :rowsPerPageOptions="[15, 25, 50, 100, 250]"
      :lazy="!trashMode"
      :totalRecords="totalAssets"
      :first="pageFirst"
      :rows="pageRows"
      :showExport="false"
      :autoHeight="true"
      :heightOffsetTop="300"
      :heightOffsetBottom="120"
      @selection-change="selectedAssets = $event"
      @sort="onSort"
      @page="onPage"
    >


      <template #actions>
        <!-- One button with the arrow attached: clicking anywhere on it opens the export options -->
        <Button
          v-if="!trashMode"
          type="button"
          class="export-menu-button p-button-outlined"
          :disabled="exporting"
          :title="exportHint"
          aria-haspopup="true"
          aria-controls="export_menu"
          @click="toggleExportMenu"
        >
          <i :class="exporting ? 'pi pi-spin pi-spinner' : 'pi pi-download'"></i>
          <span>{{ t('common.actions.export') }}</span>
          <i class="pi pi-chevron-down export-chevron"></i>
        </Button>
        <Menu id="export_menu" ref="exportMenu" :model="exportMenuItems" :popup="true" />
        <Button 
          v-if="!trashMode && canDelete('assets')"
          :label="t('common.actions.moveToTrash')" 
          icon="pi pi-trash" 
          severity="danger"
          :disabled="!selectedAssets.length" 
          @click="confirmBulkSoftDelete" 
        />
      </template>

      <template #body-status.name="{ data }">
        <span v-if="data.status">
          <span :style="{ background: data.status.color, color: '#fff', padding: '0.2rem 0.5rem', borderRadius: '4px' }">
            {{ data.status.name }}
          </span>
        </span>
        <span v-else>-</span>
      </template>

      <template #body-business_criticality="{ data }">
        <span v-if="data.business_criticality" :style="{ 
          background: getCriticalityColor(data.business_criticality), 
          color: '#fff', 
          padding: '0.2rem 0.5rem', 
          borderRadius: '4px',
          fontSize: '0.875rem',
          fontWeight: '500'
        }">
          {{ getBusinessCriticalityLabel(data.business_criticality) }}
        </span>
        <span v-else>-</span>
      </template>

      <template #body-risk_score="{ data }">
        <span v-if="data.total_risk_score !== null && data.total_risk_score !== undefined">
          <Tag 
            :value="data.total_risk_score.toFixed(2)" 
            :severity="riskLevelSeverity(data.total_risk_score)"
            v-tooltip.top="data.risk_score !== data.total_risk_score ? `${t('assets.riskBreakdown.baseRiskScore')}: ${data.risk_score?.toFixed(2) || '0.00'} + ${t('assets.riskBreakdown.riskFromDependencies')}: ${(data.total_risk_score - (data.risk_score || 0)).toFixed(2)}` : ''"
          />
        </span>
        <span v-else-if="data.risk_score !== null && data.risk_score !== undefined">
          <Tag :value="data.risk_score.toFixed(2)" :severity="riskLevelSeverity(data.risk_score)" />
        </span>
        <span v-else>-</span>
      </template>

      <template #body-name="{ data }">
        <div class="asset-name-cell">
          <router-link :to="`/assets/${data.id}`" class="asset-link">
            {{ data.name }}
          </router-link>
          <router-link
            v-if="!trashMode"
            :to="`/assets/${data.id}`"
            class="asset-view-icon"
            :aria-label="t('common.actions.view')"
            :title="t('common.actions.view')"
          >
            <i class="pi pi-eye" />
          </router-link>
        </div>
      </template>

      <template #body-actions="{ data }">
        <div class="flex gap-2">
          <!-- Every row action, trash view included, is in the three-dot menu, shown as words -->
          <RowActionsMenu
            :items="[
              { label: t('common.actions.edit'), icon: 'pi pi-pencil', visible: !trashMode && canWrite('assets'), command: () => openEdit(t('assets.edit'), data) },
              { label: t('common.actions.delete'), icon: 'pi pi-trash', visible: !trashMode && canDelete('assets'), danger: true, command: () => deleteAsset(data.id) },
              { label: t('common.actions.restore'), icon: 'pi pi-undo', visible: trashMode && canWrite('assets'), command: () => restoreAsset(data.id) },
              { label: t('common.actions.deletePermanently'), icon: 'pi pi-times', visible: trashMode && canDelete('assets'), danger: true, command: () => hardDeleteAsset(data.id) }
            ]"
          />
        </div>
      </template>
    </BaseDataTable>

    <BaseDialog
      v-model:isVisible="showDialog"
      :title="dialogTitle"
      :mode="dialogMode"
      :data="editingAsset"
      :showFooter="false"
      width="min(780px, 94vw)"
      @cancel="close"
    >
      <template #default="{ data }">
        <AssetForm 
          :asset="data" 
          :sites="sites" 
          :allLocations="locations"
          :allAreas="allAreas"
          :assetTypes="assetTypes" 
          :manufacturers="manufacturers"
          :assetStatusOptions="assetStatusOptions"
          @submit="handleSubmit" 
          @cancel="close" 
        />
      </template>
    </BaseDialog>

    <AssetImportDialog :visible="showImportDialog" @close="showImportDialog = false" @imported="onAssetImport" />
    
    <BaseConfirmDialog
      v-model:showConfirmDialog="showConfirmDialog"
      :confirmData="confirmData"
      @execute="executeConfirmedAction"
      @close="closeConfirmDialog"
    />
    


    <AssetsTrashActions 
      :trashMode="trashMode"
      :isEmpty="!totalAssets"
      @emptyTrash="confirmEmptyTrash"
    />
  </div>
</template>

<script setup>
import { ref, onMounted, nextTick, watch, computed, reactive } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useToast } from 'primevue/usetoast'
import { useApi } from '../composables/useApi'
import { useFilters } from '../composables/useFilters'
import { useDialog } from '../composables/useDialog'
import { useConfirm } from '../composables/useConfirm'
import { usePermissions } from '../composables/usePermissions'
import { useStatus } from '../composables/useStatus'
import api from '../api/api'

import Tag from 'primevue/tag'
import Menu from 'primevue/menu'
import AssetForm from '../components/forms/AssetForm.vue'
import BaseDataTable from '../components/base/BaseDataTable.vue'
import RowActionsMenu from '../components/base/RowActionsMenu.vue'
import { showFieldErrors } from '../utils/fieldErrors'
import BaseDialog from '../components/base/BaseDialog.vue'

import BaseConfirmDialog from '../components/base/BaseConfirmDialog.vue'
import AssetImportDialog from '../components/dialogs/AssetImportDialog.vue'
import AssetsHeader from '../components/features/assets/AssetsHeader.vue'
import AssetsFilters from '../components/features/assets/AssetsFilters.vue'
import AssetsTrashActions from '../components/features/assets/AssetsTrashActions.vue'
import { getRiskSeverity } from '../composables/useRiskLabels'

const router = useRouter()
const route = useRoute()
const { t } = useI18n()
const toast = useToast()

// Definizione delle colonne PRIMA di useFilters
const allColumns = [
  { field: 'name', header: t('common.fields.name') },
  // ip_address / vlan / logical_port come from the interfaces, so the server cannot sort by them
  { field: 'ip_address', header: t('assets.fields.ipAddress'), sortable: false },
  { field: 'vlan', header: t('assets.fields.vlan'), sortable: false },
  { field: 'logical_port', header: t('assets.fields.logicalPort'), sortable: false },
  { field: 'site.name', header: t('common.fields.site') },
  { field: 'area_name', header: t('areas.fields.name') },
  { field: 'line_name', header: t('assets.fields.line'), sortable: true, addedLater: true },
  { field: 'location.name', header: t('locations.fields.name') },
  { field: 'status.name', header: t('common.fields.status') },
  { field: 'manufacturer.name', header: t('assets.fields.manufacturer') },
  { field: 'asset_type.name', header: t('common.fields.type') },
  { field: 'business_criticality', header: t('assets.fields.businessCriticality'), sortable: true },
  { field: 'risk_score', header: t('assets.fields.riskScore'), sortable: true },
  { field: 'actions', header: t('common.strings.actions') }
]

// Composables
const { execute } = useApi()
// The table spinner follows the asset list only. useApi's own flag is shared by every request that uses it
// (the sites list, for one), so it would switch the spinner off as soon as the first of them finished.
const listLoading = ref(false)
const { filters, globalSearch, selectedColumns, filterData, getApiParams, clearFilter: clearFilterComposable, resetFilters, sortField, sortOrder, setSort } = useFilters({
  global: { value: null, matchMode: 'contains' },
  status_id: { value: null, matchMode: 'equals' },
  site_id: { value: null, matchMode: 'equals' },
  asset_type_id: { value: null, matchMode: 'equals' },
  location_id: { value: null, matchMode: 'equals' },
  manufacturer_id: { value: null, matchMode: 'equals' },
  line_id: { value: null, matchMode: 'equals' },
  supplier_id: { value: null, matchMode: 'equals' },
  contact_id: { value: null, matchMode: 'equals' },
  network_status: { value: null, matchMode: 'equals' },
  business_criticality: { value: null, matchMode: 'equals' },
  risk_score_min: { value: null, matchMode: 'gte' },
  risk_score_max: { value: null, matchMode: 'lte' },
  has_critical_vulns: { value: false, matchMode: 'equals' }
}, 'assets')

// The area filter was removed from this view: drop one that an older version saved in the
// browser's localStorage, otherwise it would keep filtering with no control to clear it.
delete filters.value.area_id

const { isVisible: showDialog, data: editingAsset, openCreate, openEdit, close } = useDialog()
// Importa il composable useConfirm e rinomina la funzione per evitare conflitti
const { 
  showConfirmDialog, 
  confirmData, 
  confirmDelete, 
  confirmBulkAction, 
  confirmAction, 
  confirmEmptyTrash: confirmEmptyTrashFn, // rinominato
  executeConfirmedAction,
  closeConfirmDialog 
} = useConfirm()

const { canRead, canWrite, canDelete } = usePermissions()
const { getStatusSeverity } = useStatus()

// Computed properties per il dialog
const dialogTitle = computed(() => {
  return editingAsset.value ? t('common.actions.edit') : t('common.actions.create')
})

const dialogMode = computed(() => {
  return editingAsset.value ? 'edit' : 'create'
})

// Data
const assets = ref([])
const totalAssets = ref(0)


// Computed per il conteggio totale degli asset
const totalAssetsCount = computed(() => {
  // Se totalAssets è stato impostato dall'API, usalo
  if (totalAssets.value > 0) {
    return totalAssets.value
  }
  // Altrimenti usa il conteggio degli asset caricati
  return assets.value.length
})

// Watcher per aggiornare totalAssets quando assets cambia
watch(assets, (newAssets) => {
  if (newAssets && newAssets.length > 0 && totalAssets.value === 0) {
    totalAssets.value = newAssets.length
  }
}, { immediate: true })
const sites = ref([])
const manufacturers = ref([])
const lines = ref([])
const suppliers = ref([])
const contacts = ref([])
const assetTypes = ref([])
const locations = ref([])
const allAreas = ref([])
const assetStatusOptions = ref([])
const showImportDialog = ref(false)
const selectedAssets = ref([])
const trashMode = ref(false)

function onEditCancel() {
  close()
}

// Server-side paging state: one API call per page / page-size change
const pageFirst = ref(0)
const pageRows = ref(15)

function onSort(event) {
  // Sorting is done by the API (the table only holds the current page).
  // Trash is still sorted locally by the table.
  if (trashMode.value) return
  if (typeof event.sortField === 'string' && event.sortField) {
    setSort(event.sortField, event.sortOrder || 1)
  }
}

function onPage(event) {
  pageFirst.value = event.first
  pageRows.value = event.rows
  fetchAssets()
}


function cleanAssetData(assetData) {
  const cleaned = { ...assetData }
  
  const optionalFieldsToClean = ['ip_address', 'vlan', 'logical_port', 'physical_plug_label', 'firmware_version', 'serial_number', 'tag', 'model', 'description']
  optionalFieldsToClean.forEach(field => {
    if (cleaned[field] === '') {
      cleaned[field] = null
    }
  })
  
  return cleaned
}

// Funzione unificata per gestire submit (creazione e modifica)
async function handleSubmit(assetData) {
  
  const cleanedData = cleanAssetData(assetData)
  
  if (editingAsset.value) {
    // Modalità modifica
    await updateAsset(cleanedData)
  } else {
    // Modalità creazione
    await createAsset(cleanedData)
  }
}

// Debug per verificare i dati
watch(() => editingAsset.value, (newAsset) => {
})

// Flag per evitare chiamate API durante l'inizializzazione
const isInitializing = ref(true)

// Debounce timer per evitare troppe chiamate API
let debounceTimer = null

// Debounced fetchAssets per evitare troppe chiamate API
function debouncedFetchAssets() {
  if (debounceTimer) {
    clearTimeout(debounceTimer)
  }
  debounceTimer = setTimeout(() => {
    if (!isInitializing.value) {
      fetchAssets()
    }
  }, 500)
}

// Funzione per sincronizzare i filtri con l'URL
function syncFiltersToUrl() {
  const query = {}
  
  // Aggiorna o rimuove i query params in base ai filtri
  if (filters.value.status_id?.value) {
    query.status_id = filters.value.status_id.value
  }
  
  if (filters.value.site_id?.value) {
    query.site_id = filters.value.site_id.value
  }
  
  if (filters.value.asset_type_id?.value) {
    query.asset_type_id = filters.value.asset_type_id.value
  }
  
  if (filters.value.location_id?.value) {
    query.location_id = filters.value.location_id.value
  }

  if (filters.value.manufacturer_id?.value) {
    query.manufacturer_id = filters.value.manufacturer_id.value
  }

  if (filters.value.line_id?.value) {
    query.line_id = filters.value.line_id.value
  }

  if (filters.value.supplier_id?.value) {
    query.supplier_id = filters.value.supplier_id.value
  }

  if (filters.value.contact_id?.value) {
    query.contact_id = filters.value.contact_id.value
  }

  if (filters.value.network_status?.value) {
    query.network_status = filters.value.network_status.value
  }

  if (filters.value.business_criticality?.value) {
    // Se c'è un valore originale salvato (da URL con virgole), usalo
    // Altrimenti usa il valore del filtro
    if (filters.value.business_criticality._originalValue) {
      query.business_criticality = filters.value.business_criticality._originalValue
    } else {
      query.business_criticality = filters.value.business_criticality.value
    }
  }
  
  if (filters.value.risk_score_min?.value !== null && filters.value.risk_score_min?.value !== undefined) {
    query.risk_score_min = filters.value.risk_score_min.value.toString()
  }
  
  if (filters.value.risk_score_max?.value !== null && filters.value.risk_score_max?.value !== undefined) {
    query.risk_score_max = filters.value.risk_score_max.value.toString()
  }
  
  if (filters.value.global?.value) {
    query.global_search = filters.value.global.value
  }
  
  if (filters.value.has_critical_vulns?.value) {
    query.has_critical_vulns = 'true'
  }
  
  // Sincronizza sort e order
  if (sortField.value) {
    query.sort = sortField.value
    query.order = sortOrder.value === 1 ? 'asc' : 'desc'
  }
  
  // Aggiorna l'URL solo se è diverso da quello attuale per evitare loop
  const currentQuery = { ...route.query }
  const queryChanged = JSON.stringify(query) !== JSON.stringify(currentQuery)
  
  if (queryChanged) {
    router.replace({ query })
  }
}

// Watch specifico per business_criticality per rimuovere _originalValue quando l'utente cambia manualmente
watch(
  () => filters.value.business_criticality?.value,
  (newValue, oldValue) => {
    // Se l'utente ha cambiato manualmente il valore (non durante l'inizializzazione)
    // e c'era un _originalValue, rimuovilo per usare solo il valore selezionato
    if (!isInitializing.value && oldValue !== undefined && filters.value.business_criticality?._originalValue) {
      // Rimuovi _originalValue solo se il nuovo valore è diverso dal primo valore di _originalValue
      const originalFirstValue = filters.value.business_criticality._originalValue.split(',')[0].trim().toLowerCase()
      if (newValue !== originalFirstValue) {
        delete filters.value.business_criticality._originalValue
      }
    }
  }
)

// Watch reattivo sui filtri per triggerare automaticamente fetchAssets e sincronizzare URL
watch(
  () => [
    filters.value.status_id?.value,
    filters.value.site_id?.value,
    filters.value.asset_type_id?.value,
    filters.value.location_id?.value,
    filters.value.manufacturer_id?.value,
    filters.value.line_id?.value,
    filters.value.supplier_id?.value,
    filters.value.contact_id?.value,
    filters.value.network_status?.value,
    filters.value.business_criticality?.value,
    filters.value.risk_score_min?.value,
    filters.value.risk_score_max?.value,
    filters.value.global?.value,
    filters.value.has_critical_vulns?.value,
    sortField.value,
    sortOrder.value,
    trashMode.value
  ],
  () => {
    if (!isInitializing.value) {
      // A new filter / sort / search always starts again from the first page
      pageFirst.value = 0
      syncFiltersToUrl()
      debouncedFetchAssets()
    }
  },
  { deep: true }
)

// Watch per sincronizzare l'URL quando cambia (es. navigazione dalla dashboard)
watch(
  () => route.query,
  (newQuery) => {
    if (!isInitializing.value) {
      // Aggiorna i filtri solo se sono diversi dall'URL
      let filtersChanged = false
      
      if (newQuery.status_id !== filters.value.status_id?.value) {
        filters.value.status_id.value = newQuery.status_id || null
        filtersChanged = true
      }
      
      if (newQuery.site_id !== filters.value.site_id?.value) {
        filters.value.site_id.value = newQuery.site_id || null
        filtersChanged = true
      }
      
      if (newQuery.asset_type_id !== filters.value.asset_type_id?.value) {
        filters.value.asset_type_id.value = newQuery.asset_type_id || null
        filtersChanged = true
      }
      
      if (newQuery.location_id !== filters.value.location_id?.value) {
        filters.value.location_id.value = newQuery.location_id || null
        filtersChanged = true
      }
      
      if ((newQuery.manufacturer_id || null) !== (filters.value.manufacturer_id?.value || null)) {
        filters.value.manufacturer_id.value = newQuery.manufacturer_id || null
        filtersChanged = true
      }

      if ((newQuery.line_id || null) !== (filters.value.line_id?.value || null)) {
        filters.value.line_id.value = newQuery.line_id || null
        filtersChanged = true
      }

      if ((newQuery.supplier_id || null) !== (filters.value.supplier_id?.value || null)) {
        filters.value.supplier_id.value = newQuery.supplier_id || null
        filtersChanged = true
      }

      if ((newQuery.contact_id || null) !== (filters.value.contact_id?.value || null)) {
        filters.value.contact_id.value = newQuery.contact_id || null
        filtersChanged = true
      }

      if ((newQuery.network_status || null) !== (filters.value.network_status?.value || null)) {
        filters.value.network_status.value = newQuery.network_status || null
        filtersChanged = true
      }

      if (newQuery.business_criticality !== filters.value.business_criticality?.value) {
        const value = newQuery.business_criticality
        const criticalityValues = Array.isArray(value) ? value : value?.split(',')
        const firstValue = criticalityValues?.[0]?.trim().toLowerCase()
        if (firstValue && ['low', 'medium', 'high', 'critical'].includes(firstValue)) {
          filters.value.business_criticality.value = firstValue
          // Salva il valore originale se contiene virgole
          if (value && value.includes && value.includes(',')) {
            filters.value.business_criticality._originalValue = value
          } else {
            delete filters.value.business_criticality._originalValue
          }
        } else {
          filters.value.business_criticality.value = null
          delete filters.value.business_criticality._originalValue
        }
        filtersChanged = true
      }
      
      if (newQuery.risk_score_min !== (filters.value.risk_score_min?.value?.toString() || null)) {
        const value = newQuery.risk_score_min ? parseFloat(newQuery.risk_score_min) : null
        filters.value.risk_score_min.value = !isNaN(value) ? value : null
        filtersChanged = true
      }
      
      if (newQuery.risk_score_max !== (filters.value.risk_score_max?.value?.toString() || null)) {
        const value = newQuery.risk_score_max ? parseFloat(newQuery.risk_score_max) : null
        filters.value.risk_score_max.value = !isNaN(value) ? value : null
        filtersChanged = true
      }
      
      if ((newQuery.global_search || newQuery.search) !== filters.value.global?.value) {
        filters.value.global.value = newQuery.global_search || newQuery.search || null
        filtersChanged = true
      }
      
      if (newQuery.has_critical_vulns === 'true' && !filters.value.has_critical_vulns?.value) {
        filters.value.has_critical_vulns.value = true
        filtersChanged = true
      } else if (newQuery.has_critical_vulns !== 'true' && filters.value.has_critical_vulns?.value) {
        filters.value.has_critical_vulns.value = false
        filtersChanged = true
      }
      
      // Sincronizza sort e order
      const newSortField = newQuery.sort || newQuery.sort_by
      const newSortOrder = newQuery.order || newQuery.sort_order || 'asc'
      if (newSortField !== sortField.value || (newSortField && (newSortOrder === 'desc' ? -1 : 1) !== sortOrder.value)) {
        if (newSortField) {
          setSort(newSortField, newSortOrder === 'desc' ? -1 : 1)
        } else {
          setSort('', 1)
        }
        filtersChanged = true
      }
      
      // Se i filtri sono cambiati, fetchAssets verrà chiamato dal watch sui filtri
      // Non chiamare fetchAssets qui per evitare doppie chiamate
    }
  },
  { immediate: false }
)

// Initialize filters from query params
function initializeFiltersFromQuery() {
  const query = route.query
  
  // Parse status_id
  if (query.status_id) {
    filters.value.status_id.value = query.status_id
  }
  
  // Parse site_id
  if (query.site_id) {
    filters.value.site_id.value = query.site_id
  }
  
  // Parse asset_type_id
  if (query.asset_type_id) {
    filters.value.asset_type_id.value = query.asset_type_id
  }
  
  // Parse location_id
  if (query.location_id) {
    filters.value.location_id.value = query.location_id
  }
  
  // Parse manufacturer_id and supplier_id
  if (query.manufacturer_id) {
    filters.value.manufacturer_id.value = query.manufacturer_id
  }
  if (query.line_id) {
    filters.value.line_id.value = query.line_id
  }
  if (query.supplier_id) {
    filters.value.supplier_id.value = query.supplier_id
  }
  if (query.contact_id) {
    filters.value.contact_id.value = query.contact_id
  }
  if (query.network_status) {
    filters.value.network_status.value = query.network_status
  }

  // Parse risk_score_min
  if (query.risk_score_min) {
    const value = parseFloat(query.risk_score_min)
    if (!isNaN(value)) {
      filters.value.risk_score_min.value = value
    }
  }
  
  // Parse risk_score_max
  if (query.risk_score_max) {
    const value = parseFloat(query.risk_score_max)
    if (!isNaN(value)) {
      filters.value.risk_score_max.value = value
    }
  }
  
  // Parse business_criticality (support single value or comma-separated values)
  // Quando arriva "critical,high" dalla dashboard, prendiamo il primo valore per il dropdown
  // ma manteniamo il valore completo nell'URL per il backend
  if (query.business_criticality) {
    const value = query.business_criticality
    const criticalityValues = Array.isArray(value) ? value : value.split(',')
    const firstValue = criticalityValues[0]?.trim().toLowerCase()
    if (firstValue && ['low', 'medium', 'high', 'critical'].includes(firstValue)) {
      filters.value.business_criticality.value = firstValue
      // Salva il valore originale se contiene virgole per mantenerlo nell'URL
      if (value.includes(',')) {
        filters.value.business_criticality._originalValue = value
      }
    }
  }
  
  // Parse has_critical_vulns
  if (query.has_critical_vulns === 'true') {
    filters.value.has_critical_vulns.value = true
  }
  
  // Parse global_search
  if (query.global_search || query.search) {
    filters.value.global.value = query.global_search || query.search
  }
  
  // Parse sort and order
  if (query.sort || query.sort_by) {
    const field = query.sort || query.sort_by
    const order = query.order || query.sort_order || 'asc'
    setSort(field, order === 'desc' ? -1 : 1)
  }
}

onMounted(async () => {
  // Initialize filters from query params before fetching
  initializeFiltersFromQuery()
  
  // Everything starts at once and each answer fills its own part (rows, filter lists) as it arrives.
  // The page is usable as soon as the asset list is in: the lookup lists no longer hold back the filters.
  // (a failed request reports its own error, so it is not awaited and its rejection is dropped here)
  fetchSites().catch(() => {})
  fetchAssetTypes()
  fetchLocations()
  fetchAreas()
  fetchManufactures()
  fetchLines()
  fetchSuppliers()
  fetchContacts()
  fetchAssetStatuses()
  try {
    await fetchAssets()
  } catch (e) {
    // already reported by fetchAssets; the filters must still become usable so the user can retry
  }

  // Dopo il caricamento iniziale, abilita i watch
  isInitializing.value = false
})

let fetchRequestId = 0

// Filter + sort query params for the current view (used by the list and by the export)
function buildFilterParams() {
  const params = getApiParams()
  // Sovrascrivi business_criticality se c'è un _originalValue
  if (filters.value.business_criticality?._originalValue) {
    params.business_criticality = filters.value.business_criticality._originalValue
  }
  // Aggiungi has_critical_vulns se è true
  if (filters.value.has_critical_vulns?.value) {
    params.has_critical_vulns = true
  }
  return params
}

// Export: everything by default, or only what matches the active filters / search.
// Paging is ignored on purpose: the export covers all matching assets, not just this page.
const exporting = ref(false)
const exportMenu = ref()
const toggleExportMenu = (event) => exportMenu.value.toggle(event)
const exportMenuItems = computed(() => [
  { label: t('common.actions.exportCsv'), icon: 'pi pi-file', command: () => exportAssets('csv') },
  { label: t('common.actions.exportExcel'), icon: 'pi pi-file-excel', command: () => exportAssets('xlsx') }
])
const exportHint = computed(() =>
  activeFiltersCount.value > 0
    ? t('assets.strings.exportFilteredHint', { count: totalAssets.value })
    : t('assets.strings.exportAllHint')
)

async function exportAssets(format = 'csv') {
  if (exporting.value) return
  exporting.value = true
  try {
    const response = await api.exportAssets({ ...buildFilterParams(), format })
    const disposition = response.headers?.['content-disposition'] || ''
    const match = /filename="?([^";]+)"?/i.exec(disposition)
    const filename = match ? match[1] : `assets.${format}`
    const blob = new Blob([response.data], { type: response.headers?.['content-type'] || 'application/octet-stream' })
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', filename)
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.URL.revokeObjectURL(url)
  } catch (e) {
    toast.add({
      severity: 'error',
      summary: t('common.messages.error'),
      detail: t('common.messages.exportError'),
      life: 4000
    })
  } finally {
    exporting.value = false
  }
}

async function fetchAssets() {
  // Ignore responses of requests that were superseded by a newer page / filter change
  const requestId = ++fetchRequestId
  listLoading.value = true
  try {
    await loadAssetList(requestId)
  } finally {
    // only the newest request clears the spinner; an older one finishing must not hide a newer one still running
    if (requestId === fetchRequestId) listLoading.value = false
  }
}

async function loadAssetList(requestId) {
  await execute(async () => {
    const params = buildFilterParams()

    if (trashMode.value) {
      // Trash: the endpoint returns a plain list without a total, so load it all and let
      // the table page it locally (trash is normally small).
      const TRASH_PAGE = 500
      const MAX_PAGES = 100
      let all = []
      let response
      for (let page = 0; page < MAX_PAGES; page++) {
        response = await api.getAssetsTrash({ ...params, skip: page * TRASH_PAGE, limit: TRASH_PAGE })
        const rows = Array.isArray(response.data) ? response.data : []
        all = all.concat(rows)
        if (rows.length < TRASH_PAGE) break
      }
      if (requestId !== fetchRequestId) return response
      assets.value = all
      totalAssets.value = all.length
      return response
    }

    // Normal list: ask the API for just the page that is on screen (live data)
    const response = await api.getAssets({ ...params, skip: pageFirst.value, limit: pageRows.value })
    if (requestId !== fetchRequestId) return response
    const body = response.data
    const rows = body && Array.isArray(body.data) ? body.data : []
    const total = body && body.total !== undefined && body.total !== null ? body.total : rows.length

    // Current page no longer exists (e.g. last row of the last page was deleted): go back
    if (rows.length === 0 && total > 0 && pageFirst.value > 0) {
      pageFirst.value = Math.floor((total - 1) / pageRows.value) * pageRows.value
      totalAssets.value = total
      fetchAssets()
      return response
    }

    assets.value = rows
    totalAssets.value = total
    return response
  }, {
    errorContext: t('assets.messages.fetchError'),
    showToast: false
  })
}

async function fetchSites() {
  await execute(async () => {
    const response = await api.getSites()
    sites.value = response.data
    return response
  }, {
    errorContext: t('assets.messages.fetchSitesError'),
    showToast: false
  })
}

async function fetchLocations() {
  try {
    const response = await api.getLocations()
    locations.value = response.data
  } catch (error) {
    toast.add({
      severity: 'error',
      summary: t('common.messages.error'),
      detail: t('assets.messages.fetchLocationsError'),
      life: 3000
    })
  }
}

async function fetchAreas() {
  try {
    const response = await api.getAreas()
    allAreas.value = response.data
  } catch (error) {
    toast.add({
      severity: 'error',
      summary: t('common.messages.error'),
      detail: t('assets.messages.fetchAreasError'),
      life: 3000
    })
  }
}

// the supplier list is only for the filter: a failure leaves the filter empty and does not stop the page
async function fetchSuppliers() {
  try {
    const response = await api.getSuppliers()
    suppliers.value = Array.isArray(response.data) ? response.data : (response.data?.data || [])
  } catch (error) {
    suppliers.value = []
  }
}

// the contact list is only for the owner filter: a failure leaves the filter empty
async function fetchContacts() {
  try {
    const response = await api.getContacts()
    const list = Array.isArray(response.data) ? response.data : (response.data?.data || [])
    // keep a contact already loaded for the active filter (see below) when the full list does not hold it
    const kept = contacts.value.filter(c => !list.some(l => l.id === c.id))
    contacts.value = [...list, ...kept]
  } catch (error) {
    // the list stays as it is
  }
}

// Coming from the contact list with ?contact_id=..., the full list can still be loading:
// load just that contact so the filter shows its name at once
watch(() => filters.value.contact_id?.value, async (id) => {
  if (!id || contacts.value.some(c => c.id === id)) return
  try {
    const res = await api.getContact(id)
    if (res.data?.id && !contacts.value.some(c => c.id === res.data.id)) {
      contacts.value = [...contacts.value, res.data]
    }
  } catch (error) {
    // an unknown contact keeps the empty label
  }
}, { immediate: true })

// Lines are optional: a tenant without any (or a user without access to them) just gets no Line filter
async function fetchLines() {
  try {
    const response = await api.getLines()
    lines.value = response.data
  } catch (error) {
    lines.value = []
  }
}

async function fetchManufactures() {
  try {
    const response = await api.getManufacturers()
    manufacturers.value = response.data
  } catch (error) {
    toast.add({
      severity: 'error',
      summary: t('common.messages.error'),
      detail: t('assets.messages.fetchManufacturersError'),
      life: 3000
    })
  }
}

async function fetchAssetTypes() {
  try {
    const response = await api.getAssetTypes()
    assetTypes.value = response.data
  } catch (error) {
    toast.add({
      severity: 'error',
      summary: t('common.messages.error'),
      detail: t('assets.messages.fetchAssetTypesError'),
      life: 3000
    })
  }
}

async function fetchAssetStatuses() {
  try {
    const res = await api.getAssetStatuses()
    assetStatusOptions.value = res.data.filter(s => s.active)
  } catch (e) {
    assetStatusOptions.value = []
  }
}



async function createAsset(assetData) {
  try {
    const result = await api.createAsset(assetData)
    close()
    await fetchAssets()
  } catch (error) {
    // say why when the server did (for example the chosen IP address was taken in the meantime)
    // a problem with one field (a duplicate tag, a bad value) is shown under that field
    if (showFieldErrors(error, t)) return
    const reason = error?.response?.data?.detail
    toast.add({
      severity: 'error',
      summary: t('common.messages.error'),
      detail: typeof reason === 'string' ? `${t('assets.messages.createError')} ${reason}` : t('assets.messages.createError'),
      life: 5000
    })
  }
}

async function updateAsset(assetData) {
  try {
    await api.updateAsset(editingAsset.value.id, assetData)
    close()
    await fetchAssets()
  } catch (error) {
    if (showFieldErrors(error, t)) return
    const reason = error?.response?.data?.detail
    toast.add({ severity: 'error', summary: t('common.messages.error'), detail: typeof reason === 'string' ? `${t('assets.messages.updateError')} ${reason}` : t('assets.messages.updateError'), life: 5000 })
  }
}

async function deleteAsset(id) {
  const asset = assets.value.find(a => a.id === id)
  const assetName = asset ? asset.name : 'Asset'
  
  confirmDelete(asset, assetName, async () => {
    await api.deleteAsset(id)
    await fetchAssets()
  }, {
    successMessage: t('assets.messages.deleteSuccess'),
    errorContext: t('assets.messages.deleteError')
  })
}

// the three-dot menu of a row: one menu for the whole table, filled with the actions the user may do on that asset

const assetsWithIP = computed(() =>
  assets.value.map(asset => ({
    ...asset,
    ip_address: asset.interfaces && asset.interfaces.length
      ? asset.interfaces.map(i => i.ip_address).filter(Boolean).join(', ')
      : '-'
  }))
)

function onAssetImport(result) {
  showImportDialog.value = false
  if (result && (result.created || result.updated)) {
    toast.add({
      severity: 'success',
      summary: t('common.messages.success'),
      detail: t('assets.messages.imported', { created: result.created?.length || 0, updated: result.updated?.length || 0, errors: result.errors?.length || 0 }),
      life: 4000
    })
    fetchAssets()
  } else if (result && result.errors && result.errors.length) {
    toast.add({
      severity: 'warn',
      summary: t('common.messages.warning'),
      detail: t('assets.messages.importErrors', { errors: result.errors.length }),
      life: 4000
    })
  } else {
    toast.add({
      severity: 'info',
      summary: t('common.actions.import'),
      detail: t('assets.messages.importedInfo'),
      life: 4000
    })
  }
}

function confirmBulkSoftDelete() {
  const assetNames = selectedAssets.value.map(asset => asset.name).join(', ')
  confirmAction(
    'bulk',
    t('assets.messages.confirmBulkSoftDelete'),
    t('assets.messages.confirmBulkSoftDeleteMessage', { count: selectedAssets.value.length, names: assetNames }),
    () => bulkSoftDelete(selectedAssets.value),
    { confirmLabel: t('common.actions.moveToTrash'), items: selectedAssets.value }
  )
}

async function bulkSoftDelete(assets) {
  try {
    const assetIds = assets.map(asset => asset.id)
    
    const response = await api.bulkSoftDeleteAssets(assetIds)
    
    const deletedCount = response.data.deleted ? response.data.deleted.length : 0
    const errorCount = response.data.errors ? response.data.errors.length : 0
    
    // Mostra toast di successo solo se ci sono asset eliminati
    if (deletedCount > 0) {
      toast.add({ 
        severity: 'success', 
        summary: t('common.messages.success'), 
        detail: t('assets.messages.bulkSoftDeleted', { count: deletedCount }), 
        life: 3000 
      })
    }
    
    // Mostra toast di warning solo se ci sono errori
    if (errorCount > 0) {
      toast.add({ 
        severity: 'warn', 
        summary: t('common.messages.warning'), 
        detail: t('assets.messages.bulkSoftDeleteErrors', { count: errorCount }), 
        life: 4000 
      })
    }
    
    // Mostra toast di errore se non è stato eliminato nessun asset
    if (deletedCount === 0 && errorCount === 0) {
      toast.add({ 
        severity: 'error', 
        summary: t('common.messages.error'), 
        detail: t('assets.messages.bulkSoftDeleteError'), 
        life: 4000 
      })
    }
    
    selectedAssets.value = []
    await fetchAssets()
  } catch (error) {
    console.error('Bulk soft delete error:', error)
    toast.add({ 
      severity: 'error', 
      summary: t('common.messages.error'), 
      detail: t('assets.messages.bulkSoftDeleteError'), 
      life: 4000 
    })
  }
}

function toggleTrashMode() {
  trashMode.value = !trashMode.value
  // fetchAssets verrà chiamato automaticamente dal watch su trashMode
}

async function restoreAsset(id) {
  try {
    await api.restoreAsset(id)
    toast.add({ severity: 'success', summary: t('common.messages.success'), detail: t('assets.messages.restored'), life: 3000 })
    fetchAssets()
  } catch {
    toast.add({ severity: 'error', summary: t('common.messages.error'), detail: t('assets.messages.restoreError'), life: 3000 })
  }
}

async function hardDeleteAsset(id) {
  try {
    await api.hardDeleteAsset(id)
    toast.add({ severity: 'success', summary: t('common.messages.success'), detail: t('assets.messages.hardDeleted'), life: 3000 })
    fetchAssets()
  } catch {
    toast.add({ severity: 'error', summary: t('common.messages.error'), detail: t('assets.messages.hardDeleteError'), life: 3000 })
  }
}

async function emptyTrash() {
  try {
    await api.emptyAssetsTrash()
    toast.add({ severity: 'success', summary: t('common.messages.success'), detail: t('assets.messages.trashEmptied'), life: 3000 })
    fetchAssets()
  } catch (err) {
    toast.add({ severity: 'error', summary: t('common.messages.error'), detail: t('assets.messages.trashEmptyError'), life: 3000 })
  }
}

const riskLevelSeverity = getRiskSeverity

function getBusinessCriticalityLabel(value) {
  switch ((value || '').toLowerCase()) {
    case 'low': return t('assets.strings.businessCriticalityLow')
    case 'medium': return t('assets.strings.businessCriticalityMedium')
    case 'high': return t('assets.strings.businessCriticalityHigh')
    case 'critical': return t('assets.strings.businessCriticalityCritical')
    default: return t('common.strings.na')
  }
}

function getCriticalityColor(value) {
  switch ((value || '').toLowerCase()) {
    case 'low': return '#28a745'      // Verde
    case 'medium': return '#ffc107'   // Giallo
    case 'high': return '#fd7e14'     // Arancione
    case 'critical': return '#dc3545' // Rosso
    default: return '#6c757d'         // Grigio
  }
}

// Active filters management
const activeFiltersCount = computed(() => {
  let count = 0
  if (filters.value.status_id?.value) count++
  if (filters.value.site_id?.value) count++
  if (filters.value.asset_type_id?.value) count++
  if (filters.value.location_id?.value) count++
  if (filters.value.manufacturer_id?.value) count++
  if (filters.value.line_id?.value) count++
  if (filters.value.supplier_id?.value) count++
  if (filters.value.contact_id?.value) count++
  if (filters.value.network_status?.value) count++
  if (filters.value.business_criticality?.value) count++
  if (filters.value.risk_score_min?.value !== null && filters.value.risk_score_min?.value !== undefined) count++
  if (filters.value.risk_score_max?.value !== null && filters.value.risk_score_max?.value !== undefined) count++
  if (filters.value.global?.value) count++
  if (filters.value.has_critical_vulns?.value) count++
  return count
})

function getStatusFilterLabel() {
  if (!filters.value.status_id?.value) return ''
  const status = assetStatusOptions.value.find(s => s.id === filters.value.status_id.value)
  return status ? status.name : ''
}

function getSiteFilterLabel() {
  if (!filters.value.site_id?.value) return ''
  const site = sites.value.find(s => s.id === filters.value.site_id.value)
  return site ? site.name : ''
}

function getAssetTypeFilterLabel() {
  if (!filters.value.asset_type_id?.value) return ''
  const assetType = assetTypes.value.find(a => a.id === filters.value.asset_type_id.value)
  return assetType ? assetType.name : ''
}

function getLocationFilterLabel() {
  if (!filters.value.location_id?.value) return ''
  const location = locations.value.find(l => l.id === filters.value.location_id.value)
  return location ? location.name : ''
}

function getManufacturerFilterLabel() {
  if (!filters.value.manufacturer_id?.value) return ''
  const manufacturer = manufacturers.value.find(m => m.id === filters.value.manufacturer_id.value)
  return manufacturer ? `${t('assets.fields.manufacturer')}: ${manufacturer.name}` : ''
}

function getLineFilterLabel() {
  if (!filters.value.line_id?.value) return ''
  const line = lines.value.find(l => l.id === filters.value.line_id.value)
  return line ? `${t('assets.fields.line')}: ${line.name}` : ''
}

function getSupplierFilterLabel() {
  if (!filters.value.supplier_id?.value) return ''
  const supplier = suppliers.value.find(s => s.id === filters.value.supplier_id.value)
  return supplier ? `${t('assets.tabs.suppliers')}: ${supplier.name}` : ''
}

function getContactFilterLabel() {
  if (!filters.value.contact_id?.value) return ''
  const contact = contacts.value.find(c => c.id === filters.value.contact_id.value)
  return contact ? `${t('assets.strings.contactFilterLabel')}: ${contact.first_name || ''} ${contact.last_name || ''}`.trim() : ''
}

function clearFilter(filterName) {
  if (filters.value[filterName]) {
    // Per boolean, usa false invece di null
    if (filterName === 'has_critical_vulns') {
      filters.value[filterName].value = false
    } else {
      filters.value[filterName].value = null
    }
  }
  // syncFiltersToUrl e fetchAssets verranno chiamati automaticamente dal watch
}

function clearAllFilters() {
  filters.value.status_id.value = null
  filters.value.site_id.value = null
  filters.value.asset_type_id.value = null
  filters.value.location_id.value = null
  filters.value.manufacturer_id.value = null
  filters.value.line_id.value = null
  filters.value.supplier_id.value = null
  filters.value.contact_id.value = null
  filters.value.network_status.value = null
  filters.value.business_criticality.value = null
  filters.value.risk_score_min.value = null
  filters.value.risk_score_max.value = null
  filters.value.global.value = null
  filters.value.has_critical_vulns.value = false
  // syncFiltersToUrl e fetchAssets verranno chiamati automaticamente dal watch
}






// Funzione locale per mostrare il dialog di conferma svuota cestino
function confirmEmptyTrash() {
  if (!totalAssets.value) {
    toast.add({ severity: 'info', summary: t('common.messages.info'), detail: t('common.messages.trashAlreadyEmpty'), life: 3000 })
    return
  }
  confirmEmptyTrashFn(emptyTrash)
}

</script>

<style>
/* the row menu is shown in the page body, outside this component's scoped styles */
.p-menu .row-menu-danger .p-menuitem-text,
.p-menu .row-menu-danger .p-menuitem-link:not(.p-disabled):hover .p-menuitem-text {
  color: #dc2626;
}
</style>

<style scoped>
.assets-page {
  padding: 0;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.75rem;
}

.filters {
  display: flex;
  gap: 1rem;
  margin-bottom: 1.5rem;
}

.asset-link {
  color: #1d6838;
  text-decoration: none;
  font-weight: 500;
  transition: color 0.2s ease;
}

/* the name and the eye icon sit on one line, centred on each other, whatever the font size of the table */
.asset-name-cell {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.asset-view-icon {
  display: inline-flex;
  align-items: center;
  flex: 0 0 auto;
  line-height: 1;
  font-size: 0.875rem;
  color: #6b7280;
  text-decoration: none;
}

.asset-view-icon .pi {
  font-size: inherit;
  line-height: 1;
}

.asset-view-icon:hover {
  color: #1d6838;
}

.asset-link:hover {
  color: #154f2a;
  text-decoration: underline;
}

.active-filters {
  padding: 0.75rem 1rem;
  background: #fff;
  border-radius: 10px;
  border: 1px solid #e1e7e3;
}

.export-menu-button {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
}

.export-chevron {
  font-size: 0.7rem;
  margin-left: 0.15rem;
}

.active-filter-tag {
  cursor: pointer;
  user-select: none;
  display: inline-flex;
  align-items: center;
  transition: opacity 0.2s ease;
}

.active-filter-tag:hover {
  opacity: 0.8;
}

</style>
