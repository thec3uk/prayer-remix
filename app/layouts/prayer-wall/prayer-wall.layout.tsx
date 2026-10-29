import { AddIcon, ArrowForwardIcon } from "@chakra-ui/icons";
import {
  Box,
  Heading,
  Flex,
  useBreakpointValue,
  Drawer,
  useDisclosure,
  Button,
  DrawerBody,
  DrawerCloseButton,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerOverlay,
  Text,
  useToast,
} from "@chakra-ui/react";
import { useEffect, useState } from "react";
import Filters from "~/components/Filters";
import type {
  IFilterOptions,
  IFiltersProps,
} from "~/components/Filters/Filters.definition";
import FiltersIcon from "~/icons/FiltersIcon";
import Link from "~/components/Link";
import PrayerCard from "~/components/PrayerCard";
import type { IRequest } from "~/types/global.definition";
import type { IPrayerWallProps } from "./prayer-wall.definition";
import Masonry from "react-layout-masonry";

const makeToast = (
  title: string,
  description: string,
  status: "success" | "error"
) => ({
  title,
  description,
  status,
  duration: 10000,
  isClosable: true,
});

const PrayerWallLayout = ({
  requests,
  locations,
  title = "Prayer Wall",
  addRequestHref = "/request",
  showPublishAction = false,
}: IPrayerWallProps) => {
  const toast = useToast();

  const text = useBreakpointValue({
    base: "Add a request",
    md: "Add a prayer request",
  });
  const { isOpen, onOpen, onClose } = useDisclosure();
  const [isClient, setIsClient] = useState(false);
  // Lifted from the `requests` prop so a successful publish can update one
  // card's state locally without waiting for a full page reload; resynced
  // below whenever the prop itself changes (e.g. navigating to a different
  // group wall).
  const [allRequests, setAllRequests] = useState<IRequest[]>(requests);
  const [filteredRequests, setFilteredRequests] =
    useState<IRequest[]>(requests);
  const [filters, setFilters] = useState<IFilterOptions>({
    location: "all",
    type: "both",
  });

  useEffect(() => {
    setAllRequests(requests);
  }, [requests]);

  useEffect(() => {
    const reqs = allRequests.filter(
      (r) =>
        (r.location === filters.location || filters.location === "all") &&
        (r.type === filters.type || filters.type === "both")
    );
    setFilteredRequests(reqs);
    setIsClient(true);
  }, [filters, allRequests]);

  const applyFilters = (opts: IFilterOptions) => {
    setFilters(opts);
  };

  const Shared = ({ initialFilters, onChange, locations }: IFiltersProps) => (
    <Filters
      initialFilters={initialFilters}
      onChange={onChange}
      locations={locations}
    />
  );

  const amen = async (id: string, _count: number) => {
    await fetch(`/api/prayer-requests/${id}/amen`, { method: "POST" });
  };

  const publish = async (id: string) => {
    const res = await fetch(`/api/prayer-requests/${id}/publish`, {
      method: "POST",
    });
    if (!res.ok) {
      toast(
        makeToast(
          "Sorry",
          "Something went wrong, please try again or contact us.",
          "error"
        )
      );
      return;
    }
    const { publishedAt, isApproved } = await res.json();
    setAllRequests((prev) =>
      prev.map((r) =>
        r.id === id ? { ...r, publishedAt, isApproved } : r
      )
    );
  };

  const report = async (id: string) => {
    const res = await fetch(`/api/prayer-requests/${id}/report`, {
      method: "POST",
    });
    const resp = res.ok && (await res.json()).flagged_at;
    if (resp) {
      toast(
        makeToast(
          "Thank you",
          "We have flagged the request and will review shortly.",
          "success"
        )
      );
    } else {
      toast(
        makeToast(
          "Sorry",
          "Something went wrong, please try again or contact us.",
          "error"
        )
      );
    }
  };

  return (
    <Box px={{ base: 3, md: 4 }} minH={"75vh"}>
      <Heading
        as="h1"
        size="2xl"
        mb={{ base: 6, md: 8 }}
        textTransform="uppercase"
      >
        {title}
      </Heading>
      {locations && (
        <Flex
          flexDir="row"
          justifyContent="space-between"
          alignItems="center"
          mb={8}
        >
          <Flex display={{ base: "block", lg: "none" }} flexDir="column">
            <FiltersIcon h={"23px"} w={"24px"} onClick={onOpen}></FiltersIcon>
            <Drawer isOpen={isOpen} onClose={onClose} placement="left">
              <DrawerOverlay />
              <DrawerContent>
                <DrawerCloseButton />
                <DrawerHeader>Filters</DrawerHeader>
                <DrawerBody>
                  <Shared
                    initialFilters={filters}
                    onChange={applyFilters}
                    locations={locations}
                  />
                </DrawerBody>
                <DrawerFooter>
                  <Button
                    variant="outline"
                    mr={3}
                    onClick={() => {
                      setFilters({
                        location: "all",
                        type: "both",
                      });
                    }}
                  >
                    Clear
                  </Button>
                  <Button onClick={onClose}>Close</Button>
                </DrawerFooter>
              </DrawerContent>
            </Drawer>
          </Flex>
          <Box display={{ base: "none", lg: "flex" }}>
            <Shared
              initialFilters={filters}
              onChange={applyFilters}
              locations={locations}
            />
          </Box>
          <Link
            href={addRequestHref}
            useButton={true}
            text={text}
            aria-label={text}
            buttonProps={{
              leftIcon: <AddIcon />,
              size: { base: "xs", md: "md" },
            }}
          />
        </Flex>
      )}
      {isClient && filteredRequests.length ? (
        <Masonry
          columns={{ 640: 1, 768: 1, 1024: 2, 1280: 3 }}
          gap={32}
          className="masonry-grid"
          columnProps={{ className: "masonry-grid_column" }}
        >
          {filteredRequests.map((request) => (
            <PrayerCard
              data={request}
              key={request.id}
              onAmen={amen}
              onReport={report}
              onPublish={showPublishAction ? publish : undefined}
            ></PrayerCard>
          ))}
        </Masonry>
      ) : (
        <Box mt={8}>
          <Text mb={2}>
            Looks like we couldn&apos;t find any requests that matched your
            filter.
          </Text>
          <Text mb={4}>
            Why not click the button below to submit your request and get us
            started?
          </Text>
          <Link
            href={addRequestHref}
            useButton={true}
            text={"Add a prayer request"}
            aria-label={"Add a prayer request"}
            buttonProps={{
              rightIcon: <ArrowForwardIcon />,
              size: { base: "xs", md: "md" },
            }}
          />
        </Box>
      )}
    </Box>
  );
};

export default PrayerWallLayout;
