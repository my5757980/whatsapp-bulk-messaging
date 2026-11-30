import { z } from 'zod';
import { OVERVIEW_RANGES } from './overview.js';

/** GET /overview's query (feature 012): the last 7 days unless asked; anything else is a 422. */
export const OverviewQuerySchema = z.object({ range: z.enum(OVERVIEW_RANGES).default('7d') }).strict();
export type OverviewQuery = z.infer<typeof OverviewQuerySchema>;
