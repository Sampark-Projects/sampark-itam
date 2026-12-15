<template>
  <div class="contacts-page">
    <div class="page-header">
      <h1>{{ t('contacts.title') }}</h1>
      <div class="flex gap-2">
        <!-- Azioni principali -->
        <Button 
          v-if="!trashMode && canWrite('contacts')"
          :label="t('common.actions.create')" 
          icon="pi pi-plus" 
          severity="success"
          @click="openCreateDialog" 
        />
        <Button 
          v-if="!trashMode && canWrite('contacts')"
          :label="t('common.actions.import')" 
          icon="pi pi-upload" 
          severity="info"
          @click="showImportDialog = true" 
        />
        <Button 
          v-if="!trashMode"
          :label="t('common.actions.exportCsv')" 
          icon="pi pi-file-excel" 
          severity="secondary"
          @click="exportCsv" 
        />
        
        <!-- Separatore visivo -->
        <div class="w-px h-8 bg-gray-300 mx-2"></div>
        
        <!-- Gestione cestino -->
        <Button 
          icon="pi pi-trash" 
          :label="trashMode ? t('common.actions.showActive') : t('common.actions.showTrash')" 
          severity="secondary"
          @click="toggleTrashMode"
        />
      </div>
    </div>
    
    <BaseDataTable
      :totalLabel="$t('common.messages.totalContacts')"
      :data="[...filteredContacts]"
      :loading="loading"
      :columns="columnOptions"
      :filters="filters"
      :global-search="globalSearch"
      :selected-columns="selectedColumns"
      :selectionMode="null"
      :showExport="false"
      @filter-change="updateFilter"
      @refresh="fetchContacts"
    >
      
      <template #body-owned_assets_count="{ data }">
        <a
          v-if="data.owned_assets_count > 0"
          href="#"
          class="owned-assets-link"
          @click.prevent="router.push({ name: 'Assets', query: { contact_id: data.id } })"
        >{{ data.owned_assets_count }}</a>
        <span v-else class="text-500">0</span>
      </template>

      <template #body-actions="{ data }">
        <RowActionsMenu :items="[
          { label: t('common.actions.view'), icon: 'pi pi-eye', visible: !trashMode, command: () => goToDetail(data.id) },
          { label: t('common.actions.edit'), icon: 'pi pi-pencil', visible: (!trashMode && canWrite('contacts')), command: () => openEditDialog(data) },
          { label: t('common.actions.duplicate'), icon: 'pi pi-copy', visible: (!trashMode && canWrite('contacts')), command: () => duplicateContact(data) },
          { label: t('common.actions.delete'), icon: 'pi pi-trash', visible: (!trashMode && canDelete('contacts')), danger: true, command: () => deleteContact(data.id) },
          { label: t('common.actions.restore'), icon: 'pi pi-undo', visible: (trashMode && canWrite('contacts')), command: () => restoreContact(data.id) },
          { label: t('common.actions.deletePermanently'), icon: 'pi pi-times', visible: (trashMode && canDelete('contacts')), danger: true, command: () => hardDeleteContact(data.id) }
        ]" />
      </template>
    </BaseDataTable>
    
    <BaseDialog
      v-model:visible="showDialog"
      :title="editingContact ? t('common.actions.edit') : t('common.actions.create')"
      :showFooter="false"
      @close="close"
    >
      <ContactForm 
        :contact="editingContact" 
        @submit="saveContact" 
        @cancel="close" 
      />
    </BaseDialog>
    
    
    <div v-if="trashMode && canDelete('contacts')" class="mt-4 flex justify-content-end">
      <Button 
        icon="pi pi-times" 
        :label="t('common.actions.emptyTrash')" 
        severity="danger"
        :disabled="!contacts.length"
        @click="handleEmptyTrash"
      />
    </div>
    
    <BaseConfirmDialog
      v-model:showConfirmDialog="showConfirmDialog"
      :confirmData="confirmData"
      @execute="executeConfirmedAction"
      @close="closeConfirmDialog"
    />
    
    <!-- Sostituisco il BaseDialog placeholder con il nuovo dialog -->
    <ContactImportDialog
      :visible="showImportDialog"
      @close="showImportDialog = false"
      @imported="onContactImportResult"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { usePermissions } from '../composables/usePermissions'
