import { createServerSupabaseClient } from "@/lib/supabase/server";
import { QueryData } from "@supabase/supabase-js";
import { TableItem } from "@/features/inventory/components/inventory-page";

export default async function StockWarning() {
    const supabase = await createServerSupabaseClient();
    let inventoryQuery = supabase
  .from("inventory_overview")
  .select(`
    item_id,
    description,
    pack_size,
    unit_size,
    vendor_name,
    par_level,
    current_quantity,
    to_order,
    last_counted_at
  `)
  .order("description");
    


type Props = {
  items: TableItem[];
};

return (
    <article className="min-w-0 w-full bg-surface border border-border rounded-md p-4 sm:p-5 flex flex-col mt-6 sm:mt-10">

      {/* Header */}
      <h3 className="text-title-sm font-semibold text-foreground">
        Low Inventory:
      </h3>

      <hr className="my-4 border-border" />

      {/* Table */}
      <div className="overflow-x-auto w-full">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="text-body-sm text-foreground-muted border-b border-border">
              <th className="py-3 pr-4 font-medium">Item</th>
              <th className="py-3 px-4 font-medium text-center">Par</th>
              <th className="py-3 px-4 font-medium text-center">Current Level</th>
              <th className="py-3 pl-4 font-medium text-center">Status</th>
            </tr>
          </thead>

          {/* <tbody>
            {items.map((item) => {
              const isBelowPar = item.currentLevel < item.par;

              return (
                <tr
                  key={item.id}
                  className="border-b border-border last:border-0"
                >
                  <td className="py-4 pr-4 text-foreground font-medium">
                    {item.item}
                  </td>

                  <td className="py-4 px-4 text-center text-foreground">
                    {item.par}
                  </td>

                  <td className="py-4 px-4 text-center text-foreground">
                    {item.currentLevel}
                  </td>

                  <td className="py-4 pl-4 text-center">
                    <span
                      className={`inline-flex rounded-md px-2 py-1 text-xs font-semibold ${
                        isBelowPar
                          ? "bg-warning/10 text-warning"
                          : "bg-success/10 text-success"
                      }`}
                    >
                      {isBelowPar ? "Below Par" : "In Stock"}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody> */}
        </table>
      </div>
    </article>
  );

}