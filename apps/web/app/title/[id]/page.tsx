import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { EpisodeList, Poster, WatchButton, WatchlistButton } from '@/components/cards';
import { Scene } from '@/components/scene';
import { Shelf } from '@/components/shelf';
import { titles } from '@/lib/sample-data';

type Props = { params: Promise<{ id: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => titles.map(({ id }) => ({ id }));

const find = async (params: Props['params']) => {
  const { id } = await params;
  return titles.find((t) => t.id === id);
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const title = await find(params);
  return { title: title?.name, description: title?.line };
}

export default async function TitlePage({ params }: Props) {
  const title = await find(params);
  if (!title) notFound();
  const others = titles.filter((t) => t.id !== title.id);
  return (
    <>
      <div className="relative h-[46dvh] md:h-[58dvh]">
        <Scene kind={title.scene} palette={title.palette} shape="wide" className="size-full" />
        <div className="absolute inset-0 bg-linear-to-t from-ink to-transparent to-30%" />
      </div>
      <div className="gutter relative -mt-14 grid gap-x-16 gap-y-10 lg:grid-cols-2">
        <div>
          <h1 className="lettering text-[clamp(3.5rem,7vw,6.5rem)]">{title.name}</h1>
          <p className="mt-4 text-muted">
            {title.genre} {title.kind.toLowerCase()}, {title.year}, {title.length}, {title.rating}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <WatchButton label={title.episodes ? 'Watch episode 1' : 'Watch movie'} />
            <WatchlistButton titleId={title.id} />
          </div>
          <p className="mt-7 max-w-[60ch] text-lg text-pretty">{title.about}</p>
        </div>
        {title.episodes && (
          <section className="lg:pt-16">
            <h2 className="mb-1 text-2xl font-bold">Episodes</h2>
            <EpisodeList title={title} />
          </section>
        )}
      </div>
      <Shelf title="More to watch" href="/movies">
        {others.map((other) => (
          <li key={other.id} className="w-40 shrink-0 snap-start md:w-52">
            <Poster title={other} />
          </li>
        ))}
      </Shelf>
    </>
  );
}
