import type { LoaderFunction } from "@remix-run/node";
import { useLoaderData } from "@remix-run/react";
import { SkipNavContent } from '@chakra-ui/skip-nav';
import { Outlet } from '@remix-run/react';
import { sessionStorage } from "~/services/auth.server";
import { getUserCredential } from "~/services/api-credential.server";
import { fetchGroups, fetchHomePageContent } from "~/api/airTableApi";
import Footer from '~/components/Footer';
import Header from '~/components/Header';
import { IC3Group, IUserProfile } from "~/types/global.definition";

export const loader: LoaderFunction = async ({ request }) => {
	let session = await sessionStorage.getSession(request.headers.get("cookie"));
	const user = session.get("user") ?? null;
	const credential = getUserCredential(request);

	let groups: IC3Group[] = [];
	let joinGroupUrl = "";

	if (credential) {
		const apiUrl = process.env.API_URL as string;
		groups = await fetchGroups(credential, apiUrl);
		if (groups.length === 0) {
			// fetchHomePageContent's first param is unused (the /content/
			// endpoint is unauthenticated) -- passed for signature parity with
			// its other call sites.
			const content = await fetchHomePageContent(
				process.env.AIRTABLE_PAT as string,
				apiUrl
			);
			joinGroupUrl = content.joinGroupUrl;
		}
	}

	return { user, groups, joinGroupUrl };
};

const Main = () => {
	const { user, groups, joinGroupUrl } = useLoaderData<{
		user: IUserProfile | null;
		groups: IC3Group[];
		joinGroupUrl: string;
	}>();
	return (
		<>
			<Header user={user} groups={groups} joinGroupUrl={joinGroupUrl} />
			<SkipNavContent flexGrow={1}>
				<Outlet />
			</SkipNavContent>
			<Footer />
		</>
	);
};

export default Main;
