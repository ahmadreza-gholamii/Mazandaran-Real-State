import { useLanguage } from "@/i18n/LanguageContext";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";

function RadioList({ profileData, setProfileData }) {
  const { t } = useLanguage();
  const { category } = profileData;
  const categories = ["villa", "apartment", "store", "office"];
  return (
    <fieldset className="space-y-3">
      <legend className="text-sm font-bold text-foreground">{t("form.category")}</legend>
      <RadioGroup
        className="grid grid-cols-2 gap-3 sm:grid-cols-4"
        name="category"
        onValueChange={(value) =>
          setProfileData({ ...profileData, category: value })
        }
        value={category}
      >
        {categories.map((value) => (
          <div
            className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-border bg-background px-4 py-3 text-sm font-semibold text-foreground ${
              category === value ? "border-primary bg-accent" : ""
            }`}
            key={value}
          >
            <Label className="cursor-pointer" htmlFor={`category-${value}`}>
              {t(`category.${value}`)}
            </Label>
            <RadioGroupItem id={`category-${value}`} value={value} />
          </div>
        ))}
      </RadioGroup>
    </fieldset>
  );
}

export default RadioList;
