<template>
  <div class="dashboard">
    <!-- Header con benvenuto e azioni rapide -->
    <div class="dashboard-header">
      <div class="header-content">
        <h1>{{ t('dashboard.title') }}</h1>
        <p class="welcome-text">{{ t('dashboard.welcome') }}</p>
      </div>
      <div class="quick-actions">
        <Button 
          :label="t('dashboard.actions.viewAllAssets')" 
          icon="pi pi-list" 
          @click="$router.push('/assets')"
          class="p-button-outlined"
        />
        <Button 
          :label="t('dashboard.actions.recalculateRiskScores')" 
          icon="pi pi-refresh" 
          @click="recalculateRiskScores"
          :loading="recalculatingRiskScores"
          class="p-button-outlined p-button-secondary"
        />
      </div>
    </div>

    <!-- Inventory totals: assets, asset types, sites -->
    <div class="dashboard-totals cards-grid">
      <DashboardCard
        :value="formatTotal(totals.total_assets)"
        :loading="!loaded.stats"
        :label="t('dashboard.totals.totalAssets')"
        icon="pi pi-box"
        severity="info"
        click-action="/assets"
      />
      <DashboardCard
        :value="formatTotal(totals.total_asset_types)"
        :loading="!loaded.stats"
        :label="t('dashboard.totals.assetTypes')"
        icon="pi pi-tags"
        severity="info"
        click-action="/asset-types"
      />
      <DashboardCard
        :value="formatTotal(totals.total_sites)"
        :loading="!loaded.stats"
        :label="t('dashboard.totals.totalSites')"
        icon="pi pi-building"
        severity="info"
        click-action="/sites"
      />
      <DashboardCard
        :value="formatTotal(totals.newly_added_assets)"
        :loading="!loaded.stats"
        :label="t('dashboard.change.newlyAddedAssets')"
        :subtitle="t('dashboard.change.addedInLast', { days: NEW_ASSETS_DAYS })"
        icon="pi pi-plus-circle"
        severity="info"
        click-action="/assets?sort=created_at&order=desc"
      />
    </div>

    <!-- Devices by network connectivity (derived from interfaces and IPs) -->
    <div class="dashboard-totals cards-grid">
      <DashboardCard
        :value="formatTotal(networkCounts.on_network)"
        :loading="!loaded.stats"
        :label="t('assets.networkStatus.on_network')"
        :subtitle="t('dashboard.network.onNetworkSubtitle')"
        icon="pi pi-sitemap"
        severity="success"
        click-action="/assets?network_status=on_network"
      />
      <DashboardCard
        :value="formatTotal(networkCounts.standalone)"
        :loading="!loaded.stats"
        :label="t('assets.networkStatus.standalone')"
        :subtitle="t('dashboard.network.standaloneSubtitle')"
        icon="pi pi-desktop"
        severity="secondary"
        click-action="/assets?network_status=standalone"
      />
      <DashboardCard
        :value="formatTotal(networkCounts.not_on_network)"
        :loading="!loaded.stats"
        :label="t('assets.networkStatus.not_on_network')"
        :subtitle="t('dashboard.network.notOnNetworkSubtitle')"
        icon="pi pi-ban"
        severity="warning"
        click-action="/assets?network_status=not_on_network"
      />
    </div>

    <!-- 1. EXPOSURE - "Dove sono esposto" -->
    <div class="dashboard-section">
      <SectionHeader
        :title="t('dashboard.exposure.title')"
        :description="t('dashboard.exposure.description')"
        icon="pi pi-exclamation-triangle"
      />
      <div class="cards-grid">
        <DashboardCard
          :value="exposureData.overall_exposure_score || 0"
        :loading="!loaded.exposure"
          :label="t('dashboard.exposure.overallExposure')"
          :subtitle="t('dashboard.exposure.overallExposureSubtitle')"
          icon="pi pi-shield"
          :severity="getExposureSeverity(exposureData.overall_exposure_score)"
          click-action="/assets"
        />
        <DashboardCard
          :value="exposureData.assets_at_risk || 0"
        :loading="!loaded.exposure"
          :label="t('dashboard.exposure.assetsAtRisk')"
          :subtitle="t('dashboard.exposure.assetsAtRiskSubtitle')"
          icon="pi pi-exclamation-triangle"
          severity="warning"
          click-action="/assets?risk_score_min=5"
        />
        <DashboardCard
          :value="exposureData.critical_assets || 0"
        :loading="!loaded.exposure"
          :label="t('dashboard.exposure.criticalAssets')"
          :subtitle="t('dashboard.exposure.criticalAssetsSubtitle')"
          icon="pi pi-exclamation-circle"
          severity="danger"
          click-action="/assets?business_criticality=critical,high"
        />
        <DashboardCard
          :value="exposureData.assets_with_critical_vulns || 0"
        :loading="!loaded.exposure"
          :label="t('dashboard.exposure.assetsWithCriticalVulns')"
          :subtitle="t('dashboard.exposure.assetsWithCriticalVulnsSubtitle')"
          icon="pi pi-exclamation-triangle"
          severity="danger"
          click-action="/assets?has_critical_vulns=true"
        />
      </div>
    </div>

    <!-- 2. ATTENTION - "Cosa devo guardare oggi" -->
    <div class="dashboard-section">
      <SectionHeader
        :title="t('dashboard.attention.title')"
        :description="t('dashboard.attention.description')"
        icon="pi pi-bell"
      />
      <div class="cards-grid">
        <DashboardCard
          :value="reviewsSummary.overdue_count || 0"
        :loading="!loaded.reviews"
          :label="t('dashboard.attention.reviewsOverdue')"
          :subtitle="t('dashboard.attention.reviewsOverdueSubtitle')"
          icon="pi pi-calendar-times"
          :severity="reviewsSummary.overdue_count > 0 ? 'warning' : 'success'"
          click-action="/asset-reviews?status=overdue"
        />
        <DashboardCard
          v-if="isIec62443Enabled"
          :value="(complianceSummary.non_compliant_zones || 0) + (complianceSummary.partial_compliant_zones || 0)"
        :loading="!loaded.compliance"
          :label="t('dashboard.attention.complianceGaps')"
          :subtitle="t('dashboard.attention.complianceGapsSubtitle')"
          icon="pi pi-times-circle"
          :severity="(complianceSummary.non_compliant_zones || 0) + (complianceSummary.partial_compliant_zones || 0) > 0 ? 'warning' : 'success'"
          click-action="/compliance"
        />
        <DashboardCard
          :value="dependenciesSummary.missing_dependencies_count || 0"
        :loading="!loaded.deps"
          :label="t('dashboard.attention.missingDependencies')"
          :subtitle="t('dashboard.attention.missingDependenciesSubtitle')"
          icon="pi pi-sitemap"
          :severity="dependenciesSummary.missing_dependencies_count > 0 ? 'warning' : 'success'"
          click-action="/assets"
        />
        <DashboardCard
          v-if="isIec62443Enabled"
          :value="evidenceMissing || 0"
        :loading="!loaded.evidence"
          :label="t('dashboard.attention.evidenceMissing')"
          :subtitle="t('dashboard.attention.evidenceMissingSubtitle')"
          icon="pi pi-file"
          :severity="evidenceMissing > 0 ? 'warning' : 'success'"
          click-action="/compliance"
        />
      </div>
    </div>

    <!-- 3. CHANGE - "Cosa è cambiato di recente" -->
    <div class="dashboard-section">
      <SectionHeader
        :title="t('dashboard.change.title')"
        :description="t('dashboard.change.description')"
        icon="pi pi-clock"
      />
      <div class="change-section">
        <div class="change-card">
          <div class="change-card-header">
            <h3>{{ t('dashboard.change.recentChanges') }}</h3>
            <p class="change-card-subtitle">{{ t('dashboard.change.recentChangesSubtitle') }}</p>
          </div>
          <RecentChangesList
            :changes="recentChanges"
            :loading="loadingRecentChanges"
          />
        </div>
      </div>
    </div>

    <!-- 4. POSTURE - "Sono difendibile?" -->
    <div v-if="isIec62443Enabled" class="dashboard-section">
      <SectionHeader
        :title="t('dashboard.posture.title')"
        :description="t('dashboard.posture.description')"
        icon="pi pi-check-circle"
      />
      <div class="cards-grid">
        <DashboardCard
          :value="getPostureScore()"
        :loading="!loaded.compliance"
          :label="t('dashboard.posture.securityPosture')"
          :subtitle="t('dashboard.posture.securityPostureSubtitle')"
          icon="pi pi-shield"
          :severity="getPostureSeverity()"
          click-action="/compliance"
        />
        <DashboardCard
          :value="`${complianceSummary.coverage_percentage || 0}%`"
        :loading="!loaded.compliance"
          :label="t('dashboard.posture.iec62443Coverage')"
          :subtitle="t('dashboard.posture.iec62443CoverageSubtitle')"
          icon="pi pi-percentage"
          :severity="(complianceSummary.coverage_percentage || 0) >= 80 ? 'success' : 'warning'"
          click-action="/compliance"
        />
        <DashboardCard
          :value="complianceSummary.non_compliant_zones || 0"
        :loading="!loaded.compliance"
          :label="t('dashboard.posture.nonCompliantZones')"
          :subtitle="t('dashboard.posture.nonCompliantZonesSubtitle')"
          icon="pi pi-times-circle"
          :severity="(complianceSummary.non_compliant_zones || 0) > 0 ? 'danger' : 'success'"
          click-action="/compliance"
        />
        <DashboardCard
          :value="complianceSummary.sl_gap_summary?.zones_with_gap || 0"
        :loading="!loaded.compliance"
          :label="t('dashboard.posture.slGapSummary')"
          :subtitle="t('dashboard.posture.slGapSummarySubtitle')"
          icon="pi pi-chart-line"
          :severity="(complianceSummary.sl_gap_summary?.zones_with_gap || 0) > 0 ? 'warning' : 'success'"
          click-action="/compliance"
        />
      </div>
    </div>

    <!-- Action Center (solo se ci sono problemi) -->
    <div v-if="hasIssues" class="action-center">
      <div class="action-center-card">
        <div class="action-center-header">
          <i class="pi pi-bell"></i>
          <h3>{{ t('dashboard.alerts') }}</h3>
        </div>
        <div class="action-center-content">
          <div v-if="exposureData.assets_at_risk > 0" class="alert-badge warning">
            {{ exposureData.assets_at_risk }} {{ t('dashboard.exposure.assetsAtRisk') }}
          </div>
          <div v-if="exposureData.critical_assets > 0" class="alert-badge danger">
            {{ exposureData.critical_assets }} {{ t('dashboard.exposure.criticalAssets') }}
          </div>
          <div v-if="reviewsSummary.overdue_count > 0" class="alert-badge warning">
            {{ reviewsSummary.overdue_count }} {{ t('dashboard.attention.reviewsOverdue') }}
          </div>
          <div v-if="exposureData.assets_with_critical_vulns > 0" class="alert-badge danger">
            {{ exposureData.assets_with_critical_vulns }} {{ t('dashboard.exposure.assetsWithCriticalVulns') }}
          </div>
        </div>
      </div>
    </div>
    <div v-else class="action-center">
      <div class="action-center-card success">
        <div class="action-center-content">
          <i class="pi pi-check-circle"></i>
          <span>{{ t('dashboard.messages.allSystemsOperational') }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useToast } from 'primevue/usetoast'
