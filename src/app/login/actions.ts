"use server";

import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

export type LoginState = {
  error: string | null;
};

export async function login(
  _previousState: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const emailValue = formData.get("email");
  const passwordValue = formData.get("password");

  const email =
    typeof emailValue === "string"
      ? emailValue.trim().toLowerCase()
      : "";

  const password =
    typeof passwordValue === "string"
      ? passwordValue
      : "";

  if (!email || !password) {
    return {
      error: "Ingresá el correo electrónico y la contraseña.",
    };
  }

  const supabase = await createClient();

  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    console.error("Error de inicio de sesión:", error.message);

    return {
      error:
        "No pudimos iniciar sesión. Revisá el correo y la contraseña.",
    };
  }

  if (formData.get("internal")==="yes" && process.env.CLUBSMART_INTERNAL_PANEL_ENABLED==="true") redirect("/interno");
  redirect("/panel");
}