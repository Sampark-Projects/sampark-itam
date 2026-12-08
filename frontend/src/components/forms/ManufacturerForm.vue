
<template>
  <form @submit.prevent="handleSubmit">
    <div class="p-fluid">
      <!-- Manufacturer name -->
      <div class="p-field">
        <label class="required" for="name">{{ t('common.fields.name') }}</label>
        <InputText :placeholder="t('common.placeholders.enter', { field: t('common.fields.name') })" id="name" v-model="form.name" required />
      </div>

      <!-- Description -->
      <div class="p-field">
        <label for="description">{{ t('common.fields.description') }}</label>
        <Textarea :placeholder="t('common.placeholders.enter', { field: t('common.fields.description') })" id="description" v-model="form.description" autoResize />
      </div>

      <div class="p-field">
        <label for="website">{{ t('common.fields.website') }}</label>
        <InputText :placeholder="t('common.placeholders.enter', { field: t('common.fields.website') })" id="website" v-model="form.website" />
      </div>

      <div class="p-field">
        <label for="email">{{ t('common.fields.email') }}</label>
        <InputText :placeholder="t('common.placeholders.enter', { field: t('common.fields.email') })" id="email" v-model="form.email" type="email" />
      </div>

      <div class="p-field">
        <label for="phone">{{ t('common.fields.phone') }}</label>
        <InputText :placeholder="t('common.placeholders.enter', { field: t('common.fields.phone') })" id="phone" v-model="form.phone" />
      </div>

      <!-- Actions -->
      <div class="flex justify-content-end gap-2 mt-4">
        <Button :label="t('common.actions.cancel')" class="p-button-text" @click="emit('cancel')" />
        <Button :label="t('common.actions.save')" type="submit" />
      </div>
    </div>

  </form>
</template>

<script setup>
import { ref, watch } from 'vue'
import InputText from 'primevue/inputtext'
import Textarea from 'primevue/textarea'
import Button from 'primevue/button'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()

const props = defineProps({
  manufacturer: {
    type: Object,
    default: null
  }
})

const emit = defineEmits(['submit', 'cancel'])

const blankForm = () => ({ name: '', description: '', website: '', email: '', phone: '' })
const form = ref(blankForm())

watch(() => props.manufacturer, (newVal) => {
  if (newVal) {
    form.value = {
      name: newVal.name || '',
      description: newVal.description || '',
      website: newVal.website || '',
      email: newVal.email || '',
      phone: newVal.phone || ''
    }
  } else {
    form.value = blankForm()
  }
}, { immediate: true })

function handleSubmit() {
  // an empty optional field is saved as empty, not as an empty text (the server checks the format of the ones that are filled)
  const data = { ...form.value }
  for (const key of ['website', 'email', 'phone']) data[key] = (data[key] || '').trim() || null
  emit('submit', data)
}

</script> 