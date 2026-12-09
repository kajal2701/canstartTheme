import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import Icon from "@/components/ui/Icon";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Textinput from "@/components/ui/Textinput";
import { setUser } from "@/store/auth/authSlice";
import {
  disable2faApi,
  enable2faApi,
  getProfileApi,
  sendEnable2faOtpApi,
} from "@/services/authService";

const TwoFactorAuthTab = () => {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);

  const isTwoFaEnabled = Number(user?.two_fa_enabled) === 1;
  const [twoFaEmail, setTwoFaEmail] = useState(
    user?.two_fa_email || user?.email || ""
  );
  const [pendingTargetEmail, setPendingTargetEmail] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [disablePassword, setDisablePassword] = useState("");
  const [showDisablePrompt, setShowDisablePrompt] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [is2faLoading, setIs2faLoading] = useState(false);

  useEffect(() => {
    if (!user?.user_id) return;
    let active = true;
    getProfileApi(user.user_id)
      .then((res) => {
        if (!active || !res?.data) return;
        dispatch(setUser(res.data));
        setTwoFaEmail(res.data.two_fa_email || res.data.email || "");
      })
      .catch(() => { });
    return () => {
      active = false;
    };
  }, [user?.user_id, dispatch]);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = setTimeout(() => setCooldown((prev) => prev - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const handleSend2faOtp = async (e) => {
    e.preventDefault();
    const cleanEmail = twoFaEmail.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      toast.error("Please enter a valid 2FA email address.");
      return;
    }

    try {
      setIs2faLoading(true);
      const result = await sendEnable2faOtpApi(user.user_id, cleanEmail);
      setPendingTargetEmail(result.target_email || cleanEmail);
      setOtpCode("");
      setCooldown(60);
      toast.success(result.message || "Verification code sent to your email.");
    } catch (error) {
      if (error.data?.retry_after) {
        setCooldown(error.data.retry_after);
      }
      toast.error(error.message);
    } finally {
      setIs2faLoading(false);
    }
  };

  const handleConfirmEnable2fa = async (e) => {
    e.preventDefault();
    const cleanOtp = otpCode.trim();
    if (!/^\d{6}$/.test(cleanOtp)) {
      toast.error("Please enter the 6-digit verification code.");
      return;
    }

    try {
      setIs2faLoading(true);
      const result = await enable2faApi(
        user.user_id,
        pendingTargetEmail,
        cleanOtp
      );
      dispatch(setUser(result.data));
      setPendingTargetEmail("");
      setOtpCode("");
      setCooldown(0);
      toast.success(result.message || "Two-Factor Authentication enabled.");
    } catch (error) {
      toast.error(error.message);
    } finally {
      setIs2faLoading(false);
    }
  };

  const handleDisable2fa = async (e) => {
    e.preventDefault();
    if (!disablePassword) {
      toast.error("Please enter your current password to disable 2FA.");
      return;
    }

    try {
      setIs2faLoading(true);
      const result = await disable2faApi(user.user_id, disablePassword);
      dispatch(setUser(result.data));
      setDisablePassword("");
      setShowDisablePrompt(false);
      setPendingTargetEmail("");
      setOtpCode("");
      toast.success(result.message || "Two-Factor Authentication disabled.");
    } catch (error) {
      toast.error(error.message);
    } finally {
      setIs2faLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card
        title={
          <div className="flex items-center justify-between gap-3">
            <span>Email Two-Factor Authentication (2FA)</span>
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${isTwoFaEnabled
                ? "bg-emerald-100 text-emerald-700"
                : "bg-gray-100 text-gray-600"
                }`}
            >
              <Icon
                icon={
                  isTwoFaEnabled ? "ph:check-circle-fill" : "ph:minus-circle"
                }
              />
              {isTwoFaEnabled ? "Enabled" : "Disabled"}
            </span>
          </div>
        }
      >
        <div className="space-y-6">
          <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/40 p-4 text-sm space-y-1">
            <p className="text-gray-700 dark:text-gray-200">
              <span className="font-medium">Login Email:</span> {user?.email}
            </p>

            <p className="text-xs text-gray-500 pt-1">
              You can keep your existing login email and set any active inbox
              here to receive your 6-digit login codes.
            </p>
          </div>

          {/* Step 1: Enter 2FA Email & Send Verification Code */}
          <form onSubmit={handleSend2faOtp} className="space-y-4">
            <Textinput
              label={
                isTwoFaEnabled
                  ? "Update 2FA Delivery Email"
                  : "2FA Verification Email"
              }
              type="email"
              placeholder="Enter an active email address"
              id="two_fa_email"
              value={twoFaEmail}
              onChange={(e) => setTwoFaEmail(e.target.value)}
            />

            <div className="flex flex-wrap items-center gap-3">
              <Button
                type="submit"
                disabled={is2faLoading || cooldown > 0}
                text={
                  cooldown > 0
                    ? `Resend Code in ${cooldown}s`
                    : pendingTargetEmail
                      ? "Resend Verification Code"
                      : "Send Verification Code"
                }
                className="btn-primary btn-sm"
              />
            </div>
          </form>

          {/* Step 2: Enter 6-digit OTP to Verify & Enable / Update */}
          {pendingTargetEmail && (
            <form
              onSubmit={handleConfirmEnable2fa}
              className="rounded-lg border border-primary/30 bg-primary/5 p-4 space-y-4"
            >

              <div className="max-w-xs">
                <Textinput
                  label="6-Digit Verification Code"
                  type="text"
                  placeholder="000000"
                  id="enable_2fa_otp"
                  value={otpCode}
                  onChange={(e) =>
                    setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                />
              </div>
              <Button
                type="submit"
                disabled={is2faLoading || otpCode.length !== 6}
                text={
                  isTwoFaEnabled
                    ? "Verify & Update 2FA Email"
                    : "Verify & Enable 2FA"
                }
                className="btn-primary btn-sm"
              />
            </form>
          )}

          {/* Disable 2FA Section */}
          {isTwoFaEnabled && (
            <div className="border-t border-gray-200 dark:border-gray-700 pt-5 space-y-4">
              {!showDisablePrompt ? (
                <div className="flex items-center justify-between gap-4 flex-wrap">
                  <div>
                    <h5 className="text-sm font-semibold text-gray-800 dark:text-white">
                      Disable Two-Factor Authentication
                    </h5>

                  </div>
                  <Button
                    type="button"
                    text="Disable 2FA"
                    className="btn-outline-danger btn-sm"
                    onClick={() => setShowDisablePrompt(true)}
                  />
                </div>
              ) : (
                <form
                  onSubmit={handleDisable2fa}
                  className="space-y-4 max-w-md"
                >
                  <Textinput
                    label="Confirm Current Password"
                    type="password"
                    placeholder="••••••••"
                    id="disable_2fa_password"
                    value={disablePassword}
                    onChange={(e) => setDisablePassword(e.target.value)}
                    hasicon
                  />
                  <div className="flex items-center gap-3">
                    <Button
                      type="submit"
                      disabled={is2faLoading}
                      text={
                        is2faLoading ? "Disabling..." : "Confirm Disable 2FA"
                      }
                      className="btn-danger btn-sm"
                    />
                    <Button
                      type="button"
                      text="Cancel"
                      className="btn-outline-dark btn-sm"
                      onClick={() => {
                        setShowDisablePrompt(false);
                        setDisablePassword("");
                      }}
                    />
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      </Card>
    </div>
  );
};

export default TwoFactorAuthTab;
