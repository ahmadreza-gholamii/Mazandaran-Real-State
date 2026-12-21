"use client";

import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { normalizeNumericInput } from "@/utils/numberFormatting.mjs";

const SLIDER_MAX = 1000;

function parseInitialValue(value) {
  const parsed = Number(normalizeNumericInput(value));
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : 0;
}

function RangeFilterControl({
  minName,
  maxName,
  minLabel,
  maxLabel,
  emptyLabel,
  initialMin = "",
  initialMax = "",
  unit = "",
  rangeMax = 10000,
  valueStep = 5,
  scale = "linear",
  scaleMinimum = valueStep,
  language = "fa",
}) {
  const initialMinValue = parseInitialValue(initialMin);
  const initialMaxValue = parseInitialValue(initialMax);
  const initialLargest = Math.max(initialMinValue, initialMaxValue);
  const max =
    initialLargest >= rangeMax
      ? Math.min(
          Number.MAX_SAFE_INTEGER,
          initialLargest + Math.max(valueStep, Math.ceil(initialLargest * 0.1)),
        )
      : rangeMax;
  const [range, setRange] = useState(() => [
    Math.min(initialMinValue, max),
    initialMaxValue > 0 ? Math.min(initialMaxValue, max) : max,
  ]);
  const minimumValue =
    initialMinValue > 0 && initialMinValue < scaleMinimum
      ? initialMinValue
      : Math.min(scaleMinimum, max);
  const toSliderValue = (actualValue) => {
    if (actualValue <= 0) return 0;
    if (actualValue >= max) return SLIDER_MAX;
    if (scale === "log") {
      const logRange = Math.log(max / minimumValue);
      return Math.max(
        1,
        Math.round(
          1 +
            (Math.log(actualValue / minimumValue) / logRange) *
              (SLIDER_MAX - 1),
        ),
      );
    }
    return Math.round((actualValue / max) * SLIDER_MAX);
  };
  const fromSliderValue = (sliderValue) => {
    if (sliderValue <= 0) return 0;
    if (sliderValue >= SLIDER_MAX) return max;
    const rawValue =
      scale === "log"
        ? minimumValue *
          Math.exp(
            ((sliderValue - 1) / (SLIDER_MAX - 1)) *
              Math.log(max / minimumValue),
          )
        : (sliderValue / SLIDER_MAX) * max;
    return Math.min(max, Math.round(rawValue / valueStep) * valueStep);
  };
  const formatValue = (value) =>
    new Intl.NumberFormat(language === "fa" ? "fa-IR" : "en-US").format(value);
  const formatValueWithUnit = (value) =>
    `${formatValue(value)}${unit ? ` ${unit}` : ""}`;
  const textDirection = language === "fa" ? "rtl" : "ltr";
  const sliderRange = range.map(toSliderValue);

  return (
    <Card className="grid gap-3 rounded-xl border border-border bg-background p-3 sm:col-span-2 sm:p-4 xl:col-span-3">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-xs">
        <p className="font-semibold text-foreground">
          {minLabel}{" "}
          <span className="ms-2 font-bold text-primary" dir={textDirection}>
            {range[0] === 0
              ? emptyLabel
              : formatValueWithUnit(range[0])}
          </span>
        </p>
        <p className="font-semibold text-foreground">
          {maxLabel}{" "}
          <span className="ms-2 font-bold text-primary" dir={textDirection}>
            {range[1] >= max
              ? emptyLabel
              : formatValueWithUnit(range[1])}
          </span>
        </p>
      </div>
      <Slider
        aria-label={`${minLabel} - ${maxLabel}`}
        className="py-2"
        max={SLIDER_MAX}
        min={0}
        onValueChange={(values) =>
          setRange(values.map(fromSliderValue))
        }
        thumbLabels={[minLabel, maxLabel]}
        thumbValueTexts={[
          `${minLabel}: ${range[0] === 0 ? emptyLabel : `${formatValue(range[0])} ${unit}`}`,
          `${maxLabel}: ${range[1] >= max ? emptyLabel : `${formatValue(range[1])} ${unit}`}`,
        ]}
        value={sliderRange}
      />
      <div className="flex justify-between text-[11px] text-muted-foreground" dir={textDirection}>
        <span>0</span>
        <span dir={textDirection}>{formatValueWithUnit(max)}</span>
      </div>
      <Input
        aria-hidden="true"
        name={minName}
        tabIndex={-1}
        type="hidden"
        value={range[0] === 0 ? "" : range[0]}
      />
      <Input
        aria-hidden="true"
        name={maxName}
        tabIndex={-1}
        type="hidden"
        value={range[1] >= max ? "" : range[1]}
      />
    </Card>
  );
}

export default RangeFilterControl;
