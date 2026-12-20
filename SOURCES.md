# Trippie Penang Places — Sources & Validation Notes

## Dataset
- File: `src/places.json`
- 85 curated real places in Penang (island and mainland), one JSON array of objects with optional `keywords` and secondary filter `also`.
- First six names in required order: Kek Lok Si Temple, Penang Hill, Chew Jetty, Armenian Street, Pinang Peranakan Mansion, Tropical Spice Garden.
- Primary categories: `food` (20), `heritage` (16), `nature` (13), `hotel` (11), `art` (10), `shopping` (8), `cafe` (7).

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
- Photo URLs are Wikimedia Commons links where a relevant, reliable image exists; otherwise `photo` is `""`. 35 entries have photos. The app loads resized WebP copies from the local pics directory.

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
- Opening hours are not included in the schema; several food stalls are evening-only or sell out early.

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
