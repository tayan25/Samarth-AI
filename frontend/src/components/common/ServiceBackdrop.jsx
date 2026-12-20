import "./ServiceBackdrop.css";

import { Photo, usePreferences } from "@/access/Preferences";

export default function ServiceBackdrop({ photo }) {
  const { lite } = usePreferences();
  if (lite) return null;
  return (
    <div className="service-backdrop" aria-hidden="true">
      <Photo src={photo} alt="" sizes="(max-width: 700px) 100vw, 66vw" />
    </div>
  );
}
