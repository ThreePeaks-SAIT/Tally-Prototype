import { InventoryItems, quantitySchema } from "../types";

type Props = {
    items: InventoryItems[];
    quantities: Record<string, number>;
    setQuantities: React.Dispatch<React.SetStateAction<Record<string, number>>> //Holy angle brackets
    submitOrder: () => void;
}

export default function OrderSpreadsheet({items, quantities, setQuantities, submitOrder}:Props) {
    return (
    <article className="min-w-0 w-full bg-surface border border-border rounded-md p-4 sm:p-5 flex flex-col mt-6 sm:mt-10 mx-5">

        <h3 className="text-title-sm font-semibold text-foreground">
            Order Quantities:
        </h3>

        <div className="overflow-x-auto w-full">
            <table className="w-full text-left text-sm">
            <thead>
                <tr className="text-body-sm text-foreground-muted border-b border-border">
                <th className="py-3 pr-4 font-medium">Item</th>
                <th className="py-3 px-4 font-medium text-center">Par</th>
                <th className="py-3 px-4 font-medium text-center">Current Level</th>
                <th className="py-3 pl-4 font-medium text-center">Order Quantity</th>
                </tr>
            </thead>

            <tbody>
                        {items.map((item) => {
                    const low = item.current_quantity < (item.par_level / 2)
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

                    <td className={`py-4 px-4 text-center text-foreground${low ? "text-yellow-300" : "text-foreground"}`}>
                        {item.current_quantity}
                    </td>

                    <td className="py-4 pl-4">
                        <input
                        type="number"
                        value={quantities[item.item_id] ?? ""}
                        className={`w-20 mx-auto block rounded-md border border-border bg-background px-2 py-1.5 text-center focus:outline-none focus:ring-2 focus:ring-blue-500`}
                        placeholder="0"
                        onChange={(e) => {
                            const result = quantitySchema.safeParse(e.target.value);
                            if (result.success) {
                                setQuantities((prev) => {
                                    const updated = { ...prev };
                                    updated[item.item_id] = result.data;
                                    return updated;});}}} //Holy fucking curly brackets
                    />
                        
                    </td>
                    </tr>
                );
                })}
            </tbody>
        </table>  
        </div>
        <button className="px-6 py-2 text-lg mx-auto border border-border rounded-md mt-5 bg-white font-semibold hover:bg-slate-300" onClick={submitOrder}>Save Order</button>
    </article>
    );
}