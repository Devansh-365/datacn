import type { ComponentMeta } from "../types"
import { meta as m_json_viewer } from "./json-viewer"
import { meta as m_dataset_diff } from "./dataset-diff"
import { meta as m_dataset_table } from "./dataset-table"
import { meta as m_input_schema_form } from "./input-schema-form"
import { meta as m_cron_builder } from "./cron-builder"
import { meta as m_timeline } from "./timeline"
import { meta as m_log_viewer } from "./log-viewer"
import { meta as m_source_vs_extracted } from "./source-vs-extracted"
import { meta as m_crawl_progress } from "./crawl-progress"
import { meta as m_run_status_badge } from "./run-status-badge"
import { meta as m_runs_table } from "./runs-table"
import { meta as m_credit_meter } from "./credit-meter"
import { meta as m_cost_breakdown } from "./cost-breakdown"
import { meta as m_url_list_input } from "./url-list-input"
import { meta as m_export_menu } from "./export-menu"
import { meta as m_change_feed } from "./change-feed"
import { meta as m_field_health } from "./field-health"
import { meta as m_alert_rules } from "./alert-rules"
import { meta as m_webhook_deliveries } from "./webhook-deliveries"
import { meta as m_proxy_health } from "./proxy-health"
import { meta as m_results_map } from "./results-map"
import { meta as m_agent_trace } from "./agent-trace"

export const components: ComponentMeta[] = [m_json_viewer, m_dataset_diff, m_dataset_table, m_input_schema_form, m_cron_builder, m_timeline, m_log_viewer, m_source_vs_extracted, m_crawl_progress, m_run_status_badge, m_runs_table, m_credit_meter, m_cost_breakdown, m_export_menu, m_url_list_input, m_change_feed, m_field_health, m_alert_rules, m_webhook_deliveries, m_proxy_health, m_results_map, m_agent_trace]

export function getComponent(slug: string) {
  return components.find((c) => c.slug === slug)
}

export const liveComponents = () => components.filter((c) => c.status === "live")
