"use client";
import {
  Children,
  cloneElement,
  createContext,
  isValidElement,
  useContext,
  useEffect,
  type ReactNode,
  type ReactElement,
} from "react";
import { usePreference } from "./use-preference";
import chinese from "@/data/ui-zh.json";
export type Language = "en" | "zh";
const LanguageContext = createContext<{
  language: Language;
  setLanguage: (language: Language) => void;
}>({ language: "en", setLanguage: () => {} });
const translations: Record<string, string> = chinese;
const templates = Object.entries(translations)
  .filter(([key]) => key.includes("{"))
  .map(([key, translated]) => {
    const names: string[] = [];
    const pieces = key.split(/(\{\w+\})/g).map((piece) => {
      if (/^\{\w+\}$/.test(piece)) {
        names.push(piece.slice(1, -1));
        return "(.+?)";
      }
      return piece.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    });
    return {
      pattern: new RegExp("^" + pieces.join("") + "$"),
      names,
      translated,
    };
  });
export function translateText(
  text: string,
  language: Language,
  values: Record<string, string | number> = {},
) {
  const normalized = text.replace(/\s+/g, " ").trim();
  let result = language === "zh" ? translations[normalized] || text : text;
  if (language === "zh" && !translations[normalized]) {
    for (const template of templates) {
      const match = normalized.match(template.pattern);
      if (!match) continue;
      result = template.translated;
      template.names.forEach((name, index) => {
        result = result.replaceAll(`{${name}}`, match[index + 1]);
      });
      break;
    }
  }
  for (const [key, value] of Object.entries(values))
    result = result.replaceAll(`{${key}}`, String(value));
  return result;
}
export function useLanguage() {
  const context = useContext(LanguageContext);
  return {
    ...context,
    t: (text: string, values?: Record<string, string | number>) =>
      translateText(text, context.language, values),
  };
}
export function LanguageProvider({ children }: { children: ReactNode }) {
  const [saved, setLanguage] = usePreference<Language>(
    "zili-ui-language",
    "en",
  );
  const language = saved === "zh" ? "zh" : "en";
  useEffect(() => {
    document.documentElement.lang = language === "zh" ? "zh-Hans" : "en";
  }, [language]);
  return (
    <LanguageContext.Provider value={{ language, setLanguage }}>
      {children}
    </LanguageContext.Provider>
  );
}
export function LanguageSwitch() {
  const { language, setLanguage } = useLanguage();
  return (
    <button
      className="language-switch quiet"
      onClick={() => setLanguage(language === "en" ? "zh" : "en")}
      aria-label={
        language === "en" ? "Switch interface to Chinese" : "切换到英文界面"
      }
    >
      {language === "en" ? "中文" : "English"}
    </button>
  );
}
// Translate React-owned UI nodes. Curriculum and submitted answers opt out with translate="no".
export function Localized({ children }: { children: ReactNode }) {
  const { language } = useLanguage();
  function visit(node: ReactNode): ReactNode {
    if (typeof node === "string") return translateText(node, language);
    if (!isValidElement(node)) return node;
    const element = node as ReactElement<Record<string, unknown>>;
    if (element.props.translate === "no" || element.props["data-study-content"])
      return element;
    const props: Record<string, unknown> = {};
    for (const key of ["title", "label", "placeholder", "aria-label", "alt"]) {
      if (typeof element.props[key] === "string")
        props[key] = translateText(element.props[key], language);
    }
    if (element.props.children !== undefined)
      props.children = Children.map(element.props.children as ReactNode, visit);
    return cloneElement(element, props);
  }
  return <>{Children.map(children, visit)}</>;
}
