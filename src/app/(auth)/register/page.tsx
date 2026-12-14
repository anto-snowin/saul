"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { registerSchema } from "@/lib/validation/schemas";
import { useAuth } from "@/components/providers/auth-provider";
import { useToast } from "@/components/providers/toast-provider";
import { MarketingNavbar } from "@/components/layout/marketing-navbar";
import { MarketingFooter } from "@/components/layout/marketing-footer";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { AnimePortalStage } from "@/components/vault/anime-spatial-stage";
import { PageElementTransition } from "@/components/providers/page-transition-layer";

type RegisterValues = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const router = useRouter();
  const { refreshSession } = useAuth();
  const { toast } = useToast();

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      role: "investor",
    },
  });

  const generateSampleAddress = () => {
    const hex = Array.from({ length: 40 }, () =>
      Math.floor(Math.random() * 16).toString(16),
    ).join("");
    setValue("walletAddress", `0x${hex}`, { shouldValidate: true });
  };

  const onSubmit = async (values: RegisterValues) => {
    const res = await fetch("/api/auth/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: "register", ...values }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      toast({
        title: "Registration failed",
        description: data.error ?? "Please verify all fields.",
        variant: "error",
      });
      return;
    }

    await refreshSession();
    toast({
      title: "Account registered",
      description: `Signed in as ${values.fullName} (${values.role}).`,
      variant: "success",
    });

    if (values.role === "founder") router.push("/startup/dashboard");
    else if (values.role === "evaluator") router.push("/evaluator/dashboard");
    else router.push("/investor/dashboard");
  };

  return (
    <div className="min-h-screen flex flex-col bg-transparent">
      <MarketingNavbar />
      <main className="flex-1 mx-auto w-full max-w-2xl px-4 py-12 sm:px-6">
        <PageElementTransition className="space-y-6">
        <AnimePortalStage role="public" />
        <Card className="bg-[#17243A]/80 border-[#64748B]/30">
          <CardHeader>
            <Badge variant="emerald" className="w-fit">
              SAUL Onboarding
            </Badge>
            <CardTitle className="mt-2 text-2xl text-[#F5F7FA]">
              Register Protocol Account
            </CardTitle>
            <CardDescription>
              Create an Investor, Startup Founder, or Independent Evaluator profile. (Admin roles require multisig governance assignment.)
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <label className="text-xs font-medium text-slate-300">
                  Full Name
                </label>
                <Input
                  {...register("fullName")}
                  placeholder="e.g. Riya Deshmukh"
                  className="mt-1"
                />
                {errors.fullName ? (
                  <p className="mt-1 text-xs text-rose-400">
                    {errors.fullName.message}
                  </p>
                ) : null}
              </div>

              <div>
                <label className="text-xs font-medium text-slate-300">
                  Work Email
                </label>
                <Input
                  type="email"
                  {...register("email")}
                  placeholder="riya@firm.example"
                  className="mt-1"
                />
                {errors.email ? (
                  <p className="mt-1 text-xs text-rose-400">
                    {errors.email.message}
                  </p>
                ) : null}
              </div>

              <div>
                <label className="text-xs font-medium text-slate-300">
                  Organization / Startup / Audit Firm
                </label>
                <Input
                  {...register("organization")}
                  placeholder="e.g. Horizon FinTech Capital"
                  className="mt-1"
                />
                {errors.organization ? (
                  <p className="mt-1 text-xs text-rose-400">
                    {errors.organization.message}
                  </p>
                ) : null}
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-slate-300">
                    Base Sepolia Wallet Address
                  </label>
                  <button
                    type="button"
                    onClick={generateSampleAddress}
                    className="text-[11px] font-medium text-[#B8C2CC] hover:text-[#F5F7FA] hover:underline cursor-pointer"
                  >
                    Generate Demo Wallet Address
                  </button>
                </div>
                <Input
                  {...register("walletAddress")}
                  placeholder="0x..."
                  className="mt-1 font-mono text-xs"
                />
                {errors.walletAddress ? (
                  <p className="mt-1 text-xs text-rose-400">
                    {errors.walletAddress.message}
                  </p>
                ) : null}
              </div>

              <div>
                <label className="text-xs font-medium text-slate-300">
                  Protocol Role
                </label>
                <Select {...register("role")} className="mt-1">
                  <option value="investor">
                    Investor (Fund vaults, vote on milestones, raise disputes)
                  </option>
                  <option value="founder">
                    Startup Founder (Submit proposals, request financing, submit milestones)
                  </option>
                  <option value="evaluator">
                    Independent Evaluator (Verify startups, audit expenses, decide disputes)
                  </option>
                </Select>
              </div>

              <Button type="submit" disabled={isSubmitting} className="w-full">
                {isSubmitting ? "Creating Profile..." : "Create Account & Enter Portal"}
              </Button>

              <p className="text-center text-xs text-[#64748B]">
                Already registered?{" "}
                <Link href="/login" className="text-[#F5F7FA] underline-offset-4 hover:underline">
                  Sign in here
                </Link>
              </p>
            </form>
          </CardContent>
        </Card>
        </PageElementTransition>
      </main>
      <MarketingFooter />
    </div>
  );
}
