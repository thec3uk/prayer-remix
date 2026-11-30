import { Box, Flex, HStack, Image, useColorModeValue } from "@chakra-ui/react";
import { NavLink, useNavigate } from "@remix-run/react";
import MenuLink from "../MenuLink";
import MobileMenu from "../MobileMenu";
import MenuAccount from "../MenuAccount";
import GroupNavLinks from "../GroupNavLinks";
import { IC3Group, IUserProfile } from "~/types/global.definition";

type HeaderProps = {
  user: IUserProfile | null;
  groups?: IC3Group[];
  joinGroupUrl?: string;
};

function Header({ user, groups = [], joinGroupUrl = "" }: HeaderProps) {
  let navigate = useNavigate();
  const isDesktop = { base: "none", md: "flex" };

  const loggedIn = !!user;
  const name = user?.name || "";

  const handleAuthClick = () => {
    if (user) {
      navigate("/auth/logout");
    } else {
      // A full page load, not client-side navigation: /auth/login is a
      // resource route that returns its own HTML page (which starts the
      // ChurchSuite redirect), so navigate() would only render an empty shell.
      window.location.assign("/auth/login");
    }
  };

  return (
    <Box
      position="sticky"
      top="0"
      zIndex="sticky"
      bgColor={useColorModeValue("gray.100", "gray.800")}
      py="1.5rem"
      px={{ base: 3, md: 4 }}
      as="header"
      flex="0 0 auto"
      w="100%"
    >
      <Flex justifyContent="space-between">
        <NavLink to="/">
          <Image src="/LogoBlack.png" h="51px" w="63px"></Image>
        </NavLink>
        <HStack
          display={isDesktop}
          gap={8}
          ml={8}
          fontSize={{ base: "sm", lg: "md" }}
        >
          <MenuLink to="/" text="Home" />
          <MenuLink to="/prayerwall" text="Prayer Wall" />
          <MenuLink to="/resources" text="Resources" />
          <MenuLink to="/request" text="Submit a request" />
          {loggedIn && (
            <GroupNavLinks groups={groups} joinGroupUrl={joinGroupUrl} />
          )}
          <MenuAccount
            loggedIn={loggedIn}
            name={name}
            handleAuthClick={handleAuthClick}
          />
        </HStack>
        <MobileMenu
          loggedIn={loggedIn}
          name={name}
          handleAuthClick={handleAuthClick}
          groups={groups}
          joinGroupUrl={joinGroupUrl}
        />
      </Flex>
    </Box>
  );
}

export default Header;
