export const siteUrl = "https://finnsson.co";
export const siteTitle = "Kári Finnsson";
export const siteTagline = "Um viðskipti, menningu og það sem liggur þar á milli.";
export const siteDescription =
  `Skrif Kára Finnssonar. ${siteTagline}`;

export const navigation = [
  { href: "/", label: "Skrif" },
  { href: "/about/", label: "Um mig" }
];

export function withBase(path: string) {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const base = import.meta.env.BASE_URL === "/" ? "" : import.meta.env.BASE_URL.replace(/\/$/, "");

  if (!base) {
    return normalizedPath;
  }

  if (normalizedPath === "/") {
    return `${base}/`;
  }

  return `${base}${normalizedPath}`;
}
