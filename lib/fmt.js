export const money = n => `${Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 2 })} ر.س`;
