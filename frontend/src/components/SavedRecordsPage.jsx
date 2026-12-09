import React, { useCallback, useEffect, useState } from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { apiRequest, getExportUrl } from "../api/client";
import ErrorBanner from "./ErrorBanner";
import LocationMap from "./LocationMap";
import YouTubeVideos from "./YouTubeVideos";
import { formatTemp, tempValue } from "../utils/units";

function getIsoTodayOffset(daysOffset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  return d.toISOString().slice(0, 10);
}

function validateDateRangeClient(startDate, endDate) {
  if (!startDate || !endDate) {
    return "Both start date and end date are required.";
  }
  if (startDate > endDate) {
    return "Start date must be on or before end date.";
  }
  if (startDate < "1940-01-01") {
    return "Start date cannot be earlier than 1940-01-01.";
  }
  const maxDate = getIsoTodayOffset(16);
  if (endDate > maxDate) {
    return `End date cannot be later than ${maxDate} (16 days from today).`;
  }
  const msPerDay = 86400000;
  const startMs = new Date(`${startDate}T00:00:00Z`).getTime();
  const endMs = new Date(`${endDate}T00:00:00Z`).getTime();
  const inclusiveDays = Math.round((endMs - startMs) / msPerDay) + 1;
  if (inclusiveDays > 31) {
    return `Date range cannot exceed 31 days (currently ${inclusiveDays} days).`;
  }
  return null;
}

