import { gymmaneArtSlug } from '@/features/gym/components/gymmane-art-map'

/**
 * The animated exercise figure cloned from GymMane. Rendered only when the backend has no photo
 * or GIF for the exercise and GymMane knows the movement by name, so real media always wins.
 * The SVG files live in `public/exercise-art/` and cycle their three frames on their own.
 */
export function GymmaneArt({
  name,
  alt,
  className = 'h-full w-full object-contain p-2',
}: {
  name?: string | null
  alt?: string
  className?: string
}) {
  const slug = gymmaneArtSlug(name)
  if (!slug) return null

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/exercise-art/${slug}.svg`}
      alt={alt ?? ''}
      loading="lazy"
      decoding="async"
      className={className}
      data-exercise-art={slug}
    />
  )
}