import { useApi } from '../composables/useApi'
import { useFilters } from '../composables/useFilters'
import { useDialog } from '../composables/useDialog'
import { useConfirm } from '../composables/useConfirm'
import { useDuplicate } from '../composables/useDuplicate'
import api from '../api/api'

import BaseDataTable from '../components/base/BaseDataTable.vue'
import RowActionsMenu from '../components/base/RowActionsMenu.vue'
import BaseDialog from '../components/base/BaseDialog.vue'
import BaseConfirmDialog from '../components/base/BaseConfirmDialog.vue'
import ContactForm from '../components/forms/ContactForm.vue'
import Button from 'primevue/button'
import Dropdown from 'primevue/dropdown'
import InputText from 'primevue/inputtext'
import ContactImportDialog from '../components/dialogs/ContactImportDialog.vue'

const { t } = useI18n()
const router = useRouter()
const { canWrite, canDelete } = usePermissions()

// Composables
const { loading, execute } = useApi()
const { filters, globalSearch, selectedColumns, filterData, getApiParams } = useFilters({
  global: { value: null, matchMode: 'contains' },
  type: { value: null, matchMode: 'equals' }
}, 'contacts')

const { isVisible: showDialog, data: editingContact, openCreate, openEdit, close } = useDialog()
const { 
  showConfirmDialog, 
  confirmData, 
  confirmDelete, 
  confirmBulkAction, 
  confirmEmptyTrash,
  executeConfirmedAction,
  closeConfirmDialog 
} = useConfirm()

const { duplicating, duplicateItem, excludeFunctions } = useDuplicate()

// Data
const contacts = ref([])
const selectedContacts = ref([])
const trashMode = ref(false)

// Import/Export
const showImportDialog = ref(false)
const importResult = ref(null)

const columnOptions = computed(() => {
  const columns = [
    { field: 'fullName', header: t('contacts.fields.fullName'), sortable: true },
    { field: 'email', header: t('common.fields.email'), sortable: true },
    { field: 'phone1', header: t('contacts.fields.phone1'), sortable: false },
    { field: 'phone2', header: t('contacts.fields.phone2'), sortable: false },
    { field: 'type', header: t('contacts.fields.type'), sortable: true },
    { field: 'owned_assets_count', header: t('contacts.fields.ownedAssets'), sortable: true },
    { field: 'notes', header: t('contacts.fields.notes'), sortable: false }
  ]
  
  // Aggiungi colonna azioni sempre, perché il pulsante "Visualizza" è sempre disponibile
  columns.push({ field: 'actions', header: t('common.strings.actions'), sortable: false })
  
  return columns
})

const typeOptions = [
  { label: t('contacts.fields.internal'), value: 'interno' },
  { label: t('contacts.fields.supplier'), value: 'fornitore' },
  { label: t('contacts.fields.other'), value: 'altro' }
]

const filteredContacts = computed(() => {
  let filtered = contacts.value
  
  // Filtro per tipo
  if (filters.value.type && filters.value.type.value) {
    filtered = filtered.filter(contact => contact.type === filters.value.type.value)
  }
  
  // Filtro globale
  if (filters.value.global && filters.value.global.value) {
    const search = filters.value.global.value.toLowerCase()
    filtered = filtered.filter(contact =>
      (contact.fullName && contact.fullName.toLowerCase().includes(search)) ||
      (contact.email && contact.email.toLowerCase().includes(search)) ||
      (contact.phone1 && contact.phone1.toLowerCase().includes(search)) ||
      (contact.phone2 && contact.phone2.toLowerCase().includes(search)) ||
      (contact.type && contact.type.toLowerCase().includes(search)) ||
      (contact.notes && contact.notes.toLowerCase().includes(search))
    )
  }
  
  return filtered
})



