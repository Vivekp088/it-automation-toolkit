import { createApp } from "vue/dist/vue.esm-bundler.js";
const tasks = [
  [
    "printer",
    "Printer is stuck",
    "Jay",
    "Two jobs are waiting. Neither printed.",
    "Can anyone else print?",
    "Yes. Only my queue is frozen.",
    "Spooler",
    "Check queue and simulate approved restart",
    "The test page came out.",
  ],
  [
    "slow",
    "Slow laptop",
    "Rae",
    "My spreadsheet keeps freezing.",
    "When does it start?",
    "Only after opening the large sheet. My work is saved.",
    "CPU sample",
    "Simulate closing the high-load task",
    "The sheet opens normally.",
  ],
  [
    "network",
    "Internal site unavailable",
    "Sam",
    "I cannot open the portal.",
    "Can you reach other sites?",
    "Yes. The portal works on a second device.",
    "DNS observation",
    "Simulate restoring approved DNS settings",
    "I can view the portal now.",
  ],
  [
    "updates",
    "Restart reminder",
    "Lee",
    "The update prompt keeps appearing.",
    "Can you save your work now?",
    "Yes, we are in the maintenance window.",
    "Reboot indicators",
    "Simulate scheduled restart",
    "The reminder is gone.",
  ],
].map(
  ([id, title, caller, problem, question, reply, metric, fix, confirmed]) => ({
    id,
    title,
    caller,
    question,
    reply,
    metric,
    fix,
    confirmed,
    step: 0,
    hint: "",
    notes: "",
    history: [problem],
  }),
);
createApp({
  data: () => ({
    tasks,
    idx: 0,
    stages: [
      "Ask caller",
      "Run checks",
      "Apply fix",
      "Verify with caller",
      "Close ticket",
      "Resolved",
    ],
    help: [
      "Confirm the symptom first.",
      "Collect a baseline first.",
      "A diagnosis alone does not restore service.",
      "Ask the employee to verify the original task.",
    ],
  }),
  computed: {
    t() {
      return tasks.length && this.tasks[this.idx];
    },
    checks() {
      return PracticeTickets.pair(this.t.id).map((s) =>
        Endpoint.assess(s).find((x) => x.name === this.t.metric),
      );
    },
  },
  methods: {
    advance() {
      let t = this.t,
        c = this.checks;
      t.history.push(
        ...[
          [t.question, t.reply],
          ["Diagnostic • " + t.metric + " — " + c[0].detail],
          [t.fix, "Recheck • " + c[1].detail],
          ["Can you repeat the original task?", t.confirmed],
          ["Resolved • " + t.notes.trim()],
        ][t.step],
      );
      t.hint = "";
      t.step++;
    },
    download() {
      const a = document.createElement("a");
      a.download = ticketName(this.t.id);
      a.href = URL.createObjectURL(new Blob([this.t.history.join("\n")]));
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    },
  },
}).mount("#desk");
function ticketName(id) {
  return id + "-ticket.txt";
}
