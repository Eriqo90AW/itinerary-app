# Trippie Penang Places — Sources & Validation Notes

## Dataset
- File: `src/places.json`
- 90 curated real places in Penang (island and mainland), one JSON array of objects with optional `keywords` and secondary filter `also`: the original 85 plus 5 mosques.
- First six names in required order: Kek Lok Si Temple, Penang Hill, Chew Jetty, Armenian Street, Pinang Peranakan Mansion, Tropical Spice Garden.
- Primary categories: `food` (20), `heritage` (15), `nature` (13), `hotel` (11), `art` (10), `shopping` (8), `cafe` (7), `mosque` (6).

## Cost convention (`cost`, MYR)
Indicative per-person sample, not a live price feed:
- Food/cafe: typical cost of a meal or drink plus a snack, or one signature dish at hawker stalls.
- Heritage/nature/art: adult non-Malaysian admission unless noted; free sites are `0`.
- Shopping: `0` (entry is free; spending is optional).
- Hotel: indicative deluxe-room nightly rate for two in low-mid season; actual rates vary by date and channel.
- National Park: RM50 foreign-adult conservation fee is on Penang National Park. Pantai Kerachut and Monkey Beach use `0` because they are inside the park and the same park fee applies; boat transfers are extra.

## Coordinate & data validation
- Coordinates were cross-checked against OpenStreetMap/Photon geocoding, official attraction/hotel pages, and published GPS references.
- The original 82 entries were checked for unique IDs, unique names, unique coordinate pairs, valid category, Penang bounding box (5.15–5.55 N, 100.15–100.55 E), complete EN/IDN text, non-negative numeric cost, and valid field set.
- Closest distinct pair is Joo Hooi Cafe and Penang Road Famous Teochew Chendul (separate stalls sharing the same Keng Kwee Lane area, ~6 m apart).
- Photo URLs in `photo` are Wikimedia Commons links where a relevant, reliable image exists; otherwise `photo` is `""`. 35 entries have one. The app loads resized WebP copies from the local pics directory for list cards. Place cards use the separate gallery described under "Place photos".

## Key sources consulted
- Penang Global Tourism (mypenang.gov.my) attraction, heritage, food and hotel directories.
- Penang Hill Corporation tickets and visitor information: https://penanghill.gov.my/index.php/en/tickets
- Pinang Peranakan Mansion admission: http://pinangperanakanmansion.com.my
- Tropical Spice Garden visitor information: http://tropicalspicegarden.com/about/visitor-information
- The Habitat Penang Hill, The TOP Penang, Penang 3D Trick Art Museum, Penang Bird Park and hotel official/booking pages.
- Penang National Park fee and trail guidance (visitpenang.com, where2go.com.my, travelmalaysia.com.my).
- Michelin Guide / Penang Global Tourism listings for Moh Teng Pheow, Hameediyah, Line Clear and other food entries.
- Wikipedia/Wikimedia Commons API for notable sites and photo thumbnails.
- OpenStreetMap via Photon geocoder for point coordinates and street addresses.

## Known gaps / caveats
- Food, cafe and hotel costs are sample budgets; verify on arrival or at booking. Admission prices differ for MyKad holders, children and seniors.
- Penang State Art Gallery's Dewan Sri Pinang home is being upgraded; the listing and coordinates reflect its temporary Jalan Macalister museum-branch location as of late 2026. Confirm before visiting.
- Several popular businesses were intentionally excluded after checks showed closure/relocation/rebranding (e.g. Goh Huat Seng, Cozy in the Rocket). Macallum Connoisseurs is listed at its relocated 140 Jalan Burma address.
- Many food, cafe, boutique hotel and smaller temple entries intentionally have empty `photo` because no reliable, relevant Wikimedia image was available for automated sourcing.
- Opening hours are included only where OpenStreetMap has them (see "Place details"); several food stalls are evening-only or sell out early.

## Penang coverage audit

Search terms point to a visitable stop. A district walk starts at a landmark, and a market pin can serve several stalls. Availability varies by day.

