import { revalidatePath } from "next/cache";
import { getDb } from "@/lib/db";
import { isDemo, resetReviews } from "@/lib/demo";

export const dynamic = "force-dynamic";

// Called once a day by a Vercel cron job (see vercel.json). Vercel sends CRON_SECRET as a
// bearer token, so nobody else can reset the demo.
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!isDemo() || !secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "Not allowed" }, { status: 401 });
  }
  await resetReviews(await getDb());
  revalidatePath("/", "layout");
  return Response.json({ ok: true });
}
