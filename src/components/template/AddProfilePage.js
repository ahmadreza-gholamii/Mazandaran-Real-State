"use client";

import { useRef, useState } from "react";
import TextInput from "../module/TextInput";
import RadioList from "../module/RadioList";
import TextList from "../module/TextList";
import CustomDatePicker from "../module/CustomDatePicker";
import toast from "react-hot-toast";
import Loader from "../module/Loader";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/i18n/LanguageContext";
import Image from "next/image";
import { MAX_LISTING_IMAGE_SIZE } from "@/utils/imageValidation.mjs";
import { isValidIranianMobile } from "@/utils/validation";
import {
  formatAreaInput,
  formatPriceInput,
} from "@/utils/numberFormatting.mjs";
import ListingPropertyFields from "@/components/module/ListingPropertyFields";
import { CITY_VALUES } from "@/constants/listingOptions.mjs";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";

function getFormCity(value) {
  const city = value === "mazandaran" ? "sari" : value;
  return CITY_VALUES.includes(city) ? city : "";
}

function createEmptyProfileData() {
  return {
    title: "",
    description: "",
    location: "",
    phone: "",
    realState: "",
    price: "",
    transactionType: "sale",
    deposit: "",
    monthlyRent: "",
    area: "",
    bedrooms: "",
    floor: "",
    hasParking: false,
    hasElevator: false,
    city: "",
    neighborhood: "",
    constructionDate: new Date(),
    category: "",
    rules: [],
    amenities: [],
    images: [],
  };
}

