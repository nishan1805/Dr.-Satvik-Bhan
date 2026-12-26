"use client";

import { useState } from "react";
import { Controller, useWatch, type Control } from "react-hook-form";
import {
  Button,
  DatePicker,
  Drawer,
  FormError,
  Icon,
  ImageUpload,
  SegmentedControl,
  TextInput,
  Toggle,
} from "@/components";
import { BANNER_IMAGE_SIZES } from "@/constants";
import { BANNER_PLACEMENTS, BANNER_PLACEMENT_LABELS } from "@/constants/enum";
import type { Banner, BannerFields } from "@/constants/schema-banners";
import { toLocalDate } from "@/lib/date";
import { BANNERS_MESSAGES } from "@/messages";
import { useBannerForm, type FormValues } from "../hooks/use-banners";
import { ReplaceDialog } from "./banner-dialogs";

const FORM_ID = "banner-form";
const PLACEMENTS = BANNER_PLACEMENTS.map((value) => ({
  value,
  label: BANNER_PLACEMENT_LABELS[value],
}));
const IMAGE_LABELS = {
  drop: BANNERS_MESSAGES.drop,
  browse: BANNERS_MESSAGES.browse,
  remove: BANNERS_MESSAGES.removeImage,
  change: BANNERS_MESSAGES.changeImage,
};

function DateFields({ control }: { control: Control<FormValues, unknown, BannerFields> }) {
  const startsOn = useWatch({ control, name: "startsOn" });
  // Past days cannot be picked; the end also cannot come before the start.
  const today = toLocalDate(new Date());
  const dates = [
    { name: "startsOn", label: BANNERS_MESSAGES.startDate, min: today },
    { name: "endsOn", label: BANNERS_MESSAGES.endDate, min: startsOn > today ? startsOn : today },
  ] as const;
  return (
    <div className="flex flex-col gap-1.5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {dates.map((date) => (
          <Controller
            key={date.name}
            control={control}
            name={date.name}
            render={({ field, fieldState }) => (
              <DatePicker
                clearable
                label={date.label}
                min={date.min}
                value={field.value || undefined}
                onChange={(day) => field.onChange(day ?? "")}
                error={fieldState.error?.message}
              />
            )}
          />
        ))}
      </div>
      <p className="text-[11px] text-subtle">{BANNERS_MESSAGES.datesHint}</p>
    </div>
  );
}

function ActiveField({ control }: { control: Control<FormValues, unknown, BannerFields> }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div>
        <p className="text-xs font-medium text-text">{BANNERS_MESSAGES.active}</p>
        <p className="text-[11px] text-subtle">{BANNERS_MESSAGES.activeHint}</p>
      </div>
      <Controller
        control={control}
        name="isActive"
        render={({ field }) => (
          <Toggle label={BANNERS_MESSAGES.active} isOn={field.value} onChange={field.onChange} />
        )}
      />
    </div>
  );
}

function BannerFormFields({ state }: { state: ReturnType<typeof useBannerForm> }) {
  const { form, images, action } = state;
  const { errors } = form.formState;
  const placement = useWatch({ control: form.control, name: "placement" });
  const sizes = BANNER_IMAGE_SIZES[placement];
  return (
    <form
      id={FORM_ID}
      method="post"
      noValidate
      onSubmit={state.submit}
      className="flex flex-col gap-4 p-4"
    >
      <FormError message={action.errorMessage} />
      <Controller
        control={form.control}
        name="placement"
        render={({ field }) => (
          <SegmentedControl
            label={BANNERS_MESSAGES.placement}
            options={PLACEMENTS}
            value={field.value}
            onChange={field.onChange}
          />
        )}
      />
      <ImageUpload
        {...images.desktop}
        label={BANNERS_MESSAGES.desktopImage(sizes.desktop)}
        hint={BANNERS_MESSAGES.imageHint(sizes.desktop)}
        labels={IMAGE_LABELS}
      />
      <ImageUpload
        {...images.mobile}
        label={BANNERS_MESSAGES.mobileImage(sizes.mobile)}
        hint={BANNERS_MESSAGES.imageHint(sizes.mobile)}
        labels={IMAGE_LABELS}
      />
      <TextInput
        compact
        required
        label={BANNERS_MESSAGES.name}
        placeholder={BANNERS_MESSAGES.namePlaceholder}
        hint={BANNERS_MESSAGES.nameHint}
        error={errors.name?.message}
        {...form.register("name")}
      />
      <TextInput
        compact
        label={BANNERS_MESSAGES.redirect}
        placeholder={BANNERS_MESSAGES.redirectPlaceholder}
        error={errors.redirectUrl?.message}
        {...form.register("redirectUrl")}
      />
      <DateFields control={form.control} />
      <ActiveField control={form.control} />
    </form>
  );
}

/** Add a banner, or edit the given one. */
export function BannerDrawer({ banner, onClose }: { banner?: Banner; onClose: () => void }) {
  const state = useBannerForm(banner, onClose);
  const { action, form } = state;
  const isSaving = form.formState.isSubmitting || action.isPending;
  const title = banner ? BANNERS_MESSAGES.editTitle : BANNERS_MESSAGES.addTitle;
  const idle = banner ? BANNERS_MESSAGES.save : BANNERS_MESSAGES.create;
  return (
    <Drawer
      label={title}
      header={
        <>
          <h2 className="text-xl font-semibold text-ink">{title}</h2>
          <p className="text-sm text-muted">
            {banner ? BANNERS_MESSAGES.editIntro : BANNERS_MESSAGES.addIntro}
          </p>
        </>
      }
      footer={
        <div className="flex gap-2.5">
          <Button variant="secondary" size="medium" onClick={onClose}>
            {BANNERS_MESSAGES.cancel}
          </Button>
          <Button
            type="submit"
            form={FORM_ID}
            size="medium"
            disabled={isSaving}
            aria-busy={isSaving}
          >
            {isSaving ? BANNERS_MESSAGES.saving : idle}
          </Button>
        </div>
      }
      onClose={onClose}
    >
      <BannerFormFields state={state} />
      {action.replacing && (
        <ReplaceDialog
          message={action.replacing.message}
          isPending={action.isPending}
          onConfirm={action.confirmReplace}
          onClose={action.cancelReplace}
        />
      )}
    </Drawer>
  );
}

/** The "Add Banner" button of the page header. */
export function AddBannerButton() {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <Button size="medium" onClick={() => setIsOpen(true)}>
        <Icon name="plus" />
        {BANNERS_MESSAGES.add}
      </Button>
      {isOpen && <BannerDrawer onClose={() => setIsOpen(false)} />}
    </>
  );
}
