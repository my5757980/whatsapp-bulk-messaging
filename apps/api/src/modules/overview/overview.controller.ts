import { Controller, Get, Query } from '@nestjs/common';
import { OverviewQuerySchema, type FirstSteps, type Overview, type OverviewQuery } from '@wbm/shared';
import { Require } from '../../common/auth/permissions.guard.js';
import { CurrentUser, type RequestUser } from '../../common/auth/request-user.js';
import { ZodValidationPipe } from '../../common/validation/zod.pipe.js';
import { FirstStepsService } from './first-steps.service.js';
import { OverviewService } from './overview.service.js';

/**
 * The home page (feature 012, US5, contracts/overview-api.openapi.yaml). GET /overview is open to every
 * signed-in member, with only the sections their role may see; the setup guide is for admins.
 */
@Controller('overview')
export class OverviewController {
  constructor(
    private readonly overviews: OverviewService,
    private readonly steps: FirstStepsService,
  ) {}

  @Get()
  overview(@CurrentUser() user: RequestUser, @Query(new ZodValidationPipe(OverviewQuerySchema)) query: OverviewQuery): Promise<Overview> {
    return this.overviews.overview({ id: user.id, role: user.role }, query.range);
  }

  @Get('first-steps')
  @Require('settings.manage')
  firstSteps(): Promise<FirstSteps> {
    return this.steps.firstSteps();
  }
}