import { useTenantFeatures } from '../composables/useTenantFeatures'
import Button from 'primevue/button'
import DashboardCard from '../components/dashboard/DashboardCard.vue'
import SectionHeader from '../components/dashboard/SectionHeader.vue'
import RecentChangesList from '../components/dashboard/RecentChangesList.vue'
import api from '../api/api'
import { getRiskSeverity } from '../composables/useRiskLabels'

const { t } = useI18n()
const router = useRouter()
const toast = useToast()
const { isIec62443Enabled } = useTenantFeatures()

// Reactive data
const recalculatingRiskScores = ref(false)
const exposureData = ref({
  overall_exposure_score: 0,
  assets_at_risk: 0,
  critical_assets: 0,
  high_risk_vulnerabilities: 0,
  assets_with_critical_vulns: 0,
  missing_critical_dependencies: 0
})
const reviewsSummary = ref({ overdue_count: 0, due_count: 0 })
const dependenciesSummary = ref({ missing_dependencies_count: 0, critical_missing_count: 0 })
const complianceSummary = ref({
  total_zones: 0,
  non_compliant_zones: 0,
  partial_compliant_zones: 0,
  compliant_zones: 0,
  coverage_percentage: 0,
  sl_gap_summary: { zones_with_gap: 0, average_gap: 0, max_gap: 0 }
})
const totals = ref({ total_assets: 0, total_asset_types: 0, total_sites: 0, newly_added_assets: 0 })
const networkCounts = ref({ on_network: 0, standalone: 0, not_on_network: 0 })

