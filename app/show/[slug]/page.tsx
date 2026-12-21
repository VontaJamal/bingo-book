import "@fontsource/anton/latin.css";
import "@fontsource/barlow-condensed/latin-600.css";
import "@fontsource/barlow-condensed/latin-700.css";
import "@fontsource-variable/archivo";
import "../../board/board.css";
import "../show.css";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { toSlug } from "../../../lib/board";
import { factsFor, SHOWS, START } from "../../../lib/shows";
import { ShowPage } from "./show";

interface Props {
  params: Promise<{ slug: string }>;
}

export const dynamicParams = false;
export const generateStaticParams = () => SHOWS.map(({ name }) => ({ slug: toSlug(name) }));

const find = async ({ params }: Props) => {
  const { slug } = await params;
  return { slug, show: SHOWS.find((show) => toSlug(show.name) === slug) ?? notFound() };
};

export async function generateMetadata(props: Props): Promise<Metadata> {
  return { title: (await find(props)).show.label };
}

export default async function Page(props: Props) {
  const { slug, show } = await find(props);
  return <ShowPage slug={slug} show={show} facts={factsFor(show.name)} listed={SHOWS} start={START} />;
}
