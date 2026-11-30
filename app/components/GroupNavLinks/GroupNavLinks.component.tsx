import { ChevronDownIcon } from "@chakra-ui/icons";
import { Menu, MenuButton, MenuItem, MenuList } from "@chakra-ui/react";
import { NavLink, useLocation } from "@remix-run/react";
import MenuLink from "../MenuLink";
import type { IGroupNavLinksProps } from "./GroupNavLinks.definition";

const ACTIVE_COLOR = "#F05356";

// A single "Groups" nav item that opens a menu of the visitor's group walls.
// Zero groups falls back to a "Join a group" link (when configured).
function GroupNavLinks({ groups, joinGroupUrl, onNavigate }: IGroupNavLinksProps) {
  const { pathname } = useLocation();

  if (groups.length === 0) {
    if (!joinGroupUrl) {
      return null;
    }
    return <MenuLink to={joinGroupUrl} text="Join a group" onClick={onNavigate} />;
  }

  const onGroupPage = pathname.startsWith("/group/");

  return (
    <Menu placement="bottom-start" isLazy>
      <MenuButton
        fontWeight="bold"
        textTransform="uppercase"
        color={onGroupPage ? ACTIVE_COLOR : undefined}
      >
        Groups
        <ChevronDownIcon ml={1} />
      </MenuButton>
      <MenuList zIndex="popover">
        {groups.map((group) => {
          const href = `/group/${group.slug}`;
          return (
            <MenuItem
              key={group.id}
              as={NavLink}
              to={href}
              onClick={onNavigate}
              fontWeight="bold"
              textTransform="uppercase"
              color={pathname === href ? ACTIVE_COLOR : undefined}
            >
              {group.name}
            </MenuItem>
          );
        })}
      </MenuList>
    </Menu>
  );
}

export default GroupNavLinks;
