import type { AddressView } from "./types";

const norm = (text: string) => text.trim().toLowerCase().replace(/\s+/g, " ");

/**
 * Title for an address row: its label, unless that is empty or just repeats
 * the street, then the area/city/state, else "Delivery address". Never the
 * same text as the street line under it.
 */
export function addressTitle(address: AddressView): string {
  const street = norm(address.address);
  const label = norm(address.label);
  if (label && label !== street && !street.startsWith(label))
    return address.label.trim();
  const place = [address.area, address.city, address.state]
    .map((part) => part?.trim())
    .filter((part): part is string => !!part && norm(part) !== street)
    .slice(0, 2)
    .join(", ");
  return place || "Delivery address";
}