function AddProfilePage({ data }) {
  const { t } = useLanguage();
  const [isLoading, setIsLoading] = useState(false);
  const [isUploadingImages, setIsUploadingImages] = useState(false);
  const [removedImageIds, setRemovedImageIds] = useState([]);
  const submissionKeyRef = useRef(null);
  const [profileData, setProfileData] = useState(() =>
    data
      ? {
          ...data,
          price: formatPriceInput(data.price ?? ""),
          transactionType: data.transactionType || "sale",
          deposit: formatPriceInput(data.deposit ?? ""),
          monthlyRent: formatPriceInput(data.monthlyRent ?? ""),
          area:
            data.area === null || data.area === undefined
              ? ""
              : formatAreaInput(data.area),
          bedrooms:
            data.bedrooms === null || data.bedrooms === undefined
              ? ""
              : String(data.bedrooms),
          floor:
            data.floor === null || data.floor === undefined
              ? ""
              : String(data.floor),
          hasParking: Boolean(data.hasParking),
          hasElevator: Boolean(data.hasElevator),
          city: getFormCity(data.city),
          neighborhood: data.neighborhood || "",
          images: data.images || [],
        }
      : createEmptyProfileData(),
  );

  const router = useRouter();

  const uploadImages = async (event) => {
    const files = Array.from(event.currentTarget.files || []);
    event.currentTarget.value = "";
    if (files.length === 0) return;

    const currentCount = profileData.images.length;
    if (currentCount + files.length > 5) {
      toast.error(t("images.limit"));
      return;
    }

    const invalidFile = files.find((file) => {
      const type = file.type.toLowerCase();
      return (
        (type && !type.startsWith("image/")) ||
        type.includes("svg") ||
        file.size > MAX_LISTING_IMAGE_SIZE
      );
    });
    if (invalidFile) {
      toast.error(
        t(
          invalidFile.size > MAX_LISTING_IMAGE_SIZE
            ? "images.tooLarge"
            : "images.invalidFile",
        ),
      );
      return;
    }

    setIsUploadingImages(true);
    try {
      for (const file of files) {
        const body = new FormData();
        body.append("image", file);
        const response = await fetch("/api/profile/images", {
          method: "POST",
          body,
        });
        const result = await response.json();
        if (!response.ok)
          throw new Error(result.error || "images.uploadFailed");

        setProfileData((current) => ({
          ...current,
          images: [...(current.images || []), result.image],
        }));
      }
    } catch (error) {
      toast.error(t(error.message || "images.uploadFailed"));
    } finally {
      setIsUploadingImages(false);
    }
  };

  const removeImage = (image) => {
    setProfileData((current) => ({
      ...current,
      images: current.images.filter(
        (currentImage) => currentImage.publicId !== image.publicId,
      ),
    }));
    setRemovedImageIds((current) =>
      current.includes(image.publicId) ? current : [...current, image.publicId],
    );
  };

  const editHandler = async (event) => {
    event.preventDefault();
    if (!isValidIranianMobile(profileData.phone)) {
      toast.error(t("form.phoneInvalid"));
      return;
    }
    setIsLoading(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        body: JSON.stringify({ ...profileData, removedImageIds }),
        headers: { "Content-Type": "application/json" },
      });
      const result = await res.json();
      if (!res.ok) {
        toast.error(t(result.error || "common.serverError"));
      } else {
        toast.success(t("form.updated"));
        if (result.warning) toast.error(t(result.warning));
        setRemovedImageIds([]);
        router.refresh();
      }
    } catch {
      toast.error(t("common.serverError"));
    } finally {
      setIsLoading(false);
    }
  };

  const submitHandler = async (event) => {
    event.preventDefault();
    if (!isValidIranianMobile(profileData.phone)) {
      toast.error(t("form.phoneInvalid"));
      return;
    }
    setIsLoading(true);
    try {
      const res = await fetch("/api/profile", {
        method: "POST",
        body: JSON.stringify({ ...profileData, removedImageIds }),
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key":
            submissionKeyRef.current ||
            (submissionKeyRef.current = crypto.randomUUID()),
        },
      });
      const result = await res.json();
      if (!res.ok) {
        toast.error(t(result.error || "common.serverError"));
      } else {
        toast.success(t("form.created"));
        if (result.warning) toast.error(t(result.warning));
        setRemovedImageIds([]);
        submissionKeyRef.current = null;
        setProfileData(createEmptyProfileData());
      }
    } catch {
      toast.error(t("common.serverError"));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card
      as="section"
      className="mx-auto max-w-3xl gap-0 rounded-3xl border border-border bg-surface p-5 shadow-sm sm:p-8"
    >
      <p className="text-sm font-bold text-primary">{t("form.manage")}</p>
      <h1 className="mb-6 mt-2 text-2xl font-black">
        {data ? t("form.editTitle") : t("form.createTitle")}
      </h1>
      <form
        className="grid gap-5"
        onSubmit={data ? editHandler : submitHandler}
      >
        <TextInput
          title={t("form.title")}
          name="title"
          profileData={profileData}
          setProfileData={setProfileData}
        />
        <TextInput
          title={t("form.description")}
          name="description"
          profileData={profileData}
          setProfileData={setProfileData}
          textarea={true}
        />
        <TextInput
          title={t("form.address")}
          name="location"
          profileData={profileData}
          setProfileData={setProfileData}
        />
        <TextInput
          title={t("form.phone")}
          name="phone"
          profileData={profileData}
          setProfileData={setProfileData}
        />
        <TextInput
          title={t("form.agency")}
          name="realState"
          profileData={profileData}
          setProfileData={setProfileData}
        />
        <RadioList profileData={profileData} setProfileData={setProfileData} />
        <ListingPropertyFields
          profileData={profileData}
          setProfileData={setProfileData}
        />
        <TextList
          title={t("form.amenities")}
          profileData={profileData}
          setProfileData={setProfileData}
          type="amenities"
        />
        <TextList
          title={t("form.rules")}
          profileData={profileData}
          setProfileData={setProfileData}
          type="rules"
        />
        <div className="space-y-3">
          <FormField
            className="gap-3"
            htmlFor="listing-images"
            label={t("form.images")}
            labelClassName="text-sm font-bold text-foreground"
          >
            <Input
              id="listing-images"
              type="file"
              accept="image/*"
              multiple
              disabled={
                isLoading || isUploadingImages || profileData.images.length >= 5
              }
              onChange={uploadImages}
              className="h-14 w-full rounded-xl bg-background px-3 py-2 text-sm text-foreground file:me-3 file:h-11 file:rounded-lg file:border-0 file:bg-accent file:px-4 file:py-0 file:text-sm file:font-semibold file:text-primary sm:px-4"
            />
          </FormField>
          <p className="text-xs text-muted-foreground">
            {t("form.imagesHelp", {
              count: profileData.images.length,
              limit: 5,
            })}
          </p>
          {isUploadingImages && (
            <p className="text-sm text-primary" role="status">
              {t("images.uploading")}
            </p>
          )}
          {profileData.images.length > 0 && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              {profileData.images.map((image) => (
                <div
                  className="relative aspect-square overflow-hidden rounded-xl border border-border"
                  key={image.publicId}
                >
                  <Image
                    src={image.url}
                    alt={t("form.images")}
                    fill
                    sizes="(max-width: 640px) 50vw, 20vw"
                    className="object-cover"
                  />
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    aria-label={t("form.removeImage")}
                    onClick={() => removeImage(image)}
                    disabled={isLoading || isUploadingImages}
                    className="absolute end-2 top-2 h-auto rounded-full bg-surface/95 px-2 py-1 text-xs font-bold shadow"
                  >
                    {t("form.remove")}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
        <CustomDatePicker
          profileData={profileData}
          setProfileData={setProfileData}
        />
        {isLoading || isUploadingImages ? (
          <Loader />
        ) : data ? (
          <Button
            type="submit"
            size="lg"
            className="h-auto w-full rounded-xl px-5 py-3.5 font-bold transition hover:opacity-90 sm:w-auto"
          >
            {t("form.save")}
          </Button>
        ) : (
          <Button
            type="submit"
            size="lg"
            className="h-auto w-full rounded-xl px-5 py-3.5 font-bold transition hover:opacity-90 sm:w-auto"
          >
            {t("form.submit")}
          </Button>
        )}
      </form>
    </Card>
  );
}

export default AddProfilePage;
