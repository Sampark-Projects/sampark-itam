<!--
  - AssetDocumentUpload.vue
  - Componente per la gestione dei documenti degli asset
  - Utilizza i componenti PrimeVue per la gestione del form
-->
<template>
  <Card>
    <template #title>{{ t('assets.documents.title') }}</template>
    <template #content>
      <div>
        <Dropdown v-if="!readOnly" v-model="doc.category" :options="categoryOptions" optionLabel="label" optionValue="value"
                  showClear :placeholder="t('assets.documents.category')" class="mb-2 w-full md:w-20rem" />
        <Textarea v-if="!readOnly" v-model="doc.description" :placeholder="t('assets.documents.descriptionPlaceholder')" class="mb-2" rows="3" />
        <FileUpload v-if="!readOnly" name="file" :customUpload="true" :auto="false" :multiple="false" :chooseLabel="t('assets.documents.chooseLabel')"
          :uploadLabel="t('assets.documents.uploadLabel')" accept=".pdf,.doc,.docx,.txt" @uploader="uploadDoc" />

        <DataTable :value="documents" class="mt-4">
          <template #empty>{{ t('common.messages.noData') }}</template>
          <Column field="name" :header="t('assets.documents.name')" />
          <Column :header="t('assets.documents.category')">
            <template #body="{ data }">
              <Dropdown v-if="!readOnly" :modelValue="data.category" :options="categoryOptions" optionLabel="label" optionValue="value"
                        showClear :placeholder="t('assets.documents.noCategory')" class="cat-select" @update:modelValue="v => setCategory(data, v)" />
              <span v-else>{{ categoryLabel(data.category, t) }}</span>
            </template>
          </Column>
          <Column field="description" :header="t('assets.documents.description')" />
          <Column :header="t('common.strings.actions')" style="width: 5rem">
            <template #body="{ data }">
              <RowActionsMenu :items="[
                { label: t('common.actions.download'), icon: 'pi pi-download', command: () => downloadDoc(data) },
                { label: t('common.actions.delete'), icon: 'pi pi-trash', visible: !readOnly, danger: true, command: () => deleteDoc(data.id) }
              ]" />
            </template>
          </Column>
        </DataTable>
      </div>
    </template>
  </Card>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import Card from 'primevue/card'
import Textarea from 'primevue/textarea'
import Button from 'primevue/button'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import FileUpload from 'primevue/fileupload'
import Dropdown from 'primevue/dropdown'
import { DOCUMENT_CATEGORIES, categoryLabel } from '../../../../utils/workflowFields'
import { useToast } from 'primevue/usetoast'
import api from '@/api/api'
import { useI18n } from 'vue-i18n'
import RowActionsMenu from '@/components/base/RowActionsMenu.vue'

const { t } = useI18n()

const props = defineProps({ 
  assetId: String,
  readOnly: { type: Boolean, default: false }
})

const toast = useToast()
const doc = ref({ description: '', category: null })
const categoryOptions = computed(() => DOCUMENT_CATEGORIES.map(c => ({ value: c, label: categoryLabel(c, t) })))

const setCategory = async (document, category) => {
  try {
    await api.updateAssetDocument(props.assetId, document.id, { category: category || null })
    document.category = category || null
  } catch (err) {
    toast.add({ severity: 'error', summary: t('common.strings.error'), detail: t('assets.documents.uploadError'), life: 4000 })
  }
}
const documents = ref([])

const fetchDocuments = async () => {
  try {
    const res = await api.getAsset(`${props.assetId}`)
    documents.value = res.data.documents || []


  } catch (err) {
    toast.add({
      severity: 'error',
      summary: t('common.strings.error'),
      detail: t('assets.documents.fetchError')
    })
  }
}

const uploadDoc = async ({ files }) => {
  try {
    const file = files[0]
    const formData = new FormData()
    formData.append('file', file)
    formData.append('description', doc.value.description || '')
    if (doc.value.category) formData.append('category', doc.value.category)

    await api.uploadAssetDocument(props.assetId, formData)

    doc.value.description = ''
    doc.value.category = null
    await fetchDocuments()
    toast.add({
      severity: 'success',
      summary: t('assets.documents.documentUploaded')
    })
  } catch (err) {
    toast.add({
      severity: 'error',
      summary: t('common.strings.error'),
      detail: t('assets.documents.uploadError')
    })
  }
}

const deleteDoc = async (docId) => {
  try {
    await api.deleteAssetDocument(props.assetId, docId)
    await fetchDocuments()
    toast.add({
      severity: 'success',
      summary: t('assets.documents.documentDeleted')
    })
  } catch (err) {
    toast.add({
      severity: 'error',
      summary: t('common.strings.error'),
      detail: t('assets.documents.deleteError')
    })
  }
}

const downloadDoc = async (doc) => {
  try {
    const url = `/api/assets/${props.assetId}/documents/${doc.id}`

    const link = document.createElement('a')
    link.href = url
    link.download = doc.name || ''
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  } catch (err) {
    toast.add({
      severity: 'error',
      summary: t('common.strings.error'),
      detail: t('assets.documents.downloadError')
    })
  }
}

onMounted(fetchDocuments)
</script>

<style scoped>
:deep(.p-card) {
  background: var(--card-bg) !important;
  color: var(--text-color) !important;
  border: 1px solid var(--border-color) !important;
}
.cat-select { min-width: 11rem; }
:deep(.p-datatable) {
  background: var(--card-bg) !important;
  color: var(--text-color) !important;
}
</style>
