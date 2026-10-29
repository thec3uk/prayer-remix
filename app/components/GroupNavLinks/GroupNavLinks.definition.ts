import type { IC3Group } from "~/types/global.definition";

export interface IGroupNavLinksProps {
  groups: IC3Group[];
  joinGroupUrl: string;
  onNavigate?: () => void;
}
