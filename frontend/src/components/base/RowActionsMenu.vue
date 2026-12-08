<!--
  RowActionsMenu.vue
  The three-dot button of a table row with its popup menu. Every list uses it for the Actions
  column, so the column looks and works the same on all pages.

  <RowActionsMenu :items="[
    { label: 'View', icon: 'pi pi-eye', command: () => view(row) },
    { label: 'Edit', icon: 'pi pi-pencil', visible: canWrite, command: () => edit(row) },
    { label: 'Delete', icon: 'pi pi-trash', danger: true, visible: canDelete, command: () => remove(row) }
  ]" />

  An item with `visible: false` is left out; with no items left the button is not shown.
-->
<template>
  <span v-if="menuItems.length" class="row-actions">
    <Button
      type="button"
      icon="pi pi-ellipsis-v"
      size="small"
      severity="secondary"
      outlined
      :aria-label="t('common.strings.actions')"
      aria-haspopup="true"
      :aria-controls="menuId"
      @click.stop="toggle"
    />
    <Menu :id="menuId" ref="menu" :model="menuItems" :popup="true" appendTo="body" />
  </span>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import Button from 'primevue/button'
import Menu from 'primevue/menu'

const props = defineProps({
  items: { type: Array, default: () => [] }
})

const { t } = useI18n()
const menu = ref()
const menuId = `row_actions_${Math.random().toString(36).slice(2, 9)}`

const menuItems = computed(() =>
  props.items
    .filter(item => item && (item.visible === undefined || item.visible))
    .map(({ visible, danger, ...item }) => ({ ...item, class: [item.class, danger ? 'row-menu-danger' : ''].filter(Boolean).join(' ') }))
)

function toggle(event) {
  menu.value.toggle(event)
}
</script>

<style>
/* The popup menu is rendered in the page body, outside any scoped style */
.p-menu .row-menu-danger .p-menuitem-text,
.p-menu .row-menu-danger .p-menuitem-icon,
.p-menu .row-menu-danger .p-menuitem-link:not(.p-disabled):hover .p-menuitem-text,
.p-menu .row-menu-danger .p-menuitem-link:not(.p-disabled):hover .p-menuitem-icon {
  color: #dc2626;
}
</style>
