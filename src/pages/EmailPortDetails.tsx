import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ShieldCheck,
  ExternalLink,
  Mail,
} from "lucide-react";

export default function EmailPortDetails() {
  const navigate = useNavigate();
  const [activeProvider, setActiveProvider] = useState("gmail");

  const providers = {
    gmail: {
      name: "Gmail",
      steps: (
        <ol className="space-y-4">
          <li className="flex items-start gap-3">
            <span className="flex-shrink-0 h-7 w-7 rounded-full bg-[#8EE147]/10 text-[#8EE147] flex items-center justify-center text-sm font-bold">
              1
            </span>
            <p className="text-sm text-slate-300 pt-1">
              Open your Google Account:{" "}
              <a
                href="https://myaccount.google.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#8EE147] underline"
              >
                Google Account
              </a>
            </p>
          </li>

          {[
            "Go to Security.",
            "Enable 2-Step Verification if it is not already enabled.",
          ].map((step, index) => (
            <li key={index} className="flex items-start gap-3">
              <span className="flex-shrink-0 h-7 w-7 rounded-full bg-[#8EE147]/10 text-[#8EE147] flex items-center justify-center text-sm font-bold">
                {index + 2}
              </span>
              <p className="text-sm text-slate-300 pt-1">{step}</p>
            </li>
          ))}

          <li className="flex items-start gap-3">
            <span className="flex-shrink-0 h-7 w-7 rounded-full bg-[#8EE147]/10 text-[#8EE147] flex items-center justify-center text-sm font-bold">
              4
            </span>
            <p className="text-sm text-slate-300 pt-1">
              Open{" "}
              <a
                href="https://myaccount.google.com/apppasswords"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#8EE147] underline"
              >
                App Passwords
              </a>
              .
            </p>
          </li>

          {[
            <>
              Enter an app name, for example{" "}
              <code className="text-[#8EE147]">GlobPulse Email</code>.
            </>,
            <>
              Click <strong className="text-white">Create</strong>.
            </>,
            <>
              Google generates a{" "}
              <strong className="text-white">16-character App Password</strong>.
            </>,
            <>Copy the generated App Password.</>,
            <>
              Enter it in your application's{" "}
              <strong className="text-white">Password</strong> field.
            </>,
          ].map((step, index) => (
            <li key={index} className="flex items-start gap-3">
              <span className="flex-shrink-0 h-7 w-7 rounded-full bg-[#8EE147]/10 text-[#8EE147] flex items-center justify-center text-sm font-bold">
                {index + 5}
              </span>
              <p className="text-sm text-slate-300 pt-1">{step}</p>
            </li>
          ))}
        </ol>
      ),
      buttonLabel: "Generate Google App Password",
      buttonUrl: "https://myaccount.google.com/apppasswords",
      note: "Note: Google App Passwords require 2-Step Verification. Availability depends on your Google Account type and security settings.",
    },

    outlook: {
      name: "Outlook / Microsoft 365",
      steps: (
        <ol className="space-y-4">
          <li className="flex items-start gap-3">
            <span className="flex-shrink-0 h-7 w-7 rounded-full bg-[#8EE147]/10 text-[#8EE147] flex items-center justify-center text-sm font-bold">
              1
            </span>
            <p className="text-sm text-slate-300 pt-1">
              Sign in to your Microsoft Account:{" "}
              <a
                href="https://account.microsoft.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#8EE147] underline"
              >
                Microsoft Account
              </a>
            </p>
          </li>

          <li className="flex items-start gap-3">
            <span className="flex-shrink-0 h-7 w-7 rounded-full bg-[#8EE147]/10 text-[#8EE147] flex items-center justify-center text-sm font-bold">
              2
            </span>
            <p className="text-sm text-slate-300 pt-1">
              Go to <strong className="text-white">Security</strong> →{" "}
              <strong className="text-white">Advanced security options</strong>.
            </p>
          </li>

          <li className="flex items-start gap-3">
            <span className="flex-shrink-0 h-7 w-7 rounded-full bg-[#8EE147]/10 text-[#8EE147] flex items-center justify-center text-sm font-bold">
              3
            </span>
            <p className="text-sm text-slate-300 pt-1">
              Under{" "}
              <strong className="text-white">
                Two-step verification
              </strong>
              , make sure it is turned on.
            </p>
          </li>

          <li className="flex items-start gap-3">
            <span className="flex-shrink-0 h-7 w-7 rounded-full bg-[#8EE147]/10 text-[#8EE147] flex items-center justify-center text-sm font-bold">
              4
            </span>
            <p className="text-sm text-slate-300 pt-1">
              Scroll down to{" "}
              <strong className="text-white">App passwords</strong> and click{" "}
              <strong className="text-white">Create a new app password</strong>.
            </p>
          </li>

          {[
            <>Copy the generated app password.</>,
            <>
              Enter it in your application's{" "}
              <strong className="text-white">Password</strong> field.
            </>,
          ].map((step, index) => (
            <li key={index} className="flex items-start gap-3">
              <span className="flex-shrink-0 h-7 w-7 rounded-full bg-[#8EE147]/10 text-[#8EE147] flex items-center justify-center text-sm font-bold">
                {index + 5}
              </span>
              <p className="text-sm text-slate-300 pt-1">{step}</p>
            </li>
          ))}
        </ol>
      ),
      buttonLabel: "Manage Microsoft App Passwords",
      buttonUrl: "https://account.microsoft.com/security",
      note: "Note: App passwords are only available if two-step verification is enabled. Microsoft 365 work/school accounts may require admin approval or use OAuth2 instead.",
    },

    yahoo: {
      name: "Yahoo Mail",
      steps: (
        <ol className="space-y-4">
          <li className="flex items-start gap-3">
            <span className="flex-shrink-0 h-7 w-7 rounded-full bg-[#8EE147]/10 text-[#8EE147] flex items-center justify-center text-sm font-bold">
              1
            </span>
            <p className="text-sm text-slate-300 pt-1">
              Sign in to your Yahoo Account:{" "}
              <a
                href="https://login.yahoo.com/account/security"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#8EE147] underline"
              >
                Yahoo Account Security
              </a>
            </p>
          </li>

          {[
            "Scroll down to the \"Other ways to sign in\" / \"App passwords\" section.",
            "Click \"Generate app password\" (or \"Generate and manage app passwords\").",
            "Enter a name for the app, e.g. GlobPulse Email.",
            "Click Generate.",
          ].map((step, index) => (
            <li key={index} className="flex items-start gap-3">
              <span className="flex-shrink-0 h-7 w-7 rounded-full bg-[#8EE147]/10 text-[#8EE147] flex items-center justify-center text-sm font-bold">
                {index + 2}
              </span>
              <p className="text-sm text-slate-300 pt-1">{step}</p>
            </li>
          ))}

          {[
            <>Copy the generated app password.</>,
            <>
              Enter it in your application's{" "}
              <strong className="text-white">Password</strong> field.
            </>,
          ].map((step, index) => (
            <li key={index} className="flex items-start gap-3">
              <span className="flex-shrink-0 h-7 w-7 rounded-full bg-[#8EE147]/10 text-[#8EE147] flex items-center justify-center text-sm font-bold">
                {index + 6}
              </span>
              <p className="text-sm text-slate-300 pt-1">{step}</p>
            </li>
          ))}
        </ol>
      ),
      buttonLabel: "Generate Yahoo App Password",
      buttonUrl: "https://login.yahoo.com/account/security",
      note: "Note: Yahoo App Passwords require two-step verification to be enabled on your Yahoo account.",
    },
  };

  const current = providers[activeProvider];

  return (
    <div
      className="min-h-screen p-4 sm:p-6"
      style={{ backgroundColor: "#0E223B" }}
    >
      <div className="max-w-5xl mx-auto">

        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <button
            onClick={() => navigate(-1)}
            className="p-2.5 rounded-xl bg-white/5 border border-white/10 text-slate-300 hover:text-[#8EE147]"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>

          <div>
            <h2 className="text-lg font-bold text-[#8EE147]">
              App Password
            </h2>
            <p className="text-xs text-slate-400">
              Follow these steps to generate an app password for your email provider
            </p>
          </div>
        </div>

        {/* Provider Tabs */}
        <div className="flex flex-wrap gap-2 mb-4">
          {Object.entries(providers).map(([key, p]) => (
            <button
              key={key}
              onClick={() => setActiveProvider(key)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium border transition-all duration-200 ${
                activeProvider === key
                  ? "bg-[#8EE147]/20 border-[#8EE147] text-[#8EE147]"
                  : "bg-white/5 border-white/10 text-slate-300 hover:text-white"
              }`}
            >
              <Mail className="h-4 w-4" />
              {p.name}
            </button>
          ))}
        </div>

        {/* App Password Guide */}
        <div className="mt-2 rounded-xl border border-[#8EE147]/20 bg-[#122B47] overflow-hidden">

          <div className="p-4 border-b border-white/10 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-[#8EE147]/10">
              <ShieldCheck className="h-5 w-5 text-[#8EE147]" />
            </div>

            <div>
              <h2 className="text-lg font-bold text-[#8EE147]">
                {current.name} App Password Guide
              </h2>
              <p className="text-xs text-slate-400">
                Follow these steps to generate your {current.name} App Password
              </p>
            </div>
          </div>

          <div className="p-4">
            {current.steps}

            <div className="mt-5">
              <a
                href={current.buttonUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg bg-[#8EE147] px-4 py-2.5 text-sm font-semibold text-[#0E223B] hover:opacity-90"
              >
                {current.buttonLabel}
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>

            <p className="mt-4 text-xs text-slate-400">
              {current.note}
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-6 flex justify-end">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#8EE147] to-[#6EC035] text-[#0E223B] font-semibold hover:opacity-90"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Email Configuration
          </button>
        </div>

      </div>
    </div>
  );
}