<!--
  - AssetOwnersField.vue
  - Searchable multi-select of the contacts (owners) linked to an asset: form.contact_ids
-->
<template>
  <Card class="mb-4">
    <template #title>
      <div class="flex align-items-center">
        <i class="pi pi-users mr-2"></i>
        {{ t('assets.strings.owners') }}
      </div>
    </template>
    <template #content>
      <div class="p-field">
        <label for="asset_contact_ids">{{ t('assets.strings.ownersLabel') }}</label>
        <MultiSelect
          id="asset_contact_ids"
          v-model="form.contact_ids"
          :options="options"
          optionLabel="label"
          optionValue="id"
          :placeholder="t('assets.strings.ownersPlaceholder')"
          display="chip"
          filter
          showClear
          :loading="loading"
          class="w-full"
        />
      </div>
    </template>
  </Card>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import Card from 'primevue/card'
import MultiSelect from 'primevue/multiselect'
import api from '../../api/api'

const props = defineProps({
  form: { type: Object, required: true }
})

const { t } = useI18n()
const contacts = ref([])
const loading = ref(false)

const options = computed(() =>
  contacts.value
    .map(c => ({ id: c.id, label: `${c.first_name || ''} ${c.last_name || ''}`.trim() + (c.email ? ` (${c.email})` : '') }))
    .sort((a, b) => a.label.localeCompare(b.label, undefined, { sensitivity: 'base' }))
)

onMounted(async () => {
  loading.value = true
  try {
    const res = await api.getContacts()
    contacts.value = Array.isArray(res.data) ? res.data : (res.data?.data || [])
  } catch (e) {
    contacts.value = []
  } finally {
    loading.value = false
  }
})
</script>
