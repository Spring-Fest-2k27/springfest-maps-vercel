/**
 * What the accommodation page tells guests. Carried over from the 2026 site, with the dates moved to
 * 21–24 January 2027. The backend's /faq list is not used: it still describes the 2026 fest.
 */
export type Section = { heading: string; body: string[] };

export const ACCOMMODATION_EMAIL = "accommodation@springfest.in";

export const INFO: Section[] = [
  {
    heading: "About us",
    body: [
      "Spring Fest, since its inception in 1960, has stood as a shining example of cultural excellence, growing in scale, participation and grandeur. Renowned for its performances, diverse events and vibrant atmosphere, the fest attracts massive crowds. Hospitality is a cornerstone of that, and part of making every guest feel welcome.",
      "Our team works hard to provide secure and comfortable accommodation and make you feel at home even away from home. Guests are provided with accommodation from the date of their arrival to 25 January, along with free access to all the events of Spring Fest.",
    ],
  },
  {
    heading: "Timing",
    body: [
      "Check-in: 6:00 am to 10:00 pm on your check-in date.",
      "Check-out: any time on or before your check-out date.",
      "The arena and registration desk stay closed from 6 pm to 11 pm on the fest dates, during the star nights. All services resume after that.",
    ],
  },
  {
    heading: "Registration charges",
    body: [
      "₹2,449 per head. This includes 3 pronite passes, complimentary accommodation and the SF Kit, from 8:00 am on 21 January 2027 to 25 January 2027.",
    ],
  },
  {
    heading: "Cancellation policy",
    body: [
      `Email any cancellation or refund query to ${ACCOMMODATION_EMAIL} with the subject “Cancellation of Accommodation”.`,
      "If you cancel by 15 January 2027, 75% of the total amount is refunded within 10 working days after the festival. There are no refunds for cancellations after that.",
    ],
  },
  {
    heading: "What is a contingent?",
    body: ["A contingent is a group of participants representing a particular college at Spring Fest."],
  },
  {
    heading: "Benefits of a contingent",
    body: [
      "Unified accommodation: all members of a contingent stay together in the same common room. Boys and girls are accommodated separately.",
      "Contingent Championship: the contingent with the highest cumulative score at the end of the fest is crowned Contingent Champion and wins the trophy.",
    ],
  },
  {
    heading: "How do I register my contingent?",
    body: ["Open Contingent on this page. There you can create a contingent, join one with its ID and code, and add members. Payments are coming soon."],
  },
];

export const FAQS: { question: string; answer: string }[] = [
  {
    question: "What are the dates of Spring Fest 2027?",
    answer: "The 68th edition of Spring Fest runs from 21 to 24 January 2027. Accommodation is available from 21 to 25 January.",
  },
  {
    question: "When is registration open during the fest?",
    answer: "Registration starts on 21 January and stays open throughout the fest, except from 6 pm to 11 pm during the star nights. You can enter the star nights only after completing registration.",
  },
  {
    question: "Is there transport to the campus?",
    answer: "Yes. Spring Fest provides free buses and cargo transport from Kharagpur Railway Station to the campus.",
  },
  {
    question: "Where should I report first on campus?",
    answer: "Go to the Spring Fest Registration Desk, near the Department of Computer Science and Engineering and the Main Building.",
  },
  {
    question: "How can I participate in Spring Fest 2027?",
    answer: "Create an account on this site, then register for as many events as you like. You can take part after paying the registration fee, which also gives you accommodation and star night passes.",
  },
  {
    question: "Who is performing at the star nights?",
    answer: "The artists will be announced on our Facebook and Instagram pages.",
  },
  {
    question: "Can I stay with friends from different colleges?",
    answer: "Yes, your group can stay together whichever colleges you come from. Accommodation is complimentary once each of you pays the registration fee. Please mention your group when you register.",
  },
  {
    question: "Are meals included?",
    answer: "No. Meals can be bought on campus at nominal rates.",
  },
  {
    question: "What is the cancellation and refund policy?",
    answer: `Cancel by 15 January 2027 to get 75% of the total amount back, within 10 working days after the festival. Later cancellations are not refunded. Write to ${ACCOMMODATION_EMAIL}.`,
  },
  {
    question: "Is parking available?",
    answer: "Yes, there are designated parking areas near the hostels for participants arriving in their own vehicles.",
  },
  {
    question: "Are there separate accommodations for male and female participants?",
    answer: "Yes, male and female participants stay in separate hostels with adequate security.",
  },
  {
    question: "Can I extend my stay?",
    answer: "You can extend it up to 25 January at the latest, based on availability. Please contact the accommodation team at least 3 days in advance.",
  },
];

