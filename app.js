import { store, DEMO } from "./store.js";

const W = [["Mission fit", .25], ["Geography", .15], ["Award size", .10], ["Chance of award", .20], ["Time to apply", .10], ["Relationship", .10], ["Reporting burden", .10]];
const STATUSES = ["Not started", "Researching cycle", "In progress", "Submitted", "Awarded", "Declined", "Passed", "Active relationship"];
const OPEN = ["Not started", "Researching cycle", "In progress", "Active relationship"];
const ORG = { name: "DIG LIFE (Dreamz Into Goals)", ein: "86-3890729", who: "Eric Oba Totton", email: "DIGOUTREACH@dreamzintogoals.org", phone: "877.350.7140", addr: "65 Pine Ave #417, Long Beach, CA 90802" };
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const today = new Date(); today.setHours(0, 0, 0, 0);
const iso = d => d.toISOString().slice(0, 10);
const days = d => d ? Math.round((new Date(d + "T00:00:00") - today) / 864e5) : null;
const addDays = n => { const d = new Date(today); d.setDate(d.getDate() + n); return iso(d); };
const W2 = [["Mission and program fit", 25], ["Geographic fit", 15], ["Allowable expenses", 20], ["Award size and budget fit", 10], ["Competitiveness (evidence)", 10], ["Application effort and readiness", 10], ["Funder relationship", 5], ["Reporting burden", 5]];
const fitV2Of = fs => { let t = 0, w = 0; (fs || []).forEach((f, i) => { const r = Number(f && f.rating); if (r >= 1 && W2[i]) { t += r / 5 * W2[i][1]; w += W2[i][1]; } }); return w ? Math.round(t / w * 100) : null; };
const scoreOf = x => (x.fitV2 != null && !isNaN(Number(x.fitV2))) ? Math.round(Number(x.fitV2)) : score(x.s);
const score = s => Math.round(W.reduce((a, [, w], i) => a + w * (Number((s || [])[i]) || 0), 0) / 5 * 100);
const money = n => n >= 1e6 ? "$" + (n / 1e6).toFixed(1) + "M" : n >= 1e3 ? "$" + Math.round(n / 1e3) + "K" : n ? "$" + n : "$0";
const cls = p => p >= 75 ? "p-good" : p >= 60 ? "p-mid" : "p-low";
const pill = p => `<span class="pill ${cls(p)}">${p}%</span>`;
const grp = x => { const t = (x.type || "").toLowerCase(); return t.includes("found") ? "Foundation" : t.includes("corp") ? "Corporate" : t.includes("gov") ? "Government" : /loan|crowd|donor|donat/.test(t) ? "Loans and donations" : "Other"; };
const nameOf = e => { const m = S.team.find(t => t.id === e); return m ? (m.name || e) : (e || ""); };
const slug = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "item" + Date.now();

const S = { market: "", me: null, grants: [], finds: [], team: [], meta: [], sortKey: "score", sortDir: -1 };
const G = () => S.grants.map(g => ({ ...g, score: scoreOf(g), status: g.status || "Not started" }));
const isOpen = g => OPEN.includes(g.status);

/* ---------- saving with an activity trail ---------- */
async function update(id, patch, note) {
  const g = S.grants.find(x => x.id === id) || {};
  patch = { ...patch };
  if (patch.status && patch.status !== g.status) {
    if (patch.status === "Submitted") {
      if (!g.submittedBy) { patch.submittedBy = S.me.email; patch.submittedAt = iso(today); }
      if (!g.followUpDate && !patch.followUpDate) { patch.followUpDate = addDays(14); patch.followUpOwner = g.followUpOwner || g.assignee || S.me.email; }
    }
    if (patch.status === "Awarded") { patch.awardedTo = g.awardedTo || g.assignee || S.me.email; patch.awardedAt = iso(today); }
  }
  const msg = note || Object.entries(patch).filter(([k]) => !["log", "s"].includes(k) && g[k] !== patch[k]).map(([k, v]) => `${k} → ${v || "blank"}`).join(", ");
  if (msg) patch.log = [{ at: iso(today), by: S.me.email, msg }, ...(g.log || [])].slice(0, 25);
  await store.merge("grants", id, patch);
}


/* ---------- market: California / Oklahoma ---------- */
const MK = [["", "All"], ["California", "California"], ["Oklahoma", "Oklahoma"], ["National", "National only"]];
function mkt(x) {
  if (x.market) return x.market === "Both" ? ["California", "Oklahoma"] : [x.market];
  const g = String(x.geo || "").toLowerCase(), m = [];
  if (/oklahoma|\bok\b|okc/.test(g)) m.push("Oklahoma");
  if (/\bca\b|california|long beach|\bla\b|los angeles|southern/.test(g)) m.unshift("California");
  if (!m.length) m.push("National");
  return m;
}
const mf = (x, v) => !v || mkt(x).includes(v) || (v !== "National" && mkt(x).includes("National"));
const inMkt = x => mf(x, S.market);
function renderMarkets() {
  const g = G();
  $("mkts").innerHTML = MK.map(([v, l]) => `<button class="mk" data-mk="${v}" aria-pressed="${S.market === v}">${l} <b>${g.filter(x => mf(x, v)).length}</b></button>`).join("");
}

