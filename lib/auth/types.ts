export type Plan = "free" | "pro" | "team";

export interface Identity {
  userId: string;
  email: string;
  name: string;
  picture?: string | null;
  plan: Plan;
  demo: boolean;
}

export function planAtLeast(plan: Plan, required: Plan): boolean {
  const order: Record<Plan, number> = { free: 0, pro: 1, team: 2 };
  return order[plan] >= order[required];
}
