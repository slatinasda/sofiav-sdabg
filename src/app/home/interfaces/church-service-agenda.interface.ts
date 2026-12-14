/** One scheduled church service entry, optionally linking to related content. */
export interface IChurchServiceAgenda {
  day: string;
  label: string;
  link?: {
    routerLink: (string | number)[];
    label: string;
  };
  time: { startHour: string; endHour: string };
  icon: string;
}