/** Shown on the page itself; the full list opens from there. */
export const KEY_RULES = [
  "Carry your college ID card at all times.",
  "No smoking, alcohol or drugs in the hostels.",
  "Vacate your room by the end of 25 January.",
];

export const RULES = [
  "Note down your transaction ID or accommodation ID and keep it with you.",
  "A college may bring a maximum of 2 professors or faculty members, who are charged and accommodated only on showing their institute ID card. The team will try to give faculty separate rooms, but cannot promise it.",
  "The charges and payment details are listed under Info on this page.",
  "The accommodation tent stays closed from 6 pm to 11 pm during the star nights, 21 to 24 January 2027. No call or request for accommodation is entertained in those hours. If you reach the campus then, you may sit at the Old Badminton Court, Gymkhana.",
  "Accommodation is provided from the check-in time to the check-out time on your participant slip. Anyone who stays longer and refuses to vacate the allotted space is fined ₹500 per person.",
  "Students may not eat in the hall mess. You are welcome at the hall canteens, food stalls and other eateries on campus.",
  "You may be required to share mattresses, as per the allotment guidelines.",
  "Blankets are available from the accommodation tent for a security deposit of ₹100 each, refunded when the blanket is returned in good condition.",
  "Return blankets at the accommodation tent before you leave the campus, or the deposit is not refunded. To get the deposit back, show your accommodation slip at the finance tent along with the blankets.",
  "Do not exchange blankets, and do not take blankets or mattresses outside the hall. A lost mattress is fined at ₹1,000.",
  "Anyone found littering within the hall premises will be penalised by the hall authorities.",
  "Smoking, alcohol and any form of substance abuse are strictly prohibited inside the hostels. The Organizing Committee may fine or deport any participant or team that breaks this rule, with no refund.",
  "Security officials may check your belongings, in your presence, if alcohol, drugs or other prohibited substances are suspected. Please cooperate with them.",
  "Molestation, theft, harm and similar offences are treated as serious crimes. They are reported to the police and to your college immediately, and may lead to suspension or criminal charges.",
  "If a complaint is made about a participant’s behaviour towards hostel boarders or other participants, the Organizing Committee’s decision is final and binding.",
  "Look after the hostel property. For any damage, participants will be fined or deported depending on its extent, as decided by the Organizing Committee.",
  "Carry your institute ID card, medical book and library card with you at all times.",
  "All rooms must be vacated by the end of the day on 25 January 2027.",
];

export const MAP_SRC = "https://www.google.com/maps?q=Indian+Institute+of+Technology+Kharagpur&output=embed";

/** Opens the allotted hall in Google Maps. */
export const hallMapUrl = (hall: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${hall} IIT Kharagpur`)}`;

export const TRAVEL: Section[] = [
  {
    heading: "Location overview",
    body: [
      "Kharagpur is about 140 km west of Kolkata and well connected to it by road and rail: about 2 hours by train or 3 hours by car from Howrah railway station. Direct trains also link it to most major cities in the country.",
      "The institute is about a 10-minute drive (5 km) from Kharagpur railway station and a 5-minute walk from Hijli station. You can hire a private taxi, autorickshaw or cycle rickshaw.",
    ],
  },
  {
    heading: "By air",
    body: [
      "The nearest airport is Netaji Subhas Chandra Bose International Airport, Kolkata (CCU), 120 to 140 km from IIT Kharagpur. Take a taxi to Kharagpur from the airport taxi stand, or a taxi to Howrah railway station and then an express or local train.",
    ],
  },
  {
    heading: "By train",
    body: [
      "Kharagpur Railway Station, 5 km from the institute, has frequent trains from most major cities. You can also reach Howrah and take a local or express train to Kharagpur. The station nearest to the institute is Hijli.",
    ],
  },
  {
    heading: "By road",
    body: [
      "IIT Kharagpur is well connected by road from Kolkata and other major cities. You can book a cab from Howrah, about 140 km away. State-run and private buses are also available.",
    ],
  },
  {
    heading: "Transportation services",
    body: ["Spring Fest provides free buses and cargo transport from Kharagpur Railway Station to the IIT Kharagpur campus."],
  },
  {
    heading: "Campus arrival",
    body: ["Once inside the campus, first report to the Registration Desk near the Department of Computer Science and Engineering and the Main Building."],
  },
];
