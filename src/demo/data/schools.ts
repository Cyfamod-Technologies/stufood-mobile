import type { School } from "~/features/auth/types";

/**
 * Active schools of GET /schools (SchoolResource). The domains are made up
 * for the demo (`.test`), not real student mailbox domains. One school has
 * no domains, so the "student registration unavailable" state can be seen.
 */
export const DEMO_SCHOOLS: School[] = [
  {
    id: 11,
    name: "Covenant University",
    student_email_domains: ["stu.covenant.test"],
    slug: "covenant-university",
    logo_id: null,
    logo_url: null,
  },
  {
    id: 12,
    name: "Lagos State University",
    student_email_domains: [],
    slug: "lagos-state-university",
    logo_id: null,
    logo_url: null,
  },
  {
    id: 13,
    name: "Obafemi Awolowo University",
    student_email_domains: ["student.oau.test"],
    slug: "obafemi-awolowo-university",
    logo_id: null,
    logo_url: null,
  },
  {
    id: 14,
    name: "University of Ibadan",
    student_email_domains: ["stu.ui.test"],
    slug: "university-of-ibadan",
    logo_id: null,
    logo_url: null,
  },
  {
    id: 15,
    name: "University of Lagos",
    student_email_domains: ["live.unilag.test", "students.unilag.test"],
    slug: "university-of-lagos",
    logo_id: null,
    logo_url: null,
  },
  {
    id: 16,
    name: "University of Nigeria, Nsukka",
    student_email_domains: ["unn.test"],
    slug: "university-of-nigeria-nsukka",
    logo_id: null,
    logo_url: null,
  },
];

/** A school email already linked to another account (shows the 422). */
export const TAKEN_SCHOOL_EMAIL = "taken@live.unilag.test";
