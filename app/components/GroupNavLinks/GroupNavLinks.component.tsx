import MenuLink from "../MenuLink";
import type { IGroupNavLinksProps } from "./GroupNavLinks.definition";

// No combined/multi-group view -- each group gets its own direct nav link,
// one per group. No dropdown/picker: this codebase has no existing
// dropdown-menu precedent, and group counts are low enough that stacking
// links is simpler.
function GroupNavLinks({ groups, joinGroupUrl, onNavigate }: IGroupNavLinksProps) {
  if (groups.length === 0) {
    if (!joinGroupUrl) {
      return null;
    }
    return <MenuLink to={joinGroupUrl} text="Join a group" onClick={onNavigate} />;
  }

  return (
    <>
      {groups.map((group) => (
        <MenuLink
          key={group.id}
          to={`/group/${group.slug}`}
          text={group.name}
          onClick={onNavigate}
        />
      ))}
    </>
  );
}

export default GroupNavLinks;
