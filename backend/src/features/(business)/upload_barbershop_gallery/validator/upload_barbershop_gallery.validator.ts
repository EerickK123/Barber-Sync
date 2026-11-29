import { NextFunction, Request, Response } from "express";

export const requireGalleryUploadFile = (
  req: Request,
  _res: Response,
  next: NextFunction,
): void => {
  if (!req.file?.path || !req.file.filename) {
    next(
      Object.assign(
        new Error("ERROR.BARBERSHOP_GALLERY.FILE_REQUIRED"),
        { status: 400 },
      ),
    );
    return;
  }

  next();
};
