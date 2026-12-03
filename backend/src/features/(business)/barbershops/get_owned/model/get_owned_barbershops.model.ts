import type { Model } from "sequelize";
import Dayjs from "../../../../../global/lib/dayjs";
import {
  Admin,
  Barbershop,
  BarbershopGallery,
  Schedule,
} from "../../../../../global/db/model";
import {
  OwnedBarbershop,
  OwnedBarbershopDetail,
} from "../types/get_owned_barbershops.types";

const findAdminId = async (userUuid: string): Promise<number | null> => {
  const admin = await Admin.findOne({
    where: { admin_user: userUuid },
    attributes: ["admin_id"],
  });
  return admin ? (admin.getDataValue("admin_id") as number) : null;
};

const toOwnedBarbershop = (record: Model): OwnedBarbershop => ({
  id: record.getDataValue("barbershop_id") as number,
  name: record.getDataValue("barbershop_name") as string,
  phone: record.getDataValue("barbershop_phone") as string,
  address: record.getDataValue("barbershop_address") as string,
  description:
    (record.getDataValue("barbershop_description") as string | null) ?? null,
  profileUrl:
    (record.getDataValue("barbershop_profile_url") as string | null) ?? null,
  coverUrl:
    (record.getDataValue("barbershop_cover_url") as string | null) ?? null,
  publicCode: record.getDataValue("barbershop_code") as string,
  isActive: record.getDataValue("barbershop_is_active") as boolean,
});

export const findOwnedBarbershops = async (
  userUuid: string,
): Promise<OwnedBarbershop[] | null> => {
  const adminId = await findAdminId(userUuid);
  if (adminId === null) return null;

  const records = await Barbershop.findAll({
    where: { barbershop_admin: adminId },
    attributes: [
      "barbershop_id",
      "barbershop_name",
      "barbershop_phone",
      "barbershop_address",
      "barbershop_description",
      "barbershop_profile_url",
      "barbershop_cover_url",
      "barbershop_code",
      "barbershop_is_active",
    ],
    order: [["barbershop_id", "ASC"]],
  });

  return records.map(toOwnedBarbershop);
};

export const findOwnedBarbershopDetail = async (
  userUuid: string,
  barbershopId: number,
): Promise<OwnedBarbershopDetail | null> => {
  const adminId = await findAdminId(userUuid);
  if (adminId === null) return null;

  const record = await Barbershop.findOne({
    where: {
      barbershop_id: barbershopId,
      barbershop_admin: adminId,
    },
    attributes: [
      "barbershop_id",
      "barbershop_name",
      "barbershop_phone",
      "barbershop_address",
      "barbershop_description",
      "barbershop_profile_url",
      "barbershop_cover_url",
      "barbershop_code",
      "barbershop_is_active",
    ],
  });
  if (!record) return null;

  const [scheduleRows, galleryRows] = await Promise.all([
    Schedule.findAll({
      where: { schedule_barbershop: barbershopId },
      attributes: [
        "schedule_day_of_week",
        "schedule_open_time",
        "schedule_close_time",
      ],
      order: [["schedule_day_of_week", "ASC"]],
    }),
    BarbershopGallery.findAll({
      where: { gallery_barbershop: barbershopId },
      attributes: [
        "gallery_id",
        "gallery_url",
        "gallery_media_type",
        "gallery_caption",
        "gallery_created_at",
      ],
      order: [["gallery_created_at", "DESC"]],
    }),
  ]);

  return {
    ...toOwnedBarbershop(record),
    schedule: scheduleRows.map((row) => ({
      dayOfWeek: row.getDataValue("schedule_day_of_week") as number,
      openTime: row.getDataValue("schedule_open_time") as string,
      closeTime: row.getDataValue("schedule_close_time") as string,
    })),
    gallery: galleryRows.map((row) => ({
      id: row.getDataValue("gallery_id") as number,
      url: row.getDataValue("gallery_url") as string,
      mediaType: row.getDataValue("gallery_media_type") as "photo" | "video",
      caption: (row.getDataValue("gallery_caption") as string | null) ?? null,
      createdAt: serializeDate(
        row.getDataValue("gallery_created_at") as Date | string | null,
      ),
    })),
  };
};

const serializeDate = (value: Date | string | null): string | null =>
  value === null ? null : Dayjs.utc(value).toISOString();
