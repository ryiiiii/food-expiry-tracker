"use client";

import Combobox from "./Combobox";
import { useUnitOptions } from "@/hooks/useUnitOptions";
import { MAX_UNIT_LENGTH } from "@/lib/foodValidation";

type Props = {
  value: string;
  onChange: (value: string) => void;
  /** スクリーンリーダー向けの名前 */
  label?: string;
  placeholder?: string;
  invalid?: boolean;
  /** 入力欄の高さ */
  size?: "md" | "lg";
};

/** 候補から選ぶ、または入力して新しい単位を追加できる入力欄 */
export default function UnitCombobox({
  label = "単位",
  placeholder = "個・本・パック など",
  ...rest
}: Props) {
  const options = useUnitOptions();
  return (
    <Combobox
      {...rest}
      options={options}
      label={label}
      placeholder={placeholder}
      maxLength={MAX_UNIT_LENGTH}
    />
  );
}
