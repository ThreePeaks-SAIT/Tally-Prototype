import { createServerSupabaseClient } from "@/lib/supabase/server";
import LowInventoryCard from "./LowInventoryCard";



export default async function StockWarning() {
    const supabase = await createServerSupabaseClient();
    const { data: inventoryItems, error } = await supabase
    .from("inventory_overview")
    .select(`
        item_id,
        description,
        vendor_name,
        par_level,
        current_quantity
    `)
        .order("description");
    if (error) {
    return <p className="py-4 px-4 text-center text-foreground text-xl">Failed to load inventory: {error.message}</p>;
}
    
    //filter out nulls, and items above par. Grab the first 5
    const lowItems = inventoryItems?.filter(
        (item) => item.current_quantity != null && item.par_level != null && item.current_quantity < (item.par_level / 2)
    )
    
    return <LowInventoryCard items={lowItems} />

}