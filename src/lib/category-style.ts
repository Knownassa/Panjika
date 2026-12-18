import type { Category } from "./types";

// Concrete class names so Tailwind keeps them in the build.
export const CATEGORY_DOT: Record<Category, string> = {
  design: "bg-cat-design",
  dev: "bg-cat-dev",
  study: "bg-cat-study",
  meeting: "bg-cat-meeting",
  errand: "bg-cat-errand",
  personal: "bg-cat-personal",
};

export const CATEGORIES: Category[] = ["design", "dev", "study", "meeting", "errand", "personal"];

export const CATEGORY_LABEL: Record<Category, string> = {
  design: "Design",
  dev: "Dev",
  study: "Study",
  meeting: "Meeting",
  errand: "Errand",
  personal: "Personal",
};

export const PRIORITY_LABEL: Record<1 | 2 | 3, string> = {
  1: "High",
  2: "Normal",
  3: "Low",
};
