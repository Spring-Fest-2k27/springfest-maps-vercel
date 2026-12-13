# Venue locations and review

The local map cache is generated with `npm run geo:landmarks`. It uses the checked-in OSM extract and any four-corner areas saved in the local database. The website does not call Overpass, Nominatim or other mapping services at runtime. `npm run geo:landmarks -- --refresh-online` is an optional preprocessing step only. The exact machine-readable status of every venue is in `data/geo/festival-landmark-resolution.json`.

| Venue | Current geographic match | Exact subvenue area |
| --- | --- | --- |
| Netaji, Raman, Bhatnagar Auditoriums | Main Building OSM footprint `way/1481028115` | Auditorium rooms still need review |
| Vikramshila V1–V4, Gargi Maitri Foyer | Vikramshila complex OSM footprint `way/1481028135` | Individual rooms/foyer still need four corners |
| Gymkhana Frontside, Backside | Technology Student Gymkhana OSM footprint `way/1481028042` | Front and back areas still need four corners |
| Table Tennis Court | Unresolved | Full four-corner area needed |
| Tagore Open Air Theatre | OSM area `way/133660432` | OSM outline needs campus review |
| CSE Department | OSM building `way/1481028126` | OSM outline needs campus review |
| MG Ground | OSM area `way/1492008828` | OSM outline needs campus review |

## Mark a place with four corners

1. Start the site with `npm run dev` and open `/admin`.
2. Sign in with the configured admin account and choose **Venues**.
3. Click **Bhatnagar Auditorium** or another existing venue in the list at the top. Do not use **Add new venue** for a venue that is already listed. The highlighted map outline is the current parent building match.
4. Use **Accept building** or **Reject match** to review that existing building association. Accepting Main Building for Bhatnagar confirms only that Bhatnagar is inside Main Building; it does **not** confirm which part of the building is Bhatnagar. You do not need to draw corners to make this decision.
5. To record an exact room, arena or outdoor area, zoom in and click its four **actual** corners in order. Use **Undo last** or **Start over** if needed. Press **Save four corners for [venue]**. The new area is pending review; use **Accept area** or **Reject area** after an on-site check.
6. Run `npm run geo:landmarks`, then reload `/maps` to refresh the local public map cache. A rejected parent association is removed from the regenerated venue cache. A four-corner area appears separately from the shared building footprint.

The parent building is shared while each auditorium, room and outdoor side has its own venue ID. A four-corner area is separate from the parent footprint, so marking a room does not replace or duplicate the whole building. The four highlighted building miniatures are visual interpretations of facade photos and are not measured 3D scans.

## Evidence and visual references

- [IIT Kharagpur room assignment](https://cse.iitkgp.ac.in/pds/semester/2018a/files/ct1_sitting.pdf): Raman and Bhatnagar in Main Building; V1–V4 in Vikramshila.
- [IIT Kharagpur student campus map](https://student.iitkgp.ac.in/docs/UGAdmManual2024.pdf#page=6): Vikramshila, Gargi Auditorium, Gymkhana, Main Building and Netaji.
- [IIT Kharagpur campus life](https://international.iitkgp.ac.in/campus-life/): Gymkhana exterior and sports facilities.
- [Vikramshila building photograph](https://commons.wikimedia.org/wiki/File:Vikramshila_complex_in_IIT_Kharagpur.jpg): light facade, columns and entrance stairs.
- [IIT Kharagpur CSE building photograph](https://cse.iitkgp.ac.in/OnlyRoot/Events/RSDay/brochure/rsday2015.pdf#page=1): grid windows and projecting roof.
- [IIT Kharagpur Main Building photograph](https://upload.wikimedia.org/wikipedia/commons/d/df/IIT_Kharagpur_Main_Building.JPG): central tower and pale facade.
