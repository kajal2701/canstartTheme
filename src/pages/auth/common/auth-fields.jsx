import React from "react";
import { Icon } from "@iconify/react";

export const FieldError = ({ message }) => (
  <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
    <Icon icon="mdi:alert-circle-outline" width="13" />
    {message}
  </p>
);

export const InputWithIcon = ({ icon, children }) => (
  <div className="relative">
    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
      <Icon icon={icon} width="18" height="18" />
    </span>
    {children}
  </div>
);

export const inputClass = (hasError) =>
  `w-full border rounded-lg py-2.5 text-sm outline-none transition focus:ring-2 ${
    hasError
      ? "border-red-500 focus:ring-red-200"
      : "border-gray-300 focus:border-[#fa896b] focus:ring-[#fa896b]/20"
  }`;
