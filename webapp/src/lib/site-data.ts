import rawMissionStats from './data/stats.json';
import rawMissionTimeline from './data/roadmap.json';
import rawProjects from './data/projects.json';
import rawTeamMembers from './data/members.json';
import rawMediaEntries from './data/mediaentry.json';
import rawAchievements from './data/achievements.json';
import rawAdvisors from './data/advisors.json';

export type MissionStat = {
  value: string;
  label: string;
  detail: string;
};

export type Achievement = {
  id: string;
  title: string;
  description: string;
  image: string;
  date: string;
  issuer: string;
};


export type Advisor = {
  id: string;
  name: string;
  title: string;
  domain: string;
  alumni: string;
  experience: string;
  image: string;
  posterImage: string;
  advisoryFocus: string[];
  bio: string;
  extendedExperience: string[];
  motto: string;
  quote: string;
};

export type TimelineEntry = {
  year: string;
  title: string;
  summary: string;
};

export type Project = {
  id: string;
  slug: string;
  title: string;
  category: string;
  status: string;
  summary: string;
  detail: string;
  progress: number;
  researchFocus: string;
  milestones: string[];
  metrics: string[];
  image?: string;
};

export type TeamMember = {
  id: string;
  name: string;
  role: string;
  category:
    | "Leadership"
    | "Content"
    | "Advisory"
    | "Technical"
    | "Management"
    | "HR"
    | "Research"
    | "Analyst"
    | "Design"
    | "Ground Staff"
    | "Creative"
    | "Outreach"
    | "Education and development"
    | "Creative and publication";
  bio: string;
  focus: string;
  linkedinUrl: string;
  image?: string;
};

export type EventItem = {
  id: string;
  title: string;
  status: "Upcoming" | "Past";
  date: string;
  format: string;
  location: string;
  speaker: string;
  summary: string;
  galleryLabel: string;
  registrationUrl: string;
  image?: string;
};

export type V3EventItem = {
  id: string;
  cmsState: {
    status: "Draft" | "Published" | "Archived";
    createdBy: string;
    lastModified: string;
  };
  pricing: {
    currency: string;
    cost: number;
    isFree: boolean;
    capacity: number;
    seatsSold: number;
    showCapacity: boolean;
    showSoldOut: boolean;
  };
  publicMetadata: {
    title: string;
    summary: string;
    date: string;
    format: string;
    speaker: string;
    location: string;
    posterImage: string;
  };
  gatedContent?: {
    meetingUrl: string;
    meetingNoteFallback?: boolean;
    meetingNote?: string;
    communityUrl: string;
    communityNoteFallback?: boolean;
    communityNote?: string;
    recordingUrl?: string;
    recordingNoteFallback?: boolean;
    recordingNote?: string;
    resources: { title: string; url: string; }[];
    resourcesNoteFallback?: boolean;
    resourcesNote?: string;
  };
};

/**
 * Safely parses an event date string, number, or Date into a timestamp in milliseconds.
 * If the input is invalid, empty, or cannot be parsed, falls back to fallbackTime (default: 0, a past date).
 */
export function getSafeEventTime(dateInput?: unknown, fallbackTime: number = 0): number {
  if (!dateInput) return fallbackTime;
  if (typeof dateInput === "number") return isNaN(dateInput) ? fallbackTime : dateInput;
  if (dateInput instanceof Date) {
    const t = dateInput.getTime();
    return isNaN(t) ? fallbackTime : t;
  }
  if (typeof dateInput === "string") {
    const trimmed = dateInput.trim();
    if (!trimmed) return fallbackTime;
    try {
      const t = new Date(trimmed).getTime();
      return isNaN(t) ? fallbackTime : t;
    } catch {
      return fallbackTime;
    }
  }
  if (typeof dateInput === "object" && dateInput !== null) {
    if ("toMillis" in dateInput && typeof (dateInput as any).toMillis === "function") {
      try {
        return (dateInput as any).toMillis();
      } catch {
        return fallbackTime;
      }
    }
    if ("seconds" in dateInput && typeof (dateInput as any).seconds === "number") {
      return (dateInput as any).seconds * 1000;
    }
  }
  return fallbackTime;
}

