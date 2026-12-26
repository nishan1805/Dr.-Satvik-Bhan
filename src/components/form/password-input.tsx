"use client";

import Image from "next/image";
import { useState } from "react";
import { UI_MESSAGES } from "@/messages";
import { TextInput, type TextInputProps } from "./text-input";

/** Text input that can reveal its value with an eye button. */
export function PasswordInput(props: Omit<TextInputProps, "type" | "trailing">) {
  const [isVisible, setIsVisible] = useState(false);
  const action = isVisible ? UI_MESSAGES.hidePassword : UI_MESSAGES.showPassword;
  return (
    <TextInput
      {...props}
      type={isVisible ? "text" : "password"}
      trailing={
        <button
          type="button"
          className="flex h-10 min-w-11 items-center justify-center rounded-md hover:bg-hover"
          aria-label={action}
          aria-pressed={isVisible}
          onClick={() => setIsVisible((value) => !value)}
        >
          <Image
            src={isVisible ? "/assets/icons/eye-off.svg" : "/assets/icons/eye.svg"}
            alt=""
            width={16}
            height={16}
          />
        </button>
      }
    />
  );
}
