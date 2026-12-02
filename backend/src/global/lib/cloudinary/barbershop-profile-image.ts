import { cloudinary } from "../multer";
import type { UploadApiResponse } from "cloudinary";
import { getBarbershopProfileFolder } from "./cloudinary-folders";

export type BarbershopProfileImageType = "cover" | "profile_picture";

export const uploadBarbershopProfileImage = (
  filePath: string,
  barbershopId: number,
  barbershopName: string,
  imageType: BarbershopProfileImageType,
): Promise<UploadApiResponse> => {
  const dimensions =
    imageType === "profile_picture"
      ? { width: 600, height: 600 }
      : { width: 1600, height: 600 };

  return cloudinary.uploader.upload(filePath, {
    folder: getBarbershopProfileFolder(
      barbershopId,
      barbershopName,
      imageType,
    ),
    resource_type: "image",
    allowed_formats: ["jpg", "jpeg", "png", "webp"],
    transformation: [
      { quality: "auto", fetch_format: "auto" },
      {
        ...dimensions,
        crop: "fill",
        gravity: "auto",
      },
    ],
    use_filename: false,
    unique_filename: true,
  });
};

export const getBarbershopProfileImagePublicId = (
  imageUrl: string | null | undefined,
): string | null => {
  if (!imageUrl) return null;

  let url: URL;
  try {
    url = new URL(imageUrl);
  } catch {
    return null;
  }

  if (!url.hostname.endsWith(".cloudinary.com")) return null;

  const segments = url.pathname.split("/").filter(Boolean);
  const rootIndex = segments.indexOf("barbernow");
  if (rootIndex === -1) return null;

  const publicIdSegments = segments.slice(rootIndex);
  const lastSegment = publicIdSegments.pop();
  if (!lastSegment) return null;

  const fileName = lastSegment.replace(/\.[^/.]+$/, "");
  if (!fileName) return null;

  return [...publicIdSegments, fileName].join("/");
};

export const deleteBarbershopProfileImage = async (
  publicId: string,
): Promise<void> => {
  const result = await cloudinary.uploader.destroy(publicId, {
    resource_type: "image",
    invalidate: true,
  });

  if (result.result !== "ok" && result.result !== "not found") {
    throw new Error(
      `Cloudinary no eliminó la imagen ${publicId}: ${result.result}`,
    );
  }
};
