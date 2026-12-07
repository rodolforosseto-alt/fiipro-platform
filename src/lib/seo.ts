import type { Metadata } from "next";

import { SITE_NAME } from "./site";

/** Imagem padrão de compartilhamento (gerada por src/app/opengraph-image.tsx). */
const DEFAULT_OG_IMAGE = { url: "/opengraph-image", width: 1200, height: 630, alt: SITE_NAME };

/**
 * Metadados de uma página fixa: título, descrição, canonical e Open Graph.
 * A imagem padrão vai explícita porque, ao definir `openGraph` numa página,
 * o Next deixa de herdar a imagem do layout.
 */
export function pageMetadata({
  title,
  description,
  path,
  index = true,
}: {
  title: string;
  description: string;
  path: string;
  index?: boolean;
}): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      locale: "pt_BR",
      siteName: SITE_NAME,
      title: `${title} | ${SITE_NAME}`,
      description,
      url: path,
      images: [DEFAULT_OG_IMAGE],
    },
    robots: index ? undefined : { index: false, follow: true },
  };
}
