import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Playground } from "@/components/playground";
import { LanguageHub, type Language } from "@/components/language-hub";
import { UniversalPlayground } from "@/components/universal-playground";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  const [language, setLanguage] = useState<Language | null>(null);
  return language ? (
    language.id === "rust" ? <Playground onBack={() => setLanguage(null)} /> : <UniversalPlayground language={language} onBack={() => setLanguage(null)} />
  ) : (
    <LanguageHub onSelect={setLanguage} />
  );
}
