-- Destructive: back up consultation and agent records before deploying.
BEGIN;
DROP TABLE "AgentMemoryMessage", "AgentMemoryError", "AgentMemoryWrite", "AgentMemorySession";
DROP TABLE "AgentInteraction", "Screening", "Chat";
DROP TYPE "InteractionStatus", "UrgencyLevel", "ScreeningStatus";
COMMIT;
