import { z } from "zod";

export type Vendor = {
    id: string,
    name: string
};

export type InventoryItems = {
    item_id: string,
    item_number: string,
    description: string,
    pack_size: number,
    unit_size: string,
    vendor_id: string,
    vendor_name: string,
    par_level: number,
    current_quantity: number,
    to_order: number,
    last_counted_at: string
};

export const quantitySchema = z.coerce
    .number()
    .min(0, "Quantity cannot be negative")
    .max(300, "Quantity cannot exceed 300");