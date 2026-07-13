export const isNonEmptyString = (value) => typeof value === 'string' && value.trim().length > 0;
export const normaliseText = (value) => (typeof value === 'string' ? value.trim().toLowerCase() : '');
export const formatCurrency = (amount) => {
  const number = Number(amount);
  return Number.isFinite(number) && number >= 0 ? Number(number.toFixed(2)) : 0;
};
export const fieldIncludes = (field, term) => (item) => normaliseText(item?.[field]).includes(normaliseText(term));
export const pipe = (...functions) => (value) => functions.reduce((result, fn) => fn(result), value);
