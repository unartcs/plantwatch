export const machines = [
  "Intake pump",
  "Feed motor",
  "Spindle drive",
  "Extraction fan",
  "Coolant pump",
  "Air compressor",
];
export function sample(index: number, time: number, fault: boolean) {
  const wave =
    Math.sin(time / 13000 + index * 2) + Math.sin(time / 3500 + index);
  return [
    48 + index * 4 + wave * 3 + (fault ? 35 : 0),
    1.6 + wave * 0.4 + (fault ? 5 : 0),
    6 + wave * 0.3,
  ];
}
export function initial() {
  return {
    faults: [2],
    notes: [] as { machine: number; note: string; time: number }[],
  };
}
export function change(s: ReturnType<typeof initial>, a: any) {
  if (!Number.isInteger(a?.machine) || !machines[a.machine]) return null;
  const machine = Number(a.machine);
  const faults = s.faults.includes(machine)
    ? s.faults.filter((i) => i !== machine)
    : [...s.faults, machine];
  const note =
    a.type === "fault"
      ? faults.includes(machine)
        ? "Fault triggered"
        : "Fault cleared"
      : a.type === "note" && typeof a.note === "string"
        ? a.note.trim()
        : "";
  if (!note || note.length > 180) return null;
  return {
    faults: a.type === "fault" ? faults : s.faults,
    notes: [{ machine, note, time: Date.now() }, ...s.notes].slice(0, 60),
  };
}
