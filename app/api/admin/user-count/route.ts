import { NextResponse } from "next/server";
import { getAdminClient, getAuthenticatedUser } from "@/lib/server/membership";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const admin = getAdminClient();
  const { data: adminRecord, error: adminError } = await admin
    .from("admin_users")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (adminError || !adminRecord) {
    return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  }

  let count = 0;
  let page = 1;
  const perPage = 1000;

  while (true) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage });
    if (error) {
      return NextResponse.json({ error: "Could not retrieve registered users." }, { status: 500 });
    }
    count += data.users.length;
    if (data.users.length < perPage) break;
    page += 1;
  }

  return NextResponse.json({ count }, { headers: { "Cache-Control": "no-store" } });
}
