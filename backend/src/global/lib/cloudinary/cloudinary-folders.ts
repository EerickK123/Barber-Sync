const CLOUDINARY_ROOT = "barbernow";

export const USER_PROFILE_PICTURES_FOLDER =
  `${CLOUDINARY_ROOT}/user_profile-pictures`;

export const getBarbershopCloudinaryRoot = (
  barbershopId: number,
  barbershopName: string,
): string =>
  `${CLOUDINARY_ROOT}/barbershops/${barbershopId}_${toFolderSlug(barbershopName)}`;

export const getBarbershopCloudinaryAssetPrefix = (
  barbershopId: number,
): string => `${CLOUDINARY_ROOT}/barbershops/${barbershopId}_`;

export const getBarbershopGalleryFolder = (
  barbershopId: number,
  barbershopName: string,
  mediaType: "photo" | "video",
): string =>
  `${getBarbershopCloudinaryRoot(barbershopId, barbershopName)}/gallery/${
    mediaType === "photo" ? "pictures" : "video"
  }`;

export const getBarbershopProfileFolder = (
  barbershopId: number,
  barbershopName: string,
  imageType: "cover" | "profile_picture",
): string =>
  `${getBarbershopCloudinaryRoot(barbershopId, barbershopName)}/profile/${imageType}`;

const toFolderSlug = (value: string): string => {
  const slug = value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  return slug || "barbershop";
};
