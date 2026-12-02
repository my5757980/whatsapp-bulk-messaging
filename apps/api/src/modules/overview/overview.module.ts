import { Module } from '@nestjs/common';
import { InboxApiModule } from '../inbox/inbox.module.js';
import { PaymentsApiModule } from '../payments/payments.module.js';
import { FirstStepsService } from './first-steps.service.js';
import { OverviewController } from './overview.controller.js';
import { OverviewService } from './overview.service.js';

/** The home page's figures (feature 012, HTTP app only). The 009 report service comes from the global domain module. */
@Module({
  imports: [InboxApiModule, PaymentsApiModule],
  providers: [OverviewService, FirstStepsService],
  controllers: [OverviewController],
})
export class OverviewModule {}
