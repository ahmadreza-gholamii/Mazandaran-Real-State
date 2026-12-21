import { normalizeNumericInput, formatPriceInput } from "@/utils/numberFormatting.mjs";
import { containsPersianText } from "@/utils/textFormatting.mjs";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { FormField } from "@/components/ui/form-field";

function TextInput({
  title,
  name,
  profileData,
  setProfileData,
  textarea = false,
}) {
  const changeHandler = (e) => {
    const { name, value } = e.target;
    const nextValue =
      name === "price"
        ? formatPriceInput(value)
        : name === "phone"
          ? normalizeNumericInput(value)
          : value;
    setProfileData({ ...profileData, [name]: nextValue });
  };

  return (
    <FormField
      className="gap-2"
      htmlFor={name}
      label={title}
      labelClassName="text-sm font-bold text-foreground"
    >
      {textarea ? (
        <Textarea
          id={name}
          name={name}
          value={profileData[name]}
          onChange={changeHandler}
          required
          className="min-h-32 resize-y rounded-xl bg-background px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground"
        />
      ) : (
        <Input
          id={name}
          type="text"
          name={name}
          value={profileData[name]}
          onChange={changeHandler}
          required
          dir={name === "phone" || name === "price" ? "ltr" : undefined}
          inputMode={name === "phone" || name === "price" ? "numeric" : undefined}
          maxLength={name === "phone" ? 11 : name === "price" ? 21 : undefined}
          className={`h-12 rounded-xl bg-background px-4 py-3 ${
            name === "phone" ? "text-sm font-normal tabular-nums" : "text-sm"
          } text-foreground placeholder:text-muted-foreground ${
            name === "realState" && containsPersianText(profileData[name])
              ? "font-persian"
              : ""
          }`}
        />
      )}
    </FormField>
  );
}

export default TextInput;
