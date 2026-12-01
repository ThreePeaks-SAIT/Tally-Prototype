import { createServerSupabaseClient } from "@/lib/supabase/server";
import { QueryData } from "@supabase/supabase-js";
import Link from "next/link";
import DynamicSearchBar from "./dynamic_search_bar";

export const columns = [
  {
    id: "item_details", // Required when using a custom cell instead of a direct accessorKey
    header: "Item",
    cell: ({ row }: { row: { original: TableItem } }) => {
      const { description, pack_size, unit_size } = row.original;
      
      // Filter out empty values and join them cleanly with a dot or a space
      const details = [description, pack_size, unit_size]
        .filter(Boolean)
        .join(" · "); // Example output: "Box of Napkins · 10pk · 12oz"
        
      return <span>{details || "-"}</span>;
    },
  },
   {
    accessorKey: "item_number",
    header: "Item Number",
    cell: ({ getValue }: { getValue: () => string | number | null }) => getValue() ?? "-",
  },
  {
    accessorKey: "vendor_name",
    header: "Vendor",
  },
  {
    accessorKey: "par_level",
    header: "Par",
    cell: ({ getValue }: { getValue: () => string | number | null }) => getValue() ?? "-",
  },
  {
    accessorKey: "current_quantity",
    header: "Current",
    cell: ({ getValue }: { getValue: () => string | number | null }) => getValue() ?? "-",
  },
  {
    accessorKey: "to_order",
    header: "To Order",
    cell: ({ getValue }: { getValue: () => string | number | null }) => getValue() ?? "-",
  },
  {
    accessorKey: "last_counted_at",
    header: "Last Count",
    cell: ({ row }: { row: { original: TableItem } }) => {
      const { last_counted_at, current_quantity, par_level } = row.original;

      // 1. Format date as "Today", "Yesterday", or "X days ago"
      const formatRelativeDays = (dateStr: string | null) => {
        if (!dateStr) return "-";

        const countedDate = new Date(dateStr);
        const now = new Date();

        // Strip hours/minutes/seconds so we compare pure calendar days in local time
        const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const startOfCounted = new Date(
          countedDate.getFullYear(),
          countedDate.getMonth(),
          countedDate.getDate()
        );

        const diffInMs = startOfToday.getTime() - startOfCounted.getTime();
        const diffInDays = Math.round(diffInMs / (1000 * 60 * 60 * 24));

        if (diffInDays <= 0) return "Today";
        if (diffInDays === 1) return "Yesterday";
        return `${diffInDays} days ago`;
      };

      const formattedDate = formatRelativeDays(last_counted_at);

      // 2. Calculate stock status if both current_quantity and par_level exist
      let statusBadge = null;

      if (
        current_quantity !== null &&
        par_level !== null &&
        par_level > 0
      ) {
        const ratio = (current_quantity / par_level) * 100;

        if (ratio >= 50) {
          statusBadge = (
            <span className="inline-flex items-center rounded-md bg-green-400 px-2 py-0.5 text-xs font-semibold text-green-800">
              Good
            </span>
          );
        } else if (ratio > 20) {
          statusBadge = (
            <span className="inline-flex items-center rounded-md bg-yellow-200 px-2 py-0.5 text-xs font-semibold text-yellow-800">
              Low
            </span>
          );
        } else {
          statusBadge = (
            <span className="inline-flex items-center rounded-md bg-red-300 px-2 py-0.5 text-xs font-semibold text-red-800">
              Critical
            </span>
          );
        }
      }

      return (
        <div className="flex items-center gap-2">
          <span>{formattedDate}</span>
          {statusBadge}
        </div>
      );
    },
  },

];

export interface TableItem {
  id: string;
  item_number: string | null;
  description: string | null;
  pack_size: string | null;
  unit_size: string | null;
  vendor_name: string;
  par_level: number | null;
  current_quantity: number | null;
  to_order: number | null;
  last_counted_at: string | null; 
}

interface PageProps {
  searchParams?: { 
    vendor?: string;
    q?: string;
    filter?: string; 
  };
}

