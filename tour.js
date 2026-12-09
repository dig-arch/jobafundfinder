// Walkthrough. New users get the full tour. Returning users get only the steps added since their last visit.
// TO SHIP AN UPDATE: bump TOUR_V, add or edit steps with since: <new version>, then push.
const TOUR_V = 18;
const KEY = "dlgf-tour-v";
const STEPS = [
  { since: 1, title: "Welcome to Grant Finder", text: "This is the one shared place for the DIG LIFE grant team. It scores every funder against DIG STEP and tracks who owns, submitted, won and follows up on each grant, for both California and Oklahoma. This tour takes about a minute." },
  { since: 1, tab: "mine", sel: '[data-tab="mine"]', title: "My work", text: "Start here each visit. The tiles count your grants. The lists show what is assigned to you, your follow-ups, the strongest unassigned funders (grab one!) and the next deadlines for the whole team." },
  { since: 1, tab: "pipeline", sel: '[data-tab="pipeline"]', title: "Pipeline", text: "Every funder in one table. Search, filter by owner, status or funder type, and sort by fit or deadline. Click a funder name to open its page, set the owner, change the status, record amounts, add notes and read the activity log. Use Add funder for one we are missing." },
  { since: 2, tab: "pipeline", sel: "#mkts", title: "California or Oklahoma", text: "These buttons filter the Pipeline and the Calendar by market: California, Oklahoma, or national funders open anywhere. Every funder row shows its market. If one is wrong, change it in the funder's page." },
  { since: 2, tab: "pipeline", sel: "#rows .lnk", title: "How to apply, on every funder", text: "Open any funder. The yellow How to apply box at the top shows when it opens and closes, whether the dates are confirmed or expected, the application link, and the steps (what to submit first, which portal, what to attach). Funders marked Invitation only need a relationship first." },
  { since: 1, tab: "pipeline", sel: "#fview", title: "Fit score", text: "The Fit percentage comes from seven weighted factors (see Profile). Pursue 75% and up first. Choose Deadlines soonest to work in date order." },
  { since: 2, tab: "calendar", sel: '[data-tab="calendar"]', title: "Calendar", text: "Every open and close date in order by month, with days remaining. Dates marked Expected are projected from last year, so confirm them. Funders with no fixed dates (rolling or invitation only) are listed at the bottom. Download the .ics file to put the dates in Google or Apple Calendar." },
  { since: 4, tab: "pipeline", sel: "#felig", title: "Eligible or not, and checked when", text: "Every funder now shows an Eligibility tag (Eligible, Needs verification, Ineligible or Closed) and when it was last checked. Anything not checked in 90 days shows Stale. Ineligible and Closed funders are left out of the 75% and up list and the strongest-fit list, even with a high score. Open a funder to set eligibility, the reason and where you checked." },
  { since: 4, tab: "library", sel: "#libtext", title: "Section statuses and copy warning", text: "Sections are now Draft, Evidence needed, Approved or Outdated. Approving records who and when. Copying anything that is not Approved, or that still has [CONFIRM], asks you to confirm first." },
  { since: 5, tab: "finds", sel: "#afname", title: "Add a find by hand", text: "Fill in the form and the preview lists what is missing: source page, dates, award range. It blocks a duplicate with the same name and date, and flags the same name with a new date as a possible new cycle." },
  { since: 5, admin: true, tab: "team", sel: "#exportbtn", title: "Admins: Download backup", text: "Downloads every funder, find, team member and library item as one file. Press it before big changes and after each month's work. Keep the file private." },
  { since: 6, tab: "pipeline", sel: "#ftrack", title: "Grants and other tracks", text: "The Pipeline now shows grants only. Loans, fundraising campaigns, school partnerships and in-kind programs (Kiva, DonorBox, LBUSD, TechSoup) sit on their own tracks. Pick All tracks or a track here. Admins: press Update apply info to move them." },
  { since: 6, tab: "pipeline", sel: "#rows .lnk", title: "Next action", text: "Open any funder and fill Next action (who does what) and Next action by. It shows under the name in the Pipeline so nothing waits without an owner." },
  { since: 7, tab: "pipeline", sel: "#ftrack", title: "Eight funding tracks", text: "Tracks are now Grant, Corporate sponsorship, Loan or financing, Fundraising campaign, In-kind program, Government or school contract, Capacity building and Strategic partnership. The Pipeline shows grants and sponsorships by default; pick another track or All tracks here." },
  { since: 7, tab: "pipeline", sel: "#mkts", title: "National funders in California and Oklahoma", text: "Picking California or Oklahoma now also shows national funders that can fund either state. National only still shows just the national ones." },
  { since: 7, tab: "pipeline", sel: "#rows .lnk", title: "Funding details", text: "Opportunities from the weekly search now carry a Funding details box in the funder panel: which programs and expenses it can pay for, what it cannot, suggested request, match, documents and registrations." },
  { since: 8, tab: "pipeline", sel: "#rows .lnk", title: "Fit score V2", text: "Open a funder and expand Fit score V2: 8 factors (including Allowable expenses, 20%). Rate each 1 to 5 or leave Unknown. Unknown factors are skipped, not averaged. Once set, the Pipeline ranks that funder by the V2 score. The Profile tab lists the weights and the 85 / 75 / 60 bands." },
  { since: 9, tab: "finds", sel: "#findlist", title: "Proposed changes to existing funders", text: "When the weekly search finds new dates, links or eligibility for a funder already in your pipeline, a Proposed changes box appears on New finds. It shows old and new values side by side. Press Apply to update the funder (owners, status and notes are never touched) or Dismiss." },
  { since: 10, tab: "gap", sel: '[data-tab="gap"]', title: "Budget gap", text: "Shows each line of the $85,000 LIFE LITERACY budget: funded (Awarded), pending (Submitted) and still unfunded. In any funder, open Budget lines this request pays for and enter the dollars it covers on each line. A warning appears if a line is covered twice." },
  { since: 11, tab: "library", sel: "#libtext", title: "Logic model", text: "The Library now has a Logic model section: inputs, activities, outputs, outcomes, how each is measured and the limits to state honestly. It is marked Evidence needed because targets and need statements still need a decision. Admins: press Load Master Grant Narrative to add it." },
  { since: 12, tab: "library", sel: "#libtext", title: "Safer outcome wording", text: "Unsourced claims in the narrative were reworded: results became intended outcomes, and the line about other Long Beach organizations was removed. Reworded sections go back to Evidence needed. Admins: press Load Master Grant Narrative. Sections your team already edited are left alone." },
  { since: 13, tab: "pipeline", sel: "#rows .lnk", title: "Decision record", text: "Open a funder and use Decision record: choose Pursue, Hold or Decline with a one-sentence reason, set an internal deadline ahead of the funder's, and name who is authorized to submit. Hold and Decline need a reason. Marking Submitted without a Pursue decision and an authorized submitter asks you to confirm first." },
  { since: 14, tab: "follow", sel: "#followcols", title: "Award reports and obligations", text: "When a funder is marked Awarded, an Award closeout box appears in its panel: grant period, payment terms, restrictions, match still owed, money spent but not yet reimbursed, and reports due (one per line: date and what is due). Follow-ups shows reports due, overdue ones and the totals owed." },
  { since: 18, tab: "mine", sel: "#moretab", title: "Shorter menu", text: "Daily work stays in the top row. Budget gap, Scoreboard, Organization & fit scoring and Team are under More. Budget gap now shows totals first, and admins press Edit budget to change amounts. In the Library, Preview context for AI shows exactly what will be copied before you copy it." },
  { since: 17, tab: "letters", sel: "#lcheck", title: "Letters now check the funder first", text: "Before you copy, the Funder check shows the funder type, your ask, the cap and whether the template fits. A loan or an ask above a stated cap is blocked from the funder-ready copy; use Copy as internal draft instead. My Work now puts dated work first, and Pipeline keeps search, owner, status and sort up top with the rest under More filters." },
  { since: 16, tab: "pipeline", sel: '[data-tab="pipeline"]', title: "Review AI-assisted drafts", text: "Open a funder and find AI-assisted draft review. If AI helped with any of the text, choose Yes, note what you checked, and press Mark reviewed by me. Marking Submitted warns if nobody has reviewed it, or if only the writer did." },
  { since: 15, tab: "score", sel: '[data-tab="score"]', title: "Scoreboard now shows follow-through", text: "Awards and dollars moved to a Team results box, because they depend on the funder. Each writer now shows assigned, submitted, decisions recorded, updates in the last 30 days, follow-ups due and overdue follow-ups." },
  { since: 1, tab: "follow", sel: '[data-tab="follow"]', title: "Follow-ups", text: "When someone marks a grant Submitted, a follow-up is set for 14 days later automatically. This tab lists what is due, so nothing goes quiet. The badge counts open items." },
  { since: 1, tab: "score", sel: '[data-tab="score"]', title: "Scoreboard", text: "Shows each writer's assigned, submitted and awarded grants and dollars. Submitted credits whoever pressed submit. Awarded credits the person recorded as the winner." },
  { since: 1, tab: "finds", sel: '[data-tab="finds"]', title: "New finds", text: "The weekly search lists new grants and corporate sponsors here, in both California and Oklahoma. Press Add to move one into the Pipeline with its apply steps, or Dismiss if it does not fit. Paste the weekly results into Import finds." },
  { since: 2, tab: "library", sel: '[data-tab="library"]', title: "Library", text: "The Master Grant Narrative, split into sections you can copy into any application, with a California or Oklahoma tag on each. It also holds the fact sheet (one source for numbers and names) and a checklist of the documents funders ask for. Only admins edit." },
  { since: 3, tab: "library", sel: "#aictx", title: "Copy context for AI", text: "Pick a funder (or none), then press this. It copies the funder's dates and how-to-apply steps, the fact sheet and the right narrative sections as one block. Paste it into Claude and ask for a tailored draft. The block tells Claude to use only these facts and to mark gaps as [CONFIRM]. The same button is on every funder's page." },
  { since: 3, tab: "library", sel: "#libtext", title: "Draft, Approved and [CONFIRM]", text: "Sections start as Draft until an admin approves them. Anything marked [CONFIRM] still needs a real fact before it goes to a funder. The yellow note on a section says what was changed or still needs checking." },
  { since: 1, tab: "letters", sel: '[data-tab="letters"]', title: "Letters", text: "Pick a funder and a letter type (inquiry, intro email, support request, thank-you). The draft fills in and updates as you type. Press Copy letter. Impact numbers stay off until the founder confirms one student count." },
  { since: 1, tab: "profile", sel: '[data-tab="profile"]', title: "Profile", text: "The organization facts every letter and score is based on, and how fit is weighted. If a fact is out of date, tell the admin." },
  { since: 2, admin: true, tab: "team", sel: "#applybtn", title: "Admins: Update apply info button", text: "When new research is added to the app, press Update apply info here. It adds dates, links and steps to funders already in the pipeline, and adds any new funders. It never changes owners, statuses or notes." },
  { since: 1, sel: "#replaytour", title: "That is it", text: "Typical flow: claim a funder from My work, open it and read How to apply, set the status as you go, draft the letter, mark Submitted, then watch Follow-ups. Press How to use any time to see the full tour again." }
];
let list = [], i = 0, go, box, hl, mode = "full";
const seenV = () => { try { const v = Number(localStorage.getItem(KEY)); if (v) return v; return localStorage.getItem("dlgf-tour") === "1" ? 1 : 0; } catch (e) { return 0; } };
const markSeen = () => { try { localStorage.setItem(KEY, String(TOUR_V)); localStorage.setItem("dlgf-tour", "1"); } catch (e) {} };
function clear() { if (hl) hl.classList.remove("tour-hl"); hl = null; }
function show() {
  clear();
  const s = list[i], last = i === list.length - 1;
  if (s.tab) go(s.tab);
  const t = s.sel && document.querySelector(s.sel);
  if (t) { hl = t; t.classList.add("tour-hl"); t.scrollIntoView({ block: "nearest", inline: "center" }); }
  box.innerHTML = `<div class="tour-n">${mode === "new" ? "What is new" : "Step"} ${i + 1} of ${list.length}</div><h2>${s.title}</h2><p>${s.text}</p>
    <div class="tour-b"><span>${last ? "" : '<button class="btn ghost" data-t="skip">Skip</button>'}${mode === "new" ? '<button class="btn ghost" data-t="full">Full tour</button>' : ""}</span><span>${i ? '<button class="btn ghost" data-t="back">Back</button>' : ""}${last ? '<button class="btn" data-t="skip">Done</button>' : '<button class="btn" data-t="next">Next</button>'}</span></div>`;
  box.hidden = false;
  if (t) { const r = t.getBoundingClientRect(), w = Math.min(380, innerWidth - 24); box.style.width = w + "px"; box.style.left = Math.max(12, Math.min(r.left, innerWidth - w - 12)) + "px"; box.style.top = Math.max(12, Math.min(r.bottom + 12, innerHeight - box.offsetHeight - 12)) + "px"; box.style.transform = "none"; }
  else { box.style.width = Math.min(420, innerWidth - 24) + "px"; box.style.left = "50%"; box.style.top = "20%"; box.style.transform = "translateX(-50%)"; }
  box.querySelector('[data-t="next"],[data-t="skip"].btn:not(.ghost)').focus();
}
function end() { clear(); box.hidden = true; markSeen(); go("mine"); }
function ensureBox() {
  if (box) return;
  box = document.createElement("div"); box.id = "tourbox"; box.setAttribute("role", "dialog"); box.setAttribute("aria-label", "How to use Grant Finder"); document.body.appendChild(box);
  box.onclick = e => { const k = e.target.dataset.t; if (k === "next") { i++; show(); } else if (k === "back") { i--; show(); } else if (k === "skip") end(); else if (k === "full") run("full", opts); };
  document.addEventListener("keydown", e => { if (!box.hidden && e.key === "Escape") end(); });
}
let opts = {};
function run(m, o) {
  mode = m; opts = o || {}; go = opts.go; i = 0;
  const ok = s => !s.admin || opts.admin;
  if (m === "new") {
    const from = seenV(), fresh = STEPS.filter(s => s.since > from && ok(s));
    list = [{ title: "What is new in Grant Finder", text: "Since your last visit: " + fresh.map(s => s.title.replace(/^Admins: /, "admins get the ")).join("; ") + ". The next few steps show where each one is." }, ...fresh];
  } else list = STEPS.filter(ok);
  ensureBox(); show();
}
// "How to use" button: always the full tour.
export function startTour(goFn, admin) { run("full", { go: goFn, admin }); }
// On sign-in: full tour for new people, only the new steps for returning people, nothing if up to date.
export function maybeTour(goFn, admin) {
  const v = seenV(); if (v >= TOUR_V) return;
  setTimeout(() => run(v === 0 ? "full" : "new", { go: goFn, admin }), 600);
}
