import { useLanguage, LanguagePicker } from "@/i18n/Language";
import { useEffect, useRef } from "react";
import Icon from "./LandingIcons";

export default function TutorialSection({ onDismiss }) {
  const { t } = useLanguage();
  const player = useRef(null);
  useEffect(() => {
    const dialog = player.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      className="landing-player"
      ref={player}
      onClose={onDismiss}
      aria-labelledby="tutorial-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) player.current.close();
      }}
    >
      <div className="player-surface">
        <div className="player-heading">
          <h2 id="tutorial-title">{t("How to use Samarth")}</h2>
          <LanguagePicker />
          <button
            type="button"
            aria-label={t("Close tutorial")}
            onClick={() => player.current.close()}
          >
            <Icon name="close" />
          </button>
        </div>
        <iframe
          src="https://www.youtube.com/embed/odDVg6e5sKo?si=odbDjI5Q4RW_NKJC&autoplay=1"
          title={t("YouTube video player")}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      </div>
    </dialog>
  );
}
