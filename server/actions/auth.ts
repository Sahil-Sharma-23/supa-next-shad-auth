"use server";

import { createClient } from "@/utils/supabase/server";
import { checkIfPasswordsMatch } from "@/lib/helpers";
import {
  forgotPasswordFormSchema,
  ForgotPasswordFormType,
  loginFormSchema,
  LoginFormType,
  SignupFormSchema,
  SignupFormType,
  updatePasswordFormSchema,
  UpdatePasswordFormType,
} from "@/lib/schema";
import { ServerActionReponse } from "@/types";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

// Server actions can be called directly, so every action validates its input
// again with the same schema the form uses.
function invalidInput(message = "Invalid input."): ServerActionReponse {
  return { statusCode: 401, status: "NOT OK", message };
}

function serverError(error: unknown): ServerActionReponse {
  console.error("Unexpected error: ", error);
  return {
    statusCode: 500,
    status: "NOT OK",
    message: "Internal server error",
  };
}

// Supabase needs an absolute URL for the links in its emails
async function getConfirmUrl(): Promise<string> {
  const origin = (await headers()).get("origin") ?? "http://localhost:3000";
  return `${origin}/auth/confirm`;
}

export async function loginAction(
  formData: LoginFormType
): Promise<ServerActionReponse> {
  const parsed = loginFormSchema.safeParse(formData);
  if (!parsed.success) {
    return invalidInput(parsed.error.issues[0]?.message);
  }

  try {
    const supabase = await createClient();

    const { error } = await supabase.auth.signInWithPassword(parsed.data);
    if (error) {
      return {
        statusCode: 402,
        status: "NOT OK",
        message: "Incorrect email or password. TRY AGAIN!",
      };
    }
  } catch (error) {
    return serverError(error);
  }
  return {
    statusCode: 200,
    status: "OK",
    message: "user logged in",
  };
}

export async function logoutAction() {
  const supabase = await createClient();
  const { error } = await supabase.auth.signOut();
  if (!error) {
    redirect("/auth/login");
  }
}

export async function signUpAction(
  formData: SignupFormType
): Promise<ServerActionReponse> {
  const parsed = SignupFormSchema.safeParse(formData);
  if (!parsed.success) {
    return invalidInput(parsed.error.issues[0]?.message);
  }
  const { firstName, lastName, email, password, confirmPassword } = parsed.data;
  if (!checkIfPasswordsMatch(password, confirmPassword)) {
    return invalidInput("Passwords do not match.");
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { firstName, lastName },
        emailRedirectTo: await getConfirmUrl(),
      },
    });
    if (error) {
      console.error("Supabase sign up error: ", error.message);
      return {
        statusCode: 402,
        status: "NOT OK",
        message: "Can't create user. TRY AGAIN!",
      };
    }
  } catch (error) {
    return serverError(error);
  }
  return {
    statusCode: 200,
    status: "OK",
    message: "User registered.",
  };
}

export async function forgotPasswordAction(
  formData: ForgotPasswordFormType
): Promise<ServerActionReponse> {
  const parsed = forgotPasswordFormSchema.safeParse(formData);
  if (!parsed.success) {
    return invalidInput(parsed.error.issues[0]?.message);
  }

  try {
    const supabase = await createClient();
    // Send link to email through supabase to reset password
    const { error } = await supabase.auth.resetPasswordForEmail(
      parsed.data.email,
      { redirectTo: `${await getConfirmUrl()}?next=/auth/update-password` }
    );
    if (error) {
      console.error("Supabase reset password error: ", error.message);
      return {
        statusCode: 402,
        status: "NOT OK",
        message: "Couldn't send the reset link. TRY AGAIN!",
      };
    }
  } catch (error) {
    return serverError(error);
  }
  return {
    message: "",
    status: "OK",
    statusCode: 200,
  };
}

export async function updatePassword(
  formData: UpdatePasswordFormType
): Promise<ServerActionReponse> {
  const parsed = updatePasswordFormSchema.safeParse(formData);
  if (!parsed.success) {
    return invalidInput(parsed.error.issues[0]?.message);
  }
  const { password, confirmPassword } = parsed.data;
  if (!checkIfPasswordsMatch(password, confirmPassword)) {
    return invalidInput("Passwords do not match.");
  }

  try {
    const supabase = await createClient();

    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
      console.error("Supabase update password error: ", error.message);
      return {
        statusCode: 402,
        status: "NOT OK",
        message: "Couldn't update password. TRY AGAIN!",
      };
    }
  } catch (error) {
    return serverError(error);
  }

  return {
    statusCode: 200,
    status: "OK",
    message: "Password updated",
  };
}
