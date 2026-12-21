import { AiOutlineDelete } from "react-icons/ai";
import { MdOutlineLibraryAdd } from "react-icons/md";
import { useLanguage } from "@/i18n/LanguageContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

function TextList({ title, profileData, setProfileData, type }) {
  const { t } = useLanguage();
  const changeHandler = (e, index) => {
    const { value } = e.target;
    const list = [...profileData[type]];
    list[index] = value;
    setProfileData({ ...profileData, [type]: list });
  };

  const addHandler = () => {
    setProfileData({ ...profileData, [type]: [...profileData[type], ""] });
  };

  const deleteHandler = (index) => {
    const list = [...profileData[type]];
    list.splice(index, 1);
    setProfileData({ ...profileData, [type]: list });
  };

  return (
    <div className="space-y-3">
      <p className="text-sm font-bold text-foreground">{title}</p>
      {profileData[type].map((i, index) => (
        <div className="flex flex-col gap-2 sm:flex-row" key={index}>
          <Input
            type="text"
            value={i}
            onChange={(e) => changeHandler(e, index)}
            className="h-12 min-w-0 flex-1 rounded-xl bg-background px-4 py-3 text-sm text-foreground"
          />
          <Button type="button" variant="destructive" className="h-11 rounded-xl px-4 text-sm font-semibold" onClick={() => deleteHandler(index)}>
            {t("form.remove")}
            <AiOutlineDelete />
          </Button>
        </div>
      ))}
      <Button type="button" variant="secondary" className="h-11 rounded-xl px-4 text-sm font-bold text-primary" onClick={addHandler}>
        {t("form.add")}
        <MdOutlineLibraryAdd />
      </Button>
    </div>
  );
}

export default TextList;
