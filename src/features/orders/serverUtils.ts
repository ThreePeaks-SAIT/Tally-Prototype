import { createServerSupabaseClient } from "@/lib/supabase/server";
import { Vendor } from "./types";

const supabase = await createServerSupabaseClient();
export async function getVendors(): Promise<Vendor[]> {
  
  const { data, error } = await supabase
    .from("vendors")
    .select("id, name")
    .order("name");

  if (error) {
    throw new Error(`Failed to load vendors: ${error.message}`);
  }

  return data ?? [];
}

export async function getInventory() {
     const { data, error } = await supabase
    .from("inventory_overview")
    .select("item_id, item_number, description, pack_size, unit_size, vendor_id,  vendor_name, par_level, current_quantity, to_order, last_counted_at")
    .order("vendor_name");

  if (error) {
    throw new Error(`Failed to load inventory: ${error.message}`);
  }
  return data ?? [];
}

