import type { ReactNode } from "react";

export type Topic = { id: string; name: string; questions: { q: string; a: ReactNode }[] };

export const TOPICS: Topic[] = [
  {
    id: "general", name: "General",
    questions: [
      { q: "What is Spring Fest?", a: "Spring Fest is the annual socio-cultural festival of IIT Kharagpur, one of the largest college festivals in Asia. It features a diverse range of events including music, dance, drama, literary arts, and much more." },
      { q: "When and where is Spring Fest held?", a: "Spring Fest 2027 runs from 21 to 24 January 2027 at the IIT Kharagpur campus." },
      { q: "Who can participate in Spring Fest?", a: "Spring Fest is open to students from colleges and universities across India. Some events may have specific eligibility criteria, which will be mentioned in the event details." },
    ],
  },
  {
    id: "register", name: "Register",
    questions: [
      { q: "How do I register for Spring Fest?", a: "Create an account on our website. Choose Sign Up, fill in your details, and you’re ready to participate in various events." },
      { q: "Is there a registration fee?", a: "Basic registration is free. However, some premium events or accommodation may have separate charges. Check the specific event or accommodation page for details." },
      { q: "Can I register as a team?", a: "Yes! For group events, you can register as a team. The team leader should register first and then add team members through the dashboard." },
    ],
  },
  {
    id: "events", name: "Events",
    questions: [
      { q: "What types of events are available?", a: "We have a wide variety of events including music competitions, dance battles, drama performances, literary events, art exhibitions, gaming tournaments, and many more." },
      { q: "How do I register for specific events?", a: "After signing in, go to the Events page, browse through the categories, select your desired event, and choose Register. Make sure to read the rules and eligibility criteria." },
      { q: "Can I participate in multiple events?", a: "Yes, you can participate in multiple events as long as there are no scheduling conflicts. Check the event timings carefully before registering." },
    ],
  },
  {
    id: "stay", name: "Stay",
    questions: [
      { q: "Is accommodation provided for outstation participants?", a: "Yes, we provide accommodation for outstation participants on a first-come, first-served basis. You can book accommodation through your dashboard after registration." },
      { q: "What are the accommodation charges?", a: "Accommodation charges vary based on the type and duration. Please check the Accommodation page on our website for detailed pricing." },
      { q: "What facilities are included in accommodation?", a: "Basic accommodation includes a bed, mattress, and access to common facilities. Meals can be purchased separately from the food stalls on campus." },
    ],
  },
  {
    id: "support", name: "Support",
    questions: [
      { q: "How can I contact the organizers?", a: <>Email us at <a href="mailto:support@springfest.in">support@springfest.in</a>, or reach out on our social media handles.</> },
      { q: "I have a complaint. How do I report it?", a: "Submit it through Report Issue in your dashboard. Our team will address it as soon as possible." },
      { q: "I forgot my password. What should I do?", a: "Choose Forgot Password on the Sign In page. Enter your email address and follow the instructions sent to your email to reset your password." },
    ],
  },
];
