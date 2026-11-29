import { Module } from '@nestjs/common';
import { AdsApiModule } from '../ads/ads.module.js';
import { GrowthApiModule } from '../growth/growth.module.js';
import { AppSummaryController } from './app-summary.controller.js';
import { AppSummaryService } from './app-summary.service.js';

/** The phone app's own endpoints (feature 011, HTTP app only). Campaigns and reports come from the global domain module. */
@Module({
  imports: [AdsApiModule, GrowthApiModule],
  providers: [AppSummaryService],
  controllers: [AppSummaryController],
})
export class MobileModule {}
