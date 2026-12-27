// Editors hold a copy of what they opened. Saving must write only the fields
// the person actually changed there, or it would put back the old value of
// something a collaborator edited in the meantime.
export function changedFields<T extends object>(opened: T, edited: T): Partial<T> {
  const out: Partial<T> = {};
  for (const key of Object.keys(edited) as (keyof T)[])
    if (edited[key] !== opened[key]) out[key] = edited[key];
  return out;
}
