import { useLanguage } from "@/i18n/Language";
import { useRef, useState } from "react";
import { useVoice } from "./useVoice";
import { conversationConfig } from "@/features/business/services/conversationConfig";
import { readContext } from "@/features/business/services/session";
export function useChat() {
  const [context] = useState(readContext);
  const { t } = useLanguage();
  const config = conversationConfig(context, t);
  const back =
    context?.intent === "government_schemes"
      ? "/government-schemes"
      : context?.intent === "loan_support"
        ? "/loan-support"
        : "/start-business";
  const voice = useVoice(context);
  const input = useRef();
  const sending = useRef(false);
  function pick(question) {
    input.current.value = question;
    input.current.focus();
  }
  async function submit() {
    const text = input.current.value.trim();
    if (!text || sending.current) return;
    sending.current = true;
    const sent = await voice.send(text);
    if (sent && input.current?.value.trim() === text) input.current.value = "";
    sending.current = false;
  }
  return { ...voice, config, back, input, pick, submit };
}
