<template>
  <div class="lines-page">
    <div class="page-header">
      <h1>{{ t('lines.title') }}</h1>
      <div class="flex gap-2">
        <Button
          v-if="!trashMode && canWrite('lines')"
          :label="t('common.actions.create')"
          icon="pi pi-plus"
          severity="success"
          @click="openCreateDialog"
        />
        <div class="w-px h-8 bg-gray-300 mx-2"></div>
        <Button
          icon="pi pi-trash"
          :label="trashMode ? t('common.actions.showActive') : t('common.actions.showTrash')"
          severity="secondary"
          @click="toggleTrashMode"
        />
      </div>
    </div>

    <BaseDataTable
      :totalLabel="$t('common.messages.totalLines')"
      :data="lineRows"
      :loading="loading"
      :columns="columns"
      :filters="filters"
      :globalFilterFields="['name','code','line_type','site_name','area_name']"
      :selectionMode="null"
      :selection="selectedLines"
      :showExport="false"
      @selection-change="selectedLines = $event"
      @filter-change="updateFilter"
      @refresh="loadLines"
    >
      <template #filters>
        <Dropdown
          v-if="!trashMode"
          v-model="filters['site_id'].value"
          :options="sites"
          optionLabel="name"
          optionValue="id"
          :placeholder="t('common.fields.site')"
          showClear
          style="min-width: 150px"
          @change="loadLines"
        />
      </template>

      <!-- the number of assets opens the asset list filtered by this line -->
      <template #body-asset_count="{ data }">
        <a v-if="data.asset_count && !trashMode" class="asset-count-link" href="#" @click.prevent="viewAssets(data)">{{ data.asset_count }}</a>
        <span v-else>{{ data.asset_count }}</span>
      </template>

      <template #body-actions="{ data }">
        <RowActionsMenu :items="[
          { label: t('common.actions.edit'), icon: 'pi pi-pencil', visible: (!trashMode && canWrite('lines')), command: () => editLine(data) },
          { label: t('common.actions.delete'), icon: 'pi pi-trash', visible: (!trashMode && canDelete('lines')), danger: true, command: () => deleteLine(data.id) },
          { label: t('common.actions.restore'), icon: 'pi pi-undo', visible: (trashMode && canWrite('lines')), command: () => restoreLine(data.id) },
          { label: t('common.actions.deletePermanently'), icon: 'pi pi-times', visible: (trashMode && canDelete('lines')), danger: true, command: () => hardDeleteLine(data.id) }
        ]" />
      </template>
    </BaseDataTable>

    <BaseDialog
      v-model:visible="dialogVisible"
      :title="editingLine ? t('common.actions.edit') : t('common.actions.create')"
      :showFooter="false"
      @close="closeDialog"
    >
      <LineForm
        :line="editingLine"
        :sites="sites"
        :areas="areas"
        @submit="handleFormSubmit"
        @cancel="closeDialog"
      />
    </BaseDialog>

    <BaseConfirmDialog
      v-model:showConfirmDialog="showConfirmDialog"
      :confirmData="confirmData"
      @execute="executeConfirmedAction"
      @close="closeConfirmDialog"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { usePermissions } from '@/composables/usePermissions'
import { useApi } from '@/composables/useApi'
import { useFilters } from '@/composables/useFilters'
import { useDialog } from '@/composables/useDialog'
import { useConfirm } from '@/composables/useConfirm'
import api from '@/api/api'

import BaseDataTable from '@/components/base/BaseDataTable.vue'
import RowActionsMenu from '@/components/base/RowActionsMenu.vue'
import BaseDialog from '@/components/base/BaseDialog.vue'
import BaseConfirmDialog from '@/components/base/BaseConfirmDialog.vue'
import LineForm from '@/components/forms/LineForm.vue'
import Button from 'primevue/button'
import Dropdown from 'primevue/dropdown'

const { t } = useI18n()
const router = useRouter()
const { canWrite, canDelete } = usePermissions()

const { loading, execute } = useApi()
const { filters, getApiParams } = useFilters({
  global: { value: null, matchMode: 'contains' },
  site_id: { value: null, matchMode: 'equals' }
}, 'lines')

const { isVisible: dialogVisible, data: editingLine, openCreate, openEdit, close: closeDialog } = useDialog()
const {
  showConfirmDialog,
  confirmData,
  confirmDelete,
  executeConfirmedAction,
  closeConfirmDialog
} = useConfirm()

