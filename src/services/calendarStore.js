/** @type {Record<string,Record<string,Record<string,number>>>} */
export const calendar = {};
/** @param {string} city @param {Date} date */
export const officialTimes=(city,date)=>calendar[city]?.[date.toISOString().slice(0,10)];
