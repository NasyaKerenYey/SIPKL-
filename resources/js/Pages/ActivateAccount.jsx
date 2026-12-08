import { useEffect } from "react";
import { router } from "@inertiajs/react";

export default function ActivateAccount() {
  useEffect(() => {
    router.visit("/login", { replace: true });
  }, []);
  return null;
}
