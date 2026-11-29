-- Feature 011 (installable mobile app): specs/011-mobile-app/data-model.md section 6. Additive only.

-- CreateEnum
CREATE TYPE "PushDeviceKind" AS ENUM ('BROWSER', 'APP');

-- AlterTable
ALTER TABLE "campaigns" ADD COLUMN     "started_in_app" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "chat_messages" ADD COLUMN     "client_id" UUID;

-- AlterTable
ALTER TABLE "notification_preferences" ADD COLUMN     "alert_assigned" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "alert_mention" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "alert_my_chat_message" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "alert_new_chat" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "alert_other_chat_message" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "alert_waiting" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "hide_message_text" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "push_devices" ADD COLUMN     "kind" "PushDeviceKind" NOT NULL DEFAULT 'BROWSER',
ADD COLUMN     "platform" VARCHAR(12);

-- CreateIndex
CREATE UNIQUE INDEX "chat_messages_conversation_id_client_id_key" ON "chat_messages"("conversation_id", "client_id");

