import { useState, useEffect } from "react";
import { Form } from "@remix-run/react";
import {
  Button,
  Flex,
  FormErrorMessage,
  FormHelperText,
  FormControl,
  FormLabel,
  Grid,
  Heading,
  Input,
  Radio,
  RadioGroup,
  VStack,
  StackDivider,
  Textarea,
  useToast,
  Box,
  Text,
  Checkbox,
} from "@chakra-ui/react";
import { useForm, useWatch, Controller } from "react-hook-form";
import type { IRequestForm, IRequestLayoutProps } from "./request.definition";
import PrayerHands from "~/icons/PrayerHands";
import Praise from "~/icons/Praise";
import Link from "~/components/Link";
import ChurchSuiteMark from "~/components/ChurchSuiteMark";

const RequestLayout = ({ locations, user, group }: IRequestLayoutProps) => {
  const loggedIn = !!user;
  const [showSuccess, setShowSuccess] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors },
    control,
    setValue,
  } = useForm<IRequestForm>();
  const prayer = useWatch({ control, name: "prayer" });
  const toast = useToast();

  const onSubmit = async (data: any) => {
    try {
      const res = await fetch("/api/submit-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, group: group?.id }),
      });
      const result = await res.json();
      if (!res.ok || !result.ok) {
        throw new Error("Submission failed");
      }
      setShowSuccess(true);
      document.cookie = `savedLocation=${data.location}; path=/; max-age=${
        30 * 24 * 60 * 60
      }`;
    } catch (error) {
      console.error(error);
      toast({
        title: "Sorry",
        description: "Something went wrong, please try again.",
        status: "error",
        duration: 10000,
        isClosable: true,
      });
    }
  };

  const getCookie = (name: string): string | null => {
    const match = document.cookie.match(
      new RegExp("(^| )" + name + "=([^;]+)")
    );
    return match ? match[2] : null;
  };
  useEffect(() => {
    const savedLocation = getCookie("savedLocation");
    if (savedLocation) {
      setValue("location", savedLocation);
    }
  }, [setValue]);

  return showSuccess ? (
    <Box
      px={{ base: 4, md: 8 }}
      maxWidth={{ base: "full", md: "container.lg" }}
    >
      <Heading
        as="h1"
        size="2xl"
        mb={{ base: 8, md: 12 }}
        textTransform="uppercase"
      >
        THANK YOU
      </Heading>
      <Text mb={10}>
        {group
          ? `Your request has been submitted to ${group.name}'s private prayer wall.`
          : "Your request has been submitted successfully."}
      </Text>
      <Box py={10} borderTop="1px solid" borderColor="gray.200">
        <Text as="h2" size="sm" mb={6} fontWeight="bold">
          DO YOU WANT TO RECEIVE NOTIFICATIONS?
        </Text>
        <Text mb={8}>
          If you choose, we can send you email notifications when your request
          receives a response from The C3 Church. We can also send you a daily
          email to update you on how many people are engaging with your request.
        </Text>
        {loggedIn ? (
          <Link
            href="/manage-preferences"
            text="Manage your notification preferences"
            aria-label="Manage your notification preferences"
          />
        ) : (
          <Flex gap={2}>
            <Box>
              <ChurchSuiteMark />
            </Box>
            <Text>
              <Link
                href="/auth/login?redirect=/manage-preferences"
                text="Sign into your ChurchSuite account"
                aria-label="Sign into your ChurchSuite account"
              />{" "}
              to manage your notification preferences
            </Text>
          </Flex>
        )}
      </Box>
      <Box py={10} borderTop="1px solid" borderColor="gray.200">
        <Link
          href="/prayerwall"
          useButton={true}
          text="Return to the prayer wall"
          aria-label="Return to the prayer wall"
        />
      </Box>
    </Box>
  ) : (
    <Box
      px={{ base: 4, md: 8 }}
      maxWidth={{ base: "full", md: "container.lg" }}
    >
      <Heading
        as="h1"
        size="2xl"
        mb={{ base: 8, md: 12 }}
        textTransform="uppercase"
      >
        Submit a request
      </Heading>

      <Text mb={{ base: 2, md: 3 }}>
        Thank you for bringing your prayer requests and praise reports.
      </Text>
      {group ? (
        <Text mb={{ base: 4, md: 6 }}>
          Posting to <Text as="span" fontWeight="bold">{group.name}</Text>
          &apos;s private prayer wall -- only visible to fellow group members.
        </Text>
      ) : (
        <>
          <Text mb={{ base: 2, md: 3 }}>
            These will be visible to anyone who views our online prayer wall and
            shown at our Sunday services during our prayer time. Please only use
            names if you have permission from the individual to do so.
          </Text>
          <Text mb={{ base: 4, md: 6 }}>
            If you wish to send a private prayer, please email{" "}
            <Link
              isExternal
              href="mailto:prayer@thec3.uk"
              text="prayer@thec3.uk"
              aria-label="prayer@thec3.uk"
            />
          </Text>
        </>
      )}
      <Form name="prayer-request" onSubmit={handleSubmit(onSubmit)}>
        <VStack
          mb={16}
          spacing={6}
          align="flex-start"
          divider={<StackDivider borderColor="#D9D9D9" />}
        >
          <FormControl maxWidth="container.sm">
            <FormLabel>Your name (optional)</FormLabel>
            <Input
              {...register("name", {
                required: false,
              })}
              autoComplete="name"
              type="text"
              defaultValue={user?.name || ""}
            />
          </FormControl>

          <FormControl isRequired={true} isInvalid={!!errors.location}>
            <FormLabel>Location</FormLabel>
            <Controller
              name="location"
              control={control}
              rules={{ required: true }}
              render={({ field }) => (
                <RadioGroup {...field}>
                  <Grid templateColumns="repeat(2, 1fr)" gap={2}>
                    {locations.map((l) => (
                      <Radio value={l.id.toString()} key={"k" + l.id} size="lg">
                        {l.name}
                      </Radio>
                    ))}
                  </Grid>
                </RadioGroup>
              )}
            />
            <FormErrorMessage>Please select your location</FormErrorMessage>
          </FormControl>
          <FormControl isRequired={true} isInvalid={!!errors.type}>
            <FormLabel htmlFor="type">Prayer or praise?</FormLabel>
            <RadioGroup>
              <Grid templateColumns="repeat(2, 1fr)" gap={2}>
                <Radio {...register("type")} value={"prayer"} size={"lg"}>
                  Prayer <PrayerHands ml={1} w="24px" h="26px" />
                </Radio>
                <Radio {...register("type")} value={"praise"} size={"lg"}>
                  Praise <Praise ml={1} w="22px" h="26px" />
                </Radio>
              </Grid>
            </RadioGroup>
            <FormErrorMessage>Please select</FormErrorMessage>
          </FormControl>
          <Flex flexDir="column" w={"100%"} alignItems="flex-end" gap={4}>
            <FormControl isInvalid={!!errors.prayer}>
              <FormLabel>Request</FormLabel>
              <Textarea
                {...register("prayer", {
                  required: true,
                  maxLength: 500,
                })}
                required
                autoComplete="off"
                size="md"
                maxLength={500}
              />
              <FormErrorMessage>
                Please keep the request to 500 characters.
              </FormErrorMessage>
              <FormHelperText color={"gray.500"}>
                {prayer?.length || 0} of 500 characters
              </FormHelperText>
            </FormControl>
            <FormControl isInvalid={!!errors.prayer}>
              <Checkbox required autoComplete="off" size="md">
                <FormLabel>
                  I consent to this prayer information to be visible on our
                  online prayer wall and during our Sunday services. See our{" "}
                  <Link
                    isExternal
                    href="https://thec3.uk/privacy"
                    text="prayer@thec3.uk"
                    aria-label="prayer@thec3.uk"
                  />{" "}
                  {/* privacy policy
                  </Link>{" "} */}
                  for more information
                </FormLabel>
              </Checkbox>
            </FormControl>
            <Button type="submit">Add Request</Button>
          </Flex>
        </VStack>
      </Form>
    </Box>
  );
};

export default RequestLayout;