function mapContact(contact) {
  return { ...contact, fullName: `${contact.first_name} ${contact.last_name}` }
}

onMounted(fetchContacts)

async function fetchContacts() {
  await execute(async () => {
    const params = getApiParams()
    let response
    if (trashMode.value) {
      response = await api.getContactsTrash(params)
    } else {
      response = await api.getContacts(params)
    }
    contacts.value = response.data.map(mapContact)
    return response
  }, {
    errorContext: t('contacts.messages.fetchError'),
    showToast: false
  })
}

function openCreateDialog() {
  openCreate(t('common.actions.create'), null)
}

function openEditDialog(contact) {
  openEdit(t('common.actions.edit'), contact)
}

async function saveContact(data) {
  if (editingContact.value) {
    // Modalità modifica
    await execute(async () => {
      await api.updateContact(editingContact.value.id, data)
      close()
      await fetchContacts()
    }, {
      successMessage: t('common.messages.updated'),
      errorContext: t('contacts.messages.updateError')
    })
  } else {
    // Modalità creazione
    await execute(async () => {
      await api.createContact(data)
      close()
      await fetchContacts()
    }, {
      successMessage: t('common.messages.created'),
      errorContext: t('contacts.messages.createError')
    })
  }
}

async function deleteContact(id) {
  await confirmDelete(
    t('common.messages.deleteConfirm'),
    t('common.messages.deleteWarning'),
    async () => {
      await execute(async () => {
        await api.deleteContact(id)
        await fetchContacts()
      }, {
        successMessage: t('common.messages.deleted'),
        errorContext: t('contacts.messages.deleteError')
      })
    }
  )
}

async function duplicateContact(contact) {
  await duplicateItem(
    contact,
    async (data) => {
      const result = await api.createContact(data)
      await fetchContacts()
      return result
    },
    'contact',
    excludeFunctions.contact
  )
}

function goToDetail(id) {
  router.push({ name: 'ContactDetail', params: { id } })
}

function toggleTrashMode() {
  trashMode.value = !trashMode.value
  selectedContacts.value = []
  fetchContacts()
}

async function restoreContact(id) {
  await execute(async () => {
    await api.restoreContact(id)
    await fetchContacts()
  }, {
    successMessage: t('common.messages.restored'),
    errorContext: t('contacts.messages.restoreError')
  })
}

async function hardDeleteContact(id) {
  await execute(async () => {
    await api.hardDeleteContact(id)
    await fetchContacts()
  }, {
    successMessage: t('common.messages.hardDeleted'),
    errorContext: t('contacts.messages.hardDeleteError')
  })
}

async function emptyTrash() {
  await execute(async () => {
    for (const c of contacts.value) {
      await api.hardDeleteContact(c.id)
    }
    await fetchContacts()
  }, {
    successMessage: t('common.messages.trashEmptied'),
    errorContext: t('contacts.messages.emptyTrashError')
  })
}

async function handleEmptyTrash() {
  await confirmEmptyTrash(
    t('common.messages.emptyTrashConfirm'),
    t('common.messages.emptyTrashWarning'),
    emptyTrash
  )
}

function updateFilter(newFilters) {
  Object.assign(filters, newFilters)
}

// Export CSV
async function exportCsv() {
  try {
    const response = await api.exportContactsCsv(filteredContacts.value.length < contacts.value.length ? filteredContacts.value.map(r => r.id) : undefined);
    const blob = new Blob([response.data], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'contacts.csv');
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  } catch (e) {
    alert('Error exporting CSV');
  }
}

function onContactImportResult(result) {
  importResult.value = result
  showImportDialog.value = false
  fetchContacts()
}
</script>

<style scoped>
.contacts-page {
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
.bulk-edit-form {
  min-width: 400px;
}
</style> 