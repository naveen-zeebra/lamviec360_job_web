"use client";
import { Header } from "../container";

export default function SeekerHeader({ lang, setLang }) {
  return <Header lang={lang} setLang={setLang} app="seeker" />;
}
