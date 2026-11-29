import { Body, Controller, Get, Put } from '@nestjs/common';
import { DEFAULT_ALERT_PREFERENCES, type AlertPreferences } from '@wbm/shared';
import { z } from 'zod';
import { Require } from '../../../common/auth/permissions.guard.js';
import { CurrentUser, type RequestUser } from '../../../common/auth/request-user.js';
import { PrismaService } from '../../../common/prisma/prisma.service.js';
import { ZodValidationPipe } from '../../../common/validation/zod.pipe.js';

/** Any subset of the caller's preferences, at least one (feature 011 adds the alert kinds, R5). */
export const PreferencesSchema = z
  .strictObject({
    soundEnabled: z.boolean().optional(),
    alertNewChat: z.boolean().optional(),
    alertMyChatMessage: z.boolean().optional(),
    alertOtherChatMessage: z.boolean().optional(),
    alertWaiting: z.boolean().optional(),
    alertAssigned: z.boolean().optional(),
    alertMention: z.boolean().optional(),
    hideMessageText: z.boolean().optional(),
  })
  .refine((body) => Object.values(body).some((value) => value !== undefined), { message: 'Send at least one preference' });
type PreferencesPatch = z.infer<typeof PreferencesSchema>;

export interface NotificationPreferencesDto extends AlertPreferences {
  soundEnabled: boolean;
}

const DEFAULTS: NotificationPreferencesDto = { soundEnabled: true, ...DEFAULT_ALERT_PREFERENCES };

function toDto(row: NotificationPreferencesDto | null): NotificationPreferencesDto {
  if (!row) return { ...DEFAULTS };
  return {
    soundEnabled: row.soundEnabled,
    alertNewChat: row.alertNewChat,
    alertMyChatMessage: row.alertMyChatMessage,
    alertOtherChatMessage: row.alertOtherChatMessage,
    alertWaiting: row.alertWaiting,
    alertAssigned: row.alertAssigned,
    alertMention: row.alertMention,
    hideMessageText: row.hideMessageText,
  };
}

/** The caller's new-message sound (002 T086), alert kinds and hidden message text (011 FR-012); the row is created on first save. */
@Controller('me/notification-preferences')
export class NotificationPrefsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @Require('inbox.view')
  async get(@CurrentUser() user: RequestUser): Promise<NotificationPreferencesDto> {
    return toDto(await this.prisma.notificationPreference.findUnique({ where: { userId: user.id } }));
  }

  @Put()
  @Require('inbox.view')
  async put(@CurrentUser() user: RequestUser, @Body(new ZodValidationPipe(PreferencesSchema)) body: PreferencesPatch): Promise<NotificationPreferencesDto> {
    const patch = Object.fromEntries(Object.entries(body).filter(([, value]) => value !== undefined)) as Partial<NotificationPreferencesDto>;
    const row = await this.prisma.notificationPreference.upsert({
      where: { userId: user.id },
      create: { userId: user.id, ...patch },
      update: patch,
    });
    return toDto(row);
  }
}
