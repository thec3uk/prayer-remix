import type { IC3Group, IRequest, IUserProfile } from "~/types/global.definition";

export interface IGroupWallProps {
  user: IUserProfile | null;
  group: IC3Group | null;
  isMember: boolean;
  requests: IRequest[];
  slug: string;
}