// "Newly Added Assets" counts the assets created in the last 7 days
const NEW_ASSETS_DAYS = 7
// Show the exact number (the card would otherwise abbreviate 1364 as "1.4k")
const formatTotal = (n) => Number(n || 0).toLocaleString()
const recentChanges = ref([])
const loadingRecentChanges = ref(false)
const evidenceMissing = ref(0)

// Computed
const hasIssues = computed(() => {
  return (
    exposureData.value.assets_at_risk > 0 ||
    exposureData.value.critical_assets > 0 ||
    reviewsSummary.value.overdue_count > 0 ||
    exposureData.value.assets_with_critical_vulns > 0
  )
})

// Functions
const getExposureSeverity = getRiskSeverity

const getPostureScore = () => {
  const total = complianceSummary.value.total_zones || 1
  const compliant = complianceSummary.value.compliant_zones || 0
  return Math.round((compliant / total) * 10)
}

const getPostureSeverity = () => {
  const score = getPostureScore()
  if (score >= 8) return 'success'
  if (score >= 5) return 'warning'
  return 'danger'
}

const recalculateRiskScores = async () => {
  recalculatingRiskScores.value = true
  try {
    const response = await api.recalculateAllRiskScores()
    await loadDashboardData()
    toast.add({
      severity: 'success',
      summary: t('common.messages.success'),
      detail: response.data.message || 'Risk scores aggiornati con successo!',
      life: 3000
    })
  } catch (error) {
    console.error('Errore durante il ricalcolo dei risk score:', error)
    toast.add({
      severity: 'error',
      summary: t('common.messages.error'),
      detail: 'Error recalculating risk scores',
      life: 3000
    })
  } finally {
    recalculatingRiskScores.value = false
  }
}

