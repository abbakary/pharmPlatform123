"use client";

import { useState, useEffect, useRef } from "react";
import {
  Eye,
  EyeOff,
  LogIn,
  UserPlus,
  ChevronRight,
  ChevronLeft,
  Loader2,
  User,
  Lock,
  Phone,
  Shield,
  MapPin,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface Particle {
  id: number;
  x: number;
  y: number;
  size: number;
  duration: number;
  color: string;
}

export interface AttractiveAuthProps {
  loginError: string;
  registerError: string;
  isLoginLoading: boolean;
  isRegLoading: boolean;
  isAuthLoading: boolean;
  loginUsername: string;
  loginPassword: string;
  loginPin: string;
  usePin: boolean;
  showLoginPassword: boolean;
  regStep: 1 | 2;
  regFullName: string;
  regUsername: string;
  regPhone: string;
  regPassword: string;
  regConfirmPassword: string;
  regPin: string;
  regSetPin: boolean;
  showRegPassword: boolean;
  regLocation: { lat: number; lng: number; address: string } | null;
  regAgreedTerms: boolean;
  onLoginSubmit: (e: React.FormEvent) => Promise<void>;
  onRegisterSubmit: (e: React.FormEvent) => Promise<void>;
  onTogglePin: () => void;
  onTogglePasswordView: () => void;
  onToggleRegPassword: () => void;
  onLoginUsernameChange: (value: string) => void;
  onLoginPasswordChange: (value: string) => void;
  onLoginPinChange: (value: string) => void;
  onRegStepChange: (step: 1 | 2) => void;
  onRegFullNameChange: (value: string) => void;
  onRegUsernameChange: (value: string) => void;
  onRegPhoneChange: (value: string) => void;
  onRegPasswordChange: (value: string) => void;
  onRegConfirmPasswordChange: (value: string) => void;
  onRegPinChange: (value: string) => void;
  onRegSetPinChange: (value: boolean) => void;
  onRegLocationChange: (location: { lat: number; lng: number; address: string } | null) => void;
  onRegAgreedTermsChange: (value: boolean) => void;
  onSwitchToRegister: () => void;
  onSwitchToLogin: () => void;
  isLoginView: boolean;
}

export function AttractiveAuth({
  loginError,
  registerError,
  isLoginLoading,
  isRegLoading,
  isAuthLoading,
  loginUsername,
  loginPassword,
  loginPin,
  usePin,
  showLoginPassword,
  regStep,
  regFullName,
  regUsername,
  regPhone,
  regPassword,
  regConfirmPassword,
  regPin,
  regSetPin,
  showRegPassword,
  regLocation,
  showRegLocationPicker,
  regAgreedTerms,
  onLoginSubmit,
  onRegisterSubmit,
  onTogglePin,
  onTogglePasswordView,
  onToggleRegPassword,
  onToggleRegLocationPicker,
  onLoginUsernameChange,
  onLoginPasswordChange,
  onLoginPinChange,
  onRegStepChange,
  onRegFullNameChange,
  onRegUsernameChange,
  onRegPhoneChange,
  onRegPasswordChange,
  onRegConfirmPasswordChange,
  onRegPinChange,
  onRegSetPinChange,
  onRegLocationChange,
  onRegAgreedTermsChange,
  onSwitchToRegister,
  onSwitchToLogin,
  isLoginView,
}: AttractiveAuthProps) {
  const [particles, setParticles] = useState<Particle[]>([]);
  const particleCountRef = useRef(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Generate floating particles
  useEffect(() => {
    const interval = setInterval(() => {
      const newParticles: Particle[] = [];
      const particleCount = Math.random() > 0.5 ? 1 : 0;

      for (let i = 0; i < particleCount; i++) {
        newParticles.push({
          id: particleCountRef.current++,
          x: Math.random() * 100,
          y: 110,
          size: Math.random() * 4 + 2,
          duration: Math.random() * 2 + 3,
          color: [
            "rgba(34, 197, 94, 0.3)", // emerald
            "rgba(59, 130, 246, 0.3)", // blue
            "rgba(168, 85, 247, 0.3)", // purple
            "rgba(236, 72, 153, 0.3)", // pink
          ][Math.floor(Math.random() * 4)],
        });
      }

      setParticles((prev) => [
        ...prev.filter((p) => p.duration > 0),
        ...newParticles,
      ].slice(-30));
    }, 400);

    return () => clearInterval(interval);
  }, []);

  if (isAuthLoading) {
    return (
      <div className="fixed inset-0 bg-gradient-to-br from-emerald-50 via-white to-blue-50 flex items-center justify-center z-50">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 text-emerald-600 animate-spin" />
          <p className="text-sm text-muted-foreground">Loading your session...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-gradient-to-br from-emerald-50 via-white to-blue-50 z-50 overflow-hidden flex items-center justify-center">
      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden">
        {/* Large gradient circles */}
        <div className="absolute -top-40 -left-40 w-80 h-80 bg-gradient-to-br from-emerald-200/30 to-transparent rounded-full blur-3xl animate-pulse" />
        <div className="absolute -bottom-40 -right-40 w-80 h-80 bg-gradient-to-bl from-blue-200/30 to-transparent rounded-full blur-3xl animate-pulse" />

        {/* Floating particles */}
        {particles.map((particle) => (
          <div
            key={particle.id}
            className="absolute rounded-full pointer-events-none"
            style={{
              left: `${particle.x}%`,
              top: `${particle.y}px`,
              width: `${particle.size}px`,
              height: `${particle.size}px`,
              backgroundColor: particle.color,
              animation: `float-up ${particle.duration}s ease-out forwards`,
              opacity: 0.6,
            }}
          />
        ))}
      </div>

      {/* Content Container */}
      <div className="relative z-10 w-full max-w-md mx-auto px-4 py-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
        {isLoginView ? (
          <LoginForm
            loginError={loginError}
            isLoginLoading={isLoginLoading}
            loginUsername={loginUsername}
            loginPassword={loginPassword}
            loginPin={loginPin}
            usePin={usePin}
            showLoginPassword={showLoginPassword}
            onSubmit={onLoginSubmit}
            onTogglePin={onTogglePin}
            onTogglePasswordView={onTogglePasswordView}
            onUsernameChange={onLoginUsernameChange}
            onPasswordChange={onLoginPasswordChange}
            onPinChange={onLoginPinChange}
            onSwitchToRegister={onSwitchToRegister}
          />
        ) : (
          <RegisterForm
            registerError={registerError}
            isRegLoading={isRegLoading}
            regStep={regStep}
            regFullName={regFullName}
            regUsername={regUsername}
            regPhone={regPhone}
            regPassword={regPassword}
            regConfirmPassword={regConfirmPassword}
            regPin={regPin}
            regSetPin={regSetPin}
            showRegPassword={showRegPassword}
            regAgreedTerms={regAgreedTerms}
            onSubmit={onRegisterSubmit}
            onStepChange={onRegStepChange}
            onFullNameChange={onRegFullNameChange}
            onUsernameChange={onRegUsernameChange}
            onPhoneChange={onRegPhoneChange}
            onPasswordChange={onRegPasswordChange}
            onConfirmPasswordChange={onRegConfirmPasswordChange}
            onPinChange={onRegPinChange}
            onSetPinChange={onRegSetPinChange}
            onTogglePassword={onToggleRegPassword}
            onAgreedTermsChange={onRegAgreedTermsChange}
            onSwitchToLogin={onSwitchToLogin}
          />
        )}
      </div>

      <style jsx>{`
        @keyframes float-up {
          0% {
            opacity: 0;
            transform: translateY(0) scale(1);
          }
          50% {
            opacity: 0.6;
          }
          100% {
            opacity: 0;
            transform: translateY(-100vh) scale(0.5);
          }
        }
      `}</style>
    </div>
  );
}

function LoginForm({
  loginError,
  isLoginLoading,
  loginUsername,
  loginPassword,
  loginPin,
  usePin,
  showLoginPassword,
  onSubmit,
  onTogglePin,
  onTogglePasswordView,
  onUsernameChange,
  onPasswordChange,
  onPinChange,
  onSwitchToRegister,
}: {
  loginError: string;
  isLoginLoading: boolean;
  loginUsername: string;
  loginPassword: string;
  loginPin: string;
  usePin: boolean;
  showLoginPassword: boolean;
  onSubmit: (e: React.FormEvent) => Promise<void>;
  onTogglePin: () => void;
  onTogglePasswordView: () => void;
  onUsernameChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onPinChange: (value: string) => void;
  onSwitchToRegister: () => void;
}) {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-2 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 to-blue-500 text-white mx-auto shadow-lg">
          <LogIn className="h-8 w-8" />
        </div>
        <h2 className="text-3xl font-bold bg-gradient-to-r from-emerald-600 to-blue-600 bg-clip-text text-transparent">
          Welcome Back
        </h2>
        <p className="text-muted-foreground">Sign in to your account</p>
      </div>

      {/* Error Message */}
      {loginError && (
        <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-600 animate-in fade-in slide-in-from-top-1">
          {loginError}
        </div>
      )}

      {/* Form */}
      <form onSubmit={onSubmit} className="space-y-4">
        {/* Username */}
        <div className="space-y-2">
          <label className="text-sm font-semibold text-foreground">Username</label>
          <div className="relative group">
            <User className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground group-focus-within:text-emerald-500 transition-colors" />
            <Input
              type="text"
              placeholder="johnmwalimu"
              value={loginUsername}
              onChange={(e) => onUsernameChange(e.target.value)}
              className="pl-10 h-12 bg-white border-emerald-100 focus-visible:ring-emerald-500 focus-visible:border-emerald-500 shadow-sm"
              required
            />
          </div>
        </div>

        {/* Password/PIN Toggle */}
        {!usePin ? (
          <div className="space-y-2">
            <label className="text-sm font-semibold text-foreground">Password</label>
            <div className="relative group">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground group-focus-within:text-emerald-500 transition-colors" />
              <Input
                type={showLoginPassword ? "text" : "password"}
                placeholder="Enter your password"
                value={loginPassword}
                onChange={(e) => onPasswordChange(e.target.value)}
                className="pl-10 pr-10 h-12 bg-white border-emerald-100 focus-visible:ring-emerald-500 focus-visible:border-emerald-500 shadow-sm"
                required
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1 transition-colors"
                onClick={onTogglePasswordView}
              >
                {showLoginPassword ? (
                  <EyeOff className="h-5 w-5" />
                ) : (
                  <Eye className="h-5 w-5" />
                )}
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <label className="text-sm font-semibold text-foreground">PIN Code</label>
            <div className="relative group">
              <Shield className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground group-focus-within:text-emerald-500 transition-colors" />
              <Input
                type="password"
                inputMode="numeric"
                placeholder="Enter your 4-digit PIN"
                value={loginPin}
                onChange={(e) =>
                  onPinChange(e.target.value.replace(/\D/g, "").slice(0, 4))
                }
                maxLength={4}
                className="pl-10 h-12 bg-white border-emerald-100 focus-visible:ring-emerald-500 focus-visible:border-emerald-500 shadow-sm"
                required
              />
            </div>
          </div>
        )}

        {/* Sign In Button */}
        <Button
          type="submit"
          className="w-full h-12 bg-gradient-to-r from-emerald-600 to-emerald-600 hover:from-emerald-700 hover:to-emerald-700 text-white text-lg font-bold shadow-lg shadow-emerald-200 transition-all duration-300 disabled:opacity-50"
          disabled={isLoginLoading}
        >
          {isLoginLoading ? (
            <>
              <Loader2 className="h-5 w-5 mr-2 animate-spin" />
              Signing in...
            </>
          ) : (
            <>
              <LogIn className="h-5 w-5 mr-2" />
              Sign In
            </>
          )}
        </Button>
      </form>

      {/* Toggle PIN/Password */}
      <button
        type="button"
        className="w-full text-sm text-emerald-600 font-semibold hover:text-emerald-700 transition-colors text-center py-2"
        onClick={onTogglePin}
      >
        {usePin ? "Use Password instead" : "Use PIN code instead"}
      </button>

      {/* Register Link */}
      <div className="relative py-4">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-border" />
        </div>
        <div className="relative flex justify-center text-sm">
          <span className="px-2 bg-gradient-to-br from-emerald-50 via-white to-blue-50 text-muted-foreground">
            New to MediCare?
          </span>
        </div>
      </div>

      <button
        type="button"
        onClick={onSwitchToRegister}
        className="w-full h-12 border-2 border-emerald-200 rounded-lg text-emerald-600 font-bold hover:bg-emerald-50 transition-all duration-300 flex items-center justify-center gap-2"
      >
        <UserPlus className="h-5 w-5" />
        Create Account
      </button>

      {/* Demo Credentials */}
      <div className="rounded-lg bg-blue-50 border border-blue-200 p-3 space-y-1">
        <p className="text-xs font-semibold text-blue-700">Demo Credentials:</p>
        <p className="text-xs text-blue-600">Username: johnmwalimu</p>
        <p className="text-xs text-blue-600">Password: password123</p>
        <p className="text-xs text-blue-600">Or PIN: 1234</p>
      </div>

      {/* Footer Links */}
      <div className="text-center space-y-2">
        <p className="text-xs text-muted-foreground">
          <Link
            href="/legal/terms"
            className="text-emerald-600 font-semibold hover:underline"
            target="_blank"
            rel="noopener noreferrer"
          >
            Terms & Privacy Policy
          </Link>
        </p>
      </div>
    </div>
  );
}

function RegisterForm({
  registerError,
  isRegLoading,
  regStep,
  regFullName,
  regUsername,
  regPhone,
  regPassword,
  regConfirmPassword,
  regPin,
  regSetPin,
  showRegPassword,
  regAgreedTerms,
  onSubmit,
  onStepChange,
  onFullNameChange,
  onUsernameChange,
  onPhoneChange,
  onPasswordChange,
  onConfirmPasswordChange,
  onPinChange,
  onSetPinChange,
  onTogglePassword,
  onAgreedTermsChange,
  onSwitchToLogin,
}: {
  registerError: string;
  isRegLoading: boolean;
  regStep: 1 | 2;
  regFullName: string;
  regUsername: string;
  regPhone: string;
  regPassword: string;
  regConfirmPassword: string;
  regPin: string;
  regSetPin: boolean;
  showRegPassword: boolean;
  regAgreedTerms: boolean;
  onSubmit: (e: React.FormEvent) => Promise<void>;
  onStepChange: (step: 1 | 2) => void;
  onFullNameChange: (value: string) => void;
  onUsernameChange: (value: string) => void;
  onPhoneChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onConfirmPasswordChange: (value: string) => void;
  onPinChange: (value: string) => void;
  onSetPinChange: (value: boolean) => void;
  onTogglePassword: () => void;
  onAgreedTermsChange: (value: boolean) => void;
  onSwitchToLogin: () => void;
}) {
  const isStep1Complete = regFullName.trim() && regUsername.trim() && regPhone.length >= 10;
  const isPasswordMatch = regPassword === regConfirmPassword && regPassword.length >= 6;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-2">
        <div className="flex items-center justify-between mb-4">
          {regStep === 2 && (
            <button
              type="button"
              className="flex items-center gap-1 text-muted-foreground hover:text-foreground transition-colors"
              onClick={() => onStepChange(1)}
            >
              <ChevronLeft className="h-5 w-5" />
              <span className="text-sm font-medium">Back</span>
            </button>
          )}
          <div className={cn("flex gap-1.5 ml-auto")}>
            <div
              className={cn(
                "h-2 w-8 rounded-full transition-all duration-300",
                regStep >= 1 ? "bg-emerald-500" : "bg-emerald-200"
              )}
            />
            <div
              className={cn(
                "h-2 w-8 rounded-full transition-all duration-300",
                regStep >= 2 ? "bg-emerald-500" : "bg-emerald-200"
              )}
            />
          </div>
        </div>

        <div className="text-center">
          <h2 className="text-3xl font-bold bg-gradient-to-r from-emerald-600 to-blue-600 bg-clip-text text-transparent">
            {regStep === 1 ? "Create Account" : "Secure Your Account"}
          </h2>
          <p className="text-muted-foreground text-sm mt-1">
            {regStep === 1
              ? "Tell us about yourself"
              : "Set your security details"}
          </p>
        </div>
      </div>

      {/* Error Message */}
      {registerError && (
        <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-600 animate-in fade-in slide-in-from-top-1">
          {registerError}
        </div>
      )}

      {/* Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (regStep === 1) {
            if (isStep1Complete) onStepChange(2);
          } else {
            onSubmit(e);
          }
        }}
        className="space-y-4"
      >
        {regStep === 1 ? (
          <>
            {/* Full Name */}
            <div className="space-y-2">
              <label className="text-sm font-semibold text-foreground">
                Full Name
              </label>
              <div className="relative group">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground group-focus-within:text-emerald-500 transition-colors" />
                <Input
                  type="text"
                  placeholder="John Mwalimu"
                  value={regFullName}
                  onChange={(e) => onFullNameChange(e.target.value)}
                  className="pl-10 h-12 bg-white border-emerald-100 focus-visible:ring-emerald-500 focus-visible:border-emerald-500 shadow-sm"
                  required
                />
              </div>
            </div>

            {/* Phone */}
            <div className="space-y-2">
              <label className="text-sm font-semibold text-foreground">
                Phone Number
              </label>
              <div className="relative group">
                <div className="absolute left-3 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
                  <Phone className="h-5 w-5 text-muted-foreground group-focus-within:text-emerald-500 transition-colors" />
                  <span className="text-sm font-medium text-muted-foreground border-r pr-2">
                    +255
                  </span>
                </div>
                <Input
                  type="tel"
                  placeholder="7xx xxx xxx"
                  value={regPhone.startsWith("255") ? regPhone.slice(3) : regPhone}
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, "");
                    if (val.startsWith("255")) {
                      onPhoneChange(val.slice(0, 12));
                    } else {
                      onPhoneChange(("255" + val).slice(0, 12));
                    }
                  }}
                  className="pl-24 h-12 bg-white border-emerald-100 focus-visible:ring-emerald-500 focus-visible:border-emerald-500 shadow-sm"
                  required
                />
              </div>
              <p className="text-[10px] text-muted-foreground px-1">
                We'll send a verification code if needed.
              </p>
            </div>

            {/* Username */}
            <div className="space-y-2">
              <label className="text-sm font-semibold text-foreground">
                Username
              </label>
              <div className="relative group">
                <UserPlus className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground group-focus-within:text-emerald-500 transition-colors" />
                <Input
                  type="text"
                  placeholder="johnmwalimu"
                  value={regUsername}
                  onChange={(e) => onUsernameChange(e.target.value)}
                  className="pl-10 h-12 bg-white border-emerald-100 focus-visible:ring-emerald-500 focus-visible:border-emerald-500 shadow-sm"
                  required
                />
              </div>
            </div>

            {/* Next Button */}
            <Button
              type="button"
              onClick={() => isStep1Complete && onStepChange(2)}
              disabled={!isStep1Complete}
              className="w-full h-12 bg-gradient-to-r from-emerald-600 to-emerald-600 hover:from-emerald-700 hover:to-emerald-700 text-white font-bold shadow-lg shadow-emerald-200 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed mt-2"
            >
              Continue to Security
              <ChevronRight className="h-5 w-5 ml-2" />
            </Button>
          </>
        ) : (
          <>
            {/* Password */}
            <div className="space-y-2">
              <label className="text-sm font-semibold text-foreground">
                Password
              </label>
              <div className="relative group">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground group-focus-within:text-emerald-500 transition-colors" />
                <Input
                  type={showRegPassword ? "text" : "password"}
                  placeholder="Min. 6 characters"
                  value={regPassword}
                  onChange={(e) => onPasswordChange(e.target.value)}
                  className="pl-10 pr-10 h-12 bg-white border-emerald-100 focus-visible:ring-emerald-500 focus-visible:border-emerald-500 shadow-sm"
                  required
                />
                <button
                  type="button"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1 transition-colors"
                  onClick={onTogglePassword}
                >
                  {showRegPassword ? (
                    <EyeOff className="h-5 w-5" />
                  ) : (
                    <Eye className="h-5 w-5" />
                  )}
                </button>
              </div>
            </div>

            {/* Confirm Password */}
            <div className="space-y-2">
              <label className="text-sm font-semibold text-foreground">
                Confirm Password
              </label>
              <Input
                type="password"
                placeholder="Re-enter your password"
                value={regConfirmPassword}
                onChange={(e) => onConfirmPasswordChange(e.target.value)}
                className={cn(
                  "h-12 bg-white shadow-sm",
                  regConfirmPassword
                    ? isPasswordMatch
                      ? "border-emerald-200 focus-visible:ring-emerald-500 focus-visible:border-emerald-500"
                      : "border-red-200 focus-visible:ring-red-500 focus-visible:border-red-500"
                    : "border-emerald-100 focus-visible:ring-emerald-500 focus-visible:border-emerald-500"
                )}
                required
              />
            </div>

            {/* PIN Option */}
            <label className="flex items-center gap-3 p-3 rounded-lg bg-blue-50 border border-blue-200 cursor-pointer hover:bg-blue-100 transition-colors">
              <input
                type="checkbox"
                checked={regSetPin}
                onChange={(e) => onSetPinChange(e.target.checked)}
                className="h-4 w-4 rounded cursor-pointer"
              />
              <span className="text-sm font-medium text-blue-900">
                Also set a 4-digit PIN for faster login
              </span>
            </label>

            {regSetPin && (
              <div className="space-y-2">
                <label className="text-sm font-semibold text-foreground">
                  PIN Code
                </label>
                <Input
                  type="password"
                  inputMode="numeric"
                  placeholder="Enter 4 digits"
                  value={regPin}
                  onChange={(e) =>
                    onPinChange(e.target.value.replace(/\D/g, "").slice(0, 4))
                  }
                  maxLength={4}
                  className="h-12 bg-white border-emerald-100 focus-visible:ring-emerald-500 focus-visible:border-emerald-500 shadow-sm"
                />
              </div>
            )}

            {/* Terms & Conditions */}
            <label className="flex items-start gap-3 p-3 rounded-lg border border-amber-200 bg-amber-50 cursor-pointer">
              <input
                type="checkbox"
                checked={regAgreedTerms}
                onChange={(e) => onAgreedTermsChange(e.target.checked)}
                className="h-4 w-4 rounded cursor-pointer mt-1 shrink-0"
              />
              <span className="text-xs text-amber-900">
                I agree to the{" "}
                <Link
                  href="/legal/terms"
                  className="font-semibold text-amber-700 hover:underline"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Terms & Conditions
                </Link>{" "}
                and{" "}
                <Link
                  href="/legal/terms"
                  className="font-semibold text-amber-700 hover:underline"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Privacy Policy
                </Link>
              </span>
            </label>

            {/* Register Button */}
            <Button
              type="submit"
              disabled={
                isRegLoading ||
                !isPasswordMatch ||
                !regAgreedTerms ||
                (regSetPin && regPin.length !== 4)
              }
              className="w-full h-12 bg-gradient-to-r from-emerald-600 to-emerald-600 hover:from-emerald-700 hover:to-emerald-700 text-white text-lg font-bold shadow-lg shadow-emerald-200 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed mt-2"
            >
              {isRegLoading ? (
                <>
                  <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                  Creating account...
                </>
              ) : (
                <>
                  <UserPlus className="h-5 w-5 mr-2" />
                  Create Account
                </>
              )}
            </Button>
          </>
        )}
      </form>

      {/* Switch to Login */}
      {regStep === 1 && (
        <div className="text-center">
          <p className="text-sm text-muted-foreground">
            Already have an account?{" "}
            <button
              type="button"
              onClick={onSwitchToLogin}
              className="text-emerald-600 font-semibold hover:underline"
            >
              Sign in
            </button>
          </p>
        </div>
      )}
    </div>
  );
}
