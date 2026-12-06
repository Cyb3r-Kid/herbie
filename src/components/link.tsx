import NextLink from "next/link";
import type { ComponentProps } from "react";

// Avoid downloading and evaluating unvisited routes on mobile connections.
// Navigation still uses the App Router; callers can opt into prefetch when justified.
export default function Link(props: ComponentProps<typeof NextLink>) {
  return <NextLink prefetch={false} {...props} />;
}