| Requested experience | Map destination |
| --- | --- |
| UNESCO heritage core and street art | Armenian Street, Children on a Bicycle, [Boy on a Bike](https://www.penang-traveltips.com/boy-on-a-bike-mural.htm), [Love Lane steel sculpture](https://www.penang-traveltips.com/budget-hotels-sculpture.htm) at the Chulia junction (approximate) |
| Waterfront and clan houses | Chew Jetty, Leong San Tong Khoo Kongsi |
| Mansions | Pinang Peranakan Mansion, [Blue Mansion tours](https://www.cheongfatttzemansion.com/thebluemansion/discover/daily-tours/) with a tour estimate even under Hotels |
| [Street of Harmony](https://www.mypenang.gov.my/view_directory.php?id=aWlBUEZaWVl1Nkhjb1ZETFlsVDIvQT09) and Little India | Kapitan Keling Mosque, Sri Mahamariamman Temple, Goddess of Mercy Temple, St. George’s Anglican Church, Little India |
| Hill, temple and canopy | Penang Hill summit, Kek Lok Si, The Habitat |
| Beaches, trails and evening market | Batu Ferringhi Beach and Night Market, Penang National Park, Monkey Beach, Pantai Kerachut |
| Skywalk, adventure and butterflies | The TOP Penang, ESCAPE, Entopia |
| Char kway teow, asam laksa, nasi kandar, cendol | Siam Road, [Air Itam Market](https://www.visitpenang.com/guides/air-itam-food-guide), Line Clear or Beratur, Penang Road Famous Teochew Chendul |
| Hokkien mee, oh chien, pasembur, rojak | [Gurney Drive](https://www.visitpenang.com/food/gurney-drive-hawker-centre) |
| Curry mee, lor bak, char koay kak | [New Lane](https://www.penang-traveltips.com/new-lane-hawker-centre.htm) |
| Nasi lemak | [Ali Nasi Lemak Daun Pisang](https://guide.michelin.com/my/en/pulau-pinang/my-george-town/restaurant/ali-nasi-lemak-daun-pisang) at [Sri Weld Food Court](https://mapcarta.com/W268552473) |
| Roti canai, apam balik | Transfer Road, [Ah Sian Pancake](https://datastore.penangtime.com/detail/ah-sian-pancake) near Chowrasta Market (market pin) |
| Other hawker streets | Kimberley Street Night Market, Chulia Street Night Hawker Stalls |

## Mosques
- Source: OpenStreetMap via the Overpass API, queried 2026-12-20 (`way["amenity"="place_of_worship"]["religion"="muslim"]` inside the Penang state area, with geometry).
- Selection: mapped area of at least 1,000 m² and a name containing "Masjid". The user asked for the six biggest, so the six largest on Penang island are kept: Masjid Negeri Pulau Pinang (34,588 m²), Masjid Habib (7,967 m²), Kapitan Keling Mosque (about 6,750 m², the existing curated entry, moved from `heritage` to `mosque`), Masjid Umar Ibnu Al-Khattab Bayan Baru (5,455 m²), Masjid Al-Mustaghfirin (5,074 m²) and Masjid Daerah Barat Daya (4,645 m²).
- Coordinates are polygon centroids; districts come from OpenStreetMap `admin_level=6` boundaries. Descriptions are short templated sentences in English and Indonesian, not individually researched. Mosques have no photos.

## Bus stops
- File: `src/bus-stops.json`, not part of the place catalog.
- Source: OpenStreetMap via the Overpass API, queried 2026-12-20 (`node["highway"="bus_stop"]` inside the Penang state area). 1,807 nodes were returned; one of a duplicate coordinate pair was dropped, leaving 1,806 stops (1,295 named, 980 with a stop ID).
- Names and stop IDs are copied from OpenStreetMap tags. The map draws the stops as small dots from zoom 14. They are not listed as places and cannot be scheduled.

## Place photos
- Files: `src/photos.json` (place id to up to three photos, each with file, author, license and source page) and `public/photos/<id>/<n>.webp` (720 px wide, about 9 MB in total).
- Source: Wikimedia Commons API (search, category members, file prefix listing and geosearch), queried 2026-12-20. All 149 photos come from Commons. Openverse was planned as the second source, but its anonymous quota of 10 searches a day was used up at the start, so it contributed nothing.
- Licenses: only CC0, public domain, CC BY and CC BY-SA. Each photo in the app links to its source page and shows the author and license.
- Coverage: 40 places have three photos, 12 have two, 5 have one and 33 have none. The reason for each place with fewer than three is in `src/data.test.ts` (`photoExceptions`).
- Places with no photo: Restoran Nasi Kandar Line Clear; Restoran Kapitan; Sri Ananda Bahwan; Nasi Kandar Beratur; Joo Hooi Cafe; Red Garden Food Paradise; Sup Hameed; Transfer Road Roti Canai; Moh Teng Pheow Nyonya Koay; ChinaHouse; Wheeler's Coffee; The Mugshot Cafe; Macallum Connoisseurs; Norm Micro Roastery; Constant Gardener Coffee; Coffee Atelier; Miami Beach; Penang 3D Trick Art Museum; Upside Down Museum Penang; Batu Ferringhi Night Market; Seven Terraces; Hotel Penaga; 23 Love Lane; Macalister Mansion; The Edison George Town; Lone Pine Hotel; DoubleTree Resort by Hilton Penang; Love Lane – Budget Hotels Sculpture; Ali Nasi Lemak Daun Pisang; Masjid Umar Ibnu Al-Khattab Bayan Baru; Masjid Daerah Barat Daya; Masjid Habib; Masjid Al-Mustaghfirin.
- Review: every photo was viewed on contact sheets. Five were removed because they did not show the place: a portrait at the chendul stall, a cannon at Fort Cornwallis, a char kway teow photographed in Hong Kong, a view across the street from the Blue Mansion and a restaurant at the bird park.
- Known limits: a few kept photos show an event inside a venue or a close-up detail rather than the venue itself (for example an IKEA roadshow at Gurney Paragon and a BMW roadshow at Queensbay Mall). The two Esplanade Food Court photos show the field the food court sits on, not the stalls.

## Place details
- File: `src/details.json`, keyed by place id, with `hours`, `website`, `phone`, the matched OpenStreetMap object (`osm`) and its name (`osmName`). Only fields that exist in OpenStreetMap are stored.
- Source: OpenStreetMap via the Overpass API, queried 2026-12-20, matched by name within about 150 m of each place. 89 of 90 places matched an OpenStreetMap object; Seven Terraces has none nearby.
- Coverage: 51 places have at least one field: 33 have opening hours, 34 a website and 24 a phone number. Twelve places have all three.
- Opening hours are copied in OpenStreetMap's shorthand (for example `Mo-Su 09:00-17:00`, `24/7`, `Th-Tu 16:00-23:00`). They change often, so the card says to confirm before visiting.
- The Top Penang is matched to the Top View Restaurant inside it; only the official website is kept, because the restaurant's hours and phone are not the attraction's.
