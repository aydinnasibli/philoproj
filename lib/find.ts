/** Text as it is compared in a search: without accents, capitals, spaces or marks, so "Lao-tzu" finds "Lao Tzu". */
export const plainText = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[\s'’‘ʾʿ.-]/g, "");

export const found = (query: string, ...fields: string[]) => {
  const q = plainText(query);
  return fields.some((f) => plainText(f).includes(q));
};