/* ---------- views ---------- */
function li(g, extra) { return `<li><span><button class="lnk" data-open="${esc(g.id)}">${esc(g.name)}</button><small>${esc(g.status)}${g.assignee ? " · " + esc(nameOf(g.assignee)) : ""}${extra ? " · " + extra : ""}</small></span>${pill(g.score)}</li>`; }
const typeTag = x => `<span class="pill p-mid" style="background:var(--line);color:var(--ink)">${esc(trackOf(x))}</span>`;
const dateTag = x => x.dateKind && x.dateKind !== "Confirmed" ? ` (${esc(x.dateKind.toLowerCase())})` : "";
const fitTag = x => `<span class="pill ${cls(x.score)}" title="Fit, not chance of award">fit ${x.score}%</span>`;
function wl(x, extra) { return `<li><span><button class="lnk" data-open="${esc(x.id)}">${esc(x.name)}</button> ${typeTag(x)}<small>${esc(x.status)}${x.assignee ? " · " + esc(nameOf(x.assignee)) : " · unassigned"}${extra ? " · " + extra : ""}</small></span>${fitTag(x)}</li>`; }
function renderMine() {
  const g = G(), me = S.me.email;
  const mine = g.filter(x => x.assignee === me && isOpen(x));
  const fu = g.filter(x => x.followUpOwner === me && x.followUpDate && (x.status === "Submitted" || x.status === "Active relationship" || isOpen(x)) && days(x.followUpDate) <= 14);
  const strong = g.filter(x => !x.assignee && isOpen(x) && !blocked(x) && x.score >= 75 && !(x.deadline && days(x.deadline) < 0));
  $("tiles").innerHTML = [[mine.length, "open, assigned to me"], [fu.length, "my follow-ups due soon"], [g.filter(x => x.submittedBy === me).length, "submitted by me"], [strong.length, "unassigned, strong fit, open"]]
    .map(([n, l]) => `<div class="tile"><b>${n}</b><span>${l}</span></div>`).join("");
  // attention: overdue follow-ups, then assigned work with dates (soonest first, passed dates flagged), then undated
  const rows = [];
  fu.filter(x => days(x.followUpDate) < 0).forEach(x => rows.push([-1e6 + days(x.followUpDate), `<li><span><button class="lnk" data-open="${esc(x.id)}">${esc(x.name)}</button> ${typeTag(x)}<small>Follow-up: ${esc(x.followUpNote || "follow up")}</small></span><span class="pill p-low">${Math.abs(days(x.followUpDate))} days late</span></li>`]));
  mine.forEach(x => { const d = x.deadline ? days(x.deadline) : null; rows.push([d === null ? 1e6 : d, wl(x, d === null ? "no date saved" : d < 0 ? `<b>deadline passed ${Math.abs(d)} days ago${dateTag(x)}: update the date or status</b>` : "closes " + esc(x.deadline) + dateTag(x) + " (" + d + " days)")]); });
  fu.filter(x => days(x.followUpDate) >= 0).forEach(x => rows.push([days(x.followUpDate) + 0.5, `<li><span><button class="lnk" data-open="${esc(x.id)}">${esc(x.name)}</button> ${typeTag(x)}<small>Follow-up in ${days(x.followUpDate)} days: ${esc(x.followUpNote || "follow up")}</small></span><span class="pill p-mid">follow-up</span></li>`]));
  $("mylist").innerHTML = rows.sort((a, b) => a[0] - b[0]).map(r => r[1]).join("") || `<li class="empty">Nothing assigned to you and nothing due. Pick up a strong-fit funder below or check the team closes.</li>`;
  $("attncard").classList.toggle("compact", !rows.length);
  const dl = g.filter(x => isOpen(x) && x.deadline && days(x.deadline) >= 0 && days(x.deadline) <= 45).sort((a, b) => a.deadline.localeCompare(b.deadline)).slice(0, 8);
  $("deadlines").innerHTML = dl.map(x => { const d = days(x.deadline); return `<li><span><button class="lnk" data-open="${esc(x.id)}">${esc(x.name)}</button> ${typeTag(x)}<small>closes ${esc(x.deadline)}${dateTag(x)} · ${esc(nameOf(x.assignee) || "unassigned")}</small></span><span class="pill ${d <= 14 ? "p-mid" : "p-good"}">${d} days</span></li>`; }).join("") || `<li class="empty">No closes in the next 45 days.</li>`;
  $("unassigned").innerHTML = strong.sort((a, b) => b.score - a.score).slice(0, 6).map(x => wl(x, (x.range ? esc(x.range) + " · " : "") + (x.deadline ? "closes " + esc(x.deadline) + dateTag(x) : "date not confirmed") + " · " + (isStale(x) ? "source not recently checked" : "checked " + esc(x.verified)) + " · " + effElig(x).toLowerCase())).join("") || `<li class="empty">No unassigned strong-fit funders are open.</li>`;
  const past = g.filter(x => isOpen(x) && !x.assignee && x.deadline && days(x.deadline) < 0), sub = g.filter(x => x.submittedBy === me), aw = g.filter(x => x.status === "Awarded");
  $("mehistbody").innerHTML = `<p class="sub">Past cycles with no owner (kept for history, not overdue work)</p><ul class="list">${past.slice(0, 10).map(x => `<li><span><button class="lnk" data-open="${esc(x.id)}">${esc(x.name)}</button><small>closed ${esc(x.deadline)}${dateTag(x)}</small></span></li>`).join("") || `<li class="empty">None.</li>`}</ul><p class="sub">Submitted by me: ${sub.length}. Team awards: ${aw.length} (awards depend on the funder and are not credited to one person).</p>`;
}
function fillFilters() {
  const g = G(), keep = ["fowner", "fstatus", "ftype"].map(i => $(i).value);
  $("fowner").innerHTML = `<option value="">All owners</option><option value="__none">Unassigned</option>` + S.team.map(t => `<option value="${esc(t.id)}">${esc(t.name || t.id)}</option>`).join("");
  $("fstatus").innerHTML = `<option value="">All statuses</option>` + STATUSES.map(s => `<option value="${s}">${s} (${g.filter(x => x.status === s).length})</option>`).join("");
  const types = [...new Set(g.map(grp))].sort();
  $("ftype").innerHTML = `<option value="">All funder types</option>` + types.map(t => `<option value="${t}">${t} (${g.filter(x => grp(x) === t).length})</option>`).join("");
  ["fowner", "fstatus", "ftype"].forEach((i, k) => $(i).value = keep[k]);
}
const TRACKS = ["Grant", "Corporate sponsorship", "Loan or financing", "Fundraising campaign", "In-kind program", "Government or school contract", "Capacity building", "Strategic partnership"];
const trackOf = x => x.track === "School partnership" ? "Government or school contract" : (x.track || "Grant");
const inTrackView = (x, v) => v === "all" || (!v ? ["Grant", "Corporate sponsorship"].includes(trackOf(x)) : trackOf(x) === v);
const ELIG = ["Eligible", "Needs verification", "Ineligible", "Closed"];
const eligOf = x => x.elig || "Needs verification";
const blocked = x => x.elig === "Ineligible" || x.elig === "Closed" || x.dateKind === "Closed";
const staleDays = x => x.verified ? Math.floor((today - new Date(x.verified + "T00:00:00")) / 864e5) : null;
const isStale = x => { const d = staleDays(x); return d === null || d > 90; };
const effElig = x => blocked(x) && !["Ineligible", "Closed"].includes(x.elig) ? "Closed" : eligOf(x);
const eligPill = x => { const e = effElig(x); return `<span class="pill ${e === "Eligible" ? "p-good" : e === "Needs verification" ? "p-mid" : "p-low"}">${esc(e)}</span>`; };
const checkedLine = x => isStale(x) ? `<span class="pill p-low">${x.verified ? "Stale: checked " + esc(x.verified) : "Not checked yet"}</span>` : `<small>Checked ${esc(x.verified)}</small>`;
function renderPipeline() {
  const q = $("q").value.toLowerCase(), fo = $("fowner").value, fs = $("fstatus").value, ft = $("ftype").value, fv = $("fview").value;
  let g = G().filter(x => inMkt(x) && (!fo || (fo === "__none" ? !x.assignee : x.assignee === fo)) && (!fs || x.status === fs) && (!ft || grp(x) === ft) && (fv !== "deadline" || x.deadline) && (fv !== "strong" || (x.score >= 75 && !blocked(x))) && inTrackView(x, $("ftrack").value) && (!$("felig").value || effElig(x) === $("felig").value) && (!q || (x.name + " " + (x.cat || "") + " " + (x.notes || "") + " " + (x.geo || "")).toLowerCase().includes(q)));
  const k = S.sortKey, d = S.sortDir; $("fsort").value = ["score", "deadline", "max", "name", "status", "assignee"].includes(k) ? k : "score";
  g.sort((a, b) => { if (k === "deadline") { const A = a.deadline || "9999", B = b.deadline || "9999"; return A.localeCompare(B) * d; } const A = a[k] ?? "", B = b[k] ?? ""; return (typeof A === "number" && typeof B === "number" ? A - B : String(A).localeCompare(String(B))) * d; });
  if (fv === "deadline") g.sort((a, b) => a.deadline.localeCompare(b.deadline));
  $("rows").innerHTML = g.map(x => `<tr><td data-label="Funder"><button class="lnk" data-open="${esc(x.id)}">${esc(x.name)}</button><small>${esc(x.cat || "")} · ${esc(grp(x))} · ${esc(mkt(x).join(" + "))}</small><small>${eligPill(x)} ${checkedLine(x)}</small>${!["Grant", "Corporate sponsorship"].includes(trackOf(x)) ? `<small><span class="pill p-mid">${esc(trackOf(x))}</span></small>` : ""}${x.decision ? `<small><span class="pill ${x.decision === "Pursue" ? "p-good" : x.decision === "Hold" ? "p-mid" : "p-low"}">${esc(x.decision)}</span>${x.internalDeadline ? " internal deadline " + esc(x.internalDeadline) : ""}</small>` : ""}${x.nextAction ? `<small><b>Next:</b> ${esc(x.nextAction)}${x.nextDate ? " by " + esc(x.nextDate) : ""}</small>` : ""}</td><td data-label="Fit">${pill(x.score)}<small>${x.fitV2 != null && !isNaN(Number(x.fitV2)) ? "V2 score" : "Original score"}${blocked(x) ? " · not counted" : ""}</small></td><td data-label="Award or cap">${esc(x.range || "Not listed")}</td><td data-label="Status">${esc(x.status)}</td><td data-label="Owner">${esc(nameOf(x.assignee) || "Unassigned")}</td><td data-label="Deadline">${esc(x.deadline || "Date unknown")}<small>Date: ${esc(x.deadline ? (x.dateKind || "not marked") : (x.dateKind === "Closed" ? "Closed" : "unknown or rolling"))}${x.deadline && x.dateKind === "Expected" ? " (expected, not confirmed)" : ""}</small></td></tr>`).join("");
  const nf = [fo, fs, ft, fv, $("ftrack").value, $("felig").value, q].filter(Boolean).length; $("nfilt").textContent = nf ? "(" + nf + " active)" : ""; $("clearall").disabled = !nf;
  $("pcount").textContent = g.length + " of " + S.grants.length + " shown" + (S.market ? " (" + S.market + ")" : "") + (nf ? ", " + nf + " filter" + (nf > 1 ? "s" : "") + " on" : "");
}
const parseReports = x => String(x.reportsDue || "").split("\n").map(l => l.trim()).filter(Boolean).map(l => { const m = l.match(/^(\d{4}-\d{2}-\d{2})\s*(.*)$/); return m ? { d: m[1], t: m[2] || "Report due" } : null; }).filter(Boolean);
function renderFollow() {
  const g = G().filter(x => x.status !== "Declined" && x.status !== "Passed");
  const withFu = g.filter(x => x.followUpDate), od = withFu.filter(x => days(x.followUpDate) < 0), soon = withFu.filter(x => days(x.followUpDate) >= 0 && days(x.followUpDate) <= 14);
  const miss = g.filter(x => x.status === "Submitted" && !x.followUpDate);
  const col = (t, a, f) => `<div class="card"><h2>${t}</h2><ul class="list">${a.map(f).join("") || `<li class="empty">None.</li>`}</ul></div>`;
  const row = x => `<li><span><button class="lnk" data-open="${esc(x.id)}">${esc(x.name)}</button><small>${esc(nameOf(x.followUpOwner) || "No owner")} · ${esc(x.followUpNote || x.status)}</small></span><span class="pill p-mid">${esc(x.followUpDate || "set date")}</span></li>`;
  const aw = g.filter(x => x.status === "Awarded" && x.closeoutStatus !== "Closed out"), reps = [];
  aw.forEach(x => parseReports(x).forEach(r => reps.push({ x, ...r })));
  reps.sort((p, q) => p.d.localeCompare(q.d));
  const repOd = reps.filter(r => days(r.d) < 0), repSoon = reps.filter(r => days(r.d) >= 0 && days(r.d) <= 60);
  const sumF = k => aw.reduce((s, x) => s + (Number(x[k]) || 0), 0);
  const repRow = r => `<li><span><button class="lnk" data-open="${esc(r.x.id)}">${esc(r.x.name)}</button><small>${esc(r.t)}</small></span><span class="pill ${days(r.d) < 0 ? "p-low" : days(r.d) <= 14 ? "p-mid" : "p-good"}">${esc(r.d)}</span></li>`;
  const oblig = `<div class="card"><h2>Award reports and obligations</h2><p class="sub">Match still owed: <b>${usd(sumF("matchOwed"))}</b> &middot; Spent, not yet reimbursed: <b>${usd(sumF("reimbursementPending"))}</b> &middot; Active awards: ${aw.length}</p><ul class="list">${repOd.concat(repSoon).map(repRow).join("") || `<li class="empty">No reports due in the next 60 days.</li>`}</ul></div>`;
  $("followcols").innerHTML = (od.length || soon.length || miss.length ? [["Overdue follow-ups", od], ["Due within 14 days", soon], ["Submitted, no follow-up set", miss]].filter(c => c[1].length).map(c => col(c[0], c[1], row)).join("") : `<div class="card compact"><h2>Application follow-ups</h2><p class="sub">None overdue, none due in the next 14 days, and every submitted application has a follow-up date.</p></div>`) + oblig;
  const n = od.length + miss.length + repOd.length; $("fbadge").hidden = !n; $("fbadge").textContent = n;
}
function renderScore() {
  const g = G(), people = S.team.map(t => t.id).concat([""]);
  $("scorerows").innerHTML = people.map(p => {
    const A = g.filter(x => (x.assignee || "") === p), sub = g.filter(x => x.submittedBy === p), dec = g.filter(x => x.decisionBy === p);
    if (!p && !A.length) return "";
    const act = g.reduce((n, x) => n + (x.log || []).filter(l => l.by === p && days(l.at) >= -30).length, 0);
    const mine = g.filter(x => x.followUpOwner === p && x.followUpDate && x.status !== "Declined" && x.status !== "Passed");
    const soon = mine.filter(x => days(x.followUpDate) >= 0 && days(x.followUpDate) <= 14).length, od = mine.filter(x => days(x.followUpDate) < 0).length;
    return `<tr><td><b>${esc(p ? nameOf(p) : "Unassigned")}</b></td><td>${A.length}</td><td>${sub.length}</td><td>${dec.length}</td><td>${act}</td><td>${soon}</td><td>${od ? `<span class="pill p-low">${od}</span>` : 0}</td></tr>`;
  }).join("");
  const sub = g.filter(x => x.submittedBy || ["Submitted", "Awarded", "Declined"].includes(x.status)), won = g.filter(x => x.status === "Awarded"), lost = g.filter(x => x.status === "Declined");
  const req = sub.reduce((s, x) => s + (Number(x.amountRequested) || 0), 0), awd = won.reduce((s, x) => s + (Number(x.amountAwarded) || 0), 0);
  $("teamres").innerHTML = [[sub.length, "submitted or decided"], [won.length, "awarded"], [lost.length, "declined"], [money(req), "requested"], [money(awd), "awarded"]].map(([v, l]) => `<div class="tile"><b>${v}</b><span>${l}</span></div>`).join("");
}
const UPD = ["deadline", "opens", "dateKind", "cycle", "applyUrl", "howToApply", "elig", "eligNote", "source", "verified", "range", "min", "max", "url"];
const findTarget = f => S.grants.find(g => g.id === f.updateOf) || S.grants.find(g => slug(g.name) === slug(f.updateOf || ""));
function updChanges(f, g) { return UPD.filter(k => f[k] != null && f[k] !== "" && String(f[k]) !== String(g[k] ?? "") && !(["applyUrl", "url", "source"].includes(k) && !String(f[k]).startsWith("https://"))); }
function renderUpdates() {
  const list = S.finds.filter(f => f.state === "update");
  $("updcard").hidden = !list.length;
  $("updlist").innerHTML = list.map(f => { const g = findTarget(f); if (!g) return `<li><span><b>${esc(f.updateOf)}</b><small>No matching funder in the pipeline. Add it from the list above or dismiss.</small></span><button class="btn ghost" data-udis="${esc(f.id)}">Dismiss</button></li>`;
    const ch = updChanges(f, g);
    return `<li style="align-items:flex-start"><span><b>${esc(g.name)}</b><small>${esc(f.changeNote || "Changed details from the weekly search")}</small>${ch.length ? ch.map(k => `<small><b>${esc(k)}:</b> ${esc(g[k] ?? "(empty)")} &rarr; ${esc(f[k])}</small>`).join("") : "<small>Nothing differs from what is saved.</small>"}</span><span><button class="btn" data-uapply="${esc(f.id)}" ${ch.length ? "" : "disabled"}>Apply</button> <button class="btn ghost" data-udis="${esc(f.id)}">Dismiss</button></span></li>`; }).join("");
}
function renderFinds() {
  const list = S.finds.filter(f => !f.state || f.state === "new").map(f => ({ ...f, score: scoreOf({ ...f, s: f.s || [3, 3, 3, 3, 3, 1, 3] }) })).sort((a, b) => b.score - a.score);
  const nUp = S.finds.filter(f => f.state === "update").length;
  $("findbadge").hidden = !(list.length + nUp); $("findbadge").textContent = list.length + nUp; renderUpdates();
  $("findnote").textContent = list.length ? "Ranked by fit. Confirm each funder's page before you add it." : "No new finds waiting. Import the weekly search results below.";
  $("findlist").innerHTML = list.map(f => `<div class="card find"><div style="display:flex;justify-content:space-between;gap:8px"><b>${esc(f.name)}</b>${pill(f.score)}</div><span class="sub">${esc(f.funder || "")} ${f.range ? "· " + esc(f.range) : ""} ${f.deadline ? "· due " + esc(f.deadline) : ""}</span><span>${esc(f.why || "")}</span>${f.eligibility ? `<small class="sub">Eligibility: ${esc(f.eligibility)}</small>` : ""}<div class="acts">${String(f.url || "").startsWith("https://") ? `<a class="btn ghost" style="text-decoration:none;display:inline-flex;align-items:center" href="${esc(f.url)}" target="_blank" rel="noopener">Open source</a>` : ""}<button class="btn" data-add="${esc(f.id)}">Add to pipeline</button><button class="btn ghost" data-dismiss="${esc(f.id)}">Dismiss</button></div></div>`).join("");
}
function renderTeam() {
  $("teamlist").innerHTML = S.team.map(t => `<li><span><b>${esc(t.name || t.id)}</b><small>${esc(t.id)} · ${esc(t.role || "writer")}</small></span>${t.id === S.me.email ? "" : `<button class="btn ghost" data-rm="${esc(t.id)}">Remove</button>`}</li>`).join("");
}
function fillLetterSelect() {
  const cur = $("lgrant").value;
  $("lgrant").innerHTML = G().sort((a, b) => b.score - a.score).map(x => `<option value="${esc(x.id)}">${esc(x.name)} (${x.score}%)</option>`).join("");
  if (cur) $("lgrant").value = cur;
}
function renderAll() { if (!S.me) return; renderMine(); fillFilters(); renderPipeline(); renderFollow(); renderScore(); renderFinds(); fillLetterSelect(); renderTeam(); renderCalendar(); renderLibrary(); renderMarkets(); renderGap(); }


