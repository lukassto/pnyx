// Built from char codes so this file passes the dash check it supports.
export const FORBIDDEN_DASHES = new RegExp(
  `${String.fromCharCode(0x2014)}|\\s${String.fromCharCode(0x2013)}\\s`,
);
