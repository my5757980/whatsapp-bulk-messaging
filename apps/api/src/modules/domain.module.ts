import { Global, Module } from '@nestjs/common';
import { ApiKeysController, ApiKeysService } from './api-keys/api-keys.service.js';
import { QueueDepthCollector } from '../common/metrics/queue-depth.collector.js';
import { AuditController } from './audit/audit.controller.js';
import { AudienceSnapshotService } from './campaigns/audience-snapshot.service.js';
import { AudienceUploadService } from './campaigns/audience-upload.service.js';
import { CampaignControlService } from './campaigns/campaign-control.service.js';
import { CampaignMessagesController } from './campaigns/campaign-messages.controller.js';
import { CampaignsController } from './campaigns/campaigns.controller.js';
import { CampaignsService } from './campaigns/campaigns.service.js';
import { DispatchScheduler } from './campaigns/dispatch-scheduler.js';
import { EstimateService } from './campaigns/estimate.service.js';
import { LaunchService } from './campaigns/launch.service.js';
import { MediaCheckService } from './campaigns/media-check.service.js';
import { RetargetService } from './campaigns/retarget.service.js';
import { ScheduleService } from './campaigns/schedule.service.js';
import { AttributesController } from './contacts/attributes.controller.js';
import { AudienceQueryBuilder } from './contacts/audience-query.builder.js';
import { AutoTagsController } from './contacts/auto-tags.controller.js';
import { GlobalAttributesController } from './settings/global-attributes.controller.js';
import { KeywordRepliesController, KeywordRepliesService } from './settings/keyword-replies.js';
import { DateAutomationsController } from './automations/date-automations.controller.js';
import { DateAutomationsService } from './automations/date-automations.service.js';
import { BusinessProfileController, ObaChecklistController } from './numbers/business-profile.controller.js';
import { BusinessProfileService } from './numbers/business-profile.service.js';
import { ObaChecklistService } from './numbers/oba-checklist.service.js';
import { GlobalAttributesService } from './settings/global-attributes.service.js';
import { AutoTagService } from './contacts/auto-tags.service.js';
import { BulkActionsController } from './contacts/bulk-actions.controller.js';
import { ContactsExportController } from './contacts/contacts-export.controller.js';
import { BulkActionsService } from './contacts/bulk-actions.service.js';
import { SegmentQueryBuilder } from './contacts/segment-query.builder.js';
import { SegmentsController } from './contacts/segments.controller.js';
import { SegmentsService } from './contacts/segments.service.js';
import { ConsentService } from './contacts/consent.service.js';
import { ContactsController } from './contacts/contacts.controller.js';
import { PhoneImportController, PhoneImportService } from './contacts/phone-import.service.js';
import { ContactsService } from './contacts/contacts.service.js';
import { ContactDeletionController } from './contacts/contact-deletion.controller.js';
import { ContactDeletionService } from './contacts/contact-deletion.service.js';
import { TagsController } from './contacts/tags.controller.js';
import { ImportsController } from './imports/imports.controller.js';
import { ImportsService } from './imports/imports.service.js';
import { MediaController } from './media/media.controller.js';
import { MediaService } from './media/media.service.js';
import { MetaResumableUpload } from './media/meta-resumable-upload.js';
import { NumbersController } from './numbers/numbers.controller.js';
import { NumbersService } from './numbers/numbers.service.js';
import { IdempotencyService } from './public-api/idempotency.service.js';
import { PublicApiService } from './public-api/public-api.service.js';
import { ApiCampaignTriggerService } from './integrations/api-campaigns/api-campaign-trigger.service.js';
import { IdempotentResponses } from './public-api/idempotent-responses.service.js';
import { PublicApiCampaignsController } from './public-api/public-api-campaigns.controller.js';
import { PublicContactsController } from './public-api/public-contacts.controller.js';
import { PublicContactsService } from './public-api/public-contacts.service.js';
import { PublicDripsController, PublicDripsService } from './public-api/public-drips.controller.js';
import { PublicMessagesController } from './public-api/public-messages.controller.js';
import { PublicTemplatesController } from './public-api/public-templates.controller.js';
import { RateCardController, RateCardService } from './rate-card/rate-card.controller.js';
import { ApiMessagesController } from './reports/api-messages.controller.js';
import { ReportsController } from './reports/export.controller.js';
import { ReportsService } from './reports/reports.service.js';
import { ConsentReportService } from './reports/consent-report.service.js';
import { OverviewReportService } from './reports/overview-report.service.js';
import { ReportsV2Controller } from './reports/reports-v2.controller.js';
import { TeamReportService } from './reports/team-report.service.js';
import { TemplatesSyncService } from './templates/templates-sync.service.js';
import { TemplatesController } from './templates/templates.controller.js';
import { TemplateSamplesController, TemplateSamplesService } from './templates/template-samples.controller.js';
import { TemplatesService } from './templates/templates.service.js';
import { InvitationsService } from './users/invitations.service.js';
import { MailerService } from './users/mailer.service.js';
import { InvitationsController, UsersController, UsersService } from './users/users.controller.js';

