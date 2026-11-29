import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// T194: ops/alerts.yml covers the R19 alerts and only uses metrics the code exports.
// (Rule syntax is checked by `promtool check rules` in CI.)
const HERE = path.dirname(fileURLToPath(import.meta.url));
// Windows checkouts may have CRLF line endings; the rules are matched on LF.
const ALERTS = readFileSync(path.resolve(HERE, '../../../../ops/alerts.yml'), 'utf8').replace(/\r\n/g, '\n');
const METRICS_SOURCE = readFileSync(path.resolve(HERE, '../../src/common/metrics/metrics.service.ts'), 'utf8');

/** The rule block of one alert: from its `- alert:` line to the next one. */
function rule(name: string): string {
  const start = ALERTS.indexOf(`- alert: ${name}\n`);
  expect(start, `alert ${name} is missing`).toBeGreaterThanOrEqual(0);
  const next = ALERTS.indexOf('- alert:', start + 1);
  return ALERTS.slice(start, next < 0 ? undefined : next);
}

describe('alert rules', () => {
  it('only reference metrics defined in MetricsService', () => {
    const defined = new Set([...METRICS_SOURCE.matchAll(/name: '(wbm_[a-z_]+)'/g)].map((m) => m[1]));
    const used = new Set([...ALERTS.matchAll(/\b(wbm_[a-z_]+)\b/g)].map((m) => m[1]!.replace(/_(bucket|count|sum)$/, '')));
    expect(used.size).toBeGreaterThan(0);
    for (const metric of used) expect(defined, `${metric} is not exported`).toContain(metric);
  });

  it('cover failure rate, stuck queues, webhook lag and missing webhooks', () => {
    expect(rule('WbmHighFailureRate')).toMatch(/\[10m\][\s\S]*> 0\.05/);
    expect(rule('WbmQueueNotDraining')).toMatch(/wbm_queue_depth[\s\S]*\[5m\]/);
    expect(rule('WbmSendQueueStalled')).toMatch(/wbm_queue_depth\{queue=~"send-\.\+"\}\[5m\]/);
    expect(rule('WbmWebhookLagHigh')).toMatch(/histogram_quantile\(0\.95[\s\S]*> 60/);
    expect(rule('WbmNoWebhooksWhileRunning')).toMatch(/wbm_campaigns_running\[15m\][\s\S]*wbm_webhook_lag_seconds_count\[15m\]/);
  });

  it('warn when live chat media downloads fail (002 T099)', () => {
    expect(rule('WbmInboundMediaFailing')).toMatch(/wbm_inbound_media_failures_total\[15m\][\s\S]*wbm_inbox_messages_total[\s\S]*> 0\.10/);
  });

  it('warn when chatbot flow API calls fail (003 T082)', () => {
    expect(rule('WbmFlowApiFailing')).toMatch(/wbm_flow_api_calls_total\{outcome!="success"\}\[15m\][\s\S]*> 0\.20[\s\S]*>= 20/);
  });

  it('warn when AI turns fail (004 T104): over 20% of the turns that called the model, at least 10, in 15 minutes', () => {
    expect(rule('WbmAiFailing')).toMatch(/wbm_ai_turns_total\{result="failed"\}\[15m\][\s\S]*wbm_ai_turns_total\{result=~"[^"]*failed[^"]*"\}\[15m\][\s\S]*> 0\.20[\s\S]*>= 10/);
  });

  it('warn when drips run late (005 T060): due lag p95 over 5 minutes for 15 minutes', () => {
    expect(rule('WbmDripLagging')).toMatch(/histogram_quantile\(0\.95[\s\S]*wbm_drip_due_lag_seconds_bucket[\s\S]*> 300\n\s*for: 15m/);
  });

  it('warn about a webhook backlog and failing store events (006 T085)', () => {
    expect(rule('WbmWebhookBacklog')).toMatch(/max\(wbm_webhook_backlog\) > 0\n\s*for: 15m/);
    expect(rule('WbmStoreEventsFailing')).toMatch(/wbm_store_events_total\{result="failed"\}\[15m\][\s\S]*> 0\.20[\s\S]*>= 10/);
  });

  it('warn when most reads from Meta\'s ads API fail for 30 minutes (007 T067)', () => {
    expect(rule('WbmAdsSyncFailing')).toMatch(/wbm_ads_sync_total\{result="failed"\}\[30m\][\s\S]*> 0\.50[\s\S]*for: 30m/);
  });

  it('warn when payment links fail or Stripe notifications are missing (008 T091)', () => {
    expect(rule('WbmPaymentLinksFailing')).toMatch(/wbm_payment_links_total\{result="failed"\}\[15m\][\s\S]*> 0\.50[\s\S]*>= 4/);
    expect(rule('WbmPaymentNotificationsMissing')).toMatch(/wbm_payment_events_total\{source="RECONCILE"[\s\S]*wbm_payment_events_total\{source="WEBHOOK"\}\[24h\]\)\) == 0[\s\S]*wbm_payment_links_total/);
  });

  it('warn when one-time codes fail or are slow (009 T090)', () => {
    expect(rule('WbmOtpFailing')).toMatch(/wbm_otp_sends_total\{result="failed"\}\[15m\][\s\S]*> 0\.20[\s\S]*>= 10/);
    expect(rule('WbmOtpSlow')).toMatch(/histogram_quantile\(0\.95[\s\S]*wbm_otp_send_seconds_bucket\[10m\][\s\S]*> 5[\s\S]*for: 10m/);
  });

  it('warn when phone alerts fail (011 T061): over 20% of push alerts, at least 20, in 15 minutes', () => {
    expect(rule('WbmPushFailing')).toMatch(/wbm_push_alerts_total\{result="failed"\}\[15m\][\s\S]*> 0\.20[\s\S]*>= 20[\s\S]*for: 5m/);
  });

  it('warn when date automations fall behind or sign-in codes keep failing (010 T083)', () => {
    expect(rule('WbmDateAutomationBehind')).toMatch(/max\(wbm_date_automation_behind\) > 0[\s\S]*for: 10m/);
    expect(rule('WbmSecondStepFailures')).toMatch(/wbm_login_second_step_total\{result="failed"\}\[15m\]\)\) > 30/);
  });

  it('give every alert a severity and a summary', () => {
    const names = [...ALERTS.matchAll(/- alert: (\w+)/g)].map((m) => m[1]!);
    expect(names.length).toBeGreaterThanOrEqual(5);
    for (const name of names) {
      expect(rule(name)).toMatch(/severity: (critical|warning)/);
      expect(rule(name)).toMatch(/summary: /);
    }
  });
});
