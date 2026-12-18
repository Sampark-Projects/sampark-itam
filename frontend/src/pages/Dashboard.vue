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

    <!-- Top: summary rail (inventory, network) + risk cards, asset types and today's attention list -->
    <div class="db-top">
      <div class="db-rail">
        <div class="db-card">
          <h3 class="db-card-title">{{ t('dashboard.inventory.title') }}</h3>
          <router-link to="/assets" class="db-row db-link">
            <span><i class="pi pi-box db-ic-info"></i>{{ t('dashboard.totals.totalAssets') }}</span><b class="db-big"><span v-if="!loaded.stats" class="db-shimmer" aria-busy="true"></span><template v-else>{{ formatTotal(totals.total_assets) }}</template></b>
          </router-link>
          <router-link to="/asset-types" class="db-row db-link">
            <span><i class="pi pi-tags db-ic-info"></i>{{ t('dashboard.totals.assetTypes') }}</span><b class="db-big"><span v-if="!loaded.stats" class="db-shimmer" aria-busy="true"></span><template v-else>{{ formatTotal(totals.total_asset_types) }}</template></b>
          </router-link>
          <router-link to="/sites" class="db-row db-link">
            <span><i class="pi pi-building db-ic-info"></i>{{ t('dashboard.totals.totalSites') }}</span><b class="db-big"><span v-if="!loaded.stats" class="db-shimmer" aria-busy="true"></span><template v-else>{{ formatTotal(totals.total_sites) }}</template></b>
          </router-link>
          <router-link to="/assets?sort=created_at&order=desc" class="db-row db-link">
            <span><i class="pi pi-plus-circle db-ic-info"></i>{{ t('dashboard.inventory.newInDays', { days: NEW_ASSETS_DAYS }) }}</span><b class="db-big"><span v-if="!loaded.stats" class="db-shimmer" aria-busy="true"></span><template v-else>{{ formatTotal(totals.newly_added_assets) }}</template></b>
          </router-link>
        </div>
        <div class="db-card db-grow">
          <h3 class="db-card-title">{{ t('dashboard.network.title') }} <small v-if="loaded.stats">{{ t('dashboard.network.devices', { count: networkTotal }) }}</small></h3>
          <div class="db-stack">
            <div v-for="n in networkRows" :key="n.key" :style="{ width: networkTotal ? (n.count / networkTotal * 100) + '%' : 0, background: n.color }"></div>
          </div>
          <router-link v-for="n in networkRows" :key="n.key" :to="'/assets?network_status=' + n.key" class="db-row db-link">
            <span><i class="db-dot" :style="{ background: n.color }"></i>{{ t('assets.networkStatus.' + n.key) }}</span>
            <span v-if="!loaded.stats" class="db-shimmer" aria-busy="true"></span>
            <span v-else class="db-tag" :class="'db-tag-' + n.tone">{{ n.count }}</span>
          </router-link>
        </div>
      </div>

      <div class="db-main">
        <div class="db-kpis">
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
            icon="pi pi-shield"
            severity="danger"
            click-action="/assets?has_critical_vulns=true"
          />
        </div>
        <div class="db-pair">
          <div class="db-card db-flex">
            <h3 class="db-card-title"><span><i class="pi pi-tags db-ic-brand"></i>{{ t('dashboard.types.title') }}</span><small v-if="loaded.stats">{{ t('dashboard.types.top', { count: topTypes.length }) }}</small></h3>
            <div v-if="!loaded.stats" class="db-spread" aria-busy="true">
              <div v-for="i in 5" :key="i" class="db-bar-row"><span class="db-shimmer db-shimmer-label"></span><span class="db-shimmer db-shimmer-bar"></span></div>
            </div>
            <div v-else class="db-spread">
              <router-link v-for="ty in topTypes" :key="ty.type_id" :to="'/assets?asset_type_id=' + ty.type_id" class="db-bar-row">
                <span class="db-bar-label">{{ ty.name }}</span>
                <span class="db-bar"><span :style="{ width: (ty.asset_count / topTypeMax * 100) + '%' }"></span></span>
                <b>{{ ty.asset_count }}</b>
              </router-link>
              <div v-if="loaded.stats && !topTypes.length" class="db-empty">{{ t('dashboard.types.empty') }}</div>
            </div>
          </div>
          <div class="db-card db-flex">
            <h3 class="db-card-title"><span><i class="pi pi-bell db-ic-warn"></i>{{ t('dashboard.attention.title') }}</span><small>{{ t('dashboard.attention.description') }}</small></h3>
            <div class="db-spread">
              <router-link v-for="a in attentionRows" :key="a.key" :to="a.to" class="db-row db-link db-att">
                <span class="db-att-label">
                  <span class="db-att-ic" :class="a.value > 0 ? 'warn' : 'ok'"><i :class="'pi ' + a.icon"></i></span>
                  <span><b>{{ a.label }}</b><small>{{ a.subtitle }}</small></span>
                </span>
                <span class="db-tag" :class="a.value > 0 ? 'db-tag-a' : 'db-tag-g'">{{ a.value }}</span>
              </router-link>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Am I defensible? (IEC 62443 module only), full width -->
    <div v-if="isIec62443Enabled" class="db-card">
      <h3 class="db-card-title"><span><i class="pi pi-verified db-ic-brand"></i>{{ t('dashboard.posture.title') }}</span><small>{{ t('dashboard.posture.description') }}</small></h3>
      <div class="db-kpis">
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

    <!-- Recent changes (from the left edge) + alerts -->
    <div class="db-bottom">
      <div class="db-card db-recent">
        <h3 class="db-card-title"><span><i class="pi pi-history db-ic-brand"></i>{{ t('dashboard.change.recentChanges') }}</span><small>{{ t('dashboard.change.recentChangesSubtitle') }}</small></h3>
        <RecentChangesList :changes="recentChanges" :loading="loadingRecentChanges" />
      </div>
      <div class="db-card">
        <h3 class="db-card-title"><span><i class="pi pi-bell db-ic-danger"></i>{{ t('dashboard.alerts') }}</span><small v-if="alertRows.length">{{ t('dashboard.alertsOpen', { count: alertRows.length }) }}</small></h3>
        <router-link v-for="a in alertRows" :key="a.key" :to="a.to" class="db-alert" :class="a.tone">
          <i :class="'pi ' + a.icon"></i><b>{{ a.text }}</b>
        </router-link>
        <div v-if="!alertRows.length" class="db-alert ok"><i class="pi pi-check-circle"></i><b>{{ t('dashboard.messages.allSystemsOperational') }}</b></div>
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
const typeStats = ref([])
// colours match the network tags on the asset detail page
const networkRows = computed(() => [
  { key: 'on_network', count: networkCounts.value.on_network || 0, color: '#23a26d', tone: 'g' },
  { key: 'standalone', count: networkCounts.value.standalone || 0, color: '#8a978f', tone: 'y' },
  { key: 'not_on_network', count: networkCounts.value.not_on_network || 0, color: '#d19a00', tone: 'a' }
])
const networkTotal = computed(() => networkRows.value.reduce((sum, n) => sum + n.count, 0))
// the eight asset types with the most assets
const topTypes = computed(() => [...typeStats.value].filter(ty => ty.asset_count > 0).sort((a, b) => b.asset_count - a.asset_count).slice(0, 8))
const topTypeMax = computed(() => Math.max(1, ...topTypes.value.map(ty => ty.asset_count)))
const attentionRows = computed(() => [
  { key: 'reviews', icon: 'pi-calendar-times', label: t('dashboard.attention.reviewsOverdue'), subtitle: t('dashboard.attention.reviewsOverdueSubtitle'), value: reviewsSummary.value.overdue_count || 0, to: '/asset-reviews?status=overdue' },
  isIec62443Enabled.value && { key: 'gaps', icon: 'pi-times-circle', label: t('dashboard.attention.complianceGaps'), subtitle: t('dashboard.attention.complianceGapsSubtitle'), value: (complianceSummary.value.non_compliant_zones || 0) + (complianceSummary.value.partial_compliant_zones || 0), to: '/compliance' },
  { key: 'deps', icon: 'pi-share-alt', label: t('dashboard.attention.missingDependencies'), subtitle: t('dashboard.attention.missingDependenciesSubtitle'), value: dependenciesSummary.value.missing_dependencies_count || 0, to: '/assets' },
  isIec62443Enabled.value && { key: 'evidence', icon: 'pi-file', label: t('dashboard.attention.evidenceMissing'), subtitle: t('dashboard.attention.evidenceMissingSubtitle'), value: evidenceMissing.value || 0, to: '/compliance' }
].filter(Boolean))
const alertRows = computed(() => [
  { key: 'risk', tone: 'warn', icon: 'pi-exclamation-triangle', value: exposureData.value.assets_at_risk, label: t('dashboard.exposure.assetsAtRisk'), to: '/assets?risk_score_min=5' },
  { key: 'critical', tone: 'danger', icon: 'pi-exclamation-circle', value: exposureData.value.critical_assets, label: t('dashboard.exposure.criticalAssets'), to: '/assets?business_criticality=critical,high' },
  { key: 'reviews', tone: 'warn', icon: 'pi-calendar-times', value: reviewsSummary.value.overdue_count, label: t('dashboard.attention.reviewsOverdue'), to: '/asset-reviews?status=overdue' },
  { key: 'vulns', tone: 'danger', icon: 'pi-shield', value: exposureData.value.assets_with_critical_vulns, label: t('dashboard.exposure.assetsWithCriticalVulns'), to: '/assets?has_critical_vulns=true' }
].filter(a => a.value > 0).map(a => ({ ...a, text: a.value + ' ' + a.label })))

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
      typeStats.value = data.type_stats || []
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
.db-top { display: grid; grid-template-columns: 260px minmax(0, 1fr); gap: 1rem; align-items: stretch; margin-bottom: 1rem; }
.db-rail { display: grid; grid-template-rows: auto 1fr; gap: 1rem; }
.db-main { display: grid; grid-template-rows: auto 1fr; gap: 1rem; min-width: 0; }
.db-kpis { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 1rem; }
.db-pair { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem; align-items: stretch; }
.db-bottom { display: grid; grid-template-columns: 2fr 1fr; gap: 1rem; margin-top: 1rem; }
/* same shimmer as the value of a KPI card while it loads */
.db-shimmer { display: inline-block; width: 2.4rem; height: 1.2rem; border-radius: 6px; background: linear-gradient(90deg, #e8eeea 25%, #f4f7f5 50%, #e8eeea 75%); background-size: 200% 100%; animation: db-shimmer 1.2s ease-in-out infinite; }
.db-shimmer-label { width: 6rem; height: 0.9rem; }
.db-shimmer-bar { width: 100%; height: 0.6rem; }
@keyframes db-shimmer { from { background-position: 200% 0; } to { background-position: -200% 0; } }
.db-card { background: #fff; border: 1px solid #e3e9e5; border-radius: 12px; padding: 1rem 1.1rem; min-width: 0; }
.db-flex { display: flex; flex-direction: column; }
.db-spread { flex: 1; display: flex; flex-direction: column; justify-content: space-around; }
.db-card-title { margin: 0 0 0.75rem; font-size: 0.95rem; font-weight: 700; display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; color: #1f2a24; }
.db-card-title > span { display: inline-flex; align-items: center; gap: 0.5rem; }
.db-card-title small { font-weight: 400; color: #6b7a71; font-size: 0.78rem; }
.db-row { display: flex; justify-content: space-between; align-items: center; padding: 0.5rem 0; border-bottom: 1px solid #eef2ef; color: #33413a; text-decoration: none; }
.db-row:last-child { border-bottom: 0; }
.db-row > span:first-child { display: inline-flex; align-items: center; gap: 0.5rem; }
.db-link:hover { background: #f6f9f7; }
.db-big { font-size: 1.15rem; }
.db-ic-info { color: #5b5bd6; } .db-ic-brand { color: var(--sk-primary); } .db-ic-warn { color: #d19a00; } .db-ic-danger { color: #e5484d; }
.db-dot { width: 9px; height: 9px; border-radius: 50%; display: inline-block; }
.db-stack { display: flex; height: 10px; border-radius: 6px; overflow: hidden; background: #eef2ef; margin-bottom: 0.4rem; }
.db-tag { border-radius: 6px; padding: 1px 8px; font-size: 0.78rem; font-weight: 600; }
.db-tag-g { background: #edf9f2; color: #1b7a52; } .db-tag-a { background: #fbf3d6; color: #8a6300; } .db-tag-y { background: #eef0ef; color: #55615a; }
.db-bar-row { display: grid; grid-template-columns: 130px 1fr 28px; gap: 0.6rem; align-items: center; color: #33413a; text-decoration: none; font-size: 0.85rem; }
.db-bar-label { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.db-bar { height: 8px; background: #eef2ef; border-radius: 5px; overflow: hidden; }
.db-bar > span { display: block; height: 100%; background: var(--sk-primary); border-radius: 5px; }
.db-bar-row b { text-align: right; }
.db-att-label { display: inline-flex; align-items: center; gap: 0.7rem; }
.db-att-label small { display: block; color: #6b7a71; font-size: 0.74rem; font-weight: 400; }
.db-att-ic { width: 28px; height: 28px; border-radius: 7px; display: inline-flex; align-items: center; justify-content: center; }
.db-att-ic.ok { background: #edf9f2; color: #23a26d; } .db-att-ic.warn { background: #fbf8e3; color: #d19a00; }
.db-alert { display: flex; align-items: center; gap: 0.6rem; padding: 0.65rem 0.8rem; border-radius: 8px; margin-bottom: 0.5rem; text-decoration: none; }
.db-alert.warn { background: #fbf3d6; color: #8a6300; } .db-alert.danger { background: #fdecea; color: #c23b3f; } .db-alert.ok { background: #edf9f2; color: #1b7a52; }
/* the dashboard shows 5 recent changes before scrolling, so the card has no empty space under the list */
.db-recent :deep(.changes-scroll) { max-height: 12rem; }
.db-empty { color: #6b7a71; text-align: center; }
@media (max-width: 1100px) { .db-top, .db-bottom { grid-template-columns: 1fr; } .db-kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 700px) { .db-pair, .db-kpis { grid-template-columns: 1fr; } }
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
