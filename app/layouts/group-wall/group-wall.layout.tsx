import { Box, Flex, Text } from "@chakra-ui/react";
import ChurchSuiteMark from "~/components/ChurchSuiteMark";
import Link from "~/components/Link";
import PrayerWallLayout from "~/layouts/prayer-wall/prayer-wall.layout";
import type { IGroupWallProps } from "./group-wall.definition";

const GroupWallLayout = ({
  user,
  group,
  isMember,
  requests,
  slug,
}: IGroupWallProps) => {
  if (!user) {
    return (
      <Box px={{ base: 4, md: 8 }} maxWidth={{ base: "full", md: "container.lg" }}>
        <Flex gap={2} mb={40}>
          <Box>
            <ChurchSuiteMark />
          </Box>
          <Text>
            <Link
              href={`/auth/login?redirect=/group/${slug}`}
              isExternal
              text="Sign into your ChurchSuite account"
              aria-label="Sign into your ChurchSuite account"
            />{" "}
            to see your group&apos;s private prayer wall
          </Text>
        </Flex>
      </Box>
    );
  }

  if (!isMember || !group) {
    return (
      <Box px={{ base: 4, md: 8 }} maxWidth={{ base: "full", md: "container.lg" }}>
        <Text mb={4}>You&apos;re not a member of this group.</Text>
        <Link
          href="/prayerwall"
          useButton={true}
          text="Go to the public prayer wall"
          aria-label="Go to the public prayer wall"
        />
      </Box>
    );
  }

  return (
    <PrayerWallLayout
      requests={requests}
      locations={[]}
      title={group.name}
      addRequestHref={`/request?group=${group.slug}`}
      showPublishAction={true}
    />
  );
};

export default GroupWallLayout;
