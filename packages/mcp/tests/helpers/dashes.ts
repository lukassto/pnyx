// Built from code points, because a literal em dash in the repository fails the dash check.
export const DASHES = new RegExp(`${String.fromCharCode(0x2014)}| ${String.fromCharCode(0x2013)} `);
