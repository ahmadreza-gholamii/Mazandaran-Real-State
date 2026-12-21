"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { BiLeftArrowAlt, BiRightArrowAlt } from "react-icons/bi";
import { useLanguage } from "@/i18n/LanguageContext";
import { Button } from "@/components/ui/button";

function ImageCarousel({ images = [], title, fallback }) {
  const { t } = useLanguage();
  const [activeIndex, setActiveIndex] = useState(0);
  const touchStartX = useRef(null);

  if (images.length === 0) {
    return (
      <div className="flex aspect-[16/9] items-center justify-center rounded-2xl bg-accent text-6xl text-primary">
        {fallback}
      </div>
    );
  }

  const currentIndex = activeIndex % images.length;
  const showPrevious = () =>
    setActiveIndex((current) => (current - 1 + images.length) % images.length);
  const showNext = () => setActiveIndex((current) => (current + 1) % images.length);
  const onTouchStart = (event) => {
    touchStartX.current = event.touches[0]?.clientX ?? null;
  };
  const onTouchEnd = (event) => {
    if (touchStartX.current === null) return;
    const distance = event.changedTouches[0].clientX - touchStartX.current;
    if (Math.abs(distance) > 40) {
      if (distance > 0) showPrevious();
      else showNext();
    }
    touchStartX.current = null;
  };

  return (
    <div
      className="relative mb-6 aspect-[16/9] touch-pan-y overflow-hidden rounded-2xl bg-accent"
      onTouchCancel={() => {
        touchStartX.current = null;
      }}
      onTouchEnd={onTouchEnd}
      onTouchStart={onTouchStart}
    >
      <Image
        src={images[currentIndex].url}
        alt={title}
        fill
        priority
        sizes="(max-width: 1024px) 100vw, 65vw"
        className="object-contain"
      />
      {images.length > 1 && (
        <>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label={t("details.previousImage")}
            onClick={showPrevious}
            className="absolute start-3 top-1/2 size-10 -translate-y-1/2 rounded-full bg-surface/90 text-xl text-foreground shadow"
          >
            <BiRightArrowAlt />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label={t("details.nextImage")}
            onClick={showNext}
            className="absolute end-3 top-1/2 size-10 -translate-y-1/2 rounded-full bg-surface/90 text-xl text-foreground shadow"
          >
            <BiLeftArrowAlt />
          </Button>
          <div className="absolute inset-x-0 bottom-3 flex justify-center gap-2">
            {images.map((image, index) => (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                key={image.publicId || image.url}
                aria-label={t("details.showImage", { number: index + 1 })}
                aria-current={index === currentIndex}
                onClick={() => setActiveIndex(index)}
                className={`size-2.5 rounded-full shadow ${
                  index === currentIndex ? "bg-primary" : "bg-surface/80"
                }`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default ImageCarousel;
