"use client";

import { useState, useEffect } from "react";
import { InventoryItems, Vendor } from "../types";
import VendorButtons from "./VendorButtons";
import OrderSpreadsheet from "./OrderSpreadsheet";

type Props = {
    vendors: Vendor[];
    items: InventoryItems[];
};

export default function OrderPageContent({ vendors, items }: Props) {
  const [selectedVendor, setSelectedVendor] = useState<string | null>(null);
  const [quantities, setQuantities] = useState<Record<string, number>>({});

  function submitOrder() {
    localStorage.setItem("order-quantities", JSON.stringify(quantities));
  }
  useEffect(() => {
  const saved = localStorage.getItem("order-quantities");

  if (saved) {
    setQuantities(JSON.parse(saved));
    }
  
}, []);

  function handleToggle(id: string) {
      //If the toggled vendor is currently selected, un-select all vendors
      const newVendor = selectedVendor === id ? null : id;
      setSelectedVendor(newVendor);
      }

  function filterByVendor(items: InventoryItems[], vendorID: string): InventoryItems[] {
      return items.filter(
          (item) => item.vendor_id === vendorID
      );
  }

    const visibleItems = selectedVendor
    ? filterByVendor(items, selectedVendor)
    : [];
    
  return (
      <div>
          <div className="m-5">
          <h1 className="text-2xl font-bold text-[#0E1726]">Manage Orders</h1>
              <p className="text-[#64748B] text-sm mt-1 mb-3">Create and edit new orders by vendor</p>
              <hr />
        </div>
      <div className="flex gap-2 justify-evenly w-full mt-5">
        {vendors.map((vendor) => (
          <VendorButtons
            key={vendor.id}
            vendor={vendor}
            selected={selectedVendor === vendor.id}
            onToggle={() => handleToggle(vendor.id)}
          />
        ))}
      </div>
        
        {/* If the vendor is not selected, dont allow editing */}
          {!selectedVendor && (
            <div className="flex justify-center mt-10">
                <h1 className="text-foreground text-xl font-bold">Please Select a vendor to edit an order</h1>
            </div>
          )}

        {/* The vendor is selected */}
        {selectedVendor && (<OrderSpreadsheet items={visibleItems} quantities={quantities} setQuantities={setQuantities} submitOrder={submitOrder}/>)}
    </div>
  );
}