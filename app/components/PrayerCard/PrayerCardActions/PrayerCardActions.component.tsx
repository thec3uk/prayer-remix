import { Button, Circle, Flex, Text } from "@chakra-ui/react";
import { useState } from "react";
import Flag from "~/icons/Flag";
import PrayerHands from "~/icons/PrayerHands";
import Praise from "~/icons/Praise";
import type { IPrayerCardProps } from "../PrayerCard.definition";

/**
 * The card's action bar: the community action (Pray / Praise, with its
 * running count) leads on the left; Report is a quiet utility on the right.
 */
function PrayerCardActions({
  data,
  onAmen,
  onReport,
}: Pick<IPrayerCardProps, "data" | "onAmen" | "onReport">) {
  const [counter, setCounter] = useState(data.count);
  const isPraise = data.type === "praise";
  const circleColor = isPraise ? "#FDF0CE" : "#DDF3F5";
  const borderColor = isPraise ? "#DA9B00" : "#00919F";
  const label = isPraise ? "Praise" : "Pray";

  if (!onAmen && !onReport) return null;

  return (
    <Flex
      justifyContent="space-between"
      alignItems="center"
      gap={4}
      pt={4}
      borderTop="1px solid"
      borderColor="gray.200"
    >
      {onAmen && (
        <Button
          leftIcon={
            isPraise ? (
              <Praise w="24px" h="26px" />
            ) : (
              <PrayerHands w="24px" h="26px" />
            )
          }
          variant="outline"
          borderColor={borderColor}
          fontSize="sm"
          display="flex"
          justifyContent="space-between"
          aria-label={`${label} (${counter} so far)`}
          onClick={() => {
            onAmen(data.id, counter);
            setCounter(counter + 1);
          }}
          w={33}
          h={12}
          px={2}
          py={4}
        >
          {label}
          <Circle p="10px" bg={circleColor} size={6}>
            {counter}
          </Circle>
        </Button>
      )}
      {onReport && (
        <Flex
          as="button"
          type="button"
          onClick={() => onReport(data.id)}
          alignItems="center"
          gap={1.5}
          ml="auto"
          fontSize="sm"
          color="gray.500"
          _hover={{ textDecoration: "underline" }}
          aria-label="Report this request"
        >
          <Flag
            boxSize={3}
            color={data.flagged ? "gray.500" : "white"}
            aria-hidden
          />
          <Text as="span">Report</Text>
        </Flex>
      )}
    </Flex>
  );
}

export default PrayerCardActions;
