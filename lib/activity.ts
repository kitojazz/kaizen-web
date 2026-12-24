import { getPool } from "@/lib/db";

export type ActivityInput = {
  actorId?: string | null;
  actorName: string;
  actorEmail: string;
  section: string;
  action: string;
  target?: string;
};

export async function logActivity(input: ActivityInput): Promise<void> {
  try {
    await getPool().query(
      `INSERT INTO activity_logs
        (user_id, actor_name, actor_email, section, action, target, created_at)
       VALUES (?, ?, ?, ?, ?, ?, UTC_TIMESTAMP(3))`,
      [
        input.actorId ?? null,
        input.actorName.slice(0, 160),
        input.actorEmail.slice(0, 180),
        input.section.slice(0, 80),
        input.action.slice(0, 80),
        (input.target ?? "").slice(0, 180),
      ],
    );
  } catch (error) {
    console.error("[activity] no se pudo registrar:", error);
  }
}