/* ---------- funding gap tracker ---------- */
const BUDGET0 = [["app", "App development and upgrades", 22000], ["host", "Hosting, security and maintenance", 7500], ["game", "Board game development and printing", 10000], ["sess", "Student sessions and materials", 12000], ["ment", "Mentors and facilitators", 10000], ["dev", "Student devices and classroom technology", 12000], ["eval", "Evaluation and reporting", 4500], ["mkt", "Marketing and outreach", 3000], ["coord", "Program coordination", 4000]];
const budgetLines = () => { const m = S.meta.find(x => x.id === "budget"); return (m && m.lines && m.lines.length ? m.lines : BUDGET0.map(([id, name, amount]) => ({ id, name, amount }))); };
const usd = n => "$" + Math.round(Number(n) || 0).toLocaleString();
const allocOf = (x, id) => Number((x.alloc || {})[id]) || 0;
function renderGap() {
  const lines = budgetLines(), g = S.grants, admin = S.me.role === "admin";
  let tb = 0, tf = 0, tp = 0, tu = 0;
  const rows = lines.map(l => {
    const by = st => g.filter(x => st.includes(x.status || "Not started") && allocOf(x, l.id) > 0);
    const f = by(["Awarded"]), p = by(["Submitted"]), pr = by(["In progress", "Researching cycle", "Active relationship", "Not started"]);
    const sum = a => a.reduce((s, x) => s + allocOf(x, l.id), 0), F = sum(f), P = sum(p), R = sum(pr), U = Math.max(0, Number(l.amount) - F - P), over = F + P - Number(l.amount);
    tb += Number(l.amount); tf += F; tp += P; tu += U;
    const names = a => a.map(x => `<button class="lnk" data-open="${esc(x.id)}">${esc(x.name)}</button> ${usd(allocOf(x, l.id))}`).join(", ");
    const editing = admin && S.gapEdit; return `<tr><td><b>${esc(l.name)}</b>${over > 0 ? `<small><span class="pill p-low">Over by ${usd(over)}: avoid asking twice for the same cost</span></small>` : ""}${f.length ? `<small>Funded by: ${names(f)}</small>` : ""}${p.length ? `<small>Pending: ${names(p)}</small>` : ""}${pr.length ? `<small>Preparing: ${names(pr)}</small>` : ""}</td><td>${editing ? `<input type="number" data-bl="${esc(l.id)}" value="${esc(l.amount)}" style="width:100px">` : usd(l.amount)}</td><td>${usd(F)}</td><td>${usd(P)}</td><td>${usd(R)}</td><td><b>${usd(U)}</b></td></tr>`;
  }).join("");
  $("gaprows").innerHTML = rows + `<tr><td><b>Total</b></td><td><b>${usd(tb)}</b></td><td><b>${usd(tf)}</b></td><td><b>${usd(tp)}</b></td><td></td><td><b>${usd(tu)}</b></td></tr>`;
  $("gaptiles").innerHTML = [[usd(tb), "program target"], [usd(tf), "funded (Awarded)"], [usd(tp), "pending (Submitted)"], [usd(tu), "remaining"]].map(([n, l]) => `<div class="tile"><b>${n}</b><span>${l}</span></div>`).join(""); $("gapedit").hidden = !admin; $("gapedit").textContent = S.gapEdit ? "Done editing" : "Edit budget";
  $("gapnote").textContent = `${usd(tf)} funded and ${usd(tp)} pending of ${usd(tb)}. Set which budget lines a request covers inside each funder (Budget lines section).`;
}
/* ---------- apply info, calendar, library ---------- */
function v2Box(x) {
  const L = v => Array.isArray(v) ? v.join(", ") : v, rows = [["Program(s) it can fund", x.matchedPrograms], ["Can pay for", x.eligibleExpenses], ["Cannot pay for", x.prohibitedExpenses], ["Suggested request", x.requestAmount ? "$" + Number(x.requestAmount).toLocaleString() : ""], ["Match required", x.matchRequired], ["Paid", x.paymentStructure], ["Grant period", x.performancePeriod], ["Multi-year", x.multiYear], ["Organization requirements", x.orgRequirements], ["Registrations", x.registrations], ["Documents", x.documents], ["Effort", x.effort], ["Confidence", x.verificationConfidence], ["Next verify", x.nextVerifyDate], ["V2 fit score", x.fitV2 != null ? x.fitV2 + "%" : ""]].filter(r => r[1] != null && L(r[1]) !== "" && !(Array.isArray(r[1]) && !r[1].length));
  if (!rows.length) return "";
  return `<details class="apply" open><summary><b>Funding details</b></summary>${rows.map(([k, v]) => `<p><b>${esc(k)}:</b> ${esc(L(v))}</p>`).join("")}</details>`;
}
function applyBox(x) {
  const has = x.howToApply || x.cycle || x.applyUrl || x.opens || x.deadline;
  if (!has) return `<div class="note" style="margin:12px 0">No apply details yet. Fill in the fields below, or an admin can press Update apply info on the Team tab.</div>`;
  const k = x.dateKind ? ` <span class="pill ${x.dateKind === "Confirmed" ? "p-good" : x.dateKind === "Invitation only" ? "p-low" : "p-mid"}">${esc(x.dateKind)}</span>` : "";
  return `<div class="apply"><b>How to apply</b>${k} ${eligPill(x)} ${isStale(x) ? '<span class="pill p-low">Not checked in 90 days: confirm on the funder\'s page</span>' : ""}${x.eligNote ? `<p><b>Eligibility:</b> ${esc(x.eligNote)}</p>` : ""}${x.cycle ? `<p>${esc(x.cycle)}</p>` : ""}${x.opens || x.deadline ? `<p><b>Opens</b> ${esc(x.opens || "n/a")} &nbsp; <b>Closes</b> ${esc(x.deadline || "n/a")}</p>` : ""}${x.howToApply ? `<p>${esc(x.howToApply)}</p>` : ""}${String(x.applyUrl || "").startsWith("https://") ? `<p><a href="${esc(x.applyUrl)}" target="_blank" rel="noopener">Open the application page</a></p>` : ""}</div>`;
}
function renderCalendar() {
  const g = G().filter(x => inMkt(x) && x.status !== "Declined" && x.status !== "Passed");
  const ev = [];
  g.forEach(x => { if (x.opens) ev.push({ d: x.opens, t: "Opens", x }); if (x.deadline) ev.push({ d: x.deadline, t: "Closes", x }); });
  ev.sort((a, b) => a.d.localeCompare(b.d));
  const up = ev.filter(e => days(e.d) >= 0), past = ev.filter(e => days(e.d) < 0 && e.t === "Closes" && isOpen(e.x));
  const none = g.filter(x => !x.opens && !x.deadline && isOpen(x)).sort((a, b) => b.score - a.score);
  const soon = up.filter(e => e.t === "Closes" && days(e.d) <= 45);
  $("calnote").textContent = soon.length ? soon.length + " deadline" + (soon.length > 1 ? "s" : "") + " in the next 45 days: " + soon.map(e => e.x.name + " (" + e.d + ")").join("; ") + "." : "No deadlines in the next 45 days. Dates marked Expected are projected from last year's cycle. Confirm them on the funder's page.";
  const mon = d => new Date(d + "T00:00:00").toLocaleString("en-US", { month: "long", year: "numeric" });
  const line = e => { const n = days(e.d); return `<li><span><button class="lnk" data-open="${esc(e.x.id)}">${esc(e.x.name)}</button><small>${esc(e.d)} · ${e.t === "Opens" ? "Application opens" : "Closes"}${e.x.dateKind === "Expected" ? " (expected)" : ""} · ${esc(nameOf(e.x.assignee) || "unassigned")} · ${esc(e.x.status)}</small></span><span class="pill ${e.t === "Opens" ? "p-good" : n <= 14 ? "p-low" : n <= 45 ? "p-mid" : "p-good"}">${n === 0 ? "today" : n + "d"}</span></li>`; };
  let html = ""; let cur = "";
  up.forEach(e => { const m = mon(e.d); if (m !== cur) { if (cur) html += "</ul></div>"; html += `<div class="card" style="margin-bottom:14px"><h2>${m}</h2><ul class="list">`; cur = m; } html += line(e); });
  if (cur) html += "</ul></div>";
  if (!up.length) html = `<div class="card empty">No dates loaded yet. An admin can press Update apply info on the Team tab.</div>`;
  if (past.length) html += `<div class="card" style="margin-bottom:14px"><h2>Passed, update the next date</h2><ul class="list">${past.map(e => `<li><span><button class="lnk" data-open="${esc(e.x.id)}">${esc(e.x.name)}</button><small>Closed ${esc(e.d)}. Set the next cycle's dates.</small></span><span class="pill p-low">past</span></li>`).join("")}</ul></div>`;
  html += `<div class="card"><h2>No fixed dates</h2><p class="sub">Rolling, invitation-only or not yet researched. Open one to see how to approach it.</p><ul class="list">${none.map(x => `<li><span><button class="lnk" data-open="${esc(x.id)}">${esc(x.name)}</button><small>${esc(x.cycle || "Dates not researched yet")}</small></span><span class="pill ${x.dateKind === "Invitation only" ? "p-low" : x.dateKind === "Rolling" ? "p-good" : "p-mid"}">${esc(x.dateKind || "to check")}</span></li>`).join("") || `<li class="empty">Every open funder has dates.</li>`}</ul></div>`;
  $("calbody").innerHTML = html;
}
function ics() {
  const f = d => d.replace(/-/g, ""), nx = d => { const t = new Date(d + "T00:00:00"); t.setDate(t.getDate() + 1); return iso(t).replace(/-/g, ""); };
  const L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//DIG LIFE//Grant Finder//EN"];
  G().forEach(x => [["opens", "OPENS"], ["deadline", "CLOSES"]].forEach(([k, t]) => { if (x[k]) L.push("BEGIN:VEVENT", "UID:" + x.id + "-" + k + "@diglifegrantfinder", "DTSTAMP:" + iso(today).replace(/-/g, "") + "T000000Z", "DTSTART;VALUE=DATE:" + f(x[k]), "DTEND;VALUE=DATE:" + nx(x[k]), "SUMMARY:" + t + (x.dateKind === "Expected" ? " (expected)" : "") + ": " + x.name.replace(/[,;\\]/g, " "), "DESCRIPTION:" + (String(x.applyUrl || "").startsWith("https://") ? x.applyUrl : ""), "END:VEVENT"); }));
  L.push("END:VCALENDAR");
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([L.join("\r\n")], { type: "text/calendar" })); a.download = "dig-life-grant-dates.ics"; a.click();
}
const libDoc = () => S.meta.find(m => m.id === "library") || { sections: [], docs: [], facts: [] };
const libSave = d => store.set("meta", "library", d);
const inLib = s => !$("libmkt").value || s.market === "All" || !s.market || s.market === $("libmkt").value;
function renderLibrary() {
  const d = libDoc(), admin = S.me.role === "admin", ro = admin ? "" : "readonly", dis = admin ? "" : "disabled";
  $("libadmin").hidden = !admin; $("factadmin").hidden = !admin;
  const cur = $("libfunder").value;
  $("libfunder").innerHTML = `<option value="">No specific funder</option>` + G().sort((a, b) => a.name.localeCompare(b.name)).map(x => `<option value="${esc(x.id)}">${esc(x.name)}</option>`).join("");
  $("libfunder").value = cur;
  $("libtext").innerHTML = (d.sections || []).map((s, i) => inLib(s) ? `<div class="libsec"><div style="display:flex;justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap"><b>${esc(s.title)}</b><span><span class="pill ${s.status === "Approved" ? "p-good" : s.status === "Outdated" ? "p-low" : "p-mid"}">${esc(s.status || "Draft")}</span>${s.status === "Approved" && s.approvedBy ? `<small> by ${esc(nameOf(s.approvedBy))} ${esc(s.approvedAt || "")}</small>` : ""} <span class="pill p-mid" style="background:var(--line);color:var(--ink)">${esc(s.market || "All")}</span> <button class="btn ghost" data-lcopy="${i}">${s.status === "Approved" && !/\[CONFIRM/i.test(s.text || "") ? "Copy" : "Copy as internal draft"}</button>${admin ? `<button class="btn ghost" data-ldel="${i}" style="margin-left:6px">Delete</button>` : ""}</span></div>${s.note ? `<div class="note" style="margin-top:6px;font-size:14px">${esc(s.note)}</div>` : ""}<textarea id="ls${i}" ${ro} style="width:100%;min-height:110px;margin-top:6px;background:var(--bg);border:1px solid var(--line);border-radius:8px;padding:8px">${esc(s.text)}</textarea>${admin ? `<div class="tools" style="margin-top:6px"><select data-lstatus="${i}" aria-label="Status">${["Draft", "Evidence needed", "Approved", "Outdated"].map(v => `<option ${(s.status || "Draft") === v ? "selected" : ""}>${v}</option>`).join("")}</select><select data-lmarket="${i}" aria-label="Market">${["All", "California", "Oklahoma"].map(m => `<option ${s.market === m || (!s.market && m === "All") ? "selected" : ""}>${m}</option>`).join("")}</select><button class="btn ghost" data-lsave="${i}">Save text</button></div>` : ""}</div>` : "").join("") || `<p class="empty">Nothing here yet.${admin ? " Press Load Master Grant Narrative." : " Ask an admin to load it."}</p>`;
  $("libfacts").innerHTML = (d.facts || []).map((f, i) => `<div class="libdoc"><b>${esc(f.k)}</b><input data-fv="${i}" value="${esc(f.v)}" ${ro} style="width:100%;margin-top:4px;background:var(--bg);border:1px solid var(--line);border-radius:6px;padding:6px 8px"><small class="sub">${esc(f.src || "")}${f.note ? " · " + esc(f.note) : ""}</small>${admin ? ` <button class="btn ghost" data-fdel="${i}" style="margin-top:4px">Delete</button>` : ""}</div>`).join("") || `<p class="empty">No facts yet.</p>`;
  $("libdocs").innerHTML = (d.docs || []).map((x, i) => `<div class="libdoc"><label><input type="checkbox" data-dok="${i}" ${x.ok ? "checked" : ""} ${dis}> <b>${esc(x.t)}</b></label><input data-dwhere="${i}" value="${esc(x.where)}" placeholder="Where it lives (link or folder)" ${ro} style="width:100%;margin-top:4px;background:var(--bg);border:1px solid var(--line);border-radius:6px;padding:6px 8px"></div>`).join("") || `<p class="empty">No checklist yet.</p>`;
}
function aiContext() {
  const d = libDoc(), gid = $("libfunder").value, g = gid ? G().find(x => x.id === gid) : null;
  let mk = $("libmkt").value || (g ? (mkt(g).find(m => m !== "National") || "") : "");
  const L = ["INSTRUCTIONS: Only text marked APPROVED is cleared for funders; treat DRAFT, EVIDENCE NEEDED and OUTDATED text as unverified and flag it. You are helping draft a grant application or sponsorship request for DIG LIFE. Use ONLY the facts and sections below. Do not invent numbers, dates, names, outcomes or quotes. Where something is missing or marked [CONFIRM], write [CONFIRM: what is needed] instead of guessing. Sections marked DRAFT are unverified. Match the funder's priorities and any word limit. Never include student names or personal details. Write for the market named below.", "", "MARKET: " + (mk || "California and Oklahoma")];
  if (g) { L.push("", "FUNDER: " + g.name, "Type: " + grp(g) + " · Market: " + mkt(g).join(" + ") + " · Range: " + (g.range || "unknown") + " · Fit " + g.score + "%", "Dates: opens " + (g.opens || "n/a") + ", closes " + (g.deadline || "n/a") + (g.dateKind ? " (" + g.dateKind + ")" : ""), g.cycle ? "Cycle: " + g.cycle : "", g.howToApply ? "How to apply: " + g.howToApply : "", g.applyUrl ? "Application page: " + g.applyUrl : "", g.notes ? "Notes: " + g.notes : "", "Why it fits: " + why(g), "Eligibility: " + eligOf(g) + (g.eligNote ? " (" + g.eligNote + ")" : "") + (isStale(g) ? " . WARNING: not checked in 90 days, confirm dates and eligibility before relying on them." : "")); }
  L.push("", "FACTS (single source of truth):"); (d.facts || []).forEach(f => L.push("- " + f.k + ": " + f.v + (f.note ? " " + f.note : "")));
  L.push("", "NARRATIVE SECTIONS:"); (d.sections || []).filter(s => !mk || s.market === "All" || !s.market || s.market === mk).forEach(s => L.push("", "## " + s.title + " [" + (s.status || "Draft").toUpperCase() + "]", s.text));
  return L.filter(x => x !== undefined).join("\n");
}
function wireLibrary() {
  $("libtext").onclick = async e => {
    const c = e.target.dataset.lcopy, s = e.target.dataset.lsave, x = e.target.dataset.ldel, d = libDoc();
    if (c !== undefined) { const t = $("ls" + c).value, st = (d.sections[c] || {}).status || "Draft"; const ready = st === "Approved" && !/\[CONFIRM/i.test(t); copy(ready ? t : "INTERNAL DRAFT, NOT APPROVED (" + st + (/\[CONFIRM/i.test(t) ? ", has [CONFIRM] gaps" : "") + "). Do not send to a funder.\n\n" + t, e.target); }
    if (s !== undefined) { const secs = [...d.sections]; secs[s] = { ...secs[s], text: $("ls" + s).value }; await libSave({ ...d, sections: secs }); }
    if (x !== undefined && confirm("Delete this section?")) await libSave({ ...d, sections: d.sections.filter((_, i) => i !== Number(x)) });
  };
  $("libtext").onchange = async e => { const st = e.target.dataset.lstatus, mk = e.target.dataset.lmarket, d = libDoc(), secs = [...d.sections]; if (st !== undefined) secs[st] = { ...secs[st], status: e.target.value, ...(e.target.value === "Approved" ? { approvedBy: S.me.email, approvedAt: iso(today) } : { approvedBy: "", approvedAt: "" }) }; else if (mk !== undefined) secs[mk] = { ...secs[mk], market: e.target.value }; else return; await libSave({ ...d, sections: secs }); };
  $("libmkt").onchange = renderLibrary;
  $("aictx").onclick = () => { $("aiprev").value = aiContext(); $("aiprevbox").hidden = false; $("aiprev").focus(); }; $("aiclose").onclick = () => $("aiprevbox").hidden = true; $("aicopy").onclick = async () => { const ok = await copy($("aiprev").value, $("aicopy")); $("aimsg").textContent = ok ? "Copied to your clipboard. Nothing was sent anywhere." : "Copy failed. Select the text in the preview and copy it by hand."; };
  $("libadd").onclick = async () => { const t = $("libnewtitle").value.trim(); if (!t) return; const d = libDoc(); await libSave({ ...d, sections: [...(d.sections || []), { title: t, text: "", market: "All", status: "Draft" }] }); $("libnewtitle").value = ""; };
  $("libstarter").onclick = async () => {
    try { const st = await (await fetch("narrative-starter.json?v=" + Date.now())).json(), d = libDoc(), have = new Set((d.sections || []).map(s => s.title));
      const add = st.sections.filter(s => !have.has(s.title)), fh = new Set((d.facts || []).map(f => f.k)), norm = t => String(t || "").replace(/\s+/g, " ").trim();
      let upd = 0, kept = 0; const cur = (d.sections || []).map(c => { const r = st.sections.find(s => s.title === c.title && s.replaces); if (!r) return c; if (norm(c.text) === norm(r.replaces)) { upd++; return { ...c, text: r.text, note: r.note || c.note, status: r.status || c.status, approvedBy: "", approvedAt: "" }; } if (norm(c.text) !== norm(r.text)) kept++; return c; });
      await libSave({ ...d, sections: [...cur, ...add], facts: [...(d.facts || []), ...st.facts.filter(f => !fh.has(f.k))], docs: (d.docs || []).length ? d.docs : st.docs.map(t => ({ t, where: "", ok: false })) });
      $("libmsg").textContent = add.length + " sections added, " + upd + " reworded" + (kept ? ", " + kept + " left alone because your team edited them" : "") + "."; } catch (e) { $("libmsg").textContent = "Could not load narrative-starter.json"; }
  };
  $("libfacts").onchange = async e => { const i = e.target.dataset.fv; if (i === undefined) return; const d = libDoc(), f = [...d.facts]; f[i] = { ...f[i], v: e.target.value }; await libSave({ ...d, facts: f }); };
  $("libfacts").onclick = async e => { const i = e.target.dataset.fdel; if (i !== undefined && confirm("Delete this fact?")) { const d = libDoc(); await libSave({ ...d, facts: d.facts.filter((_, j) => j !== Number(i)) }); } };
  $("factadd").onclick = async () => { const k = prompt("Fact name (for example: Students served 2025)"); if (!k) return; const d = libDoc(); await libSave({ ...d, facts: [...(d.facts || []), { k, v: "[CONFIRM]", src: "", note: "" }] }); };
  $("libdocs").onchange = async e => { if (S.me.role !== "admin") return; const d = libDoc(), docs = [...(d.docs || [])], ok = e.target.dataset.dok, w = e.target.dataset.dwhere; if (ok !== undefined) docs[ok] = { ...docs[ok], ok: e.target.checked }; if (w !== undefined) docs[w] = { ...docs[w], where: e.target.value }; await libSave({ ...d, docs }); };
  $("icsbtn").onclick = ics;
  $("applybtn").onclick = async () => { if (!confirm("Update dates, eligibility, tracks and how-to-apply text on funders already in the pipeline? Owners, statuses and notes are not changed.")) return;
    try { const info = await (await fetch("apply-info.json?v=" + Date.now())).json(); let n = 0;
      for (const r of info) { const g = S.grants.find(x => x.id === "s-" + r.id) || S.grants.find(x => slug(x.name) === slug(r.name || "")); if (!g && r.new) { const { id, new: base, ...rest } = r; await store.set("grants", "s-" + id, { ...base, ...rest, notes: "Added from research file", assignee: "", log: [{ at: iso(today), by: S.me.email, msg: "added with apply info" }] }); n++; continue; } if (!g) continue; const { id, new: _n, ...patch } = r; await update(g.id, patch, "apply info and dates updated from research file"); n++; }
      $("applymsg").textContent = n + " funders updated"; } catch (e) { $("applymsg").textContent = "Could not load apply-info.json"; }
  };
}

/* ---------- detail panel ---------- */
function why(x) {
  const hi = [], lo = []; W.forEach(([n], i) => { const v = Number(x.s[i]) || 0; if (i !== 5 && v >= 4) hi.push(n.toLowerCase()); if (i !== 5 && v <= 2) lo.push(n.toLowerCase()); });
  let t = hi.length ? "Strong on " + hi.join(", ") + "." : "No factor scores 4 or higher yet."; if (lo.length) t += " Watch " + lo.join(", ") + ".";
  if ((Number(x.s[5]) || 0) <= 1) t += " No relationship yet, so a short intro email first would help."; return t;
}
function openPanel(id) {
  const x = G().find(g => g.id === id); if (!x) return; const p = $("panel");
  const people = o => `<option value="">${o}</option>` + S.team.map(t => `<option value="${esc(t.id)}">${esc(t.name || t.id)}</option>`).join("");
  p.innerHTML = `<button class="btn ghost" id="pclose">Close</button>
  <div class="field" style="margin-top:10px"><label for="f-name">Funder</label><input id="f-name" value="${esc(x.name)}"></div>
  <span class="sub">${esc(x.cat || "")} · ${esc(grp(x))} · ${esc(x.geo || "")}</span>
  <div class="why"><b>Fit ${x.score}%.</b> ${esc(why(x))}</div>
  ${applyBox(x)}${v2Box(x)}
  <div class="row2"><div class="field"><label for="f-status">Status</label><select id="f-status">${STATUSES.map(s => `<option>${s}</option>`).join("")}</select></div>
  <div class="field"><label for="f-assignee">Owner</label><select id="f-assignee">${people("Unassigned")}</select></div></div>
  <div class="row2"><div class="field"><label for="f-opens">Opens</label><input type="date" id="f-opens" value="${esc(x.opens || "")}"></div>
  <div class="field"><label for="f-deadline">Closes (deadline)</label><input type="date" id="f-deadline" value="${esc(x.deadline || "")}"></div></div>
  <div class="row2"><div class="field"><label for="f-elig">Eligibility</label><select id="f-elig">${ELIG.map(v => `<option>${v}</option>`).join("")}</select></div><div class="field"><label for="f-source">Source (where you checked)</label><input id="f-source" value="${esc(x.source || "")}" placeholder="https://..."></div></div>
  <div class="row2"><div class="field"><label for="f-eligNote">Why (eligibility note)</label><input id="f-eligNote" value="${esc(x.eligNote || "")}"></div></div>
  <div class="row2"><div class="field"><label for="f-market">Market</label><select id="f-market">${[["", "Auto (" + mkt({ geo: x.geo }).join(" + ") + ")"], ["California", "California"], ["Oklahoma", "Oklahoma"], ["Both", "California and Oklahoma"], ["National", "National only"]].map(([v, l]) => `<option value="${v}">${l}</option>`).join("")}</select></div>
  <div class="field"><label for="f-dateKind">Dates are</label><select id="f-dateKind">${["", "Confirmed", "Expected", "Rolling", "Invitation only", "Check page", "Closed", "Unknown"].map(v => `<option value="${v}">${v || "Not set"}</option>`).join("")}</select></div>
  <div class="field"><label for="f-cycle">Cycle in plain words</label><input id="f-cycle" value="${esc(x.cycle || "")}"></div></div>
  <div class="field"><label for="f-applyUrl">Where to apply (https link)</label><input id="f-applyUrl" value="${esc(x.applyUrl || "")}"></div>
  <div class="field"><label for="f-howToApply">How to apply</label><textarea id="f-howToApply" style="min-height:110px">${esc(x.howToApply || "")}</textarea></div>
  <div class="row2">
  <div class="field"><label for="f-amountRequested">Amount requested ($)</label><input type="number" id="f-amountRequested" value="${esc(x.amountRequested || "")}"></div></div>
  <div class="row2"><div class="field"><label for="f-followUpOwner">Follow-up owner</label><select id="f-followUpOwner">${people("None")}</select></div>
  <div class="field"><label for="f-followUpDate">Follow up by</label><input type="date" id="f-followUpDate" value="${esc(x.followUpDate || "")}"></div></div>
  <div class="field"><label for="f-followUpNote">Follow-up note</label><input id="f-followUpNote" value="${esc(x.followUpNote || "")}"></div>
  ${x.status === "Awarded" ? `<div class="row2"><div class="field"><label for="f-awardedTo">Awarded to (winner)</label><select id="f-awardedTo">${people("Not set")}</select></div><div class="field"><label for="f-amountAwarded">Amount awarded ($)</label><input type="number" id="f-amountAwarded" value="${esc(x.amountAwarded || "")}"></div></div>` : ""}
  <p class="sub">${x.submittedBy ? "Submitted by " + esc(nameOf(x.submittedBy)) + " on " + esc(x.submittedAt || "") : "Not submitted yet"}</p>
  <div class="apply" style="margin:10px 0"><b>Decision record</b>
  <div class="row2"><div class="field"><label for="f-decision">Decision</label><select id="f-decision"><option value="">Not decided</option><option>Pursue</option><option>Hold</option><option>Decline</option></select></div><div class="field"><label for="f-internalDeadline">Internal deadline (before the funder's)</label><input type="date" id="f-internalDeadline" value="${esc(x.internalDeadline || "")}"></div></div>
  <div class="field"><label for="f-decisionReason">Reason (one sentence)</label><input id="f-decisionReason" value="${esc(x.decisionReason || "")}"></div>
  <div class="field"><label for="f-submitter">Authorized to submit</label><select id="f-submitter">${people("Not set")}</select></div>
  <p class="sub">${x.decisionBy ? "Decided by " + esc(nameOf(x.decisionBy)) + " on " + esc(x.decisionAt || "") : "No decision recorded yet"}</p></div>
  <div class="apply" style="margin:10px 0"><b>AI-assisted draft review</b>
  <div class="field"><label for="f-aiUsed">Did AI help draft any of this application?</label><select id="f-aiUsed"><option value="">Not set</option><option>No</option><option>Yes</option></select></div>
  ${x.aiUsed === "Yes" ? `<div class="field"><label for="f-reviewNote">What was checked (facts, numbers, claims)</label><input id="f-reviewNote" value="${esc(x.reviewNote || "")}"></div><div class="tools"><button class="btn ghost" id="revbtn">${x.reviewedBy ? "Re-review: mark reviewed by me today" : "Mark reviewed by me"}</button></div><p class="sub">${x.reviewedBy ? "Reviewed by " + esc(nameOf(x.reviewedBy)) + " on " + esc(x.reviewedAt || "") + (x.reviewedBy === x.assignee ? ". The reviewer is also the assigned writer; a second person is better." : "") : "Not reviewed yet. A person must check every fact, number and claim against the Fact sheet before this is submitted."}</p>` : ""}</div>
  ${x.status === "Awarded" ? `<div class="apply" style="margin:10px 0"><b>Award closeout</b>
  <div class="row2"><div class="field"><label for="f-grantStart">Grant period starts</label><input type="date" id="f-grantStart" value="${esc(x.grantStart || "")}"></div><div class="field"><label for="f-grantEnd">Grant period ends</label><input type="date" id="f-grantEnd" value="${esc(x.grantEnd || "")}"></div></div>
  <div class="field"><label for="f-paymentTerms">Payment terms (advance, reimbursement, installments)</label><input id="f-paymentTerms" value="${esc(x.paymentTerms || "")}"></div>
  <div class="field"><label for="f-restrictions">Award terms and restrictions (what the money may and may not pay for)</label><textarea id="f-restrictions" style="min-height:70px">${esc(x.restrictions || "")}</textarea></div>
  <div class="row2"><div class="field"><label for="f-matchOwed">Match still owed ($)</label><input type="number" min="0" id="f-matchOwed" value="${esc(x.matchOwed || "")}"></div><div class="field"><label for="f-reimbursementPending">Spent, not yet reimbursed ($)</label><input type="number" min="0" id="f-reimbursementPending" value="${esc(x.reimbursementPending || "")}"></div></div>
  <div class="field"><label for="f-reportsDue">Reports due (one per line: YYYY-MM-DD what is due)</label><textarea id="f-reportsDue" style="min-height:70px" placeholder="2027-06-30 Interim report">${esc(x.reportsDue || "")}</textarea></div>
  <div class="field"><label for="f-closeoutStatus">Closeout status</label><select id="f-closeoutStatus">${["Active", "Reporting", "Closed out"].map(v => `<option>${v}</option>`).join("")}</select></div></div>` : ""}
  <div class="row2"><div class="field"><label for="f-track">Track</label><select id="f-track">${TRACKS.map(v => `<option>${v}</option>`).join("")}</select></div><div class="field"><label for="f-nextDate">Next action by</label><input type="date" id="f-nextDate" value="${esc(x.nextDate || "")}"></div></div>
  <div class="field"><label for="f-nextAction">Next action (one line: who does what)</label><input id="f-nextAction" value="${esc(x.nextAction || "")}"></div>
  <div class="field"><label for="f-verified">Last checked on funder's site (stale after 90 days)</label><input type="date" id="f-verified" value="${esc(x.verified || "")}"></div>
  <div class="field"><label for="f-url">Funder page (https)</label><input id="f-url" value="${esc(x.url || "")}"></div>
  <div class="field"><label for="f-notes">Notes</label><textarea id="f-notes" style="min-height:100px">${esc(x.notes || "")}</textarea></div>
  <details><summary class="sub" style="cursor:pointer">Budget lines this request pays for</summary><p class="sub">Dollars this funder would cover on each DIG STEP LIFE LITERACY line. Feeds the Budget gap tab.</p><div class="fx">${budgetLines().map(l => `<label for="al-${esc(l.id)}">${esc(l.name)}</label><input type="number" min="0" id="al-${esc(l.id)}" value="${esc(allocOf(x, l.id) || "")}">`).join("")}</div></details>
  <details><summary class="sub" id="v2sum" style="cursor:pointer">Fit score V2: 8 factors${x.fitV2 != null ? " (in use: " + Math.round(x.fitV2) + "%)" : " (not set; the 7-factor score above is in use)"}</summary><p class="sub">Rate 1 to 5, or leave Unknown. Unknown factors are left out, never averaged. Setting any factor switches this funder to the V2 score.</p><div class="fx">${W2.map(([n, w], i) => `<label for="v2${i}">${n} (${w}%)</label><select id="v2${i}"><option value="">Unknown</option>${[1, 2, 3, 4, 5].map(v => `<option>${v}</option>`).join("")}</select>`).join("")}</div></details>
  <details><summary class="sub" style="cursor:pointer">Fit scores, original 7 factors (1 to 5)</summary><div class="fx">${W.map(([n], i) => `<label for="sc${i}">${n}</label><select id="sc${i}">${[1, 2, 3, 4, 5].map(v => `<option>${v}</option>`).join("")}</select>`).join("")}</div></details>
  ${String(x.url || "").startsWith("https://") ? `<p><a href="${esc(x.url)}" target="_blank" rel="noopener">Open the funder's page</a></p>` : ""}
  <button class="btn" id="pletter">Draft a letter for this funder</button><button class="btn ghost" id="pai" style="margin-left:8px">Copy context for AI</button>${S.me.role === "admin" ? `<button class="btn ghost" id="premove" style="margin-left:8px">Remove funder</button>` : ""}
  <div class="log"><b>Activity</b>${(x.log || []).map(l => `<span>${esc(l.at)} · ${esc(nameOf(l.by))}: ${esc(l.msg)}</span>`).join("") || "<span>No changes yet.</span>"}</div>`;
  ["status", "assignee", "followUpOwner", "awardedTo", "dateKind", "market", "elig", "track", "decision", "submitter", "closeoutStatus", "aiUsed"].forEach(k => { const e = $("f-" + k); if (e) e.value = x[k] || (k === "status" ? "Not started" : k === "track" ? "Grant" : k === "closeoutStatus" ? "Active" : k === "elig" ? "Needs verification" : ""); });
  W.forEach((_, i) => $("sc" + i).value = Number(x.s[i]) || 3);
  W2.forEach((_, i) => { const f = (x.fitV2Factors || [])[i]; $("v2" + i).value = f && f.rating ? String(f.rating) : ""; });
  p.hidden = false; $("pclose").onclick = () => p.hidden = true;
  ["name", "status", "assignee", "opens", "deadline", "dateKind", "market", "elig", "track", "decision", "decisionReason", "internalDeadline", "submitter", "aiUsed", "reviewNote", "grantStart", "grantEnd", "paymentTerms", "restrictions", "matchOwed", "reimbursementPending", "reportsDue", "closeoutStatus", "nextAction", "nextDate", "source", "eligNote", "cycle", "applyUrl", "howToApply", "amountRequested", "followUpOwner", "followUpDate", "followUpNote", "awardedTo", "amountAwarded", "verified", "url", "notes"].forEach(k => {
    const e = $("f-" + k); if (!e) return;
    e.onchange = async () => { let v = e.value; if ((k === "url" || k === "applyUrl" || k === "source") && v && !v.startsWith("https://")) { alert("Use a link that starts with https://"); e.value = x[k] || ""; return; } if (k.startsWith("amount") || k === "matchOwed" || k === "reimbursementPending") v = Number(v) || 0; if (k === "decision" && (v === "Hold" || v === "Decline") && !($("f-decisionReason").value || "").trim()) { alert("Add a one-sentence reason first, then choose " + v + "."); e.value = x.decision || ""; $("f-decisionReason").focus(); return; }
      if (k === "status" && v === "Submitted") { const g = S.grants.find(z => z.id === id) || x, miss = []; if (g.decision !== "Pursue") miss.push("no Pursue decision is recorded"); if (!g.submitter) miss.push("no authorized submitter is set"); if (g.aiUsed === "Yes" && !g.reviewedBy) miss.push("AI-assisted text has not been reviewed by a person"); if (g.aiUsed === "Yes" && g.reviewedBy && g.reviewedBy === g.assignee) miss.push("the AI draft was reviewed only by its own writer"); if (miss.length && !confirm("Before marking Submitted: " + miss.join(" and ") + ". Mark Submitted anyway?")) { e.value = g.status || "Not started"; return; } }
      if (k === "aiUsed") { await update(id, { aiUsed: v, ...(v !== "Yes" ? { reviewedBy: "", reviewedAt: "", reviewNote: "" } : {}) }, "AI-assisted: " + (v || "cleared")); openPanel(id); return; }
      if (k === "decision") { await update(id, { decision: v, decisionBy: S.me.email, decisionAt: iso(today) }, "decision: " + (v || "cleared") + ($("f-decisionReason").value ? " (" + $("f-decisionReason").value + ")" : "")); openPanel(id); return; }
      await update(id, { [k]: v }); if (k === "status" || k === "followUpDate") openPanel(id); };
  });
  budgetLines().forEach(l => { const e = $("al-" + l.id); if (e) e.onchange = async () => { const al = { ...(x.alloc || {}) }; al[l.id] = Number(e.value) || 0; x.alloc = al; await update(id, { alloc: al }, "budget line " + l.name + " set to " + usd(al[l.id])); }; });
  W2.forEach((_, i) => $("v2" + i).onchange = async () => { const fs = W2.map((__, j) => { const old = (x.fitV2Factors || [])[j] || {}, v = $("v2" + j).value; return { rating: v ? Number(v) : null, note: old.note || "" }; }); await update(id, { fitV2Factors: fs, fitV2: fitV2Of(fs) }, "fit score V2 updated"); const sm = $("v2sum"); if (sm) sm.textContent = "Fit score V2: 8 factors (in use: " + (fitV2Of(fs) ?? "n/a") + "%)"; });
  W.forEach((_, i) => $("sc" + i).onchange = async () => { const s = W.map((__, j) => Number($("sc" + j).value)); await update(id, { s }, "fit scores updated"); openPanel(id); });
  if ($("premove")) $("premove").onclick = async () => { if (confirm("Remove " + x.name + " from the pipeline for everyone?")) { await store.del("grants", id); p.hidden = true; } };
  if ($("revbtn")) $("revbtn").onclick = async () => { await update(id, { reviewedBy: S.me.email, reviewedAt: iso(today), reviewNote: ($("f-reviewNote") || {}).value || "" }, "AI-assisted draft reviewed"); openPanel(id); };
  $("pai").onclick = () => { $("libfunder").value = id; $("libmkt").value = ""; p.hidden = true; go("library"); $("aictx").click(); };
  $("pletter").onclick = () => { p.hidden = true; fillLetterSelect(); $("lgrant").value = id; $("lgrant").dispatchEvent(new Event("change")); go("letters"); };
}

/* ---------- letters ---------- */
function buildLetter() {
  const g = G().find(x => x.id === $("lgrant").value) || { name: "[Funder]" };
  const ask = "$" + Number($("lask").value || 0).toLocaleString(), to = $("lcontact").value.trim() || "Program Officer";
  const impact = $("lnums").value === "yes" && $("pnum").value.trim() ? ` ${ORG.name} has served ${$("pnum").value.trim()}.` : "";
  const sig = `${ORG.who}\n${$("ptitle").value}, ${ORG.name}\n${ORG.email} · ${ORG.phone}\n${ORG.addr}`;
  const prog = `DIG STEP LIFE LITERACY: The Game of Dreamz is a free hybrid app and board game lab for students in grades 6 to 12. Students play a 36-space figure-8 game where money, health, career, community and entrepreneurship choices carry real costs, then work through five sessions with mentors in cohorts of up to 20. The program is free to students, and our local partners include LBUSD, the Downtown Long Beach Alliance and the Port of Long Beach.`;
  const T = {
    loi: `Dear ${to},\n\n${ORG.name}, a 501(c)(3) nonprofit (EIN ${ORG.ein}) founded in 2021 in Long Beach, California, respectfully requests ${ask} from ${g.name} to launch and scale DIG STEP LIFE LITERACY.\n\n${prog}${impact}\n\nThe funds would cover app development and hosting, 25 physical game kits, student devices, mentor stipends, student meals and an independent evaluation of student outcomes. We selected ${g.name} because its priorities match our work with young people in underserved communities.\n\nWe would welcome a short call to learn whether this fits your current cycle and to answer questions. We can send our full budget and evaluation plan on request.\n\nWith appreciation,\n\n${sig}`,
    intro: `Subject: DIG LIFE and ${g.name}\n\nDear ${to},\n\nI lead ${ORG.name}, a Long Beach youth nonprofit. We are building DIG STEP LIFE LITERACY, a free app and board game that teaches students in grades 6 to 12 how money, credit, careers and health decisions work.${impact}\n\nI am planning a request to ${g.name} of about ${ask}. Before I apply, could we have 15 minutes to confirm that the project fits your current priorities and timeline? I can send a one-page summary first if that is easier.\n\nThank you for your time.\n\n${sig}`,
    support: `Subject: Request for a letter of support, DIG STEP LIFE LITERACY\n\nDear ${to},\n\nThank you for your partnership with ${ORG.name}. We are applying for ${ask} to expand DIG STEP LIFE LITERACY, our free app and board game lab for students in grades 6 to 12, and a letter of support from your organization would strengthen the application.\n\nA letter of about one page that describes how we work together and why the program matters to your students or community would be ideal. I will send a draft you can edit, the funder's guidelines and the deadline. We are applying to ${g.name}.\n\nCould you let me know by [date]? Thank you.\n\n${sig}`,
    thanks: `Dear ${to},\n\nThank you for ${g.name}'s support of ${ORG.name}. Your gift means DIG STEP LIFE LITERACY stays free for students in Long Beach.\n\nHere is what your support is doing: [two sentences on what was funded and what students did with it].${impact}\n\nWe will send you a progress update by [date], and I would be glad to host you at a session or the student showcase. Please tell me if you would prefer a different kind of update.\n\nWith gratitude,\n\n${sig}`
  };
  $("ltext").value = T[$("ltype").value]; renderLetterCheck();
}
const GRANTLIKE = ["Grant", "Corporate sponsorship", "Capacity building"];
function letterCheck() {
  const x = G().find(z => z.id === $("lgrant").value), lt = $("ltype").value, ask = Number($("lask").value || 0), block = [], review = [], info = [];
  if (!x) return { block: ["Choose a funder."], review, info, x };
  const tr = trackOf(x), hasAsk = ["loi", "intro", "support"].includes(lt), cap = Number(x.max) || 0, hard = cap > 0 && /up to|maximum|max\b/i.test(x.range || "");
  info.push("Type: " + tr, "Requested: " + (hasAsk && ask ? "$" + ask.toLocaleString() : "not entered"), "Cap: " + (cap ? (hard ? "$" + cap.toLocaleString() + " (stated cap)" : "$" + cap.toLocaleString() + " is the top of the listed range, not confirmed as a cap") : "not listed"), "Eligibility: " + effElig(x));
  if (blocked(x)) block.push("This funder is marked " + effElig(x) + ". Do not send a request.");
  if (hasAsk && !ask) block.push("Enter the amount you are asking this funder for. The program budget is not used by default.");
  if (hasAsk && ask && cap && ask > cap) (hard ? block : review).push("The ask ($" + ask.toLocaleString() + ") is above " + (hard ? "the stated cap of $" : "the top of the listed range, $") + cap.toLocaleString() + (hard ? ". Lower the ask yourself; it is not changed for you." : ". Confirm the real limit with the funder."));
  if (hasAsk && ask && !cap) review.push("No cap is listed, so the ask can't be checked.");
  if (lt === "loi" && !GRANTLIKE.includes(tr)) block.push("The letter of inquiry template is written for grants and sponsorships. This is a " + tr.toLowerCase() + ". Use the internal draft and write it to that funder's own process.");
  else if (["intro", "support"].includes(lt) && !GRANTLIKE.includes(tr)) review.push("This template assumes a grant or sponsorship, and this funder is a " + tr.toLowerCase() + ". Check the wording fits.");
  if (lt === "thanks" && !["Awarded", "Active relationship"].includes(x.status)) review.push("Thank-you letters are for funders that have given. Status here is " + x.status + ".");
  if (!blocked(x) && effElig(x) !== "Eligible") review.push("Eligibility still needs verification at the funder's own page.");
  if (/\[[^\]]+\]/.test($("ltext").value)) review.push("The draft has [bracketed] placeholders to fill in.");
  if ($("lnums").value === "yes") review.push("Impact numbers are included. Confirm the student count basis first.");
  return { block, review, info, x };
}
function renderLetterCheck() {
  const c = letterCheck(), st = c.block.length ? "block" : c.review.length ? "review" : "ready";
  $("lcheck").innerHTML = `<b>Funder check</b> <span class="pill ${st === "ready" ? "p-good" : st === "review" ? "p-mid" : "p-low"}">${st === "ready" ? "Ready to copy" : st === "review" ? "Needs review" : "Blocked"}</span><ul class="list" style="margin-top:6px">${c.info.map(i => `<li><small>${esc(i)}</small></li>`).join("")}</ul>${c.block.length ? `<p class="sub"><b>Blocked:</b> ${c.block.map(esc).join(" ")}</p>` : ""}${c.review.length ? `<p class="sub"><b>Review:</b> ${c.review.map(esc).join(" ")}</p>` : ""}`;
  $("lackrow").style.display = st === "review" ? "block" : "none";
  $("lcopy").disabled = st === "block" || (st === "review" && !$("lack").checked);
  $("lcopy").title = st === "block" ? "Blocked: see the Funder check" : "";
  return st;
}
async function copyLetter(internal) {
  const c = letterCheck(); let t = $("ltext").value;
  if (internal) t = "INTERNAL DRAFT, NOT FOR SENDING\n" + c.info.join(" | ") + "\n" + [...c.block, ...c.review].map(i => "- " + i).join("\n") + "\n\n" + t;
  let ok = false; try { await navigator.clipboard.writeText(t); ok = true; } catch (e) { const a = $("ltext"); a.select(); try { ok = document.execCommand("copy"); } catch (x) {} }
  $("lmsg").textContent = ok ? (internal ? "Copied as an internal draft, labeled not for sending." : "Copied the funder-ready letter.") : "Copy failed. Select the draft text and copy it by hand.";
}
async function copy(t, btn) { let ok = false; try { await navigator.clipboard.writeText(t); ok = true; } catch (e) { const a = $("ltext"); a.select(); try { ok = document.execCommand("copy"); } catch (x) {} } const o = btn.textContent; btn.textContent = ok ? "Copied" : "Copy failed: select and copy by hand"; setTimeout(() => btn.textContent = o, 2500); return ok; }

