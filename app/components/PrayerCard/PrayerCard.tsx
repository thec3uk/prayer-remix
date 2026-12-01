import { Box, Flex, Image, Stack, Text } from "@chakra-ui/react";
import type { IPrayerCardProps } from "./PrayerCard.definition";
import PrayerCardActions from "./PrayerCardActions";
import PublicWallStatus from "./PublicWallStatus";

/**
 * A request, read top to bottom: what it says, who asked and when, any
 * reply from the church, then what you can do (pray, report), and finally
 * who can see it.
 */
const PrayerCard = ({ data, onAmen, onReport, onPublish }: IPrayerCardProps) => {
  const accentColor = data.type == "praise" ? "yellow.500" : "teal.500";

  return (
    <Box
      bgColor="gray.100"
      boxShadow="0px 0px 2px rgba(0, 0, 0, 0.25)"
      borderTop="0.25em solid"
      borderColor={accentColor}
      pt={8}
      pb={6}
      px={6}
    >
      <Stack spacing={5}>
        <Text>{data.prayer}</Text>
        <Box>
          <Text fontWeight="bold">
            {`${data.name}${data.location ? ` (${data.location})` : ""}`}
          </Text>
          <Text fontSize="sm" color="gray.500" title={data.created_at}>
            {data.fromNow}
          </Text>
        </Box>
        {data.response && (
          <Flex
            flexDirection="column"
            gap={4}
            py={6}
            px={4}
            bgColor="gray.150"
            borderRadius={8}
          >
            <Image src="/LogoBlack.png" alt="The C3 Church" h="30px" w="35px" />
            {data.response}
          </Flex>
        )}
        <PrayerCardActions data={data} onAmen={onAmen} onReport={onReport} />
      </Stack>
      <PublicWallStatus data={data} onPublish={onPublish} />
    </Box>
  );
};

export default PrayerCard;