// Which blocks have received their first response; a card shows a placeholder until its own data is in
const loaded = reactive({ stats: false, exposure: false, reviews: false, deps: false, compliance: false, evidence: false, changes: false })

// Each request fills its own block the moment it answers; the others keep loading. A failed request
// keeps what the block already shows and stops its placeholder.
const fill = (key, request, apply) =>
  request
    .then(res => apply(res.data))
    .catch(error => console.error(`Dashboard: ${key} failed`, error))
    .finally(() => { loaded[key] = true })

const loadDashboardData = () => {
  loadingRecentChanges.value = true
  const requests = [
    fill('stats', api.getDashboardStats({ new_assets_days: NEW_ASSETS_DAYS }), data => {
      totals.value = {
        total_assets: data.total_assets || 0,
        total_asset_types: data.total_asset_types || 0,
        total_sites: data.total_sites || 0,
        newly_added_assets: data.newly_added_assets || 0
      }
      networkCounts.value = { on_network: 0, standalone: 0, not_on_network: 0, ...(data.network_status_counts || {}) }
    }),
    fill('exposure', api.getExposureSummary(), data => { exposureData.value = data }),
    fill('reviews', api.getReviewsSummary(), data => { reviewsSummary.value = data }),
    fill('deps', api.getDependenciesSummary(), data => { dependenciesSummary.value = data }),
    fill('changes', api.getRecentChanges(10), data => { recentChanges.value = data })
      .finally(() => { loadingRecentChanges.value = false })
  ]
  if (isIec62443Enabled.value) {
    requests.push(
      fill('compliance', api.getComplianceSummary(), data => { complianceSummary.value = data }),
      fill('evidence', api.getEvidenceMissing(), data => { evidenceMissing.value = data.missing_evidence_count || 0 })
    )
  } else {
    loaded.compliance = true
    loaded.evidence = true
  }
  return Promise.allSettled(requests)
}

