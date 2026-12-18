import axios from 'axios'
import { useAuthStore } from '@/store/auth'

const api = axios.create({
  baseURL: '/api',
  withCredentials: true 
})

api.interceptors.request.use((config) => {
  const setupToken = sessionStorage.getItem('mfa_setup_token')
  const url = config.url || ''
  if (setupToken && url.includes('/users/me/mfa')) {
    config.headers = config.headers || {}
    config.headers.Authorization = `Bearer ${setupToken}`
  }
  return config
})

api.interceptors.response.use(
  response => response,
  error => {
    const status = error.response?.status
    const url = error.config?.url || ''
    const isAuthFlow =
      url.includes('/login') ||
      url.includes('/login/mfa') ||
      url.includes('/auth/sso')
    if (status === 401 && !isAuthFlow) {
      const auth = useAuthStore()
      auth.logout()
    }
    return Promise.reject(error)
  }
)

export default {
  async login(email, password) {
    const formData = new FormData()
    formData.append('email', email)
    formData.append('password', password)
    
    const response = await api.post('/login', formData)
    return response.data
  },
  async changeRequiredPassword(email, currentPassword, newPassword) {
    const formData = new FormData()
    formData.append('email', email)
    formData.append('current_password', currentPassword)
    formData.append('new_password', newPassword)
    const response = await api.post('/login/change-password', formData)
    return response.data
  },
  async verifyMfa(mfaToken, code) {
    const response = await api.post('/login/mfa', {
      mfa_token: mfaToken,
      code
    })
    return response.data
  },
  getMfaStatus() {
    return api.get('/users/me/mfa/status')
  },
  mfaSetup() {
    return api.post('/users/me/mfa/setup')
  },
  mfaVerifySetup(code) {
    return api.post('/users/me/mfa/verify-setup', { code })
  },
  mfaDisable(password, code) {
    return api.post('/users/me/mfa/disable', { password, code })
  },
  mfaRegenerateBackupCodes(code) {
    return api.post('/users/me/mfa/backup-codes/regenerate', { code })
  },
  getMfaPolicy() {
    return api.get('/tenants/mfa-policy')
  },
  updateMfaPolicy(data) {
    return api.put('/tenants/mfa-policy', data)
  },
  getUserMfaStatus(userId) {
    return api.get(`/users/${userId}/mfa/status`)
  },
  resetUserMfa(userId) {
    return api.post(`/users/${userId}/mfa/reset`)
  },
  getCurrentUser() {
    return api.get('/users/me')
  },
  getAssets(params = {}) {
    return api.get('/assets', { params })
  },
  // light data for the network map: one row per asset and the links between them
  getNetworkMap(params = {}) {
    return api.get('/assets/network-map', { params })
  },
  getAssetsForNetworkMap() {
    return api.get('/assets/for-network-map')
  },
  getAssetsByLocation(locationId, params = {}) {
    return api.get(`/assets/by-location/${locationId}`, { params })
  },
  getAsset(id) {
    return api.get(`/assets/${id}`)
  },
  getWorkflowFieldChoices() {
    return api.get('/workflows/field-choices')
  },
  getWorkflowDefinitions() {
    return api.get('/workflows/definitions')
  },
  updateWorkflowDefinition(kind, data) {
    return api.put(`/workflows/definitions/${kind}`, data)
  },
  getWorkflowTasks() {
    return api.get('/workflows/tasks')
  },
  getWorkflowRuns(params = {}) {
    return api.get('/workflows/runs', { params })
  },
  getAssetWorkflowRuns(assetId) {
    return api.get(`/workflows/assets/${assetId}/runs`)
  },
  startWorkflowRun(assetId, data) {
    return api.post(`/workflows/assets/${assetId}/runs`, data)
  },
  completeWorkflowStep(runId, stepId, data) {
    return api.post(`/workflows/runs/${runId}/steps/${stepId}/complete`, data)
  },
  rejectWorkflowStep(runId, stepId, data) {
    return api.post(`/workflows/runs/${runId}/steps/${stepId}/reject`, data)
  },
  cancelWorkflowRun(runId, data) {
    return api.post(`/workflows/runs/${runId}/cancel`, data)
  },
  getMaintenanceDue(params = {}) {
    return api.get('/maintenance/due', { params })
  },
  getAssetMaintenance(assetId) {
    return api.get(`/maintenance/assets/${assetId}`)
  },
  createMaintenanceTask(assetId, data) {
    return api.post(`/maintenance/assets/${assetId}`, data)
  },
  completeMaintenanceTask(id, data) {
    return api.post(`/maintenance/records/${id}/complete`, data)
  },
  deleteMaintenanceRecord(id) {
    return api.delete(`/maintenance/records/${id}`)
  },
  getSpareParts(params = {}) {
    return api.get('/maintenance/parts', { params })
  },
  createSparePart(data) {
    return api.post('/maintenance/parts', data)
  },
  updateSparePart(id, data) {
    return api.put(`/maintenance/parts/${id}`, data)
  },
  deleteSparePart(id) {
    return api.delete(`/maintenance/parts/${id}`)
  },
  getConfigOverview(params = {}) {
    return api.get('/config/overview', { params })
  },
  runConfigAlerts() {
    return api.post('/config/alerts/run')
  },
  getAssetConfigArtifacts(assetId) {
    return api.get(`/config/assets/${assetId}/artifacts`)
  },
  createConfigArtifact(assetId, data) {
    return api.post(`/config/assets/${assetId}/artifacts`, data)
  },
  updateConfigArtifact(id, data) {
    return api.put(`/config/artifacts/${id}`, data)
  },
  deleteConfigArtifact(id) {
    return api.delete(`/config/artifacts/${id}`)
  },
  setConfigBaseline(versionId) {
    return api.post(`/config/versions/${versionId}/baseline`)
  },
  clearConfigBaseline(artifactId) {
    return api.delete(`/config/artifacts/${artifactId}/baseline`)
  },
  deleteConfigVersion(versionId) {
    return api.delete(`/config/versions/${versionId}`)
  },
  compareConfigVersions(a, b) {
    return api.get('/config/compare', { params: { a, b } })
  },
  downloadConfigVersion(versionId) {
    return api.get(`/config/versions/${versionId}/download`, { responseType: 'blob' })
  },
  uploadConfigVersion(artifactId, file, fields = {}) {
    const form = new FormData()
    form.append('file', file)
    Object.entries(fields).forEach(([k, v]) => { if (v) form.append(k, v) })
    return api.post(`/config/artifacts/${artifactId}/versions`, form, { headers: { 'Content-Type': 'multipart/form-data' } })
  },
  getLifecycleSettings() {
    return api.get('/lifecycle/settings')
  },
  updateLifecycleSettings(data) {
    return api.put('/lifecycle/settings', data)
  },
  runLifecycleAlerts() {
    return api.post('/lifecycle/alerts/run')
  },
  getLifecycleExpiring(params = {}) {
    return api.get('/lifecycle/expiring', { params })
  },
  getLifecycleObsolescence(params = {}) {
    return api.get('/lifecycle/obsolescence', { params })
  },
  getLifecycleCostSummary(params = {}) {
    return api.get('/lifecycle/cost-summary', { params })
  },
  getVendorLifecycleEntries() {
    return api.get('/lifecycle/vendor-entries')
  },
  createVendorLifecycleEntry(data) {
    return api.post('/lifecycle/vendor-entries', data)
  },
  updateVendorLifecycleEntry(id, data) {
    return api.put(`/lifecycle/vendor-entries/${id}`, data)
  },
  deleteVendorLifecycleEntry(id) {
    return api.delete(`/lifecycle/vendor-entries/${id}`)
  },
  importVendorLifecycleCsv(file) {
    const form = new FormData()
    form.append('file', file)
    return api.post('/lifecycle/vendor-entries/import', form, { headers: { 'Content-Type': 'multipart/form-data' } })
  },
  getAssetVendorLifecycle(assetId) {
    return api.get(`/lifecycle/assets/${assetId}/vendor`)
  },
  getAssetCosts(assetId) {
    return api.get(`/lifecycle/assets/${assetId}/costs`)
  },
  addAssetCost(assetId, data) {
    return api.post(`/lifecycle/assets/${assetId}/costs`, data)
  },
  deleteAssetCost(assetId, entryId) {
    return api.delete(`/lifecycle/assets/${assetId}/costs/${entryId}`)
  },
  getAssetTagRules() {
    return api.get('/asset-tag-rules')
  },
  createAssetTagRule(data) {
    return api.post('/asset-tag-rules', data)
  },
  updateAssetTagRule(id, data) {
    return api.put(`/asset-tag-rules/${id}`, data)
  },
  deleteAssetTagRule(id) {
    return api.delete(`/asset-tag-rules/${id}`)
  },
  getNextAssetTag(params = {}) {
    return api.get('/assets/next-tag', { params })
  },
  getAssetComponents(id) {
    return api.get(`/assets/${id}/components`)
  },
  // the assets that this asset (a PLC or controller) controls
  getAssetControlled(id) {
    return api.get(`/assets/${id}/controlled`)
  },
  createAsset(assetData) {
    return api.post('/assets', assetData)
  },
  deleteAsset(id) {
    return api.delete(`/assets/${id}`)
  },
  updateAsset(id, formData) {
    return api.put(`/assets/${id}`, formData)
  },
  updateAssetCustomFields(id,formData){
    return api.patch(`/assets/${id}/custom-fields`, formData)
  },
  getSites(params = {}) {
    return api.get('/sites', { params })
  },
  getSite(id) {
    return api.get(`/sites/${id}`)
  },
  getAreas(params = {}) {
    return api.get('/areas', { params })
  },
  getAreasTrash(params = {}) {
    return api.get('/areas/trash', { params })
  },
  getArea(id) {
    return api.get(`/areas/${id}`)
  },
  createArea(areaData) {
    return api.post('/areas', areaData)
  },
  updateArea(id, areaData) {
    return api.put(`/areas/${id}`, areaData)
  },
  deleteArea(id) {
    return api.delete(`/areas/${id}`)
  },
  restoreArea(id) {
    return api.patch(`/areas/${id}/restore`)
  },
  hardDeleteArea(id) {
    return api.delete(`/areas/${id}/hard`)
  },
  getLines(params = {}) {
    return api.get('/lines', { params })
  },
  getLinesTrash(params = {}) {
    return api.get('/lines/trash', { params })
  },
  getLine(id) {
    return api.get(`/lines/${id}`)
  },
  createLine(lineData) {
    return api.post('/lines', lineData)
  },
  updateLine(id, lineData) {
    return api.put(`/lines/${id}`, lineData)
  },
  deleteLine(id) {
    return api.delete(`/lines/${id}`)
  },
  restoreLine(id) {
    return api.patch(`/lines/${id}/restore`)
  },
  hardDeleteLine(id) {
    return api.delete(`/lines/${id}/hard`)
  },
  emptyAreasTrash() {
    return api.delete('/areas/trash/empty')
  },
  getAreasBySite(siteId) {
    return api.get(`/areas/site/${siteId}`)
  },
  getLocations(formData) {
    return api.get('/locations', {
      params: formData
    })
  },
  updateLocation(id,formData) {
    return api.put(`/locations/${id}`, formData)
  },

  createLocation(formData) {
    return api.post(`/locations`, formData)
  },
  uploadFloorplan(locationId, formData) {
    return api.post(`/locations/${locationId}/floorplan`, formData)
  },
  getFloorplanFile(locationId, floorplanId) {
    return api.get(`/locations/${locationId}/floorplan/${floorplanId}/file`, { responseType: 'blob' })
  },
  createSite(siteData) {
    return api.post('/sites', siteData)
  },
  updateSite(id, formData) {
    return api.put(`/sites/${id}`, formData)
  },
  deleteSite(id) {
    return api.delete(`/sites/${id}`)
  },
  getSitesTrash(params = {}) {
    return api.get('/sites/trash', { params })
  },
  restoreSite(id) {
    return api.patch(`/sites/${id}/restore`)
  },
  hardDeleteSite(id) {
    return api.delete(`/sites/${id}/hard`)
  },
  emptySitesTrash() {
    return api.delete('/sites/trash/empty')
  },
  // params: { search, skip, limit }; the search runs on the server
  getAssetTypes(params = {}) {
    return api.get('/asset-types', { params })
  },
  // One page: params { search, skip, limit, sort_by, sort_order }; answers { data, total, skip, limit }
  getAssetTypesPaged(params = {}) {
    return api.get('/asset-types/paged', { params })
  },
  getDashboardStats(params = {}) {
    return api.get('/dashboard/stats', { params })
  },
  getRiskyAssets(limit = 10) {
    return api.get('/dashboard/risky-assets', { params: { limit } })
  },
  getReviewsSummary() {
    return api.get('/dashboard/reviews-summary')
  },
  getDependenciesSummary() {
    return api.get('/dashboard/dependencies-summary')
  },
  getVulnerabilitiesSummary() {
    return api.get('/dashboard/vulnerabilities-summary')
  },
  getComplianceSummary() {
    return api.get('/dashboard/compliance-summary')
  },
  getExposureSummary() {
    return api.get('/dashboard/exposure')
  },
  getRecentChanges(limit = 10) {
    return api.get('/dashboard/recent-changes', { params: { limit } })
  },
  getEvidenceMissing() {
    return api.get('/dashboard/evidence-missing')
  },
  getAssetConnections(id) {
    return api.get(`/assets/${id}/connections`)
  },
  getAllConnections() {
    return api.get('/asset-connections')
  },
  createAssetConnection(assetId, connectionData) {
    return api.post(`/assets/${assetId}/connections`,connectionData)
  },
  updateAssetConnection(assetId, connectionId, connectionData) {
    return api.put(`/assets/${assetId}/connections/${connectionId}`, connectionData)
  },
  deleteAssetConnection(assetId,connectionId) {
    return api.delete(`/assets/${assetId}/connections/${connectionId}`)
  },
  uploadAssetPhoto(assetId, formData) {
    return api.post(`/assets/${assetId}/photos`, formData)
  },
  deleteAssetPhoto(assetId, photoId) {
    return api.delete(`/assets/${assetId}/photos/${photoId}`)
  },
  uploadAssetDocument(assetId, formData) {
    return api.post(`/assets/${assetId}/documents`, formData)
  },
  updateAssetDocument(assetId, documentId, data) {
    return api.patch(`/assets/${assetId}/documents/${documentId}`, data)
  },
  getAssetSpares(assetId) {
    return api.get(`/lifecycle/assets/${assetId}/spares`)
  },
  setAssetSpares(assetId, spareAssetIds) {
    return api.put(`/lifecycle/assets/${assetId}/spares`, { spare_asset_ids: spareAssetIds })
  },
  reopenArchivedAsset(assetId, reason) {
    return api.post(`/workflows/assets/${assetId}/reopen`, { reason })
  },
  deleteAssetDocument(assetId, documentId) {
    return api.delete(`/assets/${assetId}/documents/${documentId}`)
  },
  updatePosition(assetId,position) {
    return api.patch(`/assets/${assetId}/position`, position)
  },
  uploadPcapFile(formData) {
    return api.post(`/pcap/upload`, formData, {
      headers: { "Content-Type": "multipart/form-data" }
      }) 
  },
  getAssetCommunications(assetId) {
    return api.get(`/assets/${assetId}/communications`)
  },
  getSuppliers() {
    return api.get('/suppliers')
  },
  getSetupStatus() {
    return api.get('/setup/status')
  },
  initializeSetup(setupData, setupToken = null) {
    const headers = setupToken ? { 'X-Setup-Token': setupToken } : {}
    return api.post('/setup/initialize', setupData, { headers })
  },
  testDatabaseConnection(setupToken = null) {
    const headers = setupToken ? { 'X-Setup-Token': setupToken } : {}
    return api.post('/setup/test-database', null, { headers })
  },
  getSupplier(id) {
    return api.get(`/suppliers/${id}`)
  },
  createSupplier(supplierData) {
    return api.post('/suppliers', supplierData)
  },
  updateSupplier(id, supplierData) {
    return api.put(`/suppliers/${id}`, supplierData)
  },
  deleteSupplier(id) {
    return api.delete(`/suppliers/${id}`)
  },
  getManufacturers() {
    return api.get('/manufacturers')
  },
  getManufacturersTrash(params = {}) {
    return api.get('/manufacturers/trash', { params })
  },
  getManufacturer(id) {
    return api.get(`/manufacturers/${id}`)
  },
  createManufacturer(manufacturerData) {
    return api.post('/manufacturers', manufacturerData)
  },
  updateManufacturer(id, manufacturerData) {
    return api.put(`/manufacturers/${id}`, manufacturerData)
  },
  deleteManufacturer(id) {
    return api.delete(`/manufacturers/${id}`)
  },
  restoreManufacturer(id) {
    return api.patch(`/manufacturers/${id}/restore`)
  },
  hardDeleteManufacturer(id) {
    return api.delete(`/manufacturers/${id}/hard`)
  },
  getAssetType(id) {
    return api.get(`/asset-types/${id}`)
  },
  previewAssetTypeImportXlsx(file) {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/asset-types/import/xlsx/preview', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
  },
  confirmAssetTypeImportXlsx(file) {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/asset-types/import/xlsx/confirm', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
  },
  createAssetType(assettypeData) {
    return api.post('/asset-types', assettypeData)
  },
  updateAssetType(id, assettypeData) {
    return api.put(`/asset-types/${id}`, assettypeData)
  },
  deleteAssetType(id) {
    return api.delete(`/asset-types/${id}`)
  },
  getUsers() {
    return api.get('/users')
  },
  getRoles() {
    return api.get('/roles')
  },
  getRole(id) {
    return api.get(`/roles/${id}`)
  },
  createRole(roleData) {
    return api.post('/roles', roleData)
  },
  updateRole(id, roleData) {
    return api.put(`/roles/${id}`, roleData)
  },
  deleteRole(id) {
    return api.delete(`/roles/${id}`)
  },
  testUserPermissions() {
    return api.get('/roles/test/permissions')
  },
  getUser(id) {
    return api.get(`/users/${id}`)
  },
  resetUserPassword(id) {
    return api.post(`/users/${id}/reset-password`)
  },
  createUser(userData) {
    return api.post('/users', userData, {
      params: {
        tenant_id: localStorage.getItem('tenant_id')
      }
    })
  },
  updateUser(id, userData) {
    return api.put(`/users/${id}`, userData)
  },
  updateUserRole(id, role_id) {
    return api.patch(`/users/${id}/role`, { role_id })
  },
  deleteUser(id) {
    return api.delete(`/users/${id}`)
  },
  getUsersTrash(params) {
    return api.get('/users/trash', { params })
  },
  restoreUser(id) {
    return api.post(`/users/${id}/restore`)
  },
  hardDeleteUser(id) {
    return api.delete(`/users/${id}/hard`)
  },
  logout() {
    return api.post('/logout')
  },
  refresh() {
    return api.post('/refresh')
  },
  getAssetStatuses() {
    return api.get('/asset-statuses')
  },
  createAssetStatus(data) {
    return api.post('/asset-statuses', data)
  },
  updateAssetStatus(id, data) {
    return api.put(`/asset-statuses/${id}`, data)
  },
  deleteAssetStatus(id) {
    return api.delete(`/asset-statuses/${id}`)
  },
  getSiteContacts(siteId) {
    return api.get(`/sites/${siteId}/contacts`)
  },
  updateSiteContacts(siteId, contactIds) {
    return api.put(`/sites/${siteId}/contacts`, contactIds, {
      headers: { 'Content-Type': 'application/json' }
    })
  },
  deleteSiteContact(siteId, contactId) {
    return api.delete(`/sites/${siteId}/contacts/${contactId}`)
  },
  getContacts() {
    return api.get('/contacts')
  },
  createContact(contactData) {
    return api.post('/contacts', contactData)
  },
  getSupplierContacts(supplierId) {
    return api.get(`/suppliers/${supplierId}/contacts`)
  },
  updateSupplierContacts(supplierId, contactIds) {
    return api.put(`/suppliers/${supplierId}/contacts`, contactIds, {
      headers: { 'Content-Type': 'application/json' }
    })
  },
  getSupplierDocuments(supplierId) {
    return api.get(`/suppliers/${supplierId}/documents`)
  },
  uploadSupplierDocument(supplierId, formData) {
    return api.post(`/suppliers/${supplierId}/documents/upload`, formData)
  },
  deleteSupplierDocument(supplierId, documentId) {
    return api.delete(`/suppliers/${supplierId}/documents/${documentId}`)
  },
  deleteSupplierContact(supplierId, contactId) {
    return api.delete(`/suppliers/${supplierId}/contacts/${contactId}`)
  },
  getAssetContacts(assetId) {
    return api.get(`/assets/${assetId}/contacts`)
  },
  getAssetOwners(assetId) {
    return api.get(`/assets/${assetId}/contacts/owners`)
  },
  getAssetPointsOfContact(assetId) {
    return api.get(`/assets/${assetId}/contacts/points-of-contact`)
  },
  addAssetContactWithRole(assetId, contactData) {
    return api.post(`/assets/${assetId}/contacts`, contactData)
  },
  updateAssetContacts(assetId, contactsData) {
    return api.put(`/assets/${assetId}/contacts`, contactsData, {
      headers: { 'Content-Type': 'application/json' }
    })
  },
  deleteAssetContact(assetId, contactId) {
    return api.delete(`/assets/${assetId}/contacts/${contactId}`)
  },
  getTenantReviewSettings() {
    return api.get('/assets/review/settings')
  },
  updateTenantReviewSettings(data) {
    return api.patch('/assets/review/settings', data)
  },
  // Asset Reviews
  getAssetReviewStatus(assetId) {
    return api.get(`/assets/${assetId}/review-status`)
  },
  markAssetAsReviewed(assetId, reviewData) {
    return api.post(`/assets/${assetId}/review`, reviewData)
  },
  skipAssetReview(assetId, skipData) {
    return api.post(`/assets/${assetId}/review/skip`, skipData)
  },
  getDueAssets(params = {}) {
    return api.get('/assets/review/due', { params })
  },
  getOverdueAssets(params = {}) {
    return api.get('/assets/review/overdue', { params })
  },
  getUpcomingAssets(params = {}) {
    return api.get('/assets/review/upcoming', { params })
  },
  bulkReviewAssets(bulkData) {
    return api.post('/assets/review/bulk', bulkData)
  },
  recalculateReviewDates() {
    return api.post('/assets/review/recalculate-all')
  },
  // Notifications
  getNotificationTemplates() {
    return api.get('/notifications/templates')
  },
  getNotificationTemplate(templateCode) {
    return api.get(`/notifications/templates/${templateCode}`)
  },
  createTemplateOverride(templateCode) {
    return api.post(`/notifications/templates/${templateCode}/override`)
  },
  deleteTemplateOverride(templateCode) {
    return api.delete(`/notifications/templates/${templateCode}/override`)
  },
  updateNotificationTemplate(templateCode, data) {
    return api.put(`/notifications/templates/${templateCode}`, data)
  },
  getNotificationPreferences() {
    return api.get('/notifications/preferences')
  },
  createNotificationPreference(preferenceData) {
    return api.post('/notifications/preferences', preferenceData)
  },
  updateNotificationPreference(preferenceId, preferenceData) {
    return api.put(`/notifications/preferences/${preferenceId}`, preferenceData)
  },
  deleteNotificationPreference(preferenceId) {
    return api.delete(`/notifications/preferences/${preferenceId}`)
  },
  getNotificationQueue(params = {}) {
    return api.get('/notifications/queue', { params })
  },
  retryNotification(queueId) {
    return api.post(`/notifications/queue/${queueId}/retry`)
  },
  cancelNotification(queueId) {
    return api.delete(`/notifications/queue/${queueId}`)
  },
  getNotificationLogs(params = {}) {
    return api.get('/notifications/logs', { params })
  },
  testNotification(testData) {
    return api.post('/notifications/test', testData)
  },
  processNotificationQueue(batchSize = 50) {
    return api.post('/notifications/queue/process', null, { params: { batch_size: batchSize } })
  },
  // ISA/IEC 62443 - Security Zones
  getSecurityZones(params = {}) {
    return api.get('/security-zones', { params })
  },
  getSecurityZone(id) {
    return api.get(`/security-zones/${id}`)
  },
  createSecurityZone(zoneData) {
    return api.post('/security-zones', zoneData)
  },
  updateSecurityZone(id, zoneData) {
    return api.put(`/security-zones/${id}`, zoneData)
  },
  deleteSecurityZone(id) {
    return api.delete(`/security-zones/${id}`)
  },
  getZoneAssets(zoneId) {
    return api.get(`/security-zones/${zoneId}/assets`)
  },
  getZoneMemberships(zoneId, params = {}) {
    return api.get(`/security-zones/${zoneId}/memberships`, { params })
  },
  getAssetZoneMemberships(assetId) {
    return api.get(`/assets/${assetId}/zone-memberships`)
  },
  getAssetCompliance(assetId) {
    return api.get(`/compliance/asset/${assetId}`)
  },
  createZoneMembership(zoneId, membershipData) {
    return api.post(`/security-zones/${zoneId}/memberships`, membershipData)
  },
  updateZoneMembership(zoneId, membershipId, membershipData) {
    return api.put(`/security-zones/${zoneId}/memberships/${membershipId}`, membershipData)
  },
  deleteZoneMembership(zoneId, membershipId) {
    return api.delete(`/security-zones/${zoneId}/memberships/${membershipId}`)
  },
  getZoneCompliance(zoneId) {
    return api.get(`/compliance/zone/${zoneId}`)
  },
  getZoneFoundationRequirements(zoneId) {
    return api.get(`/compliance/zone/${zoneId}/foundation-requirements`)
  },
  getZoneSecurityRequirementsByFR(zoneId, frId) {
    return api.get(`/compliance/zone/${zoneId}/security-requirements/${frId}`)
  },
  // New capability-based assessment endpoints
  getSRAssessmentAssist(zoneId, srId) {
    return api.get(`/compliance/zone/${zoneId}/sr/${srId}/assessment-assist`)
  },
  createOrUpdateSRAssessment(zoneId, srId, assessmentData) {
    return api.post(`/compliance/zone/${zoneId}/sr/${srId}/assessment`, assessmentData)
  },
  exportZoneAudit(zoneId, format = 'json') {
    return api.get(`/compliance/zone/${zoneId}/audit-export`, {
      params: { format },
      responseType: format === 'csv' ? 'blob' : 'json',
    })
  },
  getAssetSecurityRequirements(assetId) {
    return api.get(`/compliance/asset/${assetId}/security-requirements`)
  },
  createOrUpdateAssetSRAssessment(assetId, srId, assessmentData) {
    return api.post(`/compliance/asset/${assetId}/sr/${srId}/assessment`, assessmentData)
  },
  recalculateAssetIec62443(assetId) {
    return api.post(`/compliance/asset/${assetId}/recalculate`)
  },
  getConduitSecurityRequirements(conduitId) {
    return api.get(`/compliance/conduit/${conduitId}/security-requirements`)
  },
  getSrRequirementEnhancements(srId) {
    return api.get(`/compliance/sr/${srId}/requirement-enhancements`)
  },
  createOrUpdateConduitSRAssessment(conduitId, srId, assessmentData) {
    return api.post(`/compliance/conduit/${conduitId}/sr/${srId}/assessment`, assessmentData)
  },
  getSRInvolvedAssets(zoneId, srId) {
    return api.get(`/compliance/zone/${zoneId}/sr/${srId}/assets`)
  },
  getSRInvolvedConduits(zoneId, srId) {
    return api.get(`/compliance/zone/${zoneId}/sr/${srId}/conduits`)
  },
  getZoneRisk(zoneId) {
    return api.get(`/security-zones/${zoneId}/risk`)
  },
  recalculateZoneSLA(zoneId) {
    return api.post(`/security-zones/${zoneId}/recalculate-sla`)
  },
  calculateZoneSecurityLevel(zoneId) {
    return api.post(`/security-zones/${zoneId}/calculate-sl`)
  },
  // ISA/IEC 62443 - Conduits
  getConduits(params = {}) {
    return api.get('/conduits', { params })
  },
  getConduit(id) {
    return api.get(`/conduits/${id}`)
  },
  createConduit(conduitData) {
    return api.post('/conduits', conduitData)
  },
  updateConduit(id, conduitData) {
    return api.put(`/conduits/${id}`, conduitData)
  },
  deleteConduit(id) {
    return api.delete(`/conduits/${id}`)
  },
  recalculateConduitSLA(conduitId) {
    return api.post(`/conduits/${conduitId}/calculate-sl`)
  },
  // ISA/IEC 62443 - Compliance
  getSecurityRequirements(params = {}) {
    return api.get('/compliance/requirements', { params })
  },
  getGapAnalysis(zoneId = null) {
    const url = zoneId 
      ? `/compliance/gap-analysis?zone_id=${zoneId}`
      : '/compliance/gap-analysis'
    return api.get(url)
  },
  // Asset Dependencies
  getAssetDependencies(params = {}) {
    return api.get('/asset-dependencies', { params })
  },
  getAssetDependency(id) {
    return api.get(`/asset-dependencies/${id}`)
  },
  createAssetDependency(dependencyData) {
    return api.post('/asset-dependencies', dependencyData)
  },
  updateAssetDependency(id, dependencyData) {
    return api.put(`/asset-dependencies/${id}`, dependencyData)
  },
  deleteAssetDependency(id) {
    return api.delete(`/asset-dependencies/${id}`)
  },
  getDependenciesForAsset(assetId) {
    return api.get(`/asset-dependencies/assets/${assetId}/dependencies`)
  },
  getDependentsOfAsset(assetId) {
    return api.get(`/asset-dependencies/assets/${assetId}/dependents`)
  },
  getRiskPropagation(assetId, maxDepth = 5) {
    return api.get(`/asset-dependencies/assets/${assetId}/risk-propagation`, {
      params: { max_depth: maxDepth }
    })
  },
  getRiskFromDependencies(assetId) {
    return api.get(`/asset-dependencies/assets/${assetId}/risk-from-dependencies`)
  },
  getImpactAnalysis(assetId) {
    return api.get(`/asset-dependencies/asset/${assetId}/impact-analysis`)
  },
  getDependencyChain(assetId) {
    return api.get(`/asset-dependencies/asset/${assetId}/chain`)
  },
  // Vulnerability Intelligence
  getVulnerabilities(params = {}) {
    return api.get('/vulnerabilities', { params })
  },
  getVulnerability(id) {
    return api.get(`/vulnerabilities/${id}`)
  },
  getVulnerabilityAffectedAssets(vulnerabilityId, params = {}) {
    return api.get(`/vulnerabilities/${vulnerabilityId}/assets`, { params })
  },
  getAssetVulnerabilities(assetId) {
    return api.get(`/vulnerabilities/assets/${assetId}`)
  },
  updateAssetVulnerability(assetId, assetVulnId, updateData) {
    return api.put(`/vulnerabilities/assets/${assetId}/vulnerabilities/${assetVulnId}`, updateData)
  },
  matchVulnerabilitiesToAsset(assetId) {
    return api.post(`/vulnerabilities/assets/${assetId}/match-vulnerabilities`)
  },
  matchAssetsToVulnerability(vulnerabilityId, params = {}) {
    return api.post(`/vulnerabilities/${vulnerabilityId}/match-assets`, null, { params })
  },
  getVulnerabilityStats() {
    return api.get('/vulnerabilities/stats')
  },
  getVulnerabilityFeedSources() {
    return api.get('/vulnerabilities/feeds')
  },
  createVulnerabilityFeedSource(feedData) {
    return api.post('/vulnerabilities/feeds', feedData)
  },
  updateVulnerabilityFeedSource(id, feedData) {
    return api.put(`/vulnerabilities/feeds/${id}`, feedData)
  },
  deleteVulnerabilityFeedSource(id) {
    return api.delete(`/vulnerabilities/feeds/${id}`)
  },
  syncVulnerabilityFeed(feedSourceId) {
    return api.post(`/vulnerabilities/feeds/${feedSourceId}/sync`)
  },
  uploadLocalFeed(file, feedData) {
    const formData = new FormData()
    formData.append('file', file)
    Object.keys(feedData).forEach(key => {
      formData.append(key, feedData[key])
    })
    return api.post('/vulnerabilities/feeds/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    })
  },
  // Asset Capabilities
  getAssetCapabilities(assetId) {
    return api.get(`/assets/${assetId}/capabilities`)
  },
  createAssetCapability(assetId, data) {
    return api.post(`/assets/${assetId}/capabilities`, data)
  },
  updateAssetCapability(assetId, capabilityId, data) {
    return api.put(`/assets/${assetId}/capabilities/${capabilityId}`, data)
  },
  deleteAssetCapability(assetId, capabilityId) {
    return api.delete(`/assets/${assetId}/capabilities/${capabilityId}`)
  },
  bulkUpdateAssetCapabilities(assetId, data) {
    return api.post(`/assets/${assetId}/capabilities/bulk`, data)
  },

  // Evidence API
  getEvidences(params = {}) {
    return api.get('/evidence', { params })
  },
  createEvidence(data) {
    return api.post('/evidence', data)
  },
  updateEvidence(evidenceId, data) {
    return api.put(`/evidence/${evidenceId}`, data)
  },
  deleteEvidence(evidenceId) {
    return api.delete(`/evidence/${evidenceId}`)
  },
  // Enterprise Auth (SSO)
  checkSSOEnabled(tenantId = null) {
    const params = tenantId ? { tenant_id: tenantId } : {}
    return api.get('/auth/sso/enabled', { params })
  },
  getSSOConfig() {
    return api.get('/auth/sso/config')
  },
  createSSOConfig(configData) {
    return api.post('/auth/sso/config', configData)
  },
  updateSSOConfig(configData) {
    return api.put('/auth/sso/config', configData)
  },
  deleteSSOConfig() {
    return api.delete('/auth/sso/config')
  },
  startSSOConnect() {
    return api.post('/auth/sso/connect/start')
  },
  testSSOConnection() {
    return api.post('/auth/sso/test')
  },
  getUserAuthMethods(userId) {
    return api.get(`/auth/sso/users/${userId}/auth-methods`)
  },
  // Azure AD User Import
  listAzureADUsers(params = {}) {
    return api.get('/auth/sso/azure-ad/users', { params })
  },
  importAzureADUsers(importData) {
    return api.post('/auth/sso/azure-ad/import', importData)
  },
  getContact(id) {
    return api.get(`/contacts/${id}`)
  },
  getAuditLogs(params = {}) {
    return api.get('/audit-logs', { params })
  },
  // One page: params { from, to, action, entity, user_id, skip, limit, sort_order }; answers { data, total, skip, limit }
  getAuditLogsPaged(params = {}) {
    return api.get('/audit-logs/paged', { params })
  },
  exportAuditLogs(params = {}) {
    return api.get('/audit-logs/export', { params, responseType: 'blob' })
  },
  previewAssetImportXlsx(file) {
    const formData = new FormData()
    formData.append('file', file)
    return api.post('/assets/import/xlsx/preview', formData, { headers: { 'Content-Type': 'multipart/form-data' } })
  },
  confirmAssetImportXlsx(file) {
    const formData = new FormData()
    formData.append('file', file)
    return api.post('/assets/import/xlsx/confirm', formData, { headers: { 'Content-Type': 'multipart/form-data' } })
  },
  bulkUpdateAssets(ids, fields) {
    return api.post('/assets/bulk-update', { ids, fields })
  },
  bulkSoftDeleteAssets(ids) {
    return api.post('/assets/bulk-soft-delete', { ids })
  },
  getLocationsTrash() {
    return api.get('/locations/trash')
  },
  deleteLocation(id) {
    return api.delete(`/locations/${id}`)
  },
  restoreLocation(id) {
    return api.patch(`/locations/${id}/restore`)
  },
  hardDeleteLocation(id) {
    return api.delete(`/locations/${id}/hard`)
  },
  getContactsTrash() {
    return api.get('/contacts/trash')
  },
  restoreContact(id) {
    return api.patch(`/contacts/${id}/restore`)
  },
  hardDeleteContact(id) {
    return api.delete(`/contacts/${id}/hard`)
  },
  deleteContact(id) {
    return api.delete(`/contacts/${id}`)
  },
  updateContact(id, data) {
    return api.put(`/contacts/${id}`, data)
  },
  // Export assets as CSV/Excel; params = the list filters + format ('csv' | 'xlsx')
  exportAssets(params = {}) {
    return api.get('/assets/export', { params, responseType: 'blob' })
  },
  getAssetsTrash(params = {}) {
    return api.get('/assets/trash', { params })
  },
  emptyAssetsTrash() {
    return api.delete('/assets/trash/empty')
  },
  restoreAsset(id) {
    return api.patch(`/assets/${id}/restore`)
  },
  hardDeleteAsset(id) {
    return api.delete(`/assets/${id}/hard`)
  },
  getSuppliersTrash() {
    return api.get('/suppliers/trash')
  },
  restoreSupplier(id) {
    return api.patch(`/suppliers/${id}/restore`)
  },
  hardDeleteSupplier(id) {
    return api.delete(`/suppliers/${id}/hard`)
  },
  getSMTPConfig() {
    return api.get('/smtp-config')
  },
  setSMTPConfig(data) {
    return api.post('/smtp-config', data)
  },
  testSMTPConfig(configData) {
    return api.post('/smtp-config/test', configData)
  },

  getSyslogConfig() {
    return api.get('/syslog-config')
  },
  getSyslogConfigExists() {
    return api.get('/syslog-config/exists')
  },
  setSyslogConfig(data) {
    return api.post('/syslog-config', data)
  },
  testSyslogConfig(configData) {
    return api.post('/syslog-config/test', configData)
  },

  getTenantFeatures() {
    return api.get('/tenant-features')
  },
  updateTenantFeatures(data) {
    return api.patch('/tenant-features', data)
  },

  // Risk Scoring APIs
  calculateAssetRisk(assetId) {
    return api.post(`/assets/${assetId}/calculate-risk`)
  },
  
  getRiskOverview() {
    return api.get('/assets/risk-overview')
  },
  
  recalculateAllRiskScores() {
    return api.post('/assets/recalculate-all-risk-scores')
  },
  
  // Global Search API
  globalSearch(query, limit = 5) {
    return api.get('/search/global', { params: { q: query, limit } })
  },

  // Print System APIs
  getPrintTemplates() {
    return api.get('/print/templates')
  },

  generatePrint(assetId, templateId, options = {}) {
    return api.post(`/print/generate`, {
      asset_id: assetId,
      template_id: templateId,
      options
    })
  },

  downloadPrint(printId) {
    return api.get(`/print/download/${printId}`, { responseType: 'blob' })
  },

  initDefaultTemplates() {
    return api.post('/print/templates/init-defaults')
  },
  exportSuppliersCsv(ids) {
    // ids = the records the list shows with its filters; without them every record is exported
    return ids && ids.length
      ? api.post('/suppliers/export', { ids }, { responseType: 'blob' })
      : api.get('/suppliers/export', { responseType: 'blob' })
  },
  previewSupplierImportXlsx(file) {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/suppliers/import/xlsx/preview', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  },
  confirmSupplierImportXlsx(file) {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/suppliers/import/xlsx/confirm', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  },
  exportContactsCsv(ids) {
    // ids = the records the list shows with its filters; without them every record is exported
    return ids && ids.length
      ? api.post('/contacts/export', { ids }, { responseType: 'blob' })
      : api.get('/contacts/export', { responseType: 'blob' })
  },
  previewContactImportXlsx(file) {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/contacts/import/xlsx/preview', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  },
  confirmContactImportXlsx(file) {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/contacts/import/xlsx/confirm', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  },
  exportManufacturersCsv(ids) {
    // ids = the records the list shows with its filters; without them every record is exported
    return ids && ids.length
      ? api.post('/manufacturers/export', { ids }, { responseType: 'blob' })
      : api.get('/manufacturers/export', { responseType: 'blob' })
  },
  exportUsersCsv(ids) {
    // ids = the records the list shows with its filters; without them every record is exported
    return ids && ids.length
      ? api.post('/users/export', { ids }, { responseType: 'blob' })
      : api.get('/users/export', { responseType: 'blob' })
  },
  previewUserImportXlsx(file) {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/users/import/xlsx/preview', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  },
  confirmUserImportXlsx(file) {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/users/import/xlsx/confirm', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  },
  exportSitesCsv(ids) {
    // ids = the records the list shows with its filters; without them every record is exported
    return ids && ids.length
      ? api.post('/sites/export', { ids }, { responseType: 'blob' })
      : api.get('/sites/export', { responseType: 'blob' })
  },
  previewSiteImportXlsx(file) {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/sites/import/xlsx/preview', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  },
  confirmSiteImportXlsx(file) {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/sites/import/xlsx/confirm', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  },
  exportLocationsCsv(ids) {
    // ids = the records the list shows with its filters; without them every record is exported
    return ids && ids.length
      ? api.post('/locations/export', { ids }, { responseType: 'blob' })
      : api.get('/locations/export', { responseType: 'blob' })
  },
  previewLocationImportXlsx(file) {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/locations/import/xlsx/preview', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  },
  confirmLocationImportXlsx(file) {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/locations/import/xlsx/confirm', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  },
  previewManufacturerImportXlsx(file) {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/manufacturers/import/xlsx/preview', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  },
  confirmManufacturerImportXlsx(file) {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/manufacturers/import/xlsx/confirm', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  },
  bulkUpdateManufacturers(ids, fields) {
    return api.post('/manufacturers/bulk-update', { ids, fields });
  },
  bulkUpdateLocations(ids, fields) {
    return api.post('/locations/bulk-update', { ids, fields });
  },
  createAssetInterfacesBulk(interfaces) {
    return api.post('/asset-interfaces/bulk', interfaces)
  },
  previewPcapImport(formData) {
    return api.post('/pcap/preview', formData, {
      headers: { "Content-Type": "multipart/form-data" }
    })
  },
  getSupportedProtocols() {
    return api.get('/pcap/protocols')
  },
  getInterfaceProtocols() {
    return api.get('/pcap/interface-protocols')
  },
  getAssetSuppliers(assetId) {
    return api.get(`/assets/${assetId}/suppliers`)
  },
  updateAssetSuppliers(assetId, supplierIds) {
    return api.put(`/assets/${assetId}/suppliers`, supplierIds)
  },
  getSuppliers() {
    return api.get('/suppliers')
  },
  changePassword(passwordData) {
    return api.post('/users/reset-password', passwordData)
  },
  updateNotificationsPreference(notificationsEnabled) {
    return api.patch('/users/me/notifications', { notifications_enabled: notificationsEnabled })
  },

  // Printed Kit API
  generatePrintedKit(options = {}) {
    return api.post('/print/kit', options)
  },

  downloadPrintedKit(filename) {
    return api.get(`/print/kit/download/${filename}`, {
      responseType: 'blob'
    })
  },

  // Network Probes (Sampark ITAM)
  getNetworkProbes(params = {}) {
    return api.get('/network-probes', { params })
  },
  createNetworkProbe(probeData) {
    return api.post('/network-probes', probeData)
  },
  updateNetworkProbe(probeId, updateData) {
    return api.put(`/network-probes/${probeId}`, updateData)
  },
  deauthorizeNetworkProbe(probeId) {
    return api.post(`/network-probes/${probeId}/deauthorize`)
  },
  deleteNetworkProbe(probeId) {
    return api.delete(`/network-probes/${probeId}`)
  },
  getNetworkProbeStatus(probeId) {
    return api.get(`/network-probes/${probeId}/status`)
  },
  getNetworkProbeStatistics(probeId, timeRange = '7d') {
    return api.get(`/network-probes/${probeId}/statistics`, { params: { time_range: timeRange } })
  },
  getNetworkProbeConfiguration(probeId, apiKey) {
    return api.get(`/network-probes/configuration/${probeId}`, {
      headers: { 'X-API-Key': apiKey }
    })
  },
  getNetworkProbesOverview() {
    // Aggregazioni leggere lato backend (total/active/error + health percentage)
    return api.get('/network-probes/overview')
  },
  getDiscoveredDevices(params = {}) {
    return api.get('/discovered-devices', { params })
  },
  getDiscoveredDeviceMatches(deviceId) {
    return api.get(`/discovered-devices/${deviceId}/matches`)
  },
  clearDiscoveredDevices(params = {}) {
    return api.delete('/discovered-devices', { params })
  },
  updateDiscoveredDevice(deviceId, updateData) {
    return api.put(`/discovered-devices/${deviceId}`, updateData)
  },
  onboardDiscoveredDevice(deviceId, payload = {}) {
    return api.post(`/discovered-devices/${deviceId}/onboard`, payload)
  },
  
  getMaintenancePlans(assetId) {
    return api.get(`/maintenance/assets/${assetId}/plans`)
  },
  createMaintenancePlan(assetId, data) {
    return api.post(`/maintenance/assets/${assetId}/plans`, data)
  },
  updateMaintenancePlan(planId, data) {
    return api.put(`/maintenance/plans/${planId}`, data)
  },
  deleteMaintenancePlan(planId) {
    return api.delete(`/maintenance/plans/${planId}`)
  },
  runMaintenancePlans() {
    return api.post('/maintenance/plans/run')
  },
  getPurchaseOrders(params = {}) {
    return api.get('/procurement/orders', { params })
  },
  getPurchaseOrder(id) {
    return api.get(`/procurement/orders/${id}`)
  },
  createPurchaseOrder(data) {
    return api.post('/procurement/orders', data)
  },
  updatePurchaseOrder(id, data) {
    return api.put(`/procurement/orders/${id}`, data)
  },
  transitionPurchaseOrder(id, data) {
    return api.post(`/procurement/orders/${id}/transition`, data)
  },
  // --- IPAM ---
  getIpamOverview() { return api.get('/ipam/overview') },
  getIpamOptions() { return api.get('/ipam/options') },
  getIpamVrfs(params = {}) { return api.get('/ipam/vrfs', { params }) },
  createIpamVrf(data) { return api.post('/ipam/vrfs', data) },
  updateIpamVrf(id, data) { return api.put(`/ipam/vrfs/${id}`, data) },
  deleteIpamVrf(id) { return api.delete(`/ipam/vrfs/${id}`) },
  getIpamRoles() { return api.get('/ipam/roles') },
  createIpamRole(data) { return api.post('/ipam/roles', data) },
  updateIpamRole(id, data) { return api.put(`/ipam/roles/${id}`, data) },
  deleteIpamRole(id) { return api.delete(`/ipam/roles/${id}`) },
  getIpamVlanGroups() { return api.get('/ipam/vlan-groups') },
  createIpamVlanGroup(data) { return api.post('/ipam/vlan-groups', data) },
  updateIpamVlanGroup(id, data) { return api.put(`/ipam/vlan-groups/${id}`, data) },
  deleteIpamVlanGroup(id) { return api.delete(`/ipam/vlan-groups/${id}`) },
  getIpamAvailableVids(id, limit = 50) { return api.get(`/ipam/vlan-groups/${id}/available-vids`, { params: { limit } }) },
  getIpamVlans(params = {}) { return api.get('/ipam/vlans', { params }) },
  createIpamVlan(data) { return api.post('/ipam/vlans', data) },
  updateIpamVlan(id, data) { return api.put(`/ipam/vlans/${id}`, data) },
  deleteIpamVlan(id) { return api.delete(`/ipam/vlans/${id}`) },
  getIpamPrefixes(params = {}) { return api.get('/ipam/prefixes', { params }) },
  getIpamPrefix(id) { return api.get(`/ipam/prefixes/${id}`) },
  createIpamPrefix(data) { return api.post('/ipam/prefixes', data) },
  updateIpamPrefix(id, data) { return api.put(`/ipam/prefixes/${id}`, data) },
  deleteIpamPrefix(id) { return api.delete(`/ipam/prefixes/${id}`) },
  getIpamChildPrefixes(id, params = {}) { return api.get(`/ipam/prefixes/${id}/prefixes`, { params }) },
  allocateIpamPrefix(id, data) { return api.post(`/ipam/prefixes/${id}/available-prefixes`, data) },
  getIpamPrefixAddresses(id, params = {}) { return api.get(`/ipam/prefixes/${id}/ip-addresses`, { params }) },
  getIpamPrefixRanges(id) { return api.get(`/ipam/prefixes/${id}/ip-ranges`) },
  getIpamAvailableIps(id, limit = 20) { return api.get(`/ipam/prefixes/${id}/available-ips`, { params: { limit } }) },
  allocateIpamAddress(id, data) { return api.post(`/ipam/prefixes/${id}/available-ips`, data) },
  getIpamRanges(params = {}) { return api.get('/ipam/ip-ranges', { params }) },
  getIpamRange(id) { return api.get(`/ipam/ip-ranges/${id}`) },
  createIpamRange(data) { return api.post('/ipam/ip-ranges', data) },
  updateIpamRange(id, data) { return api.put(`/ipam/ip-ranges/${id}`, data) },
  deleteIpamRange(id) { return api.delete(`/ipam/ip-ranges/${id}`) },
  getIpamRangeAddresses(id, params = {}) { return api.get(`/ipam/ip-ranges/${id}/ip-addresses`, { params }) },
  getIpamRangeAvailableIps(id, limit = 20) { return api.get(`/ipam/ip-ranges/${id}/available-ips`, { params: { limit } }) },
  getIpamAddresses(params = {}) { return api.get('/ipam/ip-addresses', { params }) },
  getIpamAddress(id) { return api.get(`/ipam/ip-addresses/${id}`) },
  createIpamAddress(data) { return api.post('/ipam/ip-addresses', data) },
  updateIpamAddress(id, data) { return api.put(`/ipam/ip-addresses/${id}`, data) },
  deleteIpamAddress(id) { return api.delete(`/ipam/ip-addresses/${id}`) },
  searchIpamInterfaces(q) { return api.get('/ipam/asset-interfaces', { params: { q } }) },
  importIpamAssetInterfaces(data) { return api.post('/ipam/import/asset-interfaces', data) },
  exportIpamCsv(kind, params = {}, ids = null) {
    // ids = the records the list shows with its filters (a POST: the ids do not fit a URL)
    return ids && ids.length ? api.post(`/ipam/export/${kind}`, { ids }, { responseType: 'blob' }) : api.get(`/ipam/export/${kind}`, { params, responseType: 'blob' })
  },
  importIpamCsv(kind, file, options = {}) {
    const form = new FormData()
    form.append('file', file)
    for (const [key, value] of Object.entries(options)) form.append(key, value ? 'true' : 'false')
    return api.post(`/ipam/import/csv/${kind}`, form, { headers: { 'Content-Type': 'multipart/form-data' } })
  },
  // DCIM: racks, rack roles, device types and the place of an asset in a rack
  getDcimOverview() { return api.get('/dcim/overview') },
  getDcimRackRoles() { return api.get('/dcim/rack-roles') },
  createDcimRackRole(data) { return api.post('/dcim/rack-roles', data) },
  updateDcimRackRole(id, data) { return api.put(`/dcim/rack-roles/${id}`, data) },
  deleteDcimRackRole(id) { return api.delete(`/dcim/rack-roles/${id}`) },
  getDcimRacks(params = {}) { return api.get('/dcim/racks', { params }) },
  getDcimRack(id) { return api.get(`/dcim/racks/${id}`) },
  getDcimRackElevation(id) { return api.get(`/dcim/racks/${id}/elevation`) },
  createDcimRack(data) { return api.post('/dcim/racks', data) },
  updateDcimRack(id, data) { return api.put(`/dcim/racks/${id}`, data) },
  deleteDcimRack(id) { return api.delete(`/dcim/racks/${id}`) },
  getDcimDeviceTypes(params = {}) { return api.get('/dcim/device-types', { params }) },
  createDcimDeviceType(data) { return api.post('/dcim/device-types', data) },
  updateDcimDeviceType(id, data) { return api.put(`/dcim/device-types/${id}`, data) },
  deleteDcimDeviceType(id) { return api.delete(`/dcim/device-types/${id}`) },
  getDcimPlacement(assetId) { return api.get(`/dcim/assets/${assetId}/placement`) },
  setDcimPlacement(assetId, data) { return api.put(`/dcim/assets/${assetId}/placement`, data) },
  getDcimOptions() { return api.get('/dcim/options') },
  getDcimInterfaces(params = {}) { return api.get('/dcim/interfaces', { params }) },
  getDcimAssetInterfaces(assetId) { return api.get(`/dcim/assets/${assetId}/interfaces`) },
  updateDcimInterface(id, data) { return api.put(`/dcim/interfaces/${id}`, data) },
  traceDcimInterface(id) { return api.get(`/dcim/interfaces/${id}/trace`) },
  getDcimCableOverview() { return api.get('/dcim/cables/overview') },
  getDcimCables(params = {}) { return api.get('/dcim/cables', { params }) },
  createDcimCable(data) { return api.post('/dcim/cables', data) },
  updateDcimCable(id, data) { return api.put(`/dcim/cables/${id}`, data) },
  deleteDcimCable(id) { return api.delete(`/dcim/cables/${id}`) },
  getDcimPoe(params = {}) { return api.get('/dcim/poe', { params }) },
  getDcimTopology(params = {}) { return api.get('/dcim/topology', { params }) },
  // the assets of a PLC or controller type, for the "controlled by" field
  getControllerCandidates(params = {}) { return api.get('/assets/controller-candidates', { params }) },
  getDcimInterfaceMacs(interfaceId) { return api.get(`/dcim/interfaces/${interfaceId}/macs`) },
  addDcimInterfaceMac(interfaceId, data) { return api.post(`/dcim/interfaces/${interfaceId}/macs`, data) },
  updateDcimMac(id, data) { return api.put(`/dcim/macs/${id}`, data) },
  deleteDcimMac(id) { return api.delete(`/dcim/macs/${id}`) },
  getDcimMacOverview() { return api.get('/dcim/macs/overview') },
  getDcimMacBindings(params = {}) { return api.get('/dcim/mac-bindings', { params }) },
  getDcimPurdueReport(params = {}) { return api.get('/dcim/purdue/report', { params }) },
  createDcimPurdueRoles() { return api.post('/dcim/purdue/roles') },
  exportDcimCsv(kind, ids = null) {
    return ids && ids.length ? api.post(`/dcim/export/csv/${kind}`, { ids }, { responseType: 'blob' }) : api.get(`/dcim/export/csv/${kind}`, { responseType: 'blob' })
  },
  importDcimCsv(kind, file, options = {}) {
    const form = new FormData()
    form.append('file', file)
    for (const [key, value] of Object.entries(options)) form.append(key, value ? 'true' : 'false')
    return api.post(`/dcim/import/csv/${kind}`, form, { headers: { 'Content-Type': 'multipart/form-data' } })
  },
  getIpamRirs() { return api.get('/ipam/rirs') },
  createIpamRir(data) { return api.post('/ipam/rirs', data) },
  updateIpamRir(id, data) { return api.put(`/ipam/rirs/${id}`, data) },
  deleteIpamRir(id) { return api.delete(`/ipam/rirs/${id}`) },
  getIpamAggregates(params = {}) { return api.get('/ipam/aggregates', { params }) },
  getIpamAggregate(id) { return api.get(`/ipam/aggregates/${id}`) },
  createIpamAggregate(data) { return api.post('/ipam/aggregates', data) },
  updateIpamAggregate(id, data) { return api.put(`/ipam/aggregates/${id}`, data) },
  deleteIpamAggregate(id) { return api.delete(`/ipam/aggregates/${id}`) },
  getIpamAggregatePrefixes(id, params = {}) { return api.get(`/ipam/aggregates/${id}/prefixes`, { params }) },
  allocateIpamAggregatePrefix(id, data) { return api.post(`/ipam/aggregates/${id}/available-prefixes`, data) },
  getIpamAsns(params = {}) { return api.get('/ipam/asns', { params }) },
  createIpamAsn(data) { return api.post('/ipam/asns', data) },
  updateIpamAsn(id, data) { return api.put(`/ipam/asns/${id}`, data) },
  deleteIpamAsn(id) { return api.delete(`/ipam/asns/${id}`) },
  getIpamAsnRanges() { return api.get('/ipam/asn-ranges') },
  createIpamAsnRange(data) { return api.post('/ipam/asn-ranges', data) },
  updateIpamAsnRange(id, data) { return api.put(`/ipam/asn-ranges/${id}`, data) },
  deleteIpamAsnRange(id) { return api.delete(`/ipam/asn-ranges/${id}`) },
  getIpamAsnRangeAsns(id, params = {}) { return api.get(`/ipam/asn-ranges/${id}/asns`, { params }) },
  getIpamAsnRangeAvailable(id, limit = 20) { return api.get(`/ipam/asn-ranges/${id}/available-asns`, { params: { limit } }) },
  getIpamRouteTargets() { return api.get('/ipam/route-targets') },
  createIpamRouteTarget(data) { return api.post('/ipam/route-targets', data) },
  updateIpamRouteTarget(id, data) { return api.put(`/ipam/route-targets/${id}`, data) },
  deleteIpamRouteTarget(id) { return api.delete(`/ipam/route-targets/${id}`) },
  getIpamServiceTemplates() { return api.get('/ipam/service-templates') },
  createIpamServiceTemplate(data) { return api.post('/ipam/service-templates', data) },
  updateIpamServiceTemplate(id, data) { return api.put(`/ipam/service-templates/${id}`, data) },
  deleteIpamServiceTemplate(id) { return api.delete(`/ipam/service-templates/${id}`) },
  getIpamServices(params = {}) { return api.get('/ipam/services', { params }) },
  getIpamService(id) { return api.get(`/ipam/services/${id}`) },
  createIpamService(data) { return api.post('/ipam/services', data) },
  createIpamServiceFromTemplate(data) { return api.post('/ipam/services/from-template', data) },
  updateIpamService(id, data) { return api.put(`/ipam/services/${id}`, data) },
  deleteIpamService(id) { return api.delete(`/ipam/services/${id}`) },
  getIpamFhrpGroups(params = {}) { return api.get('/ipam/fhrp-groups', { params }) },
  getIpamFhrpGroup(id) { return api.get(`/ipam/fhrp-groups/${id}`) },
  createIpamFhrpGroup(data) { return api.post('/ipam/fhrp-groups', data) },
  updateIpamFhrpGroup(id, data) { return api.put(`/ipam/fhrp-groups/${id}`, data) },
  deleteIpamFhrpGroup(id) { return api.delete(`/ipam/fhrp-groups/${id}`) },
  addIpamFhrpAssignment(groupId, data) { return api.post(`/ipam/fhrp-groups/${groupId}/assignments`, data) },
  updateIpamFhrpAssignment(groupId, id, data) { return api.put(`/ipam/fhrp-groups/${groupId}/assignments/${id}`, data) },
  deleteIpamFhrpAssignment(groupId, id) { return api.delete(`/ipam/fhrp-groups/${groupId}/assignments/${id}`) },
  getIpamVlanPolicies() { return api.get('/ipam/vlan-translation-policies') },
  getIpamVlanPolicy(id) { return api.get(`/ipam/vlan-translation-policies/${id}`) },
  createIpamVlanPolicy(data) { return api.post('/ipam/vlan-translation-policies', data) },
  updateIpamVlanPolicy(id, data) { return api.put(`/ipam/vlan-translation-policies/${id}`, data) },
  deleteIpamVlanPolicy(id) { return api.delete(`/ipam/vlan-translation-policies/${id}`) },
  createIpamVlanRule(policyId, data) { return api.post(`/ipam/vlan-translation-policies/${policyId}/rules`, data) },
  updateIpamVlanRule(policyId, id, data) { return api.put(`/ipam/vlan-translation-policies/${policyId}/rules/${id}`, data) },
  deleteIpamVlanRule(policyId, id) { return api.delete(`/ipam/vlan-translation-policies/${policyId}/rules/${id}`) },
  getIpamInterface(id) { return api.get(`/ipam/interfaces/${id}`) },
  updateIpamInterface(id, data) { return api.put(`/ipam/interfaces/${id}`, data) },
  getIpamVlanInterfaces(id) { return api.get(`/ipam/vlans/${id}/interfaces`) },
  getIpamAssetInterfaces(assetId) { return api.get(`/ipam/assets/${assetId}/interfaces`) },
  getIpamAssetAddresses(assetId) { return api.get(`/ipam/assets/${assetId}/primary-ips`) },
  setIpamAssetAddresses(assetId, data) { return api.put(`/ipam/assets/${assetId}/primary-ips`, data) },
  getApplications(params = {}) {
    return api.get('/applications', { params })
  },
  getApplication(id) {
    return api.get(`/applications/${id}`)
  },
  createApplication(data) {
    return api.post('/applications', data)
  },
  updateApplication(id, data) {
    return api.put(`/applications/${id}`, data)
  },
  deleteApplication(id) {
    return api.delete(`/applications/${id}`)
  },
  getApplicationInfrastructure(id) {
    return api.get(`/applications/${id}/infrastructure`)
  },
  searchApplicationAssets(id, q, includeLinked = false) {
    return api.get(`/applications/${id}/asset-search`, { params: { q, include_linked: includeLinked } })
  },
  linkApplicationAsset(id, data) {
    return api.post(`/applications/${id}/assets`, data)
  },
  updateApplicationAssetLink(id, linkId, data) {
    return api.put(`/applications/${id}/assets/${linkId}`, data)
  },
  unlinkApplicationAsset(id, linkId) {
    return api.delete(`/applications/${id}/assets/${linkId}`)
  },
  getApplicationsOverview() {
    return api.get('/applications/overview')
  },
  getApplicationAlertSettings() {
    return api.get('/application-alerts/settings')
  },
  saveApplicationAlertSettings(data) {
    return api.put('/application-alerts/settings', data)
  },
  runApplicationAlerts() {
    return api.post('/application-alerts/run')
  },
  getApplicationSecuritySummary(id) {
    return api.get(`/applications/${id}/security-summary`)
  },
  getApplicationVapt(id) {
    return api.get(`/applications/${id}/vapt`)
  },
  createApplicationVapt(id, data) {
    return api.post(`/applications/${id}/vapt`, data)
  },
  updateApplicationVapt(id, vaptId, data) {
    return api.put(`/applications/${id}/vapt/${vaptId}`, data)
  },
  deleteApplicationVapt(id, vaptId) {
    return api.delete(`/applications/${id}/vapt/${vaptId}`)
  },
  uploadApplicationVaptReport(id, vaptId, file) {
    const form = new FormData()
    form.append('file', file)
    return api.post(`/applications/${id}/vapt/${vaptId}/report`, form, { headers: { 'Content-Type': 'multipart/form-data' } })
  },
  downloadApplicationVaptReport(id, vaptId) {
    return api.get(`/applications/${id}/vapt/${vaptId}/report`, { responseType: 'blob' })
  },
  deleteApplicationVaptReport(id, vaptId) {
    return api.delete(`/applications/${id}/vapt/${vaptId}/report`)
  },
  getApplicationFindings(id, params = {}) {
    return api.get(`/applications/${id}/findings`, { params })
  },
  createApplicationFinding(id, data) {
    return api.post(`/applications/${id}/findings`, data)
  },
  updateApplicationFinding(id, findingId, data) {
    return api.put(`/applications/${id}/findings/${findingId}`, data)
  },
  deleteApplicationFinding(id, findingId) {
    return api.delete(`/applications/${id}/findings/${findingId}`)
  },
  getApplicationTopology(id, includeInferred = true) {
    return api.get(`/applications/${id}/topology`, { params: { include_inferred: includeInferred } })
  },
  getApplicationSoftware(id) {
    return api.get(`/applications/${id}/software`)
  },
  getApplicationIntegrations(id) {
    return api.get(`/applications/${id}/integrations`)
  },
  addApplicationIntegration(id, data) {
    return api.post(`/applications/${id}/integrations`, data)
  },
  updateApplicationIntegration(id, integrationId, data) {
    return api.put(`/applications/${id}/integrations/${integrationId}`, data)
  },
  deleteApplicationIntegration(id, integrationId) {
    return api.delete(`/applications/${id}/integrations/${integrationId}`)
  },
  getPurchaseApprovalLevels() {
    return api.get('/procurement/approval-levels')
  },
  savePurchaseApprovalLevels(levels) {
    return api.put('/procurement/approval-levels', { levels })
  },
  uploadPurchaseOrderFile(id, file) {
    const form = new FormData()
    form.append('file', file)
    return api.post(`/procurement/orders/${id}/po-file`, form, { headers: { 'Content-Type': 'multipart/form-data' } })
  },
  downloadPurchaseOrderFile(id) {
    return api.get(`/procurement/orders/${id}/po-file`, { responseType: 'blob' })
  },
  deletePurchaseOrderFile(id) {
    return api.delete(`/procurement/orders/${id}/po-file`)
  },
  checkDelivery(lineId, assetId) {
    return api.get(`/procurement/lines/${lineId}/check`, { params: { asset_id: assetId } })
  },
  receiveDelivery(lineId, data) {
    return api.post(`/procurement/lines/${lineId}/receive`, data)
  },
  removeDelivery(assetId) {
    return api.delete(`/procurement/assets/${assetId}/receipt`)
  },
  getAssetReceipt(assetId) {
    return api.get(`/procurement/assets/${assetId}`)
  },
  getAssetSoftware(assetId) {
    return api.get(`/assets/${assetId}/software`)
  },
  addAssetSoftware(assetId, data) {
    return api.post(`/assets/${assetId}/software`, data)
  },
  updateAssetSoftware(assetId, itemId, data) {
    return api.put(`/assets/${assetId}/software/${itemId}`, data)
  },
  deleteAssetSoftware(assetId, itemId) {
    return api.delete(`/assets/${assetId}/software/${itemId}`)
  },
  getWebhookEvents() {
    return api.get('/webhooks/events')
  },
  getWebhooks() {
    return api.get('/webhooks')
  },
  createWebhook(data) {
    return api.post('/webhooks', data)
  },
  updateWebhook(id, data) {
    return api.put(`/webhooks/${id}`, data)
  },
  deleteWebhook(id) {
    return api.delete(`/webhooks/${id}`)
  },
  rotateWebhookSecret(id, params = {}) {
    return api.post(`/webhooks/${id}/rotate-secret`, null, { params })
  },
  testWebhook(id) {
    return api.post(`/webhooks/${id}/test`)
  },
  redeliverWebhook(deliveryId) {
    return api.post(`/webhooks/deliveries/${deliveryId}/redeliver`)
  },
  getKpiTrend(params = {}) {
    return api.get('/reports/trend', { params })
  },
  getWebhookDeliveries(params = {}) {
    return api.get('/webhooks/deliveries', { params })
  },
  getPlantDashboard(params = {}) {
    return api.get('/reports/dashboard', { params })
  },
  getKpiTargets() {
    return api.get('/reports/targets')
  },
  setKpiTarget(data) {
    return api.put('/reports/targets', data)
  },
  clearKpiTarget(params) {
    return api.delete('/reports/targets', { params })
  },
  downloadAuditPack(params = {}) {
    return api.get('/reports/audit-pack', { params, responseType: 'blob' })
  },
  // Generic HTTP methods for direct API calls
  get(url, config = {}) {
    return api.get(url, config)
  },
  post(url, data = null, config = {}) {
    return api.post(url, data, config)
  },
  put(url, data = null, config = {}) {
    return api.put(url, data, config)
  },
  patch(url, data = null, config = {}) {
    return api.patch(url, data, config)
  },
  delete(url, config = {}) {
    return api.delete(url, config)
  }
}
