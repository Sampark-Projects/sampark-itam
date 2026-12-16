<template>
  <div class="line-form">
    <BaseForm
      :is-submitting="isSubmitting"
      :is-valid="isValid"
      :errors="errors"
      @submit="handleSubmit"
      @cancel="$emit('cancel')"
    >
      <Card class="mb-4">
        <template #title>
          <div class="flex align-items-center">
            <i class="pi pi-info-circle mr-2"></i>
            {{ t('common.strings.info') }}
          </div>
        </template>
        <template #content>
          <div class="grid">
            <div class="col-12 md:col-6">
              <div class="field">
                <label for="name" class="required">{{ t('common.fields.name') }}</label>
                <InputText
                  :placeholder="t('common.placeholders.enter', { field: t('common.fields.name') })"
                  id="name"
                  v-model="form.name"
                  :class="{ 'p-invalid': errors.name }"
                  class="w-full"
                />
                <small v-if="errors.name" class="p-error">{{ errors.name }}</small>
              </div>
            </div>
            <div class="col-12 md:col-6">
              <div class="field">
                <label for="code" class="required">{{ t('common.fields.code') }}</label>
                <InputText
                  :placeholder="t('common.placeholders.enter', { field: t('common.fields.code') })"
                  id="code"
                  v-model="form.code"
                  :class="{ 'p-invalid': errors.code }"
                  class="w-full"
                />
                <small v-if="errors.code" class="p-error">{{ errors.code }}</small>
              </div>
            </div>
            <div class="col-12 md:col-6">
              <div class="field">
                <label for="site_id" class="required">{{ t('common.fields.site') }}</label>
                <Dropdown
                  id="site_id"
                  v-model="form.site_id"
                  :options="sites"
                  optionLabel="name"
                  optionValue="id"
                  filter
                  :placeholder="t('common.strings.select')"
                  :class="{ 'p-invalid': errors.site_id }"
                  class="w-full"
                  @change="form.area_id = null"
                />
                <small v-if="errors.site_id" class="p-error">{{ errors.site_id }}</small>
              </div>
            </div>
            <div class="col-12 md:col-6">
              <div class="field">
                <label for="area_id">{{ t('lines.fields.area') }}</label>
                <Dropdown
                  id="area_id"
                  v-model="form.area_id"
                  :options="siteAreas"
                  optionLabel="name"
                  optionValue="id"
                  :disabled="!form.site_id"
                  showClear
                  filter
                  :placeholder="t('lines.placeholders.noArea')"
                  class="w-full"
                />
              </div>
            </div>
            <div class="col-12 md:col-6">
              <div class="field">
                <label for="line_type">{{ t('lines.fields.type') }}</label>
                <InputText
                  :placeholder="t('lines.placeholders.type')"
                  id="line_type"
                  v-model="form.line_type"
                  class="w-full"
                />
              </div>
            </div>
            <div class="col-12">
              <div class="field">
                <label for="notes">{{ t('common.fields.notes') }}</label>
                <Textarea
                  :placeholder="t('common.placeholders.enter', { field: t('common.fields.notes') })"
                  id="notes"
                  v-model="form.notes"
                  rows="3"
                  class="w-full"
                />
              </div>
            </div>
          </div>
        </template>
      </Card>
    </BaseForm>
  </div>
</template>

<script setup>
import { watch, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useForm } from '../../composables/useForm'
import BaseForm from '../base/BaseForm.vue'
import Card from 'primevue/card'
import InputText from 'primevue/inputtext'
import Dropdown from 'primevue/dropdown'
import Textarea from 'primevue/textarea'

const { t } = useI18n()

const props = defineProps({
  line: { type: Object, default: null },
  sites: { type: Array, required: true },
  areas: { type: Array, default: () => [] }
})

const emit = defineEmits(['submit', 'cancel'])

const { form, errors, isSubmitting, isValid, submit, setForm } = useForm({
  name: '',
  code: '',
  site_id: null,
  area_id: null,
  line_type: '',
  notes: ''
})

// only the areas of the chosen site can be picked
const siteAreas = computed(() => props.areas.filter(a => a.site_id === form.value.site_id))

watch(() => props.line, (line) => {
  if (line) {
    setForm({
      name: line.name || '',
      code: line.code || '',
      site_id: line.site_id || null,
      area_id: line.area_id || null,
      line_type: line.line_type || '',
      notes: line.notes || ''
    })
  }
}, { immediate: true })

async function handleSubmit() {
  const missing = {}
  if (!form.value.name || !form.value.name.trim()) missing.name = t('lines.validation.name')
  if (!form.value.code || !form.value.code.trim()) missing.code = t('lines.validation.code')
  if (!form.value.site_id) missing.site_id = t('lines.validation.site')
  if (Object.keys(missing).length) {
    Object.assign(errors.value, missing)
    return
  }
  await submit(async (formData) => {
    emit('submit', { ...formData, area_id: formData.area_id || null, line_type: formData.line_type || null })
  }, {
    successMessage: null,
    errorContext: t('common.messages.error')
  })
}
</script>

<style scoped>
.line-form { width: 100%; }
.field { margin-bottom: 1rem; }
.grid { gap: 0 1rem; }
.field label { display: block; margin-bottom: 0.5rem; font-weight: 500; color: var(--text-color); }
.required::after { content: ' *'; color: #dc3545; font-weight: bold; }
.p-invalid { border-color: #dc3545 !important; }
.p-error { color: #dc3545; font-size: 0.875rem; margin-top: 0.25rem; }
</style>