export function normalizeV3Event(data: any, fallbackId?: string): V3EventItem {
  if (!data) {
    return {
      id: fallbackId || "",
      cmsState: {
        status: "Published",
        createdBy: "system",
        lastModified: new Date().toISOString(),
      },
      pricing: {
        currency: "INR",
        cost: 0,
        isFree: true,
        capacity: 100,
        seatsSold: 0,
        showCapacity: true,
        showSoldOut: true,
      },
      publicMetadata: {
        title: "Untitled Event",
        summary: "",
        date: "",
        format: "Virtual / Google Meet",
        speaker: "",
        location: "Online",
        posterImage: "",
      },
    };
  }

  const rawGated = data.gatedContent || data;
  const statusStr = data.cmsState?.status || (
    data.status?.toLowerCase() === "draft" ? "Draft" :
    data.status?.toLowerCase() === "archived" ? "Archived" : "Published"
  );

  return {
    id: data.id || fallbackId || "",
    cmsState: {
      status: (statusStr === "Draft" || statusStr === "Archived" || statusStr === "Published") ? statusStr : "Published",
      createdBy: data.cmsState?.createdBy || data.createdBy || "system",
      lastModified: data.cmsState?.lastModified || data.lastModified || new Date().toISOString(),
    },
    pricing: {
      currency: data.pricing?.currency || "INR",
      cost: typeof data.pricing?.cost === "number" ? data.pricing.cost : (Number(data.pricing?.cost) || 0),
      isFree: data.pricing?.isFree !== undefined ? Boolean(data.pricing.isFree) : (Number(data.pricing?.cost) === 0),
      capacity: typeof data.pricing?.capacity === "number" ? data.pricing.capacity : 100,
      seatsSold: typeof data.pricing?.seatsSold === "number" ? data.pricing.seatsSold : 0,
      showCapacity: data.pricing?.showCapacity !== undefined ? Boolean(data.pricing.showCapacity) : true,
      showSoldOut: data.pricing?.showSoldOut !== undefined ? Boolean(data.pricing.showSoldOut) : true,
    },
    publicMetadata: {
      title: data.publicMetadata?.title || data.title || "Untitled Event",
      summary: data.publicMetadata?.summary || data.summary || "",
      date: data.publicMetadata?.date || data.date || "",
      format: data.publicMetadata?.format || data.format || "Virtual / Google Meet",
      speaker: data.publicMetadata?.speaker || data.speaker || "",
      location: data.publicMetadata?.location || data.location || "Online",
      posterImage: data.publicMetadata?.posterImage || data.posterImage || data.image || "",
    },
    gatedContent: rawGated && (rawGated.meetingUrl || rawGated.communityUrl || rawGated.recordingUrl || rawGated.resources) ? {
      meetingUrl: rawGated.meetingUrl || "",
      meetingNoteFallback: rawGated.meetingNoteFallback !== undefined ? Boolean(rawGated.meetingNoteFallback) : true,
      meetingNote: rawGated.meetingNote || "Meeting link will be added here well before the event starts. You will have early access.",
      communityUrl: rawGated.communityUrl || "",
      communityNoteFallback: rawGated.communityNoteFallback !== undefined ? Boolean(rawGated.communityNoteFallback) : false,
      communityNote: rawGated.communityNote || "Community access will be provided prior to the event.",
      recordingUrl: rawGated.recordingUrl || "",
      recordingNoteFallback: rawGated.recordingNoteFallback !== undefined ? Boolean(rawGated.recordingNoteFallback) : false,
      recordingNote: rawGated.recordingNote || "Recording will be available after the session concludes.",
      resources: Array.isArray(rawGated.resources) ? rawGated.resources : [],
      resourcesNoteFallback: rawGated.resourcesNoteFallback !== undefined ? Boolean(rawGated.resourcesNoteFallback) : false,
      resourcesNote: rawGated.resourcesNote || "Session slides and materials will be provided during the event.",
    } : undefined,
  };
}