export default function SavedRecordsPage({ unit, onWakeStatus }) {
  const [records, setRecords] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("created_at");
  const [sortOrder, setSortOrder] = useState("desc");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Create form
  const [locationInput, setLocationInput] = useState("");
  const [startDate, setStartDate] = useState(getIsoTodayOffset(-6));
  const [endDate, setEndDate] = useState(getIsoTodayOffset(0));
  const [notes, setNotes] = useState("");
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Expanded record detail (map + videos + chart)
  const [expandedId, setExpandedId] = useState(null);
  const [expandedMapInfo, setExpandedMapInfo] = useState(null);
  const [expandedVideos, setExpandedVideos] = useState(null);
  const [mediaLoading, setMediaLoading] = useState(false);

  // Edit modal
  const [editingRecord, setEditingRecord] = useState(null);
  const [editLocation, setEditLocation] = useState("");
  const [editStart, setEditStart] = useState("");
  const [editEnd, setEditEnd] = useState("");
  const [editNotes, setEditNotes] = useState("");
  const [editError, setEditError] = useState(null);
  const [savingEdit, setSavingEdit] = useState(false);

  // Delete confirmation
  const [deletingRecord, setDeletingRecord] = useState(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "8",
        sort_by: sortBy,
        sort_order: sortOrder,
      });
      if (search.trim()) params.set("search", search.trim());
      const res = await apiRequest(`/records?${params.toString()}`, { onWakeStatus });
      setRecords(res.items || []);
      setTotal(res.total || 0);
      setPages(res.pages || 1);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [page, sortBy, sortOrder, search, onWakeStatus]);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setFormError(null);
    if (!locationInput.trim()) {
      setFormError("Location is required.");
      return;
    }
    const dateErr = validateDateRangeClient(startDate, endDate);
    if (dateErr) {
      setFormError(dateErr);
      return;
    }

    setSubmitting(true);
    try {
      const created = await apiRequest("/records", {
        method: "POST",
        body: {
          location: locationInput.trim(),
          start_date: startDate,
          end_date: endDate,
          notes: notes.trim(),
        },
        onWakeStatus,
      });
      setLocationInput("");
      setNotes("");
      setPage(1);
      await loadRecords();
      if (created?.id) {
        handleToggleExpand(created);
      }
    } catch (err) {
      setFormError(err.detail || err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleExpand = async (rec) => {
    if (expandedId === rec.id) {
      setExpandedId(null);
      return;
    }
    setExpandedId(rec.id);
    setMediaLoading(true);
    setExpandedMapInfo(null);
    setExpandedVideos(null);
    try {
      const [mapRes, vidRes] = await Promise.all([
        apiRequest(`/maps?lat=${rec.lat}&lon=${rec.lon}`).catch(() => null),
        apiRequest(`/videos?q=${encodeURIComponent(rec.resolved_name)}`).catch(() => null),
      ]);
      setExpandedMapInfo(mapRes);
      setExpandedVideos(vidRes);
    } finally {
      setMediaLoading(false);
    }
  };

  const openEditModal = (rec) => {
    setEditingRecord(rec);
    setEditLocation(rec.location_input);
    setEditStart(rec.start_date);
    setEditEnd(rec.end_date);
    setEditNotes(rec.notes || "");
    setEditError(null);
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setEditError(null);
    if (!editLocation.trim()) {
      setEditError("Location cannot be empty.");
      return;
    }
    const dateErr = validateDateRangeClient(editStart, editEnd);
    if (dateErr) {
      setEditError(dateErr);
      return;
    }

    setSavingEdit(true);
    try {
      await apiRequest(`/records/${editingRecord.id}`, {
        method: "PATCH",
        body: {
          location: editLocation.trim(),
          start_date: editStart,
          end_date: editEnd,
          notes: editNotes.trim(),
        },
        onWakeStatus,
      });
      setEditingRecord(null);
      await loadRecords();
    } catch (err) {
      setEditError(err.detail || err.message);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingRecord) return;
    setDeletingBusy(true);
    try {
      await apiRequest(`/records/${deletingRecord.id}`, {
        method: "DELETE",
        onWakeStatus,
      });
      if (expandedId === deletingRecord.id) {
        setExpandedId(null);
      }
      setDeletingRecord(null);
      await loadRecords();
    } catch (err) {
      setError(err);
      setDeletingRecord(null);
    } finally {
      setDeletingBusy(false);
    }
  };

  const expandedRecord = records.find((r) => r.id === expandedId) || null;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      {/* Create Form */}
      <section className="card" aria-label="Create saved weather record">
        <h2 className="card-title">Save Historical or Forecast Weather Record</h2>
        <form onSubmit={handleCreate} noValidate>
          <div className="records-form">
            <div className="form-field">
              <label htmlFor="rec-location">Location (City, Zip, Landmark, or Coordinates)</label>
              <input
                id="rec-location"
                type="text"
                className="form-input"
                placeholder="e.g. Paris, 10001, Eiffel Tower, or 12.97, 77.59"
                value={locationInput}
                onChange={(e) => setLocationInput(e.target.value)}
                required
              />
            </div>
            <div className="form-field">
              <label htmlFor="rec-start">Start Date</label>
              <input
                id="rec-start"
                type="date"
                className="form-input"
                min="1940-01-01"
                max={getIsoTodayOffset(16)}
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                required
              />
            </div>
            <div className="form-field">
              <label htmlFor="rec-end">End Date (max 31 days range)</label>
              <input
                id="rec-end"
                type="date"
                className="form-input"
                min="1940-01-01"
                max={getIsoTodayOffset(16)}
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-field" style={{ marginTop: 12 }}>
            <label htmlFor="rec-notes">Notes (optional)</label>
            <input
              id="rec-notes"
              type="text"
              className="form-input"
              placeholder="Trip planning, climate check, etc."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          {formError && (
            <div className="banner banner-error" role="alert" style={{ marginTop: 12, marginBottom: 0 }}>
              <span>{formError}</span>
            </div>
          )}

          <div style={{ marginTop: 14, display: "flex", justifyContent: "flex-end" }}>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? "Fetching & Saving..." : "Fetch & Save Record"}
            </button>
          </div>
        </form>
      </section>

      <ErrorBanner error={error} onRetry={loadRecords} />

      {/* List & Export */}
      <section className="card" aria-label="Saved weather records list">
        <div className="records-toolbar">
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
            <label htmlFor="rec-search" className="sr-only">
              Search saved records
            </label>
            <input
              id="rec-search"
              type="search"
              className="form-input"
              placeholder="Filter by place or notes..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              style={{ minWidth: 200 }}
            />
            <label htmlFor="rec-sort" className="sr-only">
              Sort by
            </label>
            <select
              id="rec-sort"
              className="form-input"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="created_at">Created Date</option>
              <option value="start_date">Range Start</option>
              <option value="resolved_name">Location Name</option>
            </select>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setSortOrder((o) => (o === "desc" ? "asc" : "desc"))}
            >
              {sortOrder === "desc" ? "Desc ↓" : "Asc ↑"}
            </button>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
            <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "var(--text-muted)" }}>
              Export All:
            </span>
            {["json", "csv", "xml", "md", "pdf"].map((fmt) => (
              <a
                key={fmt}
                href={getExportUrl(fmt)}
                className="btn btn-sm"
                download={`weather_records.${fmt}`}
              >
                {fmt.toUpperCase()}
              </a>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="skeleton" style={{ height: 180 }} />
        ) : records.length === 0 ? (
          <p style={{ margin: "12px 0", color: "var(--text-secondary)" }}>
            No saved records yet. Create your first weather query above!
          </p>
        ) : (
          <div className="table-wrap">
            <table className="records-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Location</th>
                  <th>Date Range</th>
                  <th>Days</th>
                  <th>Notes</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {records.map((rec) => (
                  <tr key={rec.id}>
                    <td>#{rec.id}</td>
                    <td>
                      <strong>{rec.resolved_name}</strong>
                      <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                        Input: {rec.location_input} ({rec.lat.toFixed(2)}, {rec.lon.toFixed(2)})
                      </div>
                    </td>
                    <td>
                      {rec.start_date} → {rec.end_date}
                    </td>
                    <td>{rec.temperature_data?.length || 0}</td>
                    <td>{rec.notes || "—"}</td>
                    <td>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                        <button
                          type="button"
                          className="btn btn-sm btn-primary"
                          onClick={() => handleToggleExpand(rec)}
                        >
                          {expandedId === rec.id ? "Hide Details" : "Inspect"}
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => openEditModal(rec)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-danger"
                          onClick={() => setDeletingRecord(rec)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginTop: 14,
            flexWrap: "wrap",
            gap: 8,
          }}
        >
          <span style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>
            Total: {total} record(s) &bull; Page {page} of {pages}
          </span>
          <div style={{ display: "flex", gap: 8 }}>
            <button
              type="button"
              className="btn btn-sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </button>
            <button
              type="button"
              className="btn btn-sm"
              disabled={page >= pages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </button>
          </div>
        </div>
      </section>

      {/* Expanded Record Detail View */}
      {expandedRecord && (
        <section className="card" aria-label={`Details for record #${expandedRecord.id}`}>
          <div className="card-title" style={{ flexWrap: "wrap" }}>
            <span>
              Record #{expandedRecord.id}: {expandedRecord.resolved_name} (
              {expandedRecord.start_date} to {expandedRecord.end_date})
            </span>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {["json", "csv", "xml", "md", "pdf"].map((fmt) => (
                <a
                  key={fmt}
                  href={getExportUrl(fmt, [expandedRecord.id])}
                  className="btn btn-sm"
                  download={`weather_record_${expandedRecord.id}.${fmt}`}
                >
                  Export {fmt.toUpperCase()}
                </a>
              ))}
            </div>
          </div>

          {/* Temperature Chart */}
          {expandedRecord.temperature_data?.length > 0 && (
            <div style={{ width: "100%", height: 260, marginBottom: 18 }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={expandedRecord.temperature_data.map((d) => ({
                    date: d.date,
                    min: tempValue(d.temp_min_c, unit),
                    mean: tempValue(d.temp_mean_c, unit),
                    max: tempValue(d.temp_max_c, unit),
                  }))}
                  margin={{ top: 10, right: 16, left: -10, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: "var(--text-muted)" }} />
                  <YAxis tick={{ fontSize: 11, fill: "var(--text-muted)" }} unit={`°${unit}`} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "var(--surface-solid)",
                      border: "1px solid var(--border-strong)",
                      borderRadius: "10px",
                      color: "var(--text-primary)",
                    }}
                  />
                  <Legend />
                  <Line type="monotone" dataKey="max" name={`Max (°${unit})`} stroke="#ef4444" strokeWidth={2} />
                  <Line type="monotone" dataKey="mean" name={`Mean (°${unit})`} stroke="#2563eb" strokeWidth={2} />
                  <Line type="monotone" dataKey="min" name={`Min (°${unit})`} stroke="#06b6d4" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Daily Table */}
          <div className="table-wrap" style={{ marginBottom: 18 }}>
            <table className="records-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Min</th>
                  <th>Mean</th>
                  <th>Max</th>
                  <th>API Source</th>
                </tr>
              </thead>
              <tbody>
                {(expandedRecord.temperature_data || []).map((d) => (
                  <tr key={d.date}>
                    <td>{d.date}</td>
                    <td>{formatTemp(d.temp_min_c, unit, 1)}</td>
                    <td>{formatTemp(d.temp_mean_c, unit, 1)}</td>
                    <td>{formatTemp(d.temp_max_c, unit, 1)}</td>
                    <td>{d.source}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="dashboard-grid">
            <LocationMap
              lat={expandedRecord.lat}
              lon={expandedRecord.lon}
              placeName={expandedRecord.resolved_name}
              mapInfo={expandedMapInfo}
            />
            <YouTubeVideos videosData={expandedVideos} loading={mediaLoading} />
          </div>
        </section>
      )}

      {/* Edit Modal */}
      {editingRecord && (
        <div
          className="modal-backdrop"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditingRecord(null);
          }}
        >
          <div className="modal-panel" role="dialog" aria-modal="true" aria-labelledby="edit-rec-title">
            <h3 id="edit-rec-title" style={{ marginTop: 0 }}>
              Edit Record #{editingRecord.id}
            </h3>
            <form onSubmit={handleSaveEdit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div className="form-field">
                <label htmlFor="edit-loc">Location</label>
                <input
                  id="edit-loc"
                  type="text"
                  className="form-input"
                  value={editLocation}
                  onChange={(e) => setEditLocation(e.target.value)}
                />
              </div>
              <div className="form-field">
                <label htmlFor="edit-start">Start Date</label>
                <input
                  id="edit-start"
                  type="date"
                  className="form-input"
                  min="1940-01-01"
                  max={getIsoTodayOffset(16)}
                  value={editStart}
                  onChange={(e) => setEditStart(e.target.value)}
                />
              </div>
              <div className="form-field">
                <label htmlFor="edit-end">End Date</label>
                <input
                  id="edit-end"
                  type="date"
                  className="form-input"
                  min="1940-01-01"
                  max={getIsoTodayOffset(16)}
                  value={editEnd}
                  onChange={(e) => setEditEnd(e.target.value)}
                />
              </div>
              <div className="form-field">
                <label htmlFor="edit-notes">Notes</label>
                <input
                  id="edit-notes"
                  type="text"
                  className="form-input"
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                />
              </div>

              {editError && (
                <div className="banner banner-error" role="alert" style={{ marginBottom: 0 }}>
                  <span>{editError}</span>
                </div>
              )}

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 6 }}>
                <button
                  type="button"
                  className="btn"
                  onClick={() => setEditingRecord(null)}
                  disabled={savingEdit}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={savingEdit}>
                  {savingEdit ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirm Dialog */}
      {deletingRecord && (
        <div
          className="modal-backdrop"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDeletingRecord(null);
          }}
        >
          <div className="modal-panel" role="alertdialog" aria-modal="true" aria-labelledby="del-rec-title">
            <h3 id="del-rec-title" style={{ marginTop: 0 }}>
              Confirm Delete
            </h3>
            <p>
              Delete weather record <strong>#{deletingRecord.id}</strong> for{" "}
              <strong>{deletingRecord.resolved_name}</strong> ({deletingRecord.start_date} to{" "}
              {deletingRecord.end_date})?
            </p>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <button
                type="button"
                className="btn"
                onClick={() => setDeletingRecord(null)}
                disabled={deletingBusy}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={handleConfirmDelete}
                disabled={deletingBusy}
              >
                {deletingBusy ? "Deleting..." : "Delete Record"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
