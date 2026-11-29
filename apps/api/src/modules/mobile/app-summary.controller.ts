import { Controller, Get, Query } from '@nestjs/common';
import { z } from 'zod';
import { Require } from '../../common/auth/permissions.guard.js';
import { CurrentUser, type RequestUser } from '../../common/auth/request-user.js';
import { ZodValidationPipe } from '../../common/validation/zod.pipe.js';
import { AppSummaryService, type AppSummaryDto } from './app-summary.service.js';

const SummaryQuerySchema = z.object({ range: z.enum(['today', '7d']).default('today') });

/** GET /app/summary: the phone app's quick views (feature 011, US5). Sections follow the caller's permissions. */
@Controller('app')
export class AppSummaryController {
  constructor(private readonly summaries: AppSummaryService) {}

  @Get('summary')
  @Require('campaigns.view')
  summary(@CurrentUser() user: RequestUser, @Query(new ZodValidationPipe(SummaryQuerySchema)) query: z.infer<typeof SummaryQuerySchema>): Promise<AppSummaryDto> {
    return this.summaries.summary(user.role, query.range);
  }
}
