export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
export const errorMessage = (e: unknown) => (e instanceof Error ? e.message : String(e));
