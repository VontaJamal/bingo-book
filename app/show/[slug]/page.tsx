import "@fontsource/anton/latin.css";
import "@fontsource/barlow-condensed/latin-600.css";
import "@fontsource/barlow-condensed/latin-700.css";
import "@fontsource-variable/archivo";
import "../../board/board.css";
import "../show.css";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { factsFor, SHOWS, START } from "../../../lib/shows";
import { ShowPage } from "./show";

interface Props {
  params: Promise<{ slug: string }>;
}

export const dynamicParams = false;
export const generateStaticParams = () => SHOWS.map(({ slug }) => ({ slug }));

const find = async ({ params }: Props) => {
  const { slug } = await params;
  return SHOWS.find((show) => show.slug === slug) ?? notFound();
};

export async function generateMetadata(props: Props): Promise<Metadata> {
  return { title: (await find(props)).label };
}

export default async function Page(props: Props) {
  const show = await find(props);
  return <ShowPage show={show} facts={factsFor(show.name)} shows={SHOWS} start={START} />;
}
