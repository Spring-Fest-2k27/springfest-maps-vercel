/** Accommodation is open only during the fest: 21 to 24 January 2027. */
const STAY_DATES = [
  { value: "2027-01-21", label: "Thu, 21 January" },
  { value: "2027-01-22", label: "Fri, 22 January" },
  { value: "2027-01-23", label: "Sat, 23 January" },
  { value: "2027-01-24", label: "Sun, 24 January" },
];

/** The last day is check-out only. */
export const CHECK_IN_DATES = STAY_DATES.slice(0, -1);

/** Days after the chosen check-in. */
export const checkOutDates = (checkIn: string) => STAY_DATES.slice(1).filter((d) => d.value > checkIn);
