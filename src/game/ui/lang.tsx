import { createContext, Fragment, useContext } from "react";
import { digits, TEXT, type Language } from "../text";

export const Lang = createContext<Language>("en");
/** The chosen language, its words, and its way of writing numbers. */
export function useText() {
  const l = useContext(Lang);
  return { l, t: TEXT[l], n: (v: string | number) => digits(l, v) };
}
/** Shows [W] as a key cap. */
export const Keys = ({ of }: { of: string }) => <>{of.split(/(\[.+?\])/).map((s, i) => (s[0] === "[" ? <kbd key={i}>{s.slice(1, -1)}</kbd> : <Fragment key={i}>{s}</Fragment>))}</>;
