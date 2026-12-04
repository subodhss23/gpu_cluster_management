export interface XidInfo {
  code: number;
  name: string;
  severity: "info" | "warn" | "crit";
  meaning: string;
  action: string;
}

export const XIDS: XidInfo[] = [
  {
    code: 13,
    name: "Graphics engine exception",
    severity: "info",
    meaning: "A user-space workload triggered a GPU exception, usually a bad kernel or an illegal memory access.",
    action: "Fix the application. Not a hardware fault.",
  },
  {
    code: 31,
    name: "GPU memory page fault",
    severity: "info",
    meaning: "The GPU accessed an invalid memory page. Almost always a bug in the job.",
    action: "Inspect the application and its memory access pattern.",
  },
  {
    code: 43,
    name: "GPU stopped processing",
    severity: "warn",
    meaning: "The GPU stopped executing. Can be a user workload or an internal fault.",
    action: "Check the job log and the node's health check, then reset if idle.",
  },
  {
    code: 48,
    name: "Double-bit ECC error",
    severity: "crit",
    meaning: "An uncorrectable memory error occurred in HBM. Data may be corrupted.",
    action: "Reset once. A second event or a persistent error means RMA.",
  },
  {
    code: 63,
    name: "Row remapping event",
    severity: "warn",
    meaning: "HBM retired bad rows. Contained wear, not an outage.",
    action: "Monitor for 24 hours. A second event escalates.",
  },
  {
    code: 64,
    name: "Row remapping failure",
    severity: "crit",
    meaning: "HBM could not remap the bad rows. The memory is failing.",
    action: "Remove the GPU from service and open an RMA.",
  },
  {
    code: 74,
    name: "NVLink error",
    severity: "warn",
    meaning: "A GPU-to-GPU link reported a CRC or protocol error.",
    action: "Capture NVLink counters; reset if transient, RMA if persistent.",
  },
  {
    code: 79,
    name: "GPU fell off the bus",
    severity: "crit",
    meaning: "The GPU is no longer addressing correctly over PCIe. Often a slot, riser, or switch problem.",
    action: "Drain the node. Do not keep restarting the job on it. Inspect PCIe replay.",
  },
  {
    code: 92,
    name: "High single-bit ECC rate",
    severity: "warn",
    meaning: "Correctable errors are firing faster than the expected rate for this HBM.",
    action: "Check thermals and the rate trend. Drain if it keeps climbing.",
  },
  {
    code: 94,
    name: "Contained ECC error",
    severity: "warn",
    meaning: "An uncorrectable error was contained to a single memory partition.",
    action: "Track it. Repeated contained errors usually precede a 48.",
  },
  {
    code: 95,
    name: "Uncontained ECC error",
    severity: "crit",
    meaning: "An uncorrectable error escaped containment and can corrupt other work.",
    action: "Drain immediately and RMA.",
  },
  {
    code: 119,
    name: "GSP RPC timeout",
    severity: "warn",
    meaning: "The GPU System Processor stopped responding to the driver.",
    action: "Reset the GPU; if it repeats, check the driver version and RMA.",
  },
  {
    code: 140,
    name: "Uncorrectable ECC during access",
    severity: "crit",
    meaning: "An uncorrectable error occurred while the GPU was reading memory.",
    action: "Drain and RMA. This is data-integrity territory.",
  },
];

export const XID_BY_CODE = new Map(XIDS.map((x) => [x.code, x]));
