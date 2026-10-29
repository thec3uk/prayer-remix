import type { IC3Group } from "~/types/global.definition";

export interface IMobileMenuProps {
  loggedIn: boolean;
  name: string;
  handleAuthClick?: (param: any) => void;
  groups?: IC3Group[];
  joinGroupUrl?: string;
}
