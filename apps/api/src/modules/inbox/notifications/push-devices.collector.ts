import { Injectable, type OnModuleInit } from '@nestjs/common';
import { MetricsService } from '../../../common/metrics/metrics.service.js';
import { PrismaService } from '../../../common/prisma/prisma.service.js';

/**
 * Fills `wbm_push_devices{kind}` at scrape time (feature 011, research R11): how many alert devices are
 * the installed app and how many are browsers. The api and the worker both run it.
 */
@Injectable()
export class PushDevicesCollector implements OnModuleInit {
  constructor(
    private readonly metrics: MetricsService,
    private readonly prisma: PrismaService,
  ) {}

  onModuleInit(): void {
    this.metrics.onScrape(() => this.collect());
  }

  async collect(): Promise<void> {
    const rows = await this.prisma.pushDevice.groupBy({ by: ['kind'], _count: { _all: true } });
    for (const kind of ['APP', 'BROWSER'] as const) {
      this.metrics.pushDevices.set({ kind }, rows.find((r) => r.kind === kind)?._count._all ?? 0);
    }
  }
}
