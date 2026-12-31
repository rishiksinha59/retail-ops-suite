import { PageHeader } from '@/components/shared/PageHeader';
import { AssistantChat } from '@/components/assistant/AssistantChat';
import { requirePageAuth } from '@/lib/auth/session';
import { getConfiguredModelId } from '@/services/assistant/model-policy';
import { listAiUsageLogs } from '@/services/assistant/usage-logger';

export const dynamic = 'force-dynamic';

export default async function AssistantPage() {
  const ctx = await requirePageAuth('assistant:query');
  const initialLogs = await listAiUsageLogs(ctx, 15);
  const hasApiKey = Boolean(process.env.OPENROUTER_API_KEY?.trim());
  const configuredModel = getConfiguredModelId();

  return (
    <div>
      <PageHeader
        eyebrow={`AI Assistant · ${ctx.user.tenantName}`}
        title="Operations AI Assistant"
        description="Streaming OpenRouter assistant (verified zero-cost models only) backed by allowlisted MongoDB analytics queries and deterministic DB fallback."
      />

      <AssistantChat
        hasApiKey={hasApiKey}
        configuredModel={configuredModel}
        tenantName={ctx.user.tenantName}
        initialLogs={initialLogs}
      />
    </div>
  );
}
