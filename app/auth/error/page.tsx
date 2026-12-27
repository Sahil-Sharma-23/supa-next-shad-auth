import React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function AuthErrorPage() {
  return (
    <div className="min-h-screen w-full grid place-items-center px-4">
      <div className="flex flex-col items-center gap-4 text-center">
        <h1 className="text-3xl font-bold">This link didn&apos;t work</h1>
        <p className="text-muted-foreground">
          It may have expired or already been used. Request a new password reset
          link, or try logging in.
        </p>
        <div className="flex gap-2">
          <Link href={"/auth/login"}>
            <Button>Login</Button>
          </Link>
          <Link href={"/auth/forgot-password"}>
            <Button variant={"outline"}>Reset password</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
