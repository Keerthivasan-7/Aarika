import {
  conversationRepairResponse,
  type RepairInteraction,
  type RepairStyle,
} from "../../../../packages/contracts";

const fallback: Record<RepairInteraction, RepairStyle> = {
  open_reply: "one_detail",
  confirmation: "one_detail",
  choice: "use_choices",
};
export async function clarificationStyle(
  interaction: RepairInteraction,
  enabled: boolean,
): Promise<RepairStyle> {
  if (enabled) {
    try {
      const response = await fetch("/api/v1/conversation/repair", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ interaction }),
        signal: AbortSignal.timeout(3000),
      });
      if (response.ok)
        return conversationRepairResponse.parse(await response.json()).style;
    } catch {
      // The same consultation can continue with a local clarification.
    }
  }
  return fallback[interaction];
}
