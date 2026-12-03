import { getInventory, getVendors } from "../serverUtils";
import OrderPageContent from "./OrderPageContent";


export default async function OrderWorkSpace() {
    const vendors = await getVendors();
    const inventory = await getInventory();

  return <OrderPageContent vendors={vendors} items={inventory}/>;
}