import { startTour, maybeTour } from "./tour.js";
/* ---------- wiring ---------- */
function go(tab) { if (document.querySelector('#tabs .sec[data-tab="' + tab + '"]')) { $("moretab").setAttribute("aria-expanded", "true"); document.querySelectorAll("#tabs .sec").forEach(b => b.classList.add("show")); } document.querySelectorAll("#app section").forEach(s => s.hidden = s.id !== tab); document.querySelectorAll("#tabs button").forEach(b => b.setAttribute("aria-selected", b.dataset.tab === tab)); $("mkts").hidden = !["pipeline", "calendar"].includes(tab); if (tab === "letters") buildLetter(); history.replaceState(null, "", "#" + tab); }
function wire() {
  $("tabs").onclick = e => { const b = e.target.closest("button"); if (b) go(b.dataset.tab); };
  document.addEventListener("click", e => { const o = e.target.closest("[data-open]"); if (o) openPanel(o.dataset.open); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") $("panel").hidden = true; });
  ["q", "fowner", "fstatus", "ftype", "fview", "felig", "ftrack"].forEach(i => $(i).addEventListener("input", renderPipeline));
  $("fsort").onchange = e => { const k = e.target.value; S.sortKey = k; S.sortDir = (k === "score" || k === "max") ? -1 : 1; renderPipeline(); };
  $("clearall").onclick = () => { ["q", "fowner", "fstatus", "ftype", "ftrack", "felig", "fview"].forEach(i => $(i).value = ""); renderPipeline(); };
  $("gapedit").onclick = () => { S.gapEdit = !S.gapEdit; renderGap(); };
  $("moretab").onclick = () => { const o = $("moretab").getAttribute("aria-expanded") !== "true"; $("moretab").setAttribute("aria-expanded", o); document.querySelectorAll("#tabs .sec").forEach(b => b.classList.toggle("show", o)); };
  document.querySelector("thead").onclick = e => { const k = e.target.dataset.sort; if (!k) return; S.sortDir = k === S.sortKey ? -S.sortDir : (k === "score" || k === "max" ? -1 : 1); S.sortKey = k; renderPipeline(); };
  $("addfunder").onclick = async () => { const id = "u-" + Date.now(); await store.set("grants", id, { name: "New funder", cat: "Added by team", type: "Foundation", geo: "", range: "", min: 0, max: 0, s: [3, 3, 3, 3, 3, 1, 3], status: "Not started", assignee: S.me.email, notes: "", log: [{ at: iso(today), by: S.me.email, msg: "added funder" }] }); setTimeout(() => openPanel(id), 150); };
  $("findlist").onclick = async e => {
    const a = e.target.dataset.add, d = e.target.dataset.dismiss;
    if (a) { const f = S.finds.find(x => x.id === a); if (!f) return; await store.set("grants", "f-" + a, { name: f.name, cat: f.cat || "New find", type: f.type || "Foundation", geo: f.geo || "", range: f.range || "", min: f.min || 0, max: f.max || 0, s: f.s || [3, 3, 3, 3, 3, 1, 3], status: "Researching cycle", deadline: f.deadline || "", url: f.url || "", verified: f.verified || "", opens: f.opens || "", dateKind: f.dateKind || "", cycle: f.cycle || "", track: f.track || "Grant", opportunityId: f.opportunityId ?? null, funderId: f.funderId ?? null, cycleId: f.cycleId ?? null, eligStatus: f.eligStatus ?? null, availability: f.availability ?? null, matchedPrograms: f.matchedPrograms ?? null, eligibleExpenses: f.eligibleExpenses ?? null, prohibitedExpenses: f.prohibitedExpenses ?? null, requestAmount: f.requestAmount ?? null, matchRequired: f.matchRequired ?? null, paymentStructure: f.paymentStructure ?? null, performancePeriod: f.performancePeriod ?? null, multiYear: f.multiYear ?? null, orgRequirements: f.orgRequirements ?? null, registrations: f.registrations ?? null, documents: f.documents ?? null, effort: f.effort ?? null, verificationConfidence: f.verificationConfidence ?? null, nextAction: f.nextAction ?? null, nextVerifyDate: f.nextVerifyDate ?? null, fitV2: f.fitV2 ?? null, fitV2Factors: f.fitV2Factors ?? null, amountKnown: f.amountKnown ?? null, tags: f.tags ?? null, elig: f.elig || "Needs verification", eligNote: f.eligNote || "", source: f.source || "", market: f.market || "", applyUrl: f.applyUrl || "", howToApply: f.howToApply || "", notes: f.why || "", assignee: "", log: [{ at: iso(today), by: S.me.email, msg: "added from weekly finds" }] }); await store.merge("finds", a, { state: "added" }); }
    if (d) await store.merge("finds", d, { state: "dismissed" });
  };
  $("updlist").onclick = async e => {
    const ap = e.target.dataset.uapply, ds = e.target.dataset.udis;
    if (ap) { const f = S.finds.find(x => x.id === ap), g = f && findTarget(f); if (!g) return; const patch = {}; updChanges(f, g).forEach(k => patch[k] = ["min", "max"].includes(k) ? Number(f[k]) || 0 : f[k]); await update(g.id, patch, "updated from weekly search: " + (f.changeNote || Object.keys(patch).join(", "))); await store.merge("finds", ap, { state: "applied" }); }
    if (ds) await store.merge("finds", ds, { state: "dismissed" });
  };
  $("importbtn").onclick = async () => {
    try { const rows = JSON.parse($("importbox").value); if (!Array.isArray(rows)) throw 0; const ex = new Set(S.finds.map(f => f.id).concat(S.grants.map(g => g.id)));
      const out = rows.filter(r => r && r.name).map(r => r.updateOf ? { ...r, id: "u-" + slug(r.updateOf + "-" + (r.verified || iso(today))), state: "update" } : ({ ...r, id: slug(r.opportunityId ? r.opportunityId + "-" + (r.cycleId || "") : r.name), state: "new" })).filter(r => r.state === "update" || (!ex.has(r.id) && !ex.has("f-" + r.id)));
      await store.batchSet("finds", out); $("importmsg").textContent = out.length + " imported"; $("importbox").value = ""; } catch (e) { $("importmsg").textContent = "That is not a valid JSON array."; }
  };
  ["lgrant", "ltype", "lask", "lcontact", "lnums", "pnum", "ptitle"].forEach(i => $(i).addEventListener("input", buildLetter));
  $("lcopy").onclick = () => { if (renderLetterCheck() !== "block") copyLetter(false); }; $("lcopyint").onclick = () => copyLetter(true); $("lack").onchange = renderLetterCheck; $("lgrant").addEventListener("change", () => { const x = G().find(z => z.id === $("lgrant").value); $("lask").value = x && Number(x.requestAmount) > 0 ? x.requestAmount : ""; $("lack").checked = false; buildLetter(); }); ["lgrant", "ltype", "lask", "lnums", "ltext"].forEach(i => $(i).addEventListener("input", () => { if (i !== "ltext") $("lack").checked = false; renderLetterCheck(); }));
  $("weights2").innerHTML = W2.map(([n, w]) => `<li><span>${n}</span><b>${w}%</b></li>`).join("");
  $("weights").innerHTML = W.map(([n, w]) => `<li><span>${n}</span><b>${Math.round(w * 100)}%</b></li>`).join("");
  $("tadd").onclick = async () => { const em = $("temail").value.trim().toLowerCase(); if (!em.includes("@")) return; await store.set("team", em, { name: $("tname").value.trim() || em, role: $("trole").value }); $("temail").value = $("tname").value = ""; };
  $("teamlist").onclick = async e => { const r = e.target.dataset.rm; if (r && confirm("Remove " + r + "?")) await store.del("team", r); };
  $("seedbtn").onclick = async () => { if (!confirm("Load the starting funders? Funders already in the pipeline are skipped.")) return; try { const seed = await (await fetch("seed.json")).json(); const have = new Set(S.grants.map(g => g.name.toLowerCase())); const rows = seed.filter(x => !have.has(x.name.toLowerCase())).map(x => ({ ...x, id: "s-" + x.id, assignee: "", log: [] })); await store.batchSet("grants", rows); $("seedmsg").textContent = rows.length + " funders loaded"; } catch (e) { $("seedmsg").textContent = "Could not load seed.json"; } };

  /* guided add-a-find + backup */
  const afGet = () => ({ name: $("afname").value.trim(), type: $("aftype").value, market: $("afmkt").value, url: $("afurl").value.trim(), range: $("afrange").value.trim(), deadline: $("afdl").value, dateKind: $("afkind").value, why: $("afwhy").value.trim() });
  const afCheck = f => {
    const warn = [], block = [], n = f.name.toLowerCase();
    if (!f.name) block.push("Add a name.");
    if (f.url && !f.url.startsWith("https://")) block.push("The source page must start with https://");
    if (!f.url) warn.push("No source page: nobody can check it later.");
    if (!f.deadline && !["Rolling", "Invitation only", "Unknown"].includes(f.dateKind)) warn.push("No deadline and no timing type. Pick Rolling, Invitation only or Unknown if there is no date.");
    if (f.deadline && !f.dateKind) warn.push("Say whether the date is Confirmed or Expected.");
    if (!f.range) warn.push("No award range.");
    if (!f.why) warn.push("No note on why it fits.");
    S.grants.concat(S.finds).filter(x => (x.name || "").toLowerCase() === n && n).forEach(x => ((x.deadline || "") === f.deadline ? block : warn).push(`Already listed: ${x.name}${x.deadline ? " (" + x.deadline + ")" : ""}${(x.deadline || "") === f.deadline ? ". Same name and date, so it was not added." : ". Different date, so this may be a new cycle."}`));
    return { warn, block };
  };
  const afPrev = () => { const f = afGet(), c = afCheck(f); $("afprev").innerHTML = f.name ? `<b>${esc(f.name)}</b> · ${esc(f.type)} · ${esc(f.market)}${f.range ? " · " + esc(f.range) : ""}${f.deadline ? " · " + esc(f.dateKind || "date") + " " + esc(f.deadline) : ""}${c.block.concat(c.warn).map((m, i) => `<br>${i < c.block.length ? "Fix: " : "Check: "}${esc(m)}`).join("")}` : "Type a name to see the preview."; };
  ["afname", "aftype", "afmkt", "afurl", "afrange", "afdl", "afkind", "afwhy"].forEach(i => $(i).addEventListener("input", afPrev));
  $("afadd").onclick = async () => { const f = afGet(), c = afCheck(f); if (c.block.length) { $("afmsg").textContent = c.block[0]; return; } if (c.warn.length && !confirm("Add anyway?\n\n" + c.warn.join("\n"))) return;
    await store.set("finds", slug(f.name + " " + f.deadline), { name: f.name, type: f.type, market: f.market, url: f.url, range: f.range, deadline: f.deadline, dateKind: f.dateKind, why: f.why, state: "new", addedBy: S.me.email });
    ["afname", "afurl", "afrange", "afdl", "afwhy"].forEach(i => $(i).value = ""); $("afkind").value = ""; afPrev(); $("afmsg").textContent = "Added to new finds."; };
  $("exportbtn").onclick = () => { if (S.me.role !== "admin") { $("exportmsg").textContent = "Admins only."; return; }
    const out = { exportedAt: new Date().toISOString(), exportedBy: S.me.email, grants: S.grants, finds: S.finds, team: S.team, meta: S.meta };
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(out, null, 1)], { type: "application/json" })); a.download = "grant-finder-backup-" + iso(today) + ".json"; a.click(); $("exportmsg").textContent = `Saved ${S.grants.length} funders, ${S.finds.length} finds, ${S.team.length} team, ${S.meta.length} library items.`; };
  $("gaprows").onchange = async e => { const id = e.target.dataset.bl; if (!id || S.me.role !== "admin") return; const lines = budgetLines().map(l => l.id === id ? { ...l, amount: Number(e.target.value) || 0 } : l); await store.set("meta", "budget", { lines }); };
  $("replaytour").onclick = () => startTour(go, S.me.role === "admin");
  $("mkts").onclick = e => { const b = e.target.closest("[data-mk]"); if (b) { S.market = b.dataset.mk; renderMarkets(); renderPipeline(); renderCalendar(); } };
  wireLibrary();
  $("signout").onclick = () => store.signOut();
}
function start(user) {
  S.me = user; $("login").hidden = true; $("app").hidden = false;
  $("whoami").textContent = user.name + (user.role === "admin" ? " (admin)" : "");
  $("teamtab").hidden = user.role !== "admin";
  $("demobar").textContent = DEMO ? "Demo mode: data stays in this browser. Add your Firebase settings in config.js to share it with the team." : "Scores every funder against DIG STEP and tracks who owns, submitted and follows up on each grant.";
  wire();
  store.subscribe("grants", r => { S.grants = r; renderAll(); });
  store.subscribe("finds", r => { S.finds = r; renderAll(); });
  store.subscribe("team", r => { S.team = r; renderAll(); });
  store.subscribe("meta", r => { S.meta = r; renderAll(); });
  const h = location.hash.slice(1); go(["mine", "pipeline", "calendar", "follow", "gap", "score", "finds", "library", "letters", "profile"].includes(h) ? h : "mine");
  maybeTour(go, user.role === "admin");
}
$("signin").onclick = async () => { try { await store.signIn(); } catch (e) { const c = (e && e.code) || ""; const m = c === "auth/unauthorized-domain" ? "This site's address is not in Firebase Authorized domains. Add diglifegrantfinder.netlify.app there." : c === "auth/operation-not-allowed" ? "Google sign-in is not turned on in Firebase Authentication." : c === "auth/popup-closed-by-user" || c === "auth/cancelled-popup-request" ? "The sign-in window closed before finishing. Try again and complete the Google screens." : c === "auth/popup-blocked" ? "The browser blocked the sign-in window. Allow pop-ups for this site and try again." : "Sign-in failed" + (c ? " (" + c + ")" : "") + ". " + ((e && e.message) || ""); $("loginmsg").textContent = m; } };
store.init(u => { if (u) start(u); else { $("login").hidden = false; $("app").hidden = true; } },
  email => { $("login").hidden = false; $("app").hidden = true; $("loginmsg").textContent = email + " is not on the team yet. Ask an administrator to add it, then sign in again."; });
