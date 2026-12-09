import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { toast } from "react-toastify";
import { Icon } from "@iconify/react";
import { setUser } from "@/store/auth/authSlice";
import { resend2faApi, verify2faApi } from "../../../services/authService";
import Button from "@/components/ui/Button";
import { FieldError, InputWithIcon, inputClass } from "./auth-fields";

const TwoFaForm = ({ tempToken, maskedEmail, onBack }) => {
  const [otp, setOtp] = useState("");
  const [otpError, setOtpError] = useState("");
  const [cooldown, setCooldown] = useState(60);
  const [isLoading, setIsLoading] = useState(false);
  const [isResending, setIsResending] = useState(false);

  const navigate = useNavigate();
  const dispatch = useDispatch();

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = setTimeout(() => setCooldown((prev) => prev - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    const cleanOtp = otp.trim();
    if (!/^\d{6}$/.test(cleanOtp)) {
      setOtpError("Please enter the 6-digit verification code.");
      return;
    }

    try {
      setIsLoading(true);
      setOtpError("");
      const result = await verify2faApi(tempToken, cleanOtp);
      dispatch(setUser(result.data));
      toast.success("Login Successful");
      navigate("/dashboard");
    } catch (error) {
      setOtpError(error.message);
      toast.error(error.message);
      if (
        error.status === 401 &&
        error.message?.toLowerCase().includes("session expired")
      ) {
        onBack();
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (cooldown > 0 || isResending || !tempToken) return;
    try {
      setIsResending(true);
      setOtpError("");
      const result = await resend2faApi(tempToken);
      setCooldown(60);
      setOtp("");
      toast.success(result.message || "A new verification code has been sent.");
    } catch (error) {
      if (error.data?.retry_after) {
        setCooldown(error.data.retry_after);
      }
      toast.error(error.message);
    } finally {
      setIsResending(false);
    }
  };

  return (
    <form onSubmit={handleVerifyOtp} className="space-y-5">
      <div className="text-center space-y-1.5">
        <div className="mx-auto h-12 w-12 rounded-full bg-[#fa896b]/10 text-[#fa896b] flex items-center justify-center">
          <Icon icon="mdi:shield-lock-outline" width="26" />
        </div>
        <h4 className="text-lg font-semibold text-gray-800">
          Two-Factor Verification
        </h4>
        <p className="text-sm text-gray-500">
          Enter the 6-digit code sent to{" "}
          <span className="font-medium text-gray-700">{maskedEmail}</span>
        </p>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Verification Code
        </label>
        <InputWithIcon icon="mdi:numeric">
          <input
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            autoFocus
            maxLength={6}
            value={otp}
            onChange={(e) => {
              const digits = e.target.value.replace(/\D/g, "").slice(0, 6);
              setOtp(digits);
              if (otpError) setOtpError("");
            }}
            placeholder="000000"
            className={`${inputClass(Boolean(otpError))} pl-10 pr-4 text-center tracking-[0.45em] font-mono text-lg`}
          />
        </InputWithIcon>
        {otpError && <FieldError message={otpError} />}
      </div>

      <Button
        type="submit"
        disabled={isLoading || otp.length !== 6}
        text={isLoading ? "Verifying..." : "Verify & Sign In"}
        icon={isLoading ? "mdi:loading" : "mdi:check-circle-outline"}
        className={`btn-primary block-btn ${
          isLoading || otp.length !== 6 ? "opacity-70 cursor-not-allowed" : ""
        }`}
        iconPosition="right"
      />

      <div className="flex items-center justify-between text-sm pt-1">
        <button
          type="button"
          onClick={onBack}
          className="text-gray-500 hover:text-gray-700 flex items-center gap-1 transition"
        >
          <Icon icon="mdi:arrow-left" width="16" />
          Back to Sign In
        </button>

        <button
          type="button"
          onClick={handleResendOtp}
          disabled={cooldown > 0 || isResending}
          className={`font-medium transition ${
            cooldown > 0 || isResending
              ? "text-gray-400 cursor-not-allowed"
              : "text-[#fa896b] hover:underline"
          }`}
        >
          {isResending
            ? "Sending..."
            : cooldown > 0
            ? `Resend in ${cooldown}s`
            : "Resend Code"}
        </button>
      </div>
    </form>
  );
};

export default TwoFaForm;
