import { randomUUID } from "node:crypto";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import User from "@/models/User";
import connectDB from "@/utils/connectDB";
import {
  isCloudinaryConfigured,
  uploadListingImage,
} from "@/utils/cloudinary";
import { validateListingImage } from "@/utils/imageValidation.mjs";
import {
  getListingImageRequestBodyStatus,
  MAX_LISTING_IMAGE_REQUEST_SIZE,
} from "@/utils/listingImageUploadLimit.mjs";
import { readBoundedBody } from "@/utils/readBoundedBody.mjs";
import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(req) {
  try {
    const bodyStatus = getListingImageRequestBodyStatus(
      req.headers.get("content-length"),
    );
    if (bodyStatus) {
      return NextResponse.json(
        {
          error: bodyStatus === 413 ? "images.tooLarge" : "images.invalidFile",
        },
        { status: bodyStatus },
      );
    }

    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json(
        { error: "api.unauthenticated" },
        { status: 401 },
      );
    }

    await connectDB();
    const user = await User.findOne({ email: session.user.email })
      .select("_id")
      .lean();
    if (!user) {
      return NextResponse.json({ error: "api.userMissing" }, { status: 404 });
    }
    if (!isCloudinaryConfigured()) {
      return NextResponse.json(
        { error: "images.storageNotConfigured" },
        { status: 503 },
      );
    }

    let requestBody;
    try {
      requestBody = await readBoundedBody(
        req.body,
        MAX_LISTING_IMAGE_REQUEST_SIZE,
      );
    } catch (error) {
      if (error?.statusCode === 413) {
        return NextResponse.json(
          { error: "images.tooLarge" },
          { status: 413 },
        );
      }
      throw error;
    }

    let formData;
    try {
      formData = await new Request(req.url, {
        method: "POST",
        headers: req.headers,
        body: requestBody,
      }).formData();
    } catch {
      return NextResponse.json({ error: "images.invalidFile" }, { status: 400 });
    }

    const file = formData.get("image");
    if (!file || typeof file.arrayBuffer !== "function" || file.size === 0) {
      return NextResponse.json({ error: "images.invalidFile" }, { status: 400 });
    }
    const buffer = Buffer.from(await file.arrayBuffer());
    const validationError = await validateListingImage(buffer, file.size);
    if (validationError) {
      return NextResponse.json(
        { error: validationError },
        { status: validationError === "images.tooLarge" ? 413 : 400 },
      );
    }

    const image = await uploadListingImage(
      buffer,
      user._id,
      randomUUID(),
    );
    return NextResponse.json({ image }, { status: 201 });
  } catch (error) {
    console.error("Listing image upload failed.", {
      name: error instanceof Error ? error.name : "UnknownError",
      httpCode: Number.isInteger(error?.http_code) ? error.http_code : undefined,
    });
    return NextResponse.json(
      { error: "images.uploadFailed" },
      { status: 502 },
    );
  }
}
