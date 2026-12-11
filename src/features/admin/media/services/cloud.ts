import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { cloudinary } from "@/lib/cloudinary";
import { AdminError } from "../../shared/permissions";
import { imageFormats, maxImageBytes } from "../schemas/media";

function signature(
  actor: string,
  publicId: string,
  eventId: string,
  expiration: number,
) {
  const secret = process.env.CLOUDINARY_API_SECRET;
  if (!secret) throw new AdminError("Cloudinary is not configured.");
  return createHmac("sha256", secret)
    .update(JSON.stringify([actor, publicId, eventId, expiration]))
    .digest();
}

export function issueReceipt(actor: string, publicId: string, eventId: string) {
  const expiration = Date.now() + 30 * 60_000;
  return `${expiration}.${signature(actor, publicId, eventId, expiration).toString("hex")}`;
}

export function verifyReceipt(
  actor: string,
  publicId: string,
  eventId: string,
  receipt: string,
) {
  const [expires, hex] = receipt.split(".");
  const expected = signature(actor, publicId, eventId, Number(expires));
  if (
    !hex ||
    !Number.isSafeInteger(Number(expires)) ||
    Number(expires) < Date.now() ||
    !/^[a-f0-9]{64}$/.test(hex) ||
    !timingSafeEqual(expected, Buffer.from(hex, "hex"))
  ) {
    throw new AdminError("Upload authorization expired. Start a new upload.");
  }
}

const assetSchema = z.object({
  secure_url: z.url({ protocol: /^https$/ }),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  bytes: z.number().int().positive().max(maxImageBytes),
  format: z.enum(imageFormats),
  etag: z.string().max(128).optional(),
  original_filename: z.string().max(255).optional(),
  image_metadata: z.record(z.string(), z.unknown()).optional(),
  media_metadata: z.record(z.string(), z.unknown()).optional(),
});

export async function getCloudAsset(publicId: string) {
  const asset = assetSchema.safeParse(
    await cloudinary.api.resource(publicId, {
      resource_type: "image",
      type: "upload",
      media_metadata: true,
    }),
  );
  if (!asset.success) {
    await destroyCloudAsset(publicId);
    throw new AdminError("Cloudinary rejected the image type or size.");
  }
  const metadata = Object.fromEntries(
    Object.entries(
      asset.data.media_metadata ?? asset.data.image_metadata ?? {},
    ).flatMap(([key, value]) => {
      if (
        ![
          "Make",
          "Model",
          "LensModel",
          "ExposureTime",
          "FNumber",
          "ISO",
          "FocalLength",
          "Orientation",
        ].includes(key) ||
        !["number", "string"].includes(typeof value)
      )
        return [];
      return [[key, String(value).slice(0, 100)]];
    }),
  );
  return { ...asset.data, metadata };
}

export async function destroyCloudAsset(publicId: string) {
  const result = await cloudinary.uploader.destroy(publicId, {
    resource_type: "image",
    invalidate: true,
  });
  if (!["ok", "not found"].includes(result.result))
    throw new AdminError(
      "Cloudinary could not delete this image. Retry the deletion.",
    );
}
