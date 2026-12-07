import identity from "../../app.identity.json";
export const appIdentity = identity;
export const appPages = [
  { key: "study", title: "Study", icon: "notebook-outline" },
  { key: "home", title: "Home", icon: "home-outline" },
  { key: "bible", title: "Bible", icon: "book-open-variant" },
] as const;
export const initialPageIndex = 1;
