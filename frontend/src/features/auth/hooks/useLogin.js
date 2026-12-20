import { useLanguage } from "@/i18n/Language";
import { useState, useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "./useAuth";
import { getProfile } from "@/features/profile/services/profileService";
import {
  sendOtp,
  verifyOtp,
  googleLogin,
  smsAvailable,
} from "../services/authService";
import { mobileNumber, fillCode } from "../services/phone";

const emptyCode = () => Array(6).fill("");
export function useLogin() {
  const { t, locale } = useLanguage();
  const user = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = params.get("next");
  const destination = ["home-farming", "business-chat"].includes(next)
    ? "/" + next
    : "/dashboard";
  const suffix = destination === "/dashboard" ? "" : "?next=" + next;
  const phoneRef = useRef(null);
  const boxes = useRef([]);
  const [phone, setPhone] = useState("");
  const [digits, setDigits] = useState(emptyCode);
  const [busy, setBusy] = useState("");
  const [errorKey, setErrorKey] = useState("");
  const [available, setAvailable] = useState(null);
  const [remaining, setRemaining] = useState(0);
  const cooldowns = useRef(new Map());
  useEffect(() => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    let active = true;
    smsAvailable(controller.signal)
      .then((value) => {
        if (active) setAvailable(value);
      })
      .catch(() => {
        if (active) setAvailable(false);
      })
      .finally(() => clearTimeout(timeout));
    return () => {
      active = false;
      controller.abort();
      clearTimeout(timeout);
    };
  }, []);
  useEffect(() => {
    if (!remaining) return;
    const timer = setInterval(
      () =>
        setRemaining(
          Math.max(
            0,
            Math.ceil((cooldowns.current.get(phone) - Date.now()) / 1000),
          ),
        ),
      1000,
    );
    return () => clearInterval(timer);
  }, [remaining, phone]);
  const id = user?.id;
  useEffect(() => {
    if (!id) return;
    let current = true;
    getProfile(id, "id")
      .then((profile) => {
        if (!current) return;
        navigate(profile ? destination : "/profile-setup" + suffix, {
          replace: true,
        });
      })
      .catch((error) => {
        if (current)
          alert(
            t("Login successful, but we could not check your profile.\n\n") +
              (locale === "en" ? error.message : t("Try again.")),
          );
      });
    return () => {
      current = false;
    };
  }, [id, navigate, t, locale, destination, suffix]);
  useEffect(() => {
    if (phone) boxes.current[0]?.focus();
  }, [phone]);
  async function request(action, number) {
    if (busy || !available) return;
    const wait = Math.ceil((cooldowns.current.get(number) - Date.now()) / 1000);
    if (wait > 0) {
      setPhone(number);
      setRemaining(wait);
      setErrorKey("");
      return;
    }
    setErrorKey("");
    setBusy(action);
    try {
      const { error } = await sendOtp("+91" + number);
      if (error) throw error;
      setPhone(number);
      cooldowns.current.set(number, Date.now() + 60000);
      setRemaining(60);
      setDigits(emptyCode());
      if (action === "resend") boxes.current[0]?.focus();
    } catch (error) {
      if (
        error.code === "phone_provider_disabled" ||
        error.code === "provider_disabled"
      ) {
        reset();
        setAvailable(false);
      } else
        setErrorKey(
          action === "send" ? "Unable to send OTP." : "Unable to resend OTP.",
        );
    } finally {
      setBusy("");
    }
  }
  function send(event) {
    event.preventDefault();
    const number = mobileNumber(phoneRef.current.value);
    if (!number) {
      setErrorKey("Please enter a valid 10-digit mobile number.");
      phoneRef.current.focus();
      return;
    }
    request("send", number);
  }
  function changeDigit(index, digit) {
    const update = fillCode(digits, index, digit);
    if (!update || busy) return;
    setErrorKey("");
    setDigits(update.next);
    boxes.current[update.focus]?.focus();
    boxes.current[update.focus]?.select();
  }
  function moveBack(event, index) {
    if (event.key === "Backspace" && !digits[index])
      boxes.current[index - 1]?.focus();
  }
  async function verify() {
    if (busy || !phone) return;
    const token = digits.join("");
    if (token.length !== 6)
      return setErrorKey("Please enter the complete 6-digit OTP.");
    setErrorKey("");
    setBusy("verify");
    try {
      const { data, error } = await verifyOtp("+91" + phone, token);
      if (error || !data?.session) throw Error();
      // AuthProvider receives SIGNED_IN for both phone and Google login.
    } catch {
      setDigits(emptyCode());
      setErrorKey("Invalid or expired OTP.");
      requestAnimationFrame(() => boxes.current[0]?.focus());
    } finally {
      setBusy("");
    }
  }
  async function google() {
    try {
      const { error } = await googleLogin(suffix);
      if (error) throw error;
    } catch (error) {
      alert(
        t("Unable to sign in with Google.\n\n") +
          (locale === "en" ? error.message : t("Try again.")),
      );
    }
  }
  function reset() {
    setErrorKey("");
    setRemaining(0);
    setPhone("");
    setDigits(emptyCode());
    requestAnimationFrame(() => phoneRef.current?.focus());
  }
  return {
    phoneRef,
    boxes,
    digits,
    busy,
    remaining,
    available,
    error: t(errorKey),
    sent: !!phone,
    displayPhone: "+91 " + phone.slice(0, 5) + " " + phone.slice(5),
    send,
    verify,
    resend: () => request("resend", phone),
    reset,
    google,
    moveBack,
    changeDigit,
  };
}
