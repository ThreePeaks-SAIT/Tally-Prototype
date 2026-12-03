import { Vendor } from "../types";
  type Props = {
      vendor: Vendor,
      selected: boolean,
      onToggle:()=> void
};

export default function VendorButtons({ vendor, selected, onToggle }: Props) {
    return (
    <button
      onClick={onToggle}
      className={`items-center gap-2 px-6 py-2 text-lg font-semibold rounded-md border transition-all ${
        selected
          ? "bg-[#0E1726] text-white"
          : "bg-white text-[#0E1726] hover:bg-slate-300"
      }`}
    >
      {vendor.name}
    </button>
  );
}