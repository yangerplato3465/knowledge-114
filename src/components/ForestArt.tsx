export type ForestObject = 'science' | 'adventure' | 'library';

export function ForestArt({ name, className = '' }: { name: ForestObject; className?: string }) {
  return <img className={'forest-object ' + className} src={`${import.meta.env.BASE_URL}assets/images/site/${name}.webp`}
    alt="" width="256" height="256" loading="lazy" decoding="async" aria-hidden="true" />;
}