export default async function InventoryPage({ searchParams }: PageProps) {
  const supabase = await createServerSupabaseClient();
  const selectedVendorId = searchParams?.vendor;
  const searchQuery = searchParams?.q ?? "";
  const currentFilter = searchParams?.filter ?? "all";

  const { data: dbVendors } = await supabase
    .from("vendors")
    .select(`
      id,
      name, 
      items (
        id
      )
    `)
    .order("name");

    const currentDbVendors = dbVendors ?? [];

    const targetVendorNames = [
    "Sysco",
    "Alforno",
    "Costco",
    "Wholesale",
    "Liquor",
  ];

  const activeVendors = targetVendorNames.map((name, index) => {
    const matchedDbVendor = currentDbVendors.find(
      (v) => v.name.toLowerCase() === name.toLowerCase()
    );

    return {
      
      id: matchedDbVendor ? matchedDbVendor.id : `mock-${index}`, 
      name: name,
      itemCount: matchedDbVendor ? (matchedDbVendor.items?.length ?? 0) : 0,
      isMock: !matchedDbVendor, 
    };
  });

  const totalItemCount = activeVendors.reduce((sum, v) => sum + v.itemCount, 0);
  const isMockSelected = selectedVendorId?.startsWith("mock-");

  let inventoryQuery = supabase
  .from("inventory_overview")
  .select(`
    item_id,
    item_number,
    description,
    pack_size,
    unit_size,
    vendor_name,
    par_level,
    current_quantity,
    to_order,
    last_counted_at,
    stock_status
  `)

  if (selectedVendorId && !isMockSelected) {
    inventoryQuery = inventoryQuery.eq("vendor_id", selectedVendorId);
  }

  let sortByMostRecent = currentFilter === "last_counted_at";

  // Helper: converts "today", "yesterday", or a calendar date into exact UTC start/end timestamps for America/Edmonton
  const getEdmontonDayRange = (input: string): { start: string; end: string } | null => {
    const now = new Date();
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Edmonton",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(now);

    const year = Number(parts.find((p) => p.type === "year")?.value);
    const month = Number(parts.find((p) => p.type === "month")?.value);
    const day = Number(parts.find((p) => p.type === "day")?.value);

    let targetYear = year;
    let targetMonth = month;
    let targetDay = day;

    if (input === "today") {
      // Uses today's Edmonton date as-is
    } else if (input === "yesterday") {
      const yesterday = new Date(Date.UTC(year, month - 1, day - 1));
      targetYear = yesterday.getUTCFullYear();
      targetMonth = yesterday.getUTCMonth() + 1;
      targetDay = yesterday.getUTCDate();
    } else if (input !== "all") {
      // Supports typed dates like "Dec 1", "Nov 30", or "2026-12-01"
      const withYear = /\d{4}/.test(input) ? input : `${input} ${year}`;
      const parsed = Date.parse(withYear);
      if (Number.isNaN(parsed)) return null;

      const parsedDate = new Date(parsed);
      targetYear = parsedDate.getFullYear();
      targetMonth = parsedDate.getMonth() + 1;
      targetDay = parsedDate.getDate();
    } else {
      return null;
    }

    // Determine exact UTC offset for America/Edmonton on that date (handles MST -07:00 vs MDT -06:00)
    const probeUtc = new Date(Date.UTC(targetYear, targetMonth - 1, targetDay, 12, 0, 0));
    const tzName =
      new Intl.DateTimeFormat("en-US", {
        timeZone: "America/Edmonton",
        timeZoneName: "shortOffset",
      })
        .formatToParts(probeUtc)
        .find((p) => p.type === "timeZoneName")?.value ?? "GMT-7";

    const offsetHours = Number(tzName.replace("GMT", "")) || -7;

    const startMs =
      Date.UTC(targetYear, targetMonth - 1, targetDay, 0, 0, 0, 0) -
      offsetHours * 60 * 60 * 1000;
    const endMs =
      Date.UTC(targetYear, targetMonth - 1, targetDay, 23, 59, 59, 999) -
      offsetHours * 60 * 60 * 1000;

    return {
      start: new Date(startMs).toISOString(),
      end: new Date(endMs).toISOString(),
    };
  };

  if (searchQuery.trim() !== "") {
    const rawQuery = searchQuery.trim();
    const lowerQuery = rawQuery.toLowerCase();
    const formattedSearch = `%${rawQuery}%`;

    const parsedNumericSearch = Number(rawQuery);
    const isValidNumber = !Number.isNaN(parsedNumericSearch);
    const safeNum = isValidNumber ? parsedNumericSearch : -1;

    // 1. Check for stock status keywords ("good", "low", "critical")
    const statusKeywords = ["good", "low", "critical"];
    const matchedStatus = statusKeywords.find(
      (s) => s.startsWith(lowerQuery) && lowerQuery.length >= 2
    );

    // 2. Check for "all", "today", "yesterday", or a specific calendar date
    const isShowAllKeyword = lowerQuery === "all";
    const dateRange = getEdmontonDayRange(lowerQuery);

    if (isShowAllKeyword || dateRange) {
      sortByMostRecent = true;
    }

    if (currentFilter === "description") {
      inventoryQuery = inventoryQuery.ilike("description", formattedSearch);
    } else if (currentFilter === "item_number") {
      inventoryQuery = inventoryQuery.ilike("item_number", formattedSearch);
    } else if (currentFilter === "current_quantity") {
      inventoryQuery = inventoryQuery.eq("current_quantity", safeNum);
    } else if (currentFilter === "last_counted_at") {
      if (isShowAllKeyword) {
        // Do not filter rows out; show everything sorted newest -> oldest
      } else if (matchedStatus) {
        inventoryQuery = inventoryQuery.eq("stock_status", matchedStatus);
      } else if (dateRange) {
        inventoryQuery = inventoryQuery
          .gte("last_counted_at", dateRange.start)
          .lte("last_counted_at", dateRange.end);
      } else {
        // Unrecognized search under Last Count -> return 0 rows cleanly
        inventoryQuery = inventoryQuery.eq("stock_status", "__no_match__");
      }
    } else {
      // "Search All" mode
      if (isShowAllKeyword) {
        // Show everything sorted newest -> oldest
      } else {
        const orConditions = [
          `description.ilike.${formattedSearch}`,
          `item_number.ilike.${formattedSearch}`,
        ];

        if (isValidNumber) {
          orConditions.push(`current_quantity.eq.${safeNum}`);
        }
        if (matchedStatus) {
          orConditions.push(`stock_status.eq.${matchedStatus}`);
        }
        if (dateRange) {
          orConditions.push(
            `and(last_counted_at.gte.${dateRange.start},last_counted_at.lte.${dateRange.end})`
          );
        }

        inventoryQuery = inventoryQuery.or(orConditions.join(","));
      }
    }
  }

  // Final sort order: most recent counts at the top when filtering/searching by Last Count, otherwise alphabetical
  if (sortByMostRecent) {
    inventoryQuery = inventoryQuery
      .order("last_counted_at", { ascending: false, nullsFirst: false })
      .order("description", { ascending: true });
  } else {
    inventoryQuery = inventoryQuery.order("description", { ascending: true });
  }

  // Apply final sort order: most recent counts at the top when searching/filtering by Last Count, otherwise alphabetical
  if (sortByMostRecent) {
    inventoryQuery = inventoryQuery
      .order("last_counted_at", { ascending: false, nullsFirst: false })
      .order("description", { ascending: true });
  } else {
    inventoryQuery = inventoryQuery.order("description", { ascending: true });
  }

  type SupabaseItemResponse = QueryData<typeof inventoryQuery>;

  const { data: itemsData, error } = await inventoryQuery;

  

  if (error) {
    // This extracts the hidden Postgres error string message, hint, and code details
    console.error("Error loading inventory:", error.message, error.hint, error.details);
    return <div className="p-6 text-[#64748B]">Failed to load inventory data.</div>;
  }

  

  const tableData: TableItem[] = isMockSelected 
    ? [] 
    : (itemsData as SupabaseItemResponse).map((item) => {
        const safeNumber = (val: unknown) => {
        if (val === null || val === undefined || val === "") return null;
        const num = Number(val);
        return Number.isNaN(num) ? null : num;
      };
    
      

        return {

                id: item.item_id,
                item_number: item.item_number,
                description: item.description,
                pack_size: item.pack_size,
                unit_size: item.unit_size,
                vendor_name: item.vendor_name ?? "Unknown Vendor",
                par_level: safeNumber(item.par_level),
                current_quantity: safeNumber(item.current_quantity),
                to_order: safeNumber(item.to_order),
                last_counted_at: item.last_counted_at ?? null,
        };
    });


  return (
    <div className="bg-[#F6F4F0] p-6 max-w-7xl mx-auto">
      {/* Header and Search Form Row Side-by-Side Wrapper */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 border-b border-b-[#E4E6E9] pb-5 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-[#0E1726]">Inventory</h1>
          <p className="text-[#64748B] text-sm mt-1">Manage and track your products across vendors.</p>
        </div>

       <DynamicSearchBar 
          searchQuery={searchQuery} 
          currentFilter={currentFilter} 
          selectedVendorId={selectedVendorId} 
        />
      </div>

      <div className="flex flex-wrap gap-2 mb-6 border-b border-[#E4E6E9] pb-4">
        <Link
          href="/inventory"
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md border transition-all ${
            !selectedVendorId
              ? "bg-[#0E1726] text-[#ffffff]"
              : "bg-[#ffffff] text-[#0E1726] hover:bg-[#FBFAF7]"
          }`}
        >
          <span>Show All</span>
          <span className={`inline-flex h-5 items-center justify-center rounded-full px-1.5 text-[10px] font-bold ${
            !selectedVendorId 
              ? "bg-[#0E1726] text-[#ffffff]" 
              : "bg-[#ffffff] text-[#0E1726]"
          }`}>
            {totalItemCount}
          </span>
        </Link>

        {activeVendors.map((v) => {
          const isActive = selectedVendorId === v.id;
          return (
            <Link
              key={v.id}
              href={`/inventory?vendor=${v.id}`}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md border transition-all ${
                isActive
                  ? "bg-[#0E1726] text-[#ffffff]"
                  : "bg-[#ffffff] text-[#0E1726] hover:bg-[#FBFAF7]"
              }`}
            >
              <span>{v.name}</span>
              <span className={`inline-flex h-5 items-center justify-center rounded-full px-1.5 text-[10px] font-bold ${
                isActive 
                  ? "bg-[#0E1726] text-[#ffffff]" 
                  : "bg-[#ffffff] text-[#0E1726]"
              }`}>
                {v.itemCount}
              </span>
            </Link>
          );
        })}
      </div>

      {/* FIXED TABLE IMPLEMENTATION */}
      <div className="overflow-x-auto border border-[#E4E6E9] bg-white rounded-lg shadow-sm">
        <table className="min-w-full divide-y divide-[#E4E6E9] text-left text-sm">
          <thead className="bg-[#FFFFFF] font-semibold text-[#64748B]">
            <tr>
              {columns.map((col) => (
                // FIXED: Uses fallback key when accessorKey doesn't exist
                <th key={col.accessorKey || col.id} className="px-6 py-3.5">
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E6E9] bg-[#FFFFFF] text-[#0E1726]">
            {tableData.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-6 py-12 text-center">
                  <div className="flex flex-col items-center justify-center gap-1.5">
                    <p className="text-sm font-semibold text-[#0E1726]">
                      There is currently nothing in stock from this vendor.
                    </p>
                    <p className="text-xs text-[#64748B]">
                      When inventory items are added for this supplier, they will appear here automatically.
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              tableData.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                  {columns.map((col) => {
                    const cellKey = col.accessorKey || col.id;
                    
                    return (
                      <td key={cellKey} className="px-6 py-4">
                        {/* 1. If the column has a custom cell layout formatter, run it */}
                        {col.cell ? (
                          col.cell({ 
                            row: { original: item }, 
                             getValue: () => (item[col.accessorKey as keyof TableItem] ?? null) as (string | number | null)
                          })
                        ) : col.accessorKey === "vendor_name" ? (
                          // Keeps your clean custom styling block for the Vendor column wrapper
                          <span className="inline-flex items-center rounded-md bg-[#FBFAF7] px-2 py-1 text-xs font-medium text-[#0E1726]">
                            {item.vendor_name}
                          </span>
                        ) : (
                          // 2. Fallback text rendering if no custom cell configuration exists
                          (item[col.accessorKey as keyof TableItem] ?? "-") as React.ReactNode
                          
                          
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