export type MediaEntry = {
  id: string;
  mediaType: "Article" | "Video" | "Publication";
  title: string;
  excerpt: string;
  topic: string;
  publishedDate: string;
  url: string;
};

export const navLinks = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/projects", label: "Projects" },
  { href: "/mission-vikram", label: "Mission Vikram" },
  { href: "/team", label: "Team" },
  { href: "/advisors", label: "Advisors" },
  { href: "/events", label: "Events" },
  { href: "/media", label: "Media" },
  { href: "/achievements", label: "Achievements" },
  { href: "/collaborators", label: "Our Collaborators" },
  { href: "/contact", label: "Contact" },
];

export const aboutStory = [
  "THE QUANTUM VEDA exists to make serious aerospace work accessible to an ambitious technical community without flattening it into vague inspiration.",
  "The organization combines research discipline, public-facing education, and collaborative engineering so early-stage contributors can enter real mission pipelines.",
  "Its identity is deliberately split across two modes: deep scientific rigor for internal work, and clear systems storytelling for students, partners, and the wider public.",
];

export const missionPillars = [
  {
    title: "Mission",
    body: "Build an aerospace platform where research, experimentation, and community participation reinforce each other.",
  },
  {
    title: "Vision",
    body: "Develop a resilient pipeline from grassroots technical talent to deployable space systems and research outputs.",
  },
  {
    title: "Operating model",
    body: "Use modular programs, transparent milestones, and public content to keep momentum visible and collaboration practical.",
  },
];

export const longTermGoals = [
  "Launch VAYUSAT-1 as a community-backed pico-satellite mission with strong telemetry and research reporting.",
  "Create propulsion and materials research tracks that can support future launch vehicle programs.",
  "Stand up a research submission portal so collaborators can contribute proposals, test reports, and educational content.",
  "Evolve the platform into a live mission dashboard with event streams, program health, and satellite tracking.",
];

export const founderMessage =
  "We are not trying to imitate a space-tech brand aesthetic without the engineering underneath it. The platform is designed to prove that disciplined research, public education, and a strong builder community can coexist inside one unified mission.";

export const missionStats: MissionStat[] = rawMissionStats;
export const missionTimeline: TimelineEntry[] = rawMissionTimeline;
export const projects: Project[] = rawProjects;
export const teamMembers: TeamMember[] = rawTeamMembers as TeamMember[];
export const events: EventItem[] = [];
export const mediaEntries: MediaEntry[] = rawMediaEntries as MediaEntry[];
export const achievements: Achievement[] = rawAchievements as Achievement[];
export const advisors: Advisor[] = rawAdvisors as Advisor[];

export const communityPrograms = [
  {
    title: "Join the community",
    description: "Enter the main network for updates, open calls, and learning sessions across all mission areas.",
  },
  {
    title: "Volunteer registration",
    description: "Register your technical or operational bandwidth and map it to the right project lane.",
  },
  {
    title: "Collaboration requests",
    description: "Propose research, institutional support, media partnerships, or program collaboration.",
  },
];

export const contactChannels = [
  {
    label: "Email",
    value: "thequantumveda42@gmail.com",
    href: "/contact",
  },
  {
    label: "LinkedIn",
    value: "linkedin.com/company/the-quantum-veda",
    href: "https://www.linkedin.com/company/the-quantum-veda",
  },
  {
    label: "Location",
    value: "Quantum Veda Office, Uttar Pradesh",
    href: "https://maps.google.com/?q=Lucknow",
  },
];