// Load data on mount
onMounted(async () => {
  await loadDashboardData()
})
</script>

<style scoped>
.dashboard {
  padding: 0;
}

.dashboard-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.75rem;
  background: white;
  padding: 1.1rem 1.5rem;
  border-radius: 14px;
  box-shadow: 0 1px 8px rgba(24, 54, 36, 0.08);
}

.header-content h1 {
  margin: 0 0 0.15rem 0;
  color: #174d2d;
  font-size: 1.5rem;
  font-weight: 600;
}

.welcome-text {
  margin: 0;
  color: #6b7a71;
  font-size: 0.9rem;
}

.quick-actions {
  display: flex;
  gap: 1rem;
}

.dashboard-section {
  margin-bottom: 2rem;
}

/* Totals strip right under the white header */
.dashboard-totals {
  margin-bottom: 1.5rem;
}

.cards-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 1.25rem;
}

.change-section {
  display: grid;
  grid-template-columns: 1fr;
  gap: 1.25rem;
  align-items: start;
}

.change-card {
  background: white;
  border-radius: 14px;
  padding: 1.25rem 1.5rem;
  box-shadow: 0 1px 8px rgba(24, 54, 36, 0.08);
}

/* "Recent Changes" and its subtitle share one line to save vertical space */
.change-card-header {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 0.2rem 0.75rem;
  margin-bottom: 0.5rem;
}

.change-card-header h3 {
  margin: 0;
  font-size: 1.15rem;
  font-weight: 600;
  color: #174d2d;
}

.change-card-subtitle {
  margin: 0;
  font-size: 0.82rem;
  color: #6b7a71;
}

.action-center {
  margin-top: 2rem;
}

.action-center-card {
  background: white;
  border-radius: 14px;
  padding: 1.25rem 1.5rem;
  box-shadow: 0 1px 8px rgba(24, 54, 36, 0.08);
}

.action-center-card.success {
  background: linear-gradient(135deg, #d4edda 0%, #c3e6cb 100%);
  border: 1px solid #c3e6cb;
}

.action-center-header {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 1rem;
}

.action-center-header i {
  font-size: 1.5rem;
  color: #1d6838;
}

.action-center-header h3 {
  margin: 0;
  font-size: 1.15rem;
  font-weight: 600;
  color: #174d2d;
}

.action-center-content {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.action-center-card.success .action-center-content {
  justify-content: center;
  align-items: center;
  gap: 0.5rem;
  color: #155724;
  font-weight: 600;
}

.action-center-card.success .action-center-content i {
  font-size: 1.5rem;
}

.alert-badge {
  padding: 0.5rem 1rem;
  border-radius: 0.5rem;
  font-weight: 600;
  font-size: 0.875rem;
}

.alert-badge.warning {
  background: #fff3cd;
  color: #856404;
  border: 1px solid #ffeaa7;
}

.alert-badge.danger {
  background: #f8d7da;
  color: #721c24;
  border: 1px solid #f5c6cb;
}

@media (max-width: 768px) {
  .dashboard {
    padding: 1rem;
  }
  
  .dashboard-header {
    flex-direction: column;
    gap: 1rem;
    text-align: center;
  }
  
  .quick-actions {
    justify-content: center;
  }
  
  .cards-grid {
    grid-template-columns: 1fr;
  }
  
  .change-section {
    grid-template-columns: 1fr;
  }
}
</style>
