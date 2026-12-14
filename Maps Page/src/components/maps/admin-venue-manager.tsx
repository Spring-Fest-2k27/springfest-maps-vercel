"use client";

import { useState } from "react";
import { VenueCornerPicker } from "./venue-corner-picker";

type Corner = [number, number];
export type AdminVenue = {
  id: string;
  name: string;
  category: string;
  description: string;
  parentOsmId: string | null;
  parentReviewStatus: "pending_review" | "accepted" | "rejected";
  areaReviewStatus: "pending_review" | "accepted" | "rejected";
  venueArea: { type: "Polygon"; coordinates: number[][][] } | null;
};

const parentNames: Record<string, string> = {
  "way/1481028115": "IIT Kharagpur Main Building",
  "way/1481028135": "Vikramshila Complex",
  "way/1481028042": "Technology Student Gymkhana",
  "way/1481028126": "CSE Department",
};
const blankVenue = { name: "", category: "other", description: "", parentOsmId: "" };

export function AdminVenueManager({ venues, onReload }: { venues: AdminVenue[]; onReload: () => Promise<boolean> }) {
  const [selectedId, setSelectedId] = useState("");
  const [newVenue, setNewVenue] = useState(false);
  const [draft, setDraft] = useState(blankVenue);
  const [corners, setCorners] = useState<Corner[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const selected = venues.find((item) => item.id === selectedId);

  function selectExisting(id: string, fromList = false) {
    const item = venues.find((venue) => venue.id === id);
    const keepUnassignedCorners = fromList && !selectedId && corners.length === 4;
    setSelectedId(id);
    setNewVenue(false);
    setMessage("");
    if (!item) { setDraft(blankVenue); setCorners([]); return; }
    setDraft({ name: item.name, category: item.category, description: item.description, parentOsmId: item.parentOsmId ?? "" });
    if (!keepUnassignedCorners) {
      const points = item.venueArea?.coordinates[0]?.slice(0, 4);
      setCorners(points?.length === 4 ? points.map((point) => [point[0], point[1]]) : []);
    }
  }

  function startNew() { setNewVenue(true); setSelectedId(""); setDraft(blankVenue); setCorners([]); setMessage(""); }

  async function review(scope: "parent" | "area", decision: "accepted" | "rejected") {
    if (!selected) return;
    setBusy(true); setMessage("");
    try {
      const response = await fetch(`/api/admin/venues/${selected.id}/review`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ scope, decision }) });
      if (!response.ok) { const body = await response.json(); throw new Error(body.error ?? "Review could not be saved."); }
      await onReload();
      setMessage(`${scope === "parent" ? "Building match" : "Four-corner area"} ${decision}. The public map cache can be rebuilt with npm run geo:landmarks.`);
    } catch (error) { setMessage(error instanceof Error ? error.message : "Review could not be saved."); }
    finally { setBusy(false); }
  }

  async function saveArea(event: React.FormEvent) {
    event.preventDefault();
    if (corners.length !== 4 || (!selectedId && !newVenue)) { setMessage("Select an existing venue or choose Add new venue, then mark four corners."); return; }
    setBusy(true); setMessage("");
    try {
      const response = await fetch(selectedId ? `/api/admin/venues/${selectedId}` : "/api/admin/venues", {
        method: selectedId ? "PATCH" : "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...draft, parentOsmId: draft.parentOsmId || null, corners, alternativeNames: [] }),
      });
      if (!response.ok) { const body = await response.json(); throw new Error(body.error ?? "Could not save this area."); }
      const body = await response.json();
      await onReload();
      if (newVenue) { setNewVenue(false); setSelectedId(body.id); }
      setMessage(`Saved four corners for ${draft.name}. The area is pending review; it has not been verified yet.`);
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not save this area."); }
    finally { setBusy(false); }
  }

  return <div className="admin-card admin-venue-card">
    <h2>Review an existing venue</h2>
    <p>Select the venue first. The Main Building, Vikramshila and Gymkhana buttons below only zoom the map; they do not choose a venue.</p>
    <div className="admin-venue-choose">
      <label>Existing venue
        <select value={selectedId} onChange={(event) => selectExisting(event.target.value)}>
          <option value="">Choose a venue to review</option>
          {venues.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </label>
      <button type="button" className="route-secondary" onClick={startNew}>Add new venue</button>
    </div>
    <div className="admin-venue-list" aria-label="Existing venues">
      {venues.map((item) => <button type="button" key={item.id} className={selectedId === item.id ? "active" : ""} onClick={() => selectExisting(item.id, true)}>{item.name}<span>Review / mark →</span></button>)}
    </div>
    {message && <p className="admin-venue-message" role="status">{message}</p>}
    {selected && <div className="admin-venue-review">
      <h3>{selected.name} already exists</h3>
      {selected.parentOsmId ? <div className="admin-review-row"><div><strong>Matched building: {parentNames[selected.parentOsmId] ?? selected.parentOsmId}</strong><small>Status: {selected.parentReviewStatus.replaceAll("_", " ")}. This confirms the building only; it does not prove the exact room position.</small></div><button type="button" disabled={busy || selected.parentReviewStatus === "accepted"} onClick={() => review("parent", "accepted")}>Accept building</button><button type="button" disabled={busy || selected.parentReviewStatus === "rejected"} onClick={() => review("parent", "rejected")}>Reject match</button></div> : <p>No building match is recorded for this venue.</p>}
      {selected.venueArea ? <div className="admin-review-row"><div><strong>Four-corner area</strong><small>Status: {selected.areaReviewStatus.replaceAll("_", " ")}. Approve only after checking the actual room or arena boundaries.</small></div><button type="button" disabled={busy || selected.areaReviewStatus === "accepted"} onClick={() => review("area", "accepted")}>Accept area</button><button type="button" disabled={busy || selected.areaReviewStatus === "rejected"} onClick={() => review("area", "rejected")}>Reject area</button></div> : <p>The exact room or arena outline has not been marked. You can approve the building match without drawing corners.</p>}
    </div>}
    {(selected || newVenue) && <form className="admin-form admin-venue-form" onSubmit={saveArea}>
      <h3>{selected ? `Mark the exact area for ${selected.name}` : "Create a new venue"}</h3>
      <p>Draw four corners only if you know the venue&apos;s actual area. For Bhatnagar Auditorium, do not draw the whole Main Building as the auditorium.</p>
      <label>Venue name<input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} required /></label>
      <label>Category<select value={draft.category} onChange={(event) => setDraft({ ...draft, category: event.target.value })}>{["academic","hostel","auditorium","sports","ground","landmark","other"].map((category) => <option key={category} value={category}>{category}</option>)}</select></label>
      <label>Description<textarea value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })}/></label>
      <VenueCornerPicker corners={corners} onChange={setCorners} parentOsmId={draft.parentOsmId} onParentChange={(parentOsmId) => setDraft({ ...draft, parentOsmId })} />
      <button className="gold-button" type="submit" disabled={busy || corners.length !== 4}>{selected ? `Save four corners for ${selected.name}` : "Save new venue"}</button>
    </form>}
  </div>;
}
