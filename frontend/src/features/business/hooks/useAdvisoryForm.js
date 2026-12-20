import { useNavigate } from "react-router-dom";
import { storeContext } from "../services/session";
export function useAdvisoryForm(getContext) {
  const navigate = useNavigate();
  return (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    storeContext(getContext(form.elements));
    navigate("/business-chat");
  };
}
