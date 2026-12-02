export const isOverdue = (iso: string | null) =>
  !!iso && new Date(iso) < new Date(new Date().toDateString());