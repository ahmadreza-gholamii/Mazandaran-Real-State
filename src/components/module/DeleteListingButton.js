"use client";

import { useState } from "react";
import { AiOutlineDelete } from "react-icons/ai";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { useLanguage } from "@/i18n/LanguageContext";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

function DeleteListingButton({
  profileId,
  redirectTo,
  className = "h-11 items-center gap-2 rounded-xl border border-destructive/30 px-4 text-sm font-bold",
}) {
  const { t } = useLanguage();
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const deleteHandler = async () => {
    setIsDeleting(true);
    try {
      const response = await fetch(`/api/profile/delete/${profileId}`, {
        method: "DELETE",
      });
      const result = await response.json();
      if (!response.ok) {
        toast.error(t(result.error || "common.serverError"));
        return;
      }

      toast.success(t(result.message));
      if (result.warning) toast.error(t(result.warning));
      if (result.analyticsWarning) toast.error(t(result.analyticsWarning));
      if (result.leadWarning) toast.error(t(result.leadWarning));
      setIsOpen(false);
      if (redirectTo) router.push(redirectTo);
      router.refresh();
    } catch {
      toast.error(t("common.serverError"));
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Dialog
      onOpenChange={(open) => {
        if (!isDeleting) setIsOpen(open);
      }}
      open={isOpen}
    >
      <DialogTrigger asChild>
        <Button
          className={className}
          onClick={() => setIsOpen(true)}
          type="button"
          variant="destructive"
        >
          {t("dashboard.delete")}
          <AiOutlineDelete />
        </Button>
      </DialogTrigger>
      <DialogContent
        className="w-[calc(100vw-2rem)] max-w-md gap-0 overflow-hidden rounded-2xl border border-border bg-card p-0 text-card-foreground shadow-[0_24px_70px_rgba(0,0,0,0.3)]"
        overlayBackdropBlur={false}
        overlayClassName="bg-black/70"
      >
        <div className="flex items-start gap-4 p-5 text-start sm:p-6">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-destructive/10 text-destructive [&>svg]:size-6">
            <AiOutlineDelete aria-hidden="true" />
          </span>
          <div className="min-w-0 space-y-2">
            <DialogTitle className="text-lg font-black leading-7 text-foreground">
              {t("delete.confirmTitle")}
            </DialogTitle>
            <DialogDescription className="text-sm leading-7 text-muted-foreground">
              {t("delete.confirmText")}
            </DialogDescription>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 border-t border-border bg-muted p-4 sm:justify-end sm:p-5">
          <Button
            className="h-11 w-full min-w-0 rounded-xl px-2 text-xs font-semibold sm:px-4 sm:text-sm"
            disabled={isDeleting}
            onClick={() => setIsOpen(false)}
            type="button"
            variant="outline"
          >
            {t("delete.cancel")}
          </Button>
          <Button
            className="h-11 w-full min-w-0 rounded-xl px-2 text-xs font-semibold sm:px-4 sm:text-sm"
            disabled={isDeleting}
            onClick={deleteHandler}
            type="button"
            variant="destructive"
          >
            {isDeleting ? t("delete.deleting") : t("delete.confirmAction")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default DeleteListingButton;
