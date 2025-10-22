import { NextResponse } from "next/server";
import { mutateBodySchema } from "@/lib/validation";
import { updateStatus } from "@/data/seed";

export async function PATCH(
  _req: Request,
  { params }: { params: { id: string } }
) {
  const body = await _req.json().catch(() => null);
  const parsed = mutateBodySchema.safeParse(body ?? {});
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.flatten() },
      { status: 400 }
    );
  }
  const { action } = parsed.data;
  const map: Record<typeof action, "approved" | "rejected" | "flagged"> = {
    approve: "approved",
    reject: "rejected",
    flag: "flagged",
  } as const;
  const updated = updateStatus(params.id, map[action]);
  if (!updated)
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(updated);
}
