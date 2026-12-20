import {
  Landmark,
  Trees,
  Utensils,
  Coffee,
  ShoppingBag,
  BedDouble,
  Palette,
  Mosque,
} from "lucide-react";
export const categories: Record<
  string,
  [typeof Landmark, string, string, string]
> = {
  heritage: [Landmark, "Heritage", "Sejarah", "#9360d9"],
  food: [Utensils, "Food", "Kuliner", "#fa6435"],
  nature: [Trees, "Nature", "Alam", "#29a96a"],
  cafe: [Coffee, "Cafés", "Kafe", "#af7144"],
  art: [Palette, "Art", "Seni", "#ef5892"],
  shopping: [ShoppingBag, "Shopping", "Belanja", "#3a91e7"],
  hotel: [BedDouble, "Hotels", "Hotel", "#178f99"],
  mosque: [Mosque, "Mosques", "Masjid", "#c98a00"],
};
