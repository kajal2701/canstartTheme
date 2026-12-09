const BASE_URL = import.meta.env.VITE_BASE_URL;

const postJson = async (endpoint, body, fallbackError) => {
  const res = await fetch(`${BASE_URL}${endpoint}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  const result = await res.json();

  if (!res.ok || result?.success === false) {
    const err = new Error(result?.message || fallbackError);
    err.status = res.status;
    err.data = result;
    throw err;
  }

  return result;
};

export const loginApi = (email, password) =>
  postJson("/account/login_process", { email, password }, "Login failed");

export const verify2faApi = (tempToken, otp) =>
  postJson(
    "/account/verify_2fa",
    { temp_token: tempToken, otp },
    "Verification failed"
  );

export const resend2faApi = (tempToken) =>
  postJson(
    "/account/resend_2fa",
    { temp_token: tempToken },
    "Failed to resend code"
  );

export const getProfileApi = async (userId) => {
  const res = await fetch(`${BASE_URL}/account/profile/${userId}`);
  const result = await res.json();
  if (!res.ok || result?.success === false) {
    throw new Error(result?.message || "Failed to load profile");
  }
  return result;
};

export const sendEnable2faOtpApi = (userId, twoFaEmail) =>
  postJson(
    "/account/2fa/send_enable_otp",
    { user_id: userId, two_fa_email: twoFaEmail },
    "Failed to send verification code"
  );

export const enable2faApi = (userId, twoFaEmail, otp) =>
  postJson(
    "/account/2fa/enable",
    { user_id: userId, two_fa_email: twoFaEmail, otp },
    "Failed to enable 2FA"
  );

export const disable2faApi = (userId, password) =>
  postJson(
    "/account/2fa/disable",
    { user_id: userId, password },
    "Failed to disable 2FA"
  );
