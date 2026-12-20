import { supabase } from "@/lib/supabase";
const fields =
  "full_name,phone,email,village,district,state,occupation,business_status,business_type";
export async function getProfile(id, columns = fields) {
  const { data, error } = await supabase
    .from("profiles")
    .select(columns)
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data;
}
export async function saveProfile(fields) {
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error) throw error;
  if (!user) return false;
  const result = await supabase.from("profiles").upsert({
    ...fields,
    id: user.id,
    phone: user.phone || null,
    email: user.email || null,
    updated_at: new Date().toISOString(),
  });
  if (result.error) throw result.error;
  return true;
}