const lines = ref([])
const sites = ref([])
const areas = ref([])
const selectedLines = ref([])
const trashMode = ref(false)

const columns = computed(() => {
  const cols = [
    { field: 'name', header: t('common.fields.name'), sortable: true },
    { field: 'code', header: t('common.fields.code'), sortable: true },
    { field: 'line_type', header: t('lines.fields.type'), sortable: true },
    { field: 'site_name', header: t('common.fields.site'), sortable: true },
    { field: 'area_name', header: t('lines.fields.area'), sortable: true },
    { field: 'asset_count', header: t('lines.fields.assets'), sortable: true }
  ]
  if (canWrite('lines') || canDelete('lines') || !trashMode.value) {
    cols.push({ field: 'actions', header: t('common.strings.actions'), sortable: false })
  }
  return cols
})

// Rows of the table: the search box filters them
const lineRows = computed(() => {
  const search = (filters.value.global?.value || '').toString().trim().toLowerCase()
  return lines.value
    .filter(l => !search || ['name', 'code', 'line_type', 'site_name', 'area_name'].some(k => l[k] && String(l[k]).toLowerCase().includes(search)))
})

onMounted(async () => {
  await Promise.all([loadSites(), loadAreas(), loadLines()])
})

async function loadSites() {
  await execute(async () => {
    const response = await api.getSites()
    sites.value = response.data
    return response
  }, { errorContext: t('lines.messages.fetchError'), showToast: false })
}

async function loadAreas() {
  await execute(async () => {
    const response = await api.getAreas({ limit: 1000 })
    areas.value = response.data
    return response
  }, { errorContext: t('lines.messages.fetchError'), showToast: false })
}

async function loadLines() {
  await execute(async () => {
    const params = getApiParams()
    let response
    if (trashMode.value) {
      response = await api.getLinesTrash(params)
    } else {
      if (filters.value.site_id?.value) params.site_id = filters.value.site_id.value
      response = await api.getLines(params)
    }
    lines.value = response.data
    return response
  }, { errorContext: t('lines.messages.fetchError'), showToast: false })
}

function openCreateDialog() {
  openCreate(t('common.actions.create'), null)
}

function editLine(line) {
  openEdit(t('common.actions.edit'), line)
}

function viewAssets(line) {
  router.push({ path: '/assets', query: { line_id: line.id } })
}

async function handleFormSubmit(formData) {
  if (editingLine.value) {
    await execute(async () => {
      await api.updateLine(editingLine.value.id, formData)
      closeDialog()
      await loadLines()
    }, {
      successMessage: t('lines.messages.updated'),
      errorContext: t('lines.messages.updateError')
    })
  } else {
    await execute(async () => {
      await api.createLine(formData)
      closeDialog()
      await loadLines()
    }, {
      successMessage: t('lines.messages.created'),
      errorContext: t('lines.messages.createError')
    })
  }
}

async function deleteLine(id) {
  await confirmDelete(
    t('common.messages.deleteConfirm'),
    t('common.messages.deleteConfirm'),
    async () => {
      await execute(async () => {
        await api.deleteLine(id)
        await loadLines()
      }, {
        successMessage: t('lines.messages.deleted'),
        errorContext: t('lines.messages.deleteError')
      })
    }
  )
}

function toggleTrashMode() {
  trashMode.value = !trashMode.value
  selectedLines.value = []
  lines.value = []
  loadLines()
}

async function restoreLine(id) {
  await execute(async () => {
    await api.restoreLine(id)
    await loadLines()
  }, {
    successMessage: t('lines.messages.restored'),
    errorContext: t('lines.messages.restoreError')
  })
}

async function hardDeleteLine(id) {
  await execute(async () => {
    await api.hardDeleteLine(id)
    await loadLines()
  }, {
    successMessage: t('lines.messages.hardDeleted'),
    errorContext: t('lines.messages.hardDeleteError')
  })
}

function updateFilter(newFilters) {
  Object.assign(filters.value, newFilters)
  loadLines()
}
</script>

<style scoped>
.lines-page { padding: 0; }
.asset-count-link {
  color: var(--primary-color, #2563eb);
  font-weight: 600;
  text-decoration: none;
}
.asset-count-link:hover { text-decoration: underline; }
.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.75rem;
}
</style>
