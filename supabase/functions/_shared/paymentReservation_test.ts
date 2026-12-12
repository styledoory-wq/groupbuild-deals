import { reservationMatches } from "./paymentReservation.ts";
function check(result: boolean, expected: boolean) {
  if (result !== expected) throw new Error("unexpected reservation validation: " + result);
}
Deno.test("exact split and full credit", () => {
  check(reservationMatches(30, 30, 100), true);
  check(reservationMatches(100, "100.00", 100), true);
  check(reservationMatches(0.29, "0.29", 1), true);
});
Deno.test("mismatch blocks checkout", () => {
  for (const actual of [0, 29.99, 30.01, 100, 101, -30]) check(reservationMatches(30, actual, 100), false);
});
Deno.test("malformed reservation blocks checkout", () => {
  for (const actual of [null, undefined, "", " ", true, {}, NaN, Infinity, "0x1e", 30.001]) check(reservationMatches(30, actual, 100), false);
});
Deno.test("invalid expected credit or fee blocks checkout", () => {
  check(reservationMatches(100, 100, 99), false);
  check(reservationMatches(0, 0, 100), false);
  check(reservationMatches(30, 30, NaN), false);
  check(reservationMatches(30, 30, 100.001), false);
});
