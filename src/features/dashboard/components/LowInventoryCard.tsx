'use client'
import { useState } from "react";

type Props = {
    items: {
        item_id: number;
        description: string;
        par_level: number ;
        current_quantity: number;
    }[];
};

export default function LowInventoryCard({ items }: Props) {

    const [expanded, setExpanded] = useState(false);

    const visibleItems = expanded ? items : items.slice(0, 5);

    return (
    <article className="min-w-0 w-full bg-surface border border-border rounded-md p-4 sm:p-5 flex flex-col mt-6 sm:mt-10">

      <h3 className="text-title-sm font-semibold text-foreground">
        Low Inventory:
      </h3>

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

          <tbody>
            {visibleItems.map((item) => {
                const critical = item.current_quantity < (item.par_level / 5);
                const level = critical ? "Critical" : "Low";
              return (
                <tr
                  key={item.item_id}
                  className="border-b border-border last:border-0"
                >
                  <td className="py-4 pr-4 text-foreground font-medium">
                    {item.description}
                  </td>

                  <td className="py-4 px-4 text-center text-foreground">
                    {item.par_level}
                  </td>

                  <td className="py-4 px-4 text-center text-foreground">
                    {item.current_quantity}
                  </td>

                  <td className="py-4 pl-4 text-center">
                    <span className={critical ? "inline-flex items-center rounded-md bg-red-300 px-2 py-0.5 text-xs font-semibold text-red-800" : "inline-flex items-center rounded-md bg-yellow-200 px-2 py-0.5 text-xs font-semibold text-yellow-800"}>
                        {level}
                    </span>
                  </td>
                </tr>
              );
            })}
            </tbody>
        </table>
            </div>
            {items.length > 5 && (
            <button onClick={() => setExpanded(!expanded)} className="mt-4 text-sm font-medium text-blue-600 hover:underline hover:cursor-pointer">
                {expanded ? "Show less" : `Show all ${items.length} items`}
            </button>
            )}
    </article>
  );
}