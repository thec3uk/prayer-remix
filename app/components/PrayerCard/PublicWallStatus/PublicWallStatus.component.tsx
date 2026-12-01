import { CheckCircleIcon, LockIcon, TimeIcon } from "@chakra-ui/icons";
import {
  AlertDialog,
  AlertDialogBody,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogOverlay,
  Button,
  Flex,
  Text,
  useDisclosure,
} from "@chakra-ui/react";
import { useRef } from "react";
import type { IPrayerCardProps } from "../PrayerCard.definition";

/**
 * Footer saying who can see a request, in one consistent slot: group-only
 * (with the owner's "Make public" action), waiting for approval, or on the
 * public wall. Renders nothing when there's no public-wall state to show.
 */
function PublicWallStatus({
  data,
  onPublish,
}: Pick<IPrayerCardProps, "data" | "onPublish">) {
  const { isOpen, onOpen, onClose } = useDisclosure();
  const cancelRef = useRef<HTMLButtonElement>(null);
  const canPublish = Boolean(onPublish && data.isMine && !data.publishedAt);

  let icon;
  let message;
  if (data.publishedAt && data.isApproved) {
    icon = <CheckCircleIcon color="teal.500" aria-hidden />;
    message = "Also on the public wall";
  } else if (data.publishedAt) {
    icon = <TimeIcon aria-hidden />;
    message = "Waiting for approval for the public wall";
  } else if (canPublish) {
    icon = <LockIcon aria-hidden />;
    message = "Only your group can see this";
  } else {
    return null;
  }

  return (
    <Flex
      justifyContent="space-between"
      alignItems="center"
      gap={3}
      minH={9}
      mt={4}
      pt={3}
      borderTop="1px dashed"
      borderColor="gray.200"
    >
      <Flex alignItems="center" gap={2} fontSize="sm" color="gray.500">
        {icon}
        <Text as="span">{message}</Text>
      </Flex>
      {canPublish && (
        <>
          <Button
            variant="outline"
            borderColor="teal.500"
            size="sm"
            fontSize="sm"
            flexShrink={0}
            onClick={onOpen}
          >
            Make public
          </Button>
          <AlertDialog
            isOpen={isOpen}
            leastDestructiveRef={cancelRef}
            onClose={onClose}
          >
            <AlertDialogOverlay>
              <AlertDialogContent>
                <AlertDialogHeader fontSize="lg" fontWeight="bold">
                  Make this public?
                </AlertDialogHeader>
                <AlertDialogBody>
                  This will share your request with the public prayer wall,
                  once approved. It can&apos;t be undone.
                </AlertDialogBody>
                <AlertDialogFooter>
                  <Button ref={cancelRef} onClick={onClose}>
                    Cancel
                  </Button>
                  <Button
                    colorScheme="blue"
                    ml={3}
                    onClick={() => {
                      onPublish?.(data.id);
                      onClose();
                    }}
                  >
                    Make this public
                  </Button>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialogOverlay>
          </AlertDialog>
        </>
      )}
    </Flex>
  );
}

export default PublicWallStatus;
