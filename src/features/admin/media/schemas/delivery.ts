export function deliveryUrl(image: { url: string; transforms: string }) {
  if (!image.transforms) return image.url;
  const url = new URL(image.url);
  if (url.hostname !== "res.cloudinary.com") return image.url;
  url.pathname = url.pathname.replace(
    "/image/upload/",
    `/image/upload/${image.transforms}/`,
  );
  return url.toString();
}
