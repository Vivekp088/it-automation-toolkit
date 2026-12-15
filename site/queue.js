"use strict";
const $ = (id) => document.getElementById(id),
  labels = [
    "Printer offline",
    "Slow workstation",
    "Name lookup failed",
    "Restart after update",
    "Linux storage warning",
    "Missing telemetry",
  ];
const make = (i, title, impact, urgency, id) => ({
  id: "INC" + id,
  title,
  template: PracticeTickets.names[i],
  impact,
  urgency,
  priority: "P" + (4 - impact - urgency),
  group: "Unassigned",
  state: "New",
  log: ["Opened"],
  verified: false,
});
function seed() {
  return labels.map((v, i) => make(i, v, [0, 1, 2, 0, 1, 1][i], i % 2 ? 0 : 1, i + 1001));
}
// Drafts are private to the open page. Only committed notes enter the audit log.
const drafts = new Map();
$("note").oninput = () => drafts.set(current.id, $("note").value);
let records = seed(),
  current;
try {
  const saved = JSON.parse(sessionStorage.getItem("it-queue"));
  if (saved?.length) records = saved;
} catch {}
labels.forEach((t) => $("template").add(new Option(t)));
function assess(t, index = 0) {
  return Endpoint.assess(PracticeTickets.pair(t.template)[index]).filter((c) =>
    ["Review", "Unknown"].includes(c.status),
  );
}
function route(t) {
  if (t.state !== "New") return false;
  const issues = assess(t);
  t.group = issues.some((x) => x.status === "Unknown")
    ? "Monitoring"
    : issues.some((x) => x.name.includes("DNS"))
      ? "Network"
      : ["linux", "updates"].includes(t.template)
        ? "Systems"
        : "Desktop";
  t.state = "Assigned";
  t.log.push(
    "Rule → " + t.group + " / " + t.priority + " · " + issues.map((x) => x.name).join(", "),
  );
  return true;
}
function list() {
  const view = $("filter").value;
  const shown = records
    .filter((t) => view === "All" || t.state === view)
    .sort((a, b) => a.priority.localeCompare(b.priority));
  $("tickets").replaceChildren(
    ...shown.map((t) => {
      const b = document.createElement("button");
      b.textContent = t.id + " · " + t.priority + " / " + t.state + " — " + t.title;
      b.setAttribute("aria-pressed", String(t === current));
      b.onclick = () => show(t);
      return b;
    }),
  );
  if (!shown.length) $("tickets").textContent = "No tickets match. Choose All to reset the filter.";
  $("summary").textContent =
    records.length +
    " tickets   /   " +
    records.filter((t) => t.state === "New").length +
    " new   /   " +
    records.filter((t) => t.state === "Closed").length +
    " closed";
  try {
    sessionStorage.setItem("it-queue", JSON.stringify(records));
  } catch {
    $("summary").textContent += " · Session storage unavailable";
  }
}
function show(t, msg) {
  current = t;
  list();
  $("number").textContent = t.id + " / " + t.priority + " · " + t.state;
  $("subjectLine").textContent = t.title;
  $("context").textContent =
    $("impact").options[t.impact].text + " · " + $("urgency").options[t.urgency].text;
  $("inspect").href = "workspace.html?ticket=" + t.template;
  $("inspect").target = "_blank";
  $("inspect").rel = "noopener";
  $("group").value = t.group;
  $("confirm").checked = false;
  $("note").value = drafts.get(t.id) || "";
  $("result").textContent =
    t.state === "New"
      ? "Awaiting triage"
      : assess(t)
          .map((c) => c.name + " · " + c.status + " — " + c.next)
          .join("\n") + (t.verified ? "\nAfter snapshot verified." : "");
  $("log").replaceChildren(
    ...t.log.map((v) => {
      const li = document.createElement("li");
      li.textContent = v;
      return li;
    }),
  );
  $("notice").textContent =
    msg ||
    {
      New: "Run the rules or assign a group.",
      Assigned: "Start work to investigate.",
      Pending: "Start work when the requester replies.",
      Resolved: "Confirm with the requester before closing.",
      Closed: "Reopen if the fault returns.",
    }[t.state] ||
    (t.verified
      ? "Add a resolution note and resolve."
      : "Review diagnostics, then check recovery.");
}
$("filter").onchange = () => {
  let t = records.find((t) => t.state === $("filter").value);
  if (t) show(t);
  else list();
};
$("bulk").onclick = () => {
  const count = records.filter(route).length;
  $("filter").value = "All";
  show(current, count + " new tickets routed. Existing assignments preserved.");
};
$("create").onclick = () => {
  const t = make(
    $("template").selectedIndex,
    $("subject").value.trim() || labels[$("template").selectedIndex],
    $("impact").selectedIndex,
    $("urgency").selectedIndex,
    1001 + records.length,
  );
  records.push(t);
  $("subject").value = "";
  $("filter").value = "All";
  show(t);
};
$("route").onclick = () => {
  $("filter").value = "All";
  show(
    current,
    route(current)
      ? "Assigned to " + current.group
      : "Already routed. Use Assign for manual changes.",
  );
};
const transitions = {
  assign: [["New", "Assigned", "In progress", "Pending"], "Assigned"],
  take: [["Assigned", "Pending"], "In progress"],
  hold: [["In progress"], "Pending"],
  resolve: [["In progress"], "Resolved"],
  close: [["Resolved"], "Closed"],
  reopen: [["Resolved", "Closed"], "In progress"],
};
for (const [action, [from, to]] of Object.entries(transitions))
  $(action).onclick = () => {
    const t = current,
      note = $("note").value.trim(),
      warn = (s) => ($("notice").textContent = s);
    if (!from.includes(t.state)) return warn("Requires " + from.join(" or ") + ".");
    if (action === "assign" && $("group").value === "Unassigned") return warn("Choose a group.");
    if (action === "resolve" && !t.verified) return warn("Check recovery first.");
    if (action === "close" && !$("confirm").checked)
      return warn("Confirm recovery with the requester first.");
    if (!note) return warn("Enter a work note first.");
    if (action === "assign") t.group = $("group").value;
    if (["assign", "reopen", "hold"].includes(action)) t.verified = false;
    drafts.delete(t.id);
    t.state = to;
    t.log.push(to + " · " + t.group + " — " + note);
    $("filter").value = "All";
    show(t);
  };
$("verify").onclick = () => {
  if (current.state !== "In progress")
    return ($("notice").textContent = "Start work before verification.");
  current.verified = !assess(current, 1).length;
  current.log.push(
    current.verified
      ? "No outstanding review or unknown checks in after snapshot."
      : "Further work needed.",
  );
  show(current);
};
$("reset").onclick = () => {
  if (confirm("Replace the queue and notes with six practice tickets?")) {
    drafts.clear();
    records = seed();
    $("filter").value = "All";
    show(records[0]);
  }
};
$("export").onclick = () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(records, null, 2)], { type: "application/json" }),
  );
  a.download = "queue.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
};
show(records[0]);