/** Domain services shared by the HTTP app and the worker (no controllers, no processors). */
@Global()
@Module({
  providers: [
    NumbersService,
    TemplatesSyncService,
    MediaService,
    ConsentService,
    ContactDeletionService,
    CampaignsService,
    AudienceSnapshotService,
    AudienceUploadService,
    EstimateService,
    LaunchService,
    MediaCheckService,
    CampaignControlService,
    DispatchScheduler,
    AudienceQueryBuilder,
    ContactsService,
    ImportsService,
    MetaResumableUpload,
    TemplatesService,
    TemplateSamplesService,
    ScheduleService,
    RateCardService,
    ReportsService,
    OverviewReportService,
    TeamReportService,
    ConsentReportService,
    RetargetService,
    ApiKeysService,
    IdempotencyService,
    IdempotentResponses,
    PublicApiService,
    QueueDepthCollector,
    // Feature 010: segments, bulk actions, automatic tags and global attributes.
    SegmentQueryBuilder,
    SegmentsService,
    BulkActionsService,
    AutoTagService,
    GlobalAttributesService,
    KeywordRepliesService,
    DateAutomationsService,
    BusinessProfileService,
    ObaChecklistService,
  ],
  exports: [
    NumbersService,
    TemplatesSyncService,
    MediaService,
    ConsentService,
    ContactDeletionService,
    CampaignsService,
    AudienceSnapshotService,
    AudienceUploadService,
    EstimateService,
    LaunchService,
    MediaCheckService,
    CampaignControlService,
    DispatchScheduler,
    AudienceQueryBuilder,
    ContactsService,
    ImportsService,
    MetaResumableUpload,
    TemplatesService,
    TemplateSamplesService,
    ScheduleService,
    RateCardService,
    ReportsService,
    OverviewReportService,
    TeamReportService,
    ConsentReportService,
    RetargetService,
    ApiKeysService,
    IdempotencyService,
    IdempotentResponses,
    PublicApiService,
    SegmentQueryBuilder,
    SegmentsService,
    BulkActionsService,
    AutoTagService,
    GlobalAttributesService,
    KeywordRepliesService,
    DateAutomationsService,
    BusinessProfileService,
    ObaChecklistService,
  ],
})
export class DomainModule {}

/** HTTP endpoints for numbers, templates, media, campaigns, imports and contact deletion (US1). */
@Module({
  imports: [DomainModule],
  // Team management needs AuthService, which only the HTTP app loads; keeping these out of
  // DomainModule lets the worker boot without the auth module.
  providers: [MailerService, InvitationsService, UsersService, PublicContactsService, PublicDripsService, ApiCampaignTriggerService, PhoneImportService],
  controllers: [
    NumbersController,
    TemplatesController,
    // Feature 009: the sample template library.
    TemplateSamplesController,
    MediaController,
    CampaignsController,
    CampaignMessagesController,
    ImportsController,
    ContactDeletionController,
    // Feature 010: before ContactsController, whose GET /contacts/:id would catch these paths.
    BulkActionsController,
    ContactsExportController,
    // Feature 011: phone contacts into contacts.
    PhoneImportController,
    ContactsController,
    SegmentsController,
    AutoTagsController,
    GlobalAttributesController,
    KeywordRepliesController,
    DateAutomationsController,
    BusinessProfileController,
    ObaChecklistController,
    TagsController,
    AttributesController,
    RateCardController,
    ReportsController,
    // Feature 009: overview, team member and opt-in reports.
    ReportsV2Controller,
    UsersController,
    InvitationsController,
    AuditController,
    ApiKeysController,
    PublicMessagesController,
    PublicTemplatesController,
    PublicContactsController,
    PublicDripsController,
    PublicApiCampaignsController,
    ApiMessagesController,
  ],
})
export class ApiFeaturesModule {}
