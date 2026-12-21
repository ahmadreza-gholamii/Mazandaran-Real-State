import DatePicker from "react-multi-date-picker";
import persian from "react-date-object/calendars/persian";
import persian_fa from "react-date-object/locales/persian_fa";
import gregorian from "react-date-object/calendars/gregorian";
import en from "react-date-object/locales/gregorian_en";
import { useLanguage } from "@/i18n/LanguageContext";

function CustomDatePicker({ profileData, setProfileData }) {
  const { t, language } = useLanguage();
  const changeHandler = (e) => {
    const date = new Date(e);
    setProfileData({ ...profileData, constructionDate: date });
  };
  return (
    <div className="space-y-2">
      <p className="text-sm font-bold text-foreground">{t("form.constructionDate")}</p>
      <DatePicker
        calendar={language === "fa" ? persian : gregorian}
        locale={language === "fa" ? persian_fa : en}
        onlyMonthPicker={false}
        value={profileData.constructionDate}
        onChange={changeHandler}
        calendarPosition="bottom-right"
        inputClass="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none focus:border-primary"
      />
    </div>
  );
}

export default CustomDatePicker;
