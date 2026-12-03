import { cloudinary } from "../multer";
import { getBarbershopCloudinaryAssetPrefix } from "./cloudinary-folders";

interface CloudinaryResourcePage {
  resources: Array<{ public_id: string }>;
  next_cursor?: string;
}

interface CloudinaryDeleteResponse {
  deleted?: Record<string, string>;
}

const RESOURCE_TYPES = ["image", "video", "raw"] as const;
const MAX_RESULTS = 500;
const DELETE_BATCH_SIZE = 100;

export const deleteBarbershopCloudinaryAssets = async (
  barbershopId: number,
): Promise<void> => {
  const prefix = getBarbershopCloudinaryAssetPrefix(barbershopId);

  for (const resourceType of RESOURCE_TYPES) {
    const publicIds = await listPublicIds(prefix, resourceType);

    for (let index = 0; index < publicIds.length; index += DELETE_BATCH_SIZE) {
      const batch = publicIds.slice(index, index + DELETE_BATCH_SIZE);
      const response = (await cloudinary.api.delete_resources(batch, {
        resource_type: resourceType,
        type: "upload",
        invalidate: true,
      })) as CloudinaryDeleteResponse;

      const deleted = response.deleted ?? {};
      const failedIds = batch.filter(
        (publicId) =>
          deleted[publicId] !== "deleted" &&
          deleted[publicId] !== "not found" &&
          deleted[publicId] !== "not_found",
      );
      if (failedIds.length > 0) {
        throw new Error(
          `Cloudinary did not confirm deletion of ${failedIds.length} ${resourceType} asset(s).`,
        );
      }
    }

    if ((await listPublicIds(prefix, resourceType)).length > 0) {
      throw new Error(
        `Cloudinary assets remain under the barbershop prefix for ${resourceType}.`,
      );
    }
  }
};

const listPublicIds = async (
  prefix: string,
  resourceType: (typeof RESOURCE_TYPES)[number],
): Promise<string[]> => {
  const publicIds: string[] = [];
  let nextCursor: string | undefined;

  do {
    const page = (await cloudinary.api.resources({
      resource_type: resourceType,
      type: "upload",
      prefix,
      max_results: MAX_RESULTS,
      ...(nextCursor ? { next_cursor: nextCursor } : {}),
    })) as CloudinaryResourcePage;

    for (const resource of page.resources) {
      if (typeof resource.public_id !== "string" || !resource.public_id) {
        throw new Error("Cloudinary returned an asset without a public_id.");
      }
      publicIds.push(resource.public_id);
    }
    nextCursor = page.next_cursor;
  } while (nextCursor);

  return publicIds;
};